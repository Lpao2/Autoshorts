#!/usr/bin/env python3
"""Sync approved 3D assets; no image generation or YouTube upload."""

import argparse
import hashlib
import json
import subprocess
import time
from pathlib import Path

from autoshorts.production_profile_setup import register_assets
from autoshorts.state_store import StateStore


def rpc(code):
    r = subprocess.run(
        [
            "ssh",
            "-o",
            "BatchMode=yes",
            "-o",
            "StrictHostKeyChecking=yes",
            "servidor",
            "/srv/projects/autoshorts/.venv/bin/python -",
        ],
        input=code,
        text=True,
        capture_output=True,
        timeout=120,
    )
    if r.returncode:
        raise RuntimeError(r.stderr[-1500:])
    return json.loads(r.stdout)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--report-dir", type=Path, required=True)
    p.add_argument("--apply", action="store_true")
    a = p.parse_args()
    records = [
        r
        for r in json.loads((a.report_dir / "records.json").read_text())
        if r["new_profile"]
    ]
    files = {
        r[role + "_sha256"]: r[role + "_path"]
        for r in records
        for role in ["logo", "banner"]
    }
    for expected, name in files.items():
        if hashlib.sha256(Path(name).read_bytes()).hexdigest() != expected:
            raise ValueError("Local asset changed")
    base = "/srv/autoshorts/data/branding-production-assets"
    status = rpc(
        "from pathlib import Path\nimport hashlib,json\nroot=Path("
        + repr(base)
        + ")\nkeys=json.loads("
        + repr(json.dumps(list(files)))
        + ')\nprint(json.dumps({k:hashlib.sha256((root/(k+".png")).read_bytes())'
        '.hexdigest() if (root/(k+".png")).exists() else None for k in keys}))'
    )
    transfers = []
    for expected, name in files.items():
        if status[expected] is not None and status[expected] != expected:
            raise ValueError("Remote content-addressed file is corrupt")
        if status[expected] == expected:
            continue
        if not a.apply:
            continue
        rpc(
            "from pathlib import Path\nimport json\nPath("
            + repr(base)
            + ").mkdir(parents=True,exist_ok=True)\nprint(json.dumps(True))"
        )
        incoming = base + "/.upload-" + expected + "-" + str(time.time_ns())
        result = subprocess.run(
            [
                "scp",
                "-o",
                "BatchMode=yes",
                "-o",
                "StrictHostKeyChecking=yes",
                name,
                "servidor:" + incoming,
            ],
            capture_output=True,
            text=True,
            timeout=180,
        )
        code = (
            """from pathlib import Path
import hashlib,json,os
p=Path(INCOMING);target=Path(TARGET);expected=EXPECTED
actual=hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else None
if actual!=expected:raise ValueError('Incomplete asset transfer; staging preserved')
if target.exists():
 assert hashlib.sha256(target.read_bytes()).hexdigest()==expected
else:p.rename(target)
print(json.dumps({'sha256':actual,'target':str(target)}))
""".replace("INCOMING", repr(incoming))
            .replace("TARGET", repr(base + "/" + expected + ".png"))
            .replace("EXPECTED", repr(expected))
        )
        verified = rpc(code)
        transfers.append(
            dict(verified, scp_exit=result.returncode, stderr=result.stderr[-1000:])
        )
    output = dict(
        files=len(files),
        missing_before=sum(v is None for v in status.values()),
        transfers=transfers,
    )
    if a.apply:
        code = (
            "from autoshorts.production_profile_setup import register_assets\n"
            "from autoshorts.state_store import StateStore\n"
            "import json\nrecords=json.loads("
            + repr(json.dumps(records))
            + ')\nwith StateStore("/srv/autoshorts/data/autoshorts.db") as s:\n'
            ' print(json.dumps(register_assets(s,records,'
            + repr(base)
            + ")))"
        )
        output["central_assets"] = rpc(code)
        root = Path(__file__).resolve().parents[1]
        with StateStore(root / "data/autoshorts.db") as s:
            output["local_assets"] = register_assets(s, records)
    (a.report_dir / "asset-result.json").write_text(
        json.dumps(output, ensure_ascii=False, indent=2)
    )
    print(
        json.dumps({k: len(v) if isinstance(v, list) else v for k, v in output.items()})
    )


if __name__ == "__main__":
    main()
