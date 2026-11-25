"""Read-only archive audit and content-addressed candidate staging.

Complements visual_catalog/shared_visual_assets; never modifies their production
registry. JavaScript inspection is heuristic and cannot authorize production.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import re
import shutil
import subprocess
import tempfile
import unicodedata
import zipfile
from collections import defaultdict
from pathlib import Path, PurePosixPath

SCHEMA = "autoshorts.library-archive.v1"
MAX_MEMBER = 64 * 1024 * 1024
MAX_TOTAL = 2 * 1024 * 1024 * 1024


def sha(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    tmp.replace(path)


def safe_name(name):
    p = PurePosixPath(name)
    if p.is_absolute() or ".." in p.parts or "\\" in name or "\x00" in name:
        raise ValueError(f"Unsafe archive path: {name!r}")
    return p


def symbols(text):
    # Conservative lexical evidence, including the constant-key pattern used by M02.
    found = set(re.findall(r"\b(?:window\.)?K\.([A-Za-z_$][\w$]*)\s*=(?!=)", text))
    constants = dict(
        re.findall(r"\b([A-Za-z_$][\w$]*)\s*=\s*['\"]([A-Za-z_$][\w$]*)['\"]", text)
    )
    for key in re.findall(r"\bK\[([A-Za-z_$][\w$]*)\]\s*=(?!=)", text):
        if key in constants:
            found.add(constants[key])
    found.update(re.findall(r"\bK\[['\"]([A-Za-z_$][\w$]*)['\"]\]\s*=(?!=)", text))
    return sorted(found)


def scan_archive(archive):
    """Recursively read bytes without extracting or executing archive code."""
    modules, manifests, errors, packages = {}, [], [], []
    budget = [0]
    seen = set()

    def walk(blob, location, depth=0):
        if depth > 5:
            errors.append({"source": location, "error": "nested_depth_limit"})
            return
        digest = sha(blob)
        if digest in seen:
            return
        seen.add(digest)
        with zipfile.ZipFile(io.BytesIO(blob)) as z:
            names = set()
            for info in z.infolist():
                safe_name(info.filename)
                if info.filename in names:
                    raise ValueError(
                        f"Duplicate archive member: {location}!{info.filename}"
                    )
                names.add(info.filename)
                if info.is_dir():
                    continue
                if info.file_size > MAX_MEMBER:
                    raise ValueError("Archive member exceeds size limit")
                budget[0] += info.file_size
                if budget[0] > MAX_TOTAL:
                    raise ValueError("Archive expansion exceeds size limit")
                name = info.filename
                source = f"{location}!{name}"
                if name.lower().endswith(".zip"):
                    data = z.read(info)
                    packages.append({"source": source, "sha256": sha(data)})
                    # Historical code archives can contain credentials/cookies.
                    if depth == 0 and name.startswith("06-Autoshorts/"):
                        continue
                    walk(data, source, depth + 1)
                elif "/canal/pecas/" in "/" + name and name.endswith(".js"):
                    data = z.read(info)
                    key = (PurePosixPath(name).name, sha(data))
                    if key not in modules:
                        text = data.decode("utf-8-sig", errors="replace")
                        modules[key] = {
                            "filename": key[0],
                            "sha256": key[1],
                            "sources": [],
                            "bytes": data,
                            "namespaces": symbols(text),
                        }
                    modules[key]["sources"].append(source)
                elif PurePosixPath(name).name.lower() in (
                    "manifest.json",
                    "manifesto.json",
                ):
                    try:
                        value = json.loads(z.read(info).decode("utf-8-sig"))
                        manifests.append({"source": source, "data": value})
                    except (ValueError, UnicodeError) as exc:
                        errors.append({"source": source, "error": str(exc)})

    walk(Path(archive).read_bytes(), Path(archive).name)
    return list(modules.values()), manifests, errors, packages


def index_check(archive):
    with zipfile.ZipFile(archive) as z:
        reader = csv.DictReader(
            io.StringIO(z.read("INDICE.tsv").decode("utf-8-sig")), delimiter="\t"
        )
        rows = []
        for row in reader:
            name = row["caminho"]
            safe_name(name)
            actual = sha(z.read(name))
            rows.append(
                {
                    "path": name,
                    "expected": row["sha256"],
                    "actual": actual,
                    "valid": actual == row["sha256"],
                }
            )
        return rows


def normalize(text):
    return (
        unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    )


def tokens(text):
    return set(re.findall(r"[a-z0-9]{3,}", normalize(text)))


def inspect(archive, machine, out, check_syntax=True):
    archive, machine, out = Path(archive), Path(machine).resolve(), Path(out).resolve()
    if out == machine or machine in out.parents:
        raise ValueError("Audit output must be outside production machine")
    out.mkdir(parents=True, exist_ok=False)
    index = index_check(archive)
    write_json(out / "index-check.json", index)
    if not all(r["valid"] for r in index):
        raise ValueError("Archive index integrity failed")
    rows, manifests, errors, packages = scan_archive(archive)
    installed = []
    for p in sorted((machine / "canal/pecas").glob("*.js")):
        data = p.read_bytes()
        installed.append(
            {
                "filename": p.name,
                "sha256": sha(data),
                "namespaces": symbols(data.decode("utf-8-sig", errors="replace")),
            }
        )
    host_by_name = {r["filename"]: r for r in installed}
    by_name, by_ns = defaultdict(set), defaultdict(set)
    for r in rows:
        by_name[r["filename"]].add(r["sha256"])
        for ns in r["namespaces"]:
            by_ns[ns].add(r["sha256"])
    for r in installed:
        for ns in r["namespaces"]:
            by_ns[ns].add(r["sha256"])
    for r in rows:
        data = r.pop("bytes")
        text = data.decode("utf-8-sig", errors="replace")
        r["id"] = f"{r['filename']}@{r['sha256']}"
        host = host_by_name.get(r["filename"])
        r["comparison"] = (
            "identical"
            if host and host["sha256"] == r["sha256"]
            else "changed"
            if host
            else "new_name"
        )
        r["name_conflict"] = len(by_name[r["filename"]]) > 1
        r["namespace_conflicts"] = [n for n in r["namespaces"] if len(by_ns[n]) > 1]
        related = []
        for manifest in manifests:
            parent = manifest["source"].rsplit("!", 1)[0]
            if any(s.startswith(parent + "!") for s in r["sources"]):
                m = manifest["data"]
                if isinstance(m, dict):
                    entry = m.get(
                        "entrypoint",
                        m.get(
                            "entry_point",
                            (
                                m["runtime"]
                                if isinstance(m.get("runtime"), dict)
                                else {}
                            ).get("file", ""),
                        ),
                    )
                    ns = m.get("namespace", "")
                    if (entry and PurePosixPath(str(entry)).name == r["filename"]) or (
                        str(ns).removeprefix("K.") in r["namespaces"]
                    ):
                        related.append(manifest)
        r["manifest_evidence"] = related
        r["manifest_claims"] = manifest_claims(r)
        # All reads are tentative; dependency declarations need contract review.
        reads = set(re.findall(r"\bK\.([A-Za-z_$][\w$]*)", text)) - set(r["namespaces"])
        r["referenced_symbols"] = sorted(reads)
        r["declared_dependencies"] = [
            m["data"].get(
                "dependencies",
                m["data"].get(
                    "dependencias",
                    m["data"]
                    .get("runtime", {})
                    .get(
                        "required", m["data"].get("runtime", {}).get("dependencies", [])
                    ),
                ),
            )
            for m in related
            if isinstance(m["data"].get("runtime", {}), dict)
        ]
        r["unresolved_symbols"] = sorted(reads - set(by_ns))
        r["dependency_status"] = "REQUIRES_CONTRACT_REVIEW"
        r["syntax"] = "NOT_RUN"
        if check_syntax:
            with tempfile.TemporaryDirectory(prefix="autoshorts-syntax-") as tmp:
                p = Path(tmp) / r["filename"]
                p.write_bytes(data)
                cp = subprocess.run(
                    [shutil.which("node") or "node", "--check", str(p)],
                    capture_output=True,
                    text=True,
                    timeout=20,
                    env={"PATH": "/usr/bin:/bin", "HOME": tmp},
                )
                r["syntax"] = "PASS" if cp.returncode == 0 else "FAIL"
                if cp.returncode:
                    r["syntax_error"] = cp.stderr[-2000:]
        r["status"] = "CANDIDATE_STATIC_ONLY"
        r["functional_validation"] = "NOT_RUN"
        r["render_validation"] = "NOT_RUN"
        r["visual_approval"] = "NOT_GRANTED"
        r["search_terms"] = sorted(
            tokens(
                " ".join(r["sources"]) + " " + json.dumps(related, ensure_ascii=False)
            )
        )
        target = out / "objects" / r["sha256"] / r["filename"]
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    report = {
        "schema": SCHEMA,
        "archive": str(archive.resolve()),
        "archive_sha256": sha(archive.read_bytes()),
        "machine": str(machine),
        "index_entries": len(index),
        "index_valid": True,
        "installed": installed,
        "resources": rows,
        "manifests": manifests,
        "dependency_analysis": dependency_plan(rows, installed),
        "packages": packages,
        "errors": errors,
        "summary": {
            "variants": len(rows),
            "filenames": len(by_name),
            "installed": len(installed),
            "identical": sum(r["comparison"] == "identical" for r in rows),
            "changed": sum(r["comparison"] == "changed" for r in rows),
            "new_name": sum(r["comparison"] == "new_name" for r in rows),
            "name_conflicts": {k: sorted(v) for k, v in by_name.items() if len(v) > 1},
            "syntax_pass": sum(r["syntax"] == "PASS" for r in rows),
            "production_promoted": 0,
        },
    }
    write_json(out / "inventory.json", report)
    with (out / "inventory.tsv").open("w") as f:
        writer = csv.writer(f, delimiter="\t")
        writer.writerow(["id", "comparison", "syntax", "status", "namespace_conflicts"])
        for r in rows:
            writer.writerow(
                [
                    r["id"],
                    r["comparison"],
                    r["syntax"],
                    r["status"],
                    ",".join(r["namespace_conflicts"]),
                ]
            )
    return report


def manifest_claims(row):
    """Keep declarations separate from runtime observations."""
    claims = []
    for evidence in row["manifest_evidence"]:
        manifest = evidence["data"]
        runtime = manifest.get("runtime")
        runtime = runtime if isinstance(runtime, dict) else {}
        entry = manifest.get("entrypoint", runtime.get("file", ""))
        expected = manifest.get("sha256") if entry else None
        expected = expected or (runtime.get("sha256") if runtime.get("file") else None)
        hash_status = "NOT_DECLARED_OR_UNSUPPORTED"
        if isinstance(entry, str) and PurePosixPath(entry).name == row["filename"]:
            if isinstance(expected, str):
                hash_status = "PASS" if expected == row["sha256"] else "MISMATCH"
        claims.append(
            {
                "source": evidence["source"],
                "entry_hash": hash_status,
                "declared": {
                    k: manifest[k]
                    for k in (
                        "id",
                        "package_id",
                        "title",
                        "version",
                        "status",
                        "tags",
                        "public_api",
                        "limits",
                        "parts",
                        "points",
                        "states",
                        "modes",
                        "views",
                        "units",
                        "axis_up",
                    )
                    if k in manifest
                },
            }
        )
    return claims


def dependency_plan(rows, installed):
    """Tentative namespace graph. Ambiguous providers never get a load order."""
    providers = defaultdict(set)
    for row in rows:
        for ns in row["namespaces"]:
            providers[ns].add(row["id"])
    native = {n for r in installed for n in r["namespaces"]}
    edges, issues = {}, {}
    for row in rows:
        deps = set()
        problems = []
        for symbol in row["referenced_symbols"]:
            choices = providers[symbol] - {row["id"]}
            if len(choices) == 1 and symbol not in native:
                deps.update(choices)
            elif choices:
                problems.append({"symbol": symbol, "reason": "ambiguous_provider"})
        edges[row["id"]] = sorted(deps)
        if problems:
            issues[row["id"]] = problems
    remaining = {key: set(value) for key, value in edges.items()}
    order = []
    while remaining:
        ready = sorted(k for k, v in remaining.items() if not v)
        if not ready:
            break
        order.extend(ready)
        for key in ready:
            del remaining[key]
        for values in remaining.values():
            values.difference_update(ready)
    return {
        "status": "HEURISTIC_NOT_EXECUTABLE",
        "edges": edges,
        "tentative_order": order,
        "cycles_or_dependents": sorted(remaining),
        "ambiguous": issues,
        "limitations": (
            "Lexical reads include optional APIs; native symbols and "
            "versions require runtime validation."
        ),
    }


def select(report, channel, topic, mode="production", limit=12, verified=()):
    """Exploration suggestions only; production uses the existing checked registry."""
    query = tokens(channel + " " + topic)
    ranked = []
    for r in report["resources"]:
        if mode == "production":
            # Archive evidence never confers approval, including identical files.
            continue
        score = len(query & set(r["search_terms"]))
        if score and r["syntax"] == "PASS":
            ranked.append((score, r))
    ranked.sort(key=lambda item: (-item[0], item[1]["id"]))
    existing = []
    for row in verified:
        if row.get("group") == "Canais" and row.get("channel_slug") != channel:
            continue
        score = len(
            query
            & tokens(
                " ".join(
                    str(row.get(k, ""))
                    for k in ("package_name", "category", "assignment_id", "namespace")
                )
            )
        )
        if score:
            existing.append(
                (
                    score,
                    {
                        k: row.get(k)
                        for k in (
                            "assignment_id",
                            "package_id",
                            "package_name",
                            "namespace",
                            "channel_id",
                            "category",
                            "status",
                        )
                    },
                )
            )
    existing.sort(key=lambda item: (-item[0], str(item[1]["assignment_id"])))
    return {
        "schema": "autoshorts.library-selection.v1",
        "channel": channel,
        "topic": topic,
        "mode": mode,
        "executable": False,
        "production_registry": "shared_visual_assets.available",
        "existing_runtime_candidates": [
            row | {"score": score} for score, row in existing[:limit]
        ],
        "resources": [
            {
                k: r[k]
                for k in (
                    "id",
                    "filename",
                    "sha256",
                    "namespaces",
                    "status",
                    "comparison",
                    "namespace_conflicts",
                    "declared_dependencies",
                    "manifest_claims",
                )
            }
            | {"score": score}
            for score, r in ranked[:limit]
        ],
    }


def stage(report, audit_root, destination, ids):
    """Explicit pinned candidates, exclusive destination, no production writes."""
    root, dest = Path(audit_root).resolve(), Path(destination).resolve()
    machine = Path(report["machine"]).resolve()
    if (
        dest == machine
        or machine in dest.parents
        or dest == root
        or root in dest.parents
    ):
        raise ValueError("Staging must be separate from production and audit")
    lookup = {r["id"]: r for r in report["resources"]}
    selected = [lookup[i] for i in ids]
    if not selected:
        raise ValueError("Select at least one pinned resource")
    names, namespaces = set(), set()
    payloads = []
    for r in selected:
        safe_name(r["filename"])
        if PurePosixPath(r["filename"]).name != r["filename"] or not re.fullmatch(
            r"[0-9a-f]{64}", r["sha256"]
        ):
            raise ValueError("Invalid object path")
        if (
            r["syntax"] != "PASS"
            or r["filename"] in names
            or namespaces.intersection(r["namespaces"])
        ):
            raise ValueError("Invalid syntax or conflicting selection")
        if any(c["entry_hash"] == "MISMATCH" for c in r.get("manifest_claims", [])):
            raise ValueError("Manifest hash mismatch")
        data = (root / "objects" / r["sha256"] / r["filename"]).read_bytes()
        if sha(data) != r["sha256"]:
            raise ValueError("Staged source integrity failed")
        names.add(r["filename"])
        namespaces.update(r["namespaces"])
        payloads.append((r, data))
    receipt = {
        "schema": SCHEMA,
        "kind": "NON_EXECUTABLE_CANDIDATE_STAGING",
        "archive_sha256": report["archive_sha256"],
        "resources": [
            {k: r[k] for k in ("id", "filename", "sha256")} for r, _ in payloads
        ],
        "load_order": None,
        "dependencies_validated": False,
        "rollback": "Remove this isolated staging directory; production unchanged.",
    }
    if dest.exists():
        if json.loads((dest / "receipt.json").read_text()) != receipt:
            raise ValueError("Existing staging differs")
        for r, _ in payloads:
            if sha((dest / "candidates" / r["filename"]).read_bytes()) != r["sha256"]:
                raise ValueError("Existing staging corrupted")
        return receipt
    dest.mkdir(parents=True, exist_ok=False)
    for r, data in payloads:
        p = dest / "candidates" / r["filename"]
        p.parent.mkdir(exist_ok=True)
        p.write_bytes(data)
    write_json(dest / "receipt.json", receipt)
    return receipt


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="command", required=True)
    a = sub.add_parser("audit")
    a.add_argument("archive", type=Path)
    a.add_argument("--motor", type=Path, required=True)
    a.add_argument("--out", type=Path, required=True)
    s = sub.add_parser("select")
    s.add_argument("inventory", type=Path)
    s.add_argument("--channel", required=True)
    s.add_argument("--topic", required=True)
    s.add_argument(
        "--mode", choices=["production", "exploration"], default="production"
    )
    t = sub.add_parser("stage")
    t.add_argument("inventory", type=Path)
    t.add_argument("--out", type=Path, required=True)
    t.add_argument("--id", action="append", required=True)
    args = p.parse_args()
    if args.command == "audit":
        result = inspect(args.archive, args.motor, args.out)["summary"]
    else:
        report = json.loads(args.inventory.read_text())
        if args.command == "select":
            from autoshorts.shared_visual_assets import available

            result = select(
                report,
                args.channel,
                args.topic,
                args.mode,
                verified=available(Path(report["machine"])),
            )
        else:
            result = stage(report, args.inventory.parent, args.out, args.id)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
