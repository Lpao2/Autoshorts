#!/usr/bin/env python3
"""Sync only names/handles from confirmed Studio receipts; default is a plan."""

import argparse
import inspect
import json
import subprocess
import time
from pathlib import Path

from autoshorts import branding_identity_sync as sync
from autoshorts.automation_store import default_automation_config_path
from autoshorts.creative.remote.common import file_lock
from autoshorts.studio_branding import (
    ALLOWED_IDS,
    STATE,
    acceptable_handle,
    load_targets,
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--report-dir", type=Path, required=True)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    args.report_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
    args.report_dir.chmod(0o700)
    canonical = json.loads(
        (
            root
            / "branding/maquina-preguica-3d/preparacao-local"
            / "perfis-editoriais-propostos.json"
        ).read_text()
    )["canais"]
    uuids = {c["youtube_id"]: c["uuid"] for c in canonical}
    records = []
    for item in load_targets(root):
        receipt = json.loads((STATE / f"{item['id']}.json").read_text())
        after = receipt.get("after", {})
        if (
            receipt["status"] != "COMPLETE"
            or receipt["id"] != item["id"]
            or receipt["account"] != item["account"]
            or after.get("name") != item["name"]
            or not acceptable_handle(after.get("handle", ""), item["handle"])
        ):
            raise ValueError("Unconfirmed Studio identity")
        records.append(
            dict(
                channel_id=uuids[item["id"]],
                youtube_id=item["id"],
                account=item["account"],
                name=after["name"],
                handle=after["handle"],
            )
        )
    if {r["youtube_id"] for r in records} != ALLOWED_IDS:
        raise ValueError("Allowlist mismatch")
    (args.report_dir / "records.json").write_text(
        json.dumps(records, ensure_ascii=False, indent=2)
    )
    stamp = str(time.time_ns())
    remote_backup = "/srv/autoshorts/config/backups/identity-sync-" + stamp
    local_backup = args.report_dir / ("local-backup-" + stamp)
    script = inspect.getsource(sync)

    # JSON data is carried in Python stdin, never interpolated into a shell command.
    def remote(apply):
        request = dict(
            config_path="/srv/autoshorts/config/automation.local.json",
            db_path="/srv/autoshorts/data/autoshorts.db",
            records=records,
            backup_root=remote_backup,
            apply=apply,
        )
        code = (
            script
            + "\nprint(json.dumps(synchronize(**json.loads("
            + repr(json.dumps(request))
            + "))))\n"
        )
        result = subprocess.run(
            [
                "ssh",
                "-o",
                "BatchMode=yes",
                "-o",
                "StrictHostKeyChecking=yes",
                "-o",
                "ConnectTimeout=15",
                "servidor",
                "/srv/projects/autoshorts/.venv/bin/python -",
            ],
            input=code,
            capture_output=True,
            text=True,
            timeout=120,
        )
        if result.returncode:
            raise RuntimeError("Remote sync failed: " + result.stderr[-1800:])
        return json.loads(result.stdout)

    config_path = default_automation_config_path(root)
    registry_path = Path.home() / ".config/autoshorts/creative-channels.json"
    with (
        file_lock(args.report_dir / ".sync.lock"),
        file_lock(registry_path.with_suffix(".lock")),
    ):
        original = registry_path.read_bytes()
        registry, worker_changes = sync.patch_registry(json.loads(original), records)
        plans = dict(
            central=remote(False),
            local=sync.synchronize(
                config_path,
                root / "data/autoshorts.db",
                records,
                local_backup,
                allow_missing_kits=True,
            ),
            worker_changes=worker_changes,
        )
        (args.report_dir / "plan.json").write_text(
            json.dumps(plans, ensure_ascii=False, indent=2)
        )
        if not args.apply:
            print(json.dumps(plans, ensure_ascii=False))
            return
        results = dict(central=remote(True))
        # Record each committed side before proceeding, so a failure can be resumed.
        sync.atomic_bytes(
            args.report_dir / "result.json",
            json.dumps(results, ensure_ascii=False, indent=2).encode(),
        )
        results["local"] = sync.synchronize(
            config_path,
            root / "data/autoshorts.db",
            records,
            local_backup,
            apply=True,
            allow_missing_kits=True,
        )
        if worker_changes:
            if registry_path.read_bytes() != original:
                raise RuntimeError("Worker registry changed concurrently")
            local_backup.mkdir(parents=True, exist_ok=True, mode=0o700)
            sync.atomic_bytes(local_backup / "worker-registry-before.json", original)
            sync.atomic_bytes(
                registry_path,
                (json.dumps(registry, ensure_ascii=False, indent=2) + "\n").encode(),
                registry_path.stat().st_mode & 0o777,
            )
        results["worker_changes"] = worker_changes
        results["verification"] = dict(
            central=remote(False),
            local=sync.synchronize(
                config_path,
                root / "data/autoshorts.db",
                records,
                local_backup,
                allow_missing_kits=True,
            ),
        )
        sync.atomic_bytes(
            args.report_dir / "result.json",
            json.dumps(results, ensure_ascii=False, indent=2).encode(),
        )
        print(json.dumps(results, ensure_ascii=False))


if __name__ == "__main__":
    main()
