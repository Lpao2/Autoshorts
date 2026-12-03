"""Test copy of a rendered episode's cena.js with X-ray v2, to compare with tools/xray_probe.cjs (read-only).

    python3 tools/xray_test_scene.py <episode-dir> <out-cena.js>

If the episode was built with X-ray v1, its v1 block is swapped for v2 with the same config plus the v2 tuning;
build-loop shots compiled with camera 'fechado' get their plan camera back and closed=True, which is what a
new episode gets. If it was built before the X-ray, v2 is appended with the plan's shots. Writes only <out>.
"""
import json
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / 'src'
sys.path.insert(0, str(SRC))
from autoshorts.library_xray_v1 import ASSETS, TUNING, TUNING_V2  # noqa: E402


def main(ep, out):
    ep = Path(ep)
    cena = (ep / 'cena.js').read_text()
    plan = {s['id']: s for s in json.loads((ep / 'testes/library-build.json').read_text())['plan']['shots']}
    head, tail = (ASSETS / 'library-xray-v1.js').read_text().split('__LIBRARY_XRAY__')
    i = cena.find(head)
    if i >= 0:
        j = cena.find(tail, i)
        cfg = json.loads(cena[i + len(head):j])
        before, after = cena[:i], cena[j + len(tail):]
    else:
        cfg = {'shots': [{'id': s['id'], 'camera': s['camera'], 'target': s['target']} for s in plan.values()], **TUNING}
        before, after = cena + '\n;\n', ''
    cfg.update(TUNING_V2)
    closed = []
    for s in cfg['shots']:
        if s['camera'] == 'fechado':
            s['camera'] = plan[s['id']]['camera']
            s['closed'] = True
            closed.append(s['id'])
    v2 = (ASSETS / 'library-xray-v2.js').read_text().replace(
        '__LIBRARY_XRAY__', json.dumps(cfg, ensure_ascii=True, separators=(',', ':')))
    Path(out).write_text(before + v2 + after)
    print('cena v2 ->', out, '| bloco v1 trocado' if i >= 0 else '| v2 acrescentado no fim', '| closed:', closed)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
