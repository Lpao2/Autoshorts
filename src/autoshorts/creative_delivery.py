"""Atomic SSH handoff to the existing importer and explicit publisher."""

from __future__ import annotations

import json
import shlex
import subprocess
from pathlib import Path

from autoshorts.worker_delivery import load_manifest

# Fixed remote entry point. No model-generated commands or destination paths.
REMOTE = """
import json, os, sys
from pathlib import Path
from autoshorts.automation_store import AutomationStore
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.state_store import StateStore
from autoshorts.worker_delivery import load_manifest, canonical
from autoshorts.youtube_publishing import YouTubePublicationService
from autoshorts.creative_publishing import publish_delivery
from autoshorts.creative.remote.common import file_lock
request=json.load(sys.stdin)
os.environ['AUTOSHORTS_CREDENTIALS_DIR']='/srv/autoshorts/credentials'
root=Path('/srv/autoshorts/data/creative-inbox')
job=request['job_id']
import re
if not re.fullmatch(r'original-[a-f0-9]{24}',job): raise ValueError('Invalid job')
with file_lock(root/'.import.lock'):
    stage=root/('.'+job+'.part')
    target=root/job
    manifest=load_manifest(stage/'manifest.json')
    if manifest['job_id'] != job: raise ValueError('Job mismatch')
    if target.exists():
        if canonical(load_manifest(target/'manifest.json')) != canonical(manifest):
            raise ValueError('Immutable delivery mismatch')
    else: stage.rename(target)
    config=AutomationStore(Path('/srv/autoshorts/config/automation.local.json')).load()
    with StateStore(Path('/srv/autoshorts/data/autoshorts.db')) as state:
        service=YouTubePublicationService(config,state,FilesystemCredentialStore())
        receipt=publish_delivery(target/'manifest.json',service,
            upload_private=request['upload_private'],publish_public=request.get('publish_public',False),schedule=request.get('schedule',False))
        print(json.dumps(receipt))
"""


def deliver(
    bundle: Path, *, upload_private=False, publish_public=False, schedule=False
):
    if any(type(v) is not bool for v in (upload_private, publish_public, schedule)):
        raise ValueError("Publishing intent must be boolean")
    if sum((upload_private, publish_public, schedule)) > 1:
        raise ValueError("Choose private upload or public publication")
    manifest = load_manifest(bundle / "manifest.json")
    job = manifest["job_id"]
    import re

    if not re.fullmatch(r"original-[a-f0-9]{24}", job):
        raise ValueError("Not an original episode delivery")
    stage = "/srv/autoshorts/data/creative-inbox/." + job + ".part"
    options = [
        "-o",
        "BatchMode=yes",
        "-o",
        "StrictHostKeyChecking=yes",
        "-o",
        "ConnectTimeout=15",
    ]
    subprocess.run(
        ["ssh", *options, "servidor", "mkdir -p -- " + shlex.quote(stage)],
        check=True,
        timeout=30,
    )
    # Manifest travels last. Central hashes all files before atomic promotion.
    for name in [*manifest["output_files"].values(), "manifest.json"]:
        subprocess.run(
            ["scp", *options, str(bundle / name), "servidor:" + stage + "/" + name],
            check=True,
            timeout=600,
        )
    result = subprocess.run(
        [
            "ssh",
            *options,
            "servidor",
            "/srv/projects/autoshorts/.venv/bin/python -c " + shlex.quote(REMOTE),
        ],
        input=json.dumps(
            dict(
                job_id=job,
                upload_private=upload_private,
                publish_public=publish_public,
                schedule=schedule,
            )
        ),
        text=True,
        capture_output=True,
        timeout=1800,
    )
    if result.returncode:
        (bundle.parent / "testes/central-error.log").write_text(result.stderr[-8000:])
        raise RuntimeError(
            "Central import/upload failed; inspect central job before retry"
        )
    return json.loads(result.stdout)
