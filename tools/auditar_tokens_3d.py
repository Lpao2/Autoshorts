"""Read existing per-call usage only; never calls AI, renders or modifies jobs."""
from __future__ import annotations

import argparse
import json
from pathlib import Path


def collect(machine: Path, selected: set[str] | None = None):
    rows = []
    for episode in sorted((machine / 'videos').glob('original-*')):
        if selected and episode.name not in selected:
            continue
        state_file = episode / 'testes/automation.json'
        if not state_file.is_file():
            continue
        try:
            state = json.loads(state_file.read_text())
        except (OSError, ValueError):
            continue
        if state.get('job_id') != episode.name:
            continue  # Exclude copied previews and mismatched episode identities.
        calls = []
        sources = [('authoring', episode / 'testes/model-usage.json')]
        sources += [(f'repair-{p.parent.name}', p) for p in sorted(
            (episode / 'testes/codex-repair').glob('*/usage.json'))]
        for kind, file in sources:
            if not file.is_file():
                continue
            data = json.loads(file.read_text())
            usage = data.get('usage') or {}
            if not isinstance(usage.get('input_tokens'), int):
                continue
            calls.append(dict(kind=kind, file=str(file), model=data.get('model'),
                              effort=data.get('reasoning_effort'), **usage,
                              total_tokens=usage.get('input_tokens', 0) + usage.get('output_tokens', 0)))
        journal_file = episode / 'testes/codex-repair/journal.json'
        attempts = json.loads(journal_file.read_text()).get('attempts', []) if journal_file.is_file() else []
        issued = int(bool(state.get('authoring_started'))) + len(attempts)
        if not issued and not calls:
            continue
        total = {key: sum(c.get(key, 0) for c in calls) for key in (
            'input_tokens', 'output_tokens', 'cached_input_tokens', 'reasoning_output_tokens', 'total_tokens')}
        total['noncached_input_tokens'] = total['input_tokens'] - total['cached_input_tokens']
        rows.append(dict(episode=episode.name, topic=state.get('topic'), model=state.get('model'),
                         effort=state.get('reasoning_effort'), status=state.get('status'),
                         stage=state.get('stage'), issued_calls=issued,
                         measured_calls=len(calls), unmeasured_calls=max(0, issued-len(calls)),
                         calls=calls, total=total, mp4_exists=(episode / 'video.mp4').is_file()))
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--machine', type=Path, default=Path.home() / 'Desktop/maquina-preguica-3d')
    parser.add_argument('--episode', action='append', help='Repeat to select episode folder names')
    parser.add_argument('--output', type=Path, help='Optional JSON report; parent must exist')
    args = parser.parse_args()
    rows = collect(args.machine, set(args.episode) if args.episode else None)
    report = dict(episodes=rows, note='Recorded input+output tokens. Cached input and reasoning are subsets, not extra totals. Unmeasured calls are unknown, never assumed free. MP4 existence does not prove approval/publication.')
    if args.output:
        args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    for row in rows:
        print(json.dumps(dict(episode=row['episode'], status=row['status'],
                              measured_calls=row['measured_calls'], unmeasured_calls=row['unmeasured_calls'],
                              **row['total']), ensure_ascii=False))


if __name__ == '__main__':
    main()
