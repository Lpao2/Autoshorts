"""Resume Node test batches in OS-isolated candidate labs; no production promotion."""

from __future__ import annotations

import argparse
import io
import json
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

from autoshorts.library_archive import MAX_MEMBER, safe_name, sha, write_json


def run_package(archive, member, machine, output):
    output = Path(output)
    output.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive) as outer:
        payload = outer.read(member)
    digest = sha(payload)
    result_path = output / "result.json"
    if result_path.exists():
        old = json.loads(result_path.read_text())
        if old.get("runner_version") != 2:
            raise ValueError("Cached batch uses another harness; choose a new output")
        if old["source_sha256"] != digest:
            raise ValueError("Batch source changed")
        return old
    with tempfile.TemporaryDirectory(prefix="autoshorts-batch-") as directory:
        root = Path(directory)
        with zipfile.ZipFile(io.BytesIO(payload)) as z:
            for info in z.infolist():
                part = safe_name(info.filename)
                if info.is_dir():
                    continue
                if info.file_size > MAX_MEMBER:
                    raise ValueError("Oversized batch member")
                p = root / part
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(z.read(info))
        tests = sorted(
            p.relative_to(root).as_posix()
            for p in root.rglob("*.cjs")
            if ({"tests", "testes"} & set(p.parts)) and ("test" in p.name)
        )
        if not tests:
            result = {
                "source_sha256": digest,
                "member": member,
                "status": "NO_NODE_TESTS",
                "production_approved": False,
            }
        else:
            node = Path(shutil.which("node")).resolve()
            command = [
                "bwrap",
                "--unshare-all",
                "--die-with-parent",
                "--new-session",
                "--clearenv",
                "--ro-bind",
                "/usr",
                "/usr",
                "--symlink",
                "usr/bin",
                "/bin",
                "--symlink",
                "usr/lib",
                "/lib",
                "--symlink",
                "usr/lib64",
                "/lib64",
                "--proc",
                "/proc",
                "--dev",
                "/dev",
                "--tmpfs",
                "/tmp",
                "--ro-bind",
                str(node),
                "/node",
                "--ro-bind",
                str(root),
                "/work",
                "--ro-bind",
                str(Path(machine) / "node_modules/three"),
                "/deps/three",
                "--setenv",
                "NODE_PATH",
                "/deps",
                "--setenv",
                "HOME",
                "/tmp",
                "--setenv",
                "PATH",
                "/bin",
                "--chdir",
                "/work",
                "/node",
                "--test",
                *tests,
            ]
            try:
                cp = subprocess.run(command, capture_output=True, text=True, timeout=90)
                log = cp.stdout + cp.stderr
                result = {
                    "source_sha256": digest,
                    "member": member,
                    "tests": tests,
                    "returncode": cp.returncode,
                    "status": "FUNCTIONAL_PASS"
                    if cp.returncode == 0
                    else "FUNCTIONAL_FAILED_OR_FIXTURE_MISSING",
                    "production_approved": False,
                    "network": "unshared",
                    "credentials": "not mounted",
                }
            except subprocess.TimeoutExpired:
                result = {
                    "source_sha256": digest,
                    "member": member,
                    "status": "TIMEOUT",
                    "production_approved": False,
                }
                log = "Test timeout"
            (output / "tests.log").write_text(log)
        result["runner_version"] = 2
        write_json(result_path, result)
        return result


def main():
    p = argparse.ArgumentParser()
    p.add_argument("archive", type=Path)
    p.add_argument("--motor", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--package", action="append", required=True)
    a = p.parse_args()
    results = []
    for i, member in enumerate(a.package):
        results.append(run_package(a.archive, member, a.motor, a.out / str(i)))
    write_json(a.out / "batch.json", results)
    print(json.dumps(results, ensure_ascii=False))


if __name__ == "__main__":
    main()
