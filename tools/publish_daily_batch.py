"""Explicitly authorized finite daily release; watches existing production only."""
import hashlib
import json
import subprocess
import time
import os
from zoneinfo import ZoneInfo
from pathlib import Path
from datetime import datetime, UTC

from autoshorts.channel_library import ChannelLibrary
from autoshorts.library_archive import write_json
from autoshorts.library_operations import MACHINE, package_and_schedule

ROOT = Path.home() / '.local/state/autoshorts/original-cycle'
DAY = os.environ.get('AUTOSHORTS_RELEASE_DAY') or datetime.now(ZoneInfo('America/Sao_Paulo')).date().isoformat()
REPORT = ROOT / DAY / 'public-release.json'
ACCEPTANCE = {
    'day': DAY,
    'authorization': 'User requested public release of today\'s 20-channel batch; review and remake poor videos afterwards.',
    'accept_visual_warnings': True,
    'accept_target_duration_warning': True,
    'technical_integrity_required': True,
}
profiles = ChannelLibrary(include_legacy=True).list()
report = json.loads(REPORT.read_text()) if REPORT.exists() else {
    'day': DAY, 'limit': len(profiles), 'authorization': ACCEPTANCE,
    'started_at': datetime.now(UTC).isoformat(), 'jobs': {}, 'status': 'RUNNING',
}
report['status'] = 'RUNNING'
report['release_mode'] = 'channel_posting_windows'
report.pop('finished_at', None)
write_json(REPORT, report)
deadline = time.monotonic() + 24 * 3600
while time.monotonic() < deadline:
    for profile in profiles:
        slug = profile.slug
        if slug in report['jobs']:
            continue  # Uncertain or failed uploads require reconciliation, never blind retry.
        journal = ROOT / DAY / (slug + '.json')
        if not journal.exists():
            continue
        state = json.loads(journal.read_text())
        if state.get('state') != 'READY_FOR_REVIEW':
            continue
        plan = state['plan']
        key = hashlib.sha256(json.dumps(
            [profile.channel_id, plan['topic'], state['revision']],
            ensure_ascii=False).encode()).hexdigest()[:24]
        episode = MACHINE / 'videos' / ('original-' + key)
        report['jobs'][slug] = {'status': 'DELIVERING', 'episode': str(episode)}
        write_json(REPORT, report)
        try:
            receipt = package_and_schedule(episode, slug, 'original-' + key,
                                           publish_public=False,
                                           editorial_acceptance=ACCEPTANCE)
            if not receipt.get('schedule_requested') and not receipt.get('publication_confirmed'):
                raise RuntimeError('Scheduling not confirmed; reconcile central receipt')
            status = 'PUBLISHED' if receipt.get('publication_confirmed') else 'SCHEDULED'
            report['jobs'][slug].update(status=status, receipt=receipt)
            state.update(state=status, publishing_receipt=receipt)
            write_json(journal, state)
            artifact = episode / 'testes/automation.json'
            if artifact.exists():
                automation = json.loads(artifact.read_text())
                automation.update(status=status, receipt=receipt)
                write_json(artifact, automation)
        except Exception as error:
            report['jobs'][slug].update(status='NEEDS_RECONCILIATION', error=str(error))
        write_json(REPORT, report)
    services = ['autoshorts-original-3d.service', 'autoshorts-grana-today.service']
    busy = subprocess.run(['systemctl', '--user', 'list-jobs', '--no-legend'],
                          capture_output=True, text=True).stdout
    active = any(subprocess.run(['systemctl', '--user', 'is-active', s],
                 capture_output=True, text=True).stdout.strip() in {'active','activating'}
                 or s in busy for s in services)
    if not active:
        break
    time.sleep(30)
report['status'] = 'FINISHED' if time.monotonic() < deadline else 'WATCH_DEADLINE_REACHED'
report['finished_at'] = datetime.now(UTC).isoformat()
report['not_published'] = [p.slug for p in profiles
                         if report['jobs'].get(p.slug, {}).get('status') != 'PUBLISHED']
write_json(REPORT, report)
