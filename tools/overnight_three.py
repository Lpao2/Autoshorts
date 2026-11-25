"""Finite, resumable overnight batch; never starts the recurring timer."""
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from autoshorts.channel_library import ChannelLibrary
from autoshorts.library_archive import write_json
from autoshorts.library_operations import MACHINE, FREE_MODEL, backend, native_slot
from autoshorts.library_production import run_native

ROOT = Path.home() / '.local/state/autoshorts/original-cycle'
DAY = '2026-11-18'
MANIFEST = ROOT / DAY / 'overnight-three.json'
os.environ['AUTOSHORTS_3D_AUTO_SCHEDULE'] = '0'
os.environ['AUTOSHORTS_3D_SPEECH_REPAIR'] = '0'
batch = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {
    'limit': 3, 'publication': False, 'status': 'RUNNING',
    'jobs': [{'slug': s, 'status': 'PENDING'} for s in
             ['eureca-rapida', 'lente-aberta', 'energia-em-giro']]}
write_json(MANIFEST, batch)
planner, creator = backend(ROOT)
library = ChannelLibrary(include_legacy=True)

def wait_voice_idle():
    subprocess.run([sys.executable, str(Path.home() / 'tts-lab/ttsctl.py'),
                    'start', '--engine', 'chatterbox', '--backend', 'ptbr-v03',
                    '--threads', '4'], check=True, timeout=30)
    deadline = time.monotonic() + 1200
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen('http://127.0.0.1:3910/health', timeout=3) as r:
                health = json.load(r)
            if health['status'] in ('ready', 'cold'):
                return
        except OSError:
            pass
        time.sleep(5)
    raise RuntimeError('Chatterbox remained busy; bounded wait exhausted')

for job in batch['jobs'][:3]:
    if job['status'] != 'PENDING':
        continue  # Never replay an interrupted or failed attempt automatically.
    slug = job['slug']
    journal = ROOT / DAY / (slug + '.json')
    state = json.loads(journal.read_text()) if journal.exists() else {}
    job['status'] = 'RUNNING'
    write_json(MANIFEST, batch)
    try:
        profile = library.get(slug)
        revision = 'daily-' + DAY
        if state.get('plan', {}).get('library_ai_dir'):
            plan = state['plan']
            key = hashlib.sha256(json.dumps(
                [profile.channel_id, plan['topic'], revision],
                ensure_ascii=False).encode()).hexdigest()[:24]
            episode = MACHINE / 'videos' / ('original-' + key)
            with native_slot():
                wait_voice_idle()
                result = run_native(episode, MACHINE)
            job.update(status='READY_FOR_REVIEW', video=result['video'])
        else:
            plan = planner(slug, 'daily-' + DAY + '-' + slug)
            state.update(slug=slug, channel_id=profile.channel_id,
                         youtube_id=profile.youtube_id, date=DAY,
                         revision=revision, plan=plan)
            if plan['state'] == 'BACKLOG':
                job.update(status='BACKLOG')
            else:
                wait_voice_idle()
                code = creator(profile, plan, revision,
                               ROOT / DAY / (slug + '-overnight.log'), FREE_MODEL, 'high')
                job.update(status='READY_FOR_REVIEW' if code == 0 else 'FAILED',
                           exit_code=code)
        state.update(state=job['status'], overnight_batch=str(MANIFEST))
        if job.get('video'):
            state['video'] = job['video']
    except Exception as error:
        job.update(status='FAILED', error=str(error))
        state.update(state='FAILED', error=str(error), overnight_batch=str(MANIFEST))
    write_json(journal, state)
    write_json(MANIFEST, batch)
batch['status'] = 'FINISHED'
write_json(MANIFEST, batch)
