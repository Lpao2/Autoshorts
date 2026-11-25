import hashlib
import io
import json
import zipfile

import pytest

from autoshorts.library_archive import inspect, scan_archive, select, stage


def archive(tmp_path, content=b"K.Example = {};", name="mp-example.js"):
    inner = io.BytesIO()
    with zipfile.ZipFile(inner, "w") as z:
        z.writestr("example/canal/pecas/" + name, content)
        z.writestr(
            "example/manifest.json",
            json.dumps({"namespace": "K.Example", "entrypoint": "canal/pecas/" + name}),
        )
    data = inner.getvalue()
    path = tmp_path / "library.zip"
    with zipfile.ZipFile(path, "w") as z:
        z.writestr("01/example.zip", data)
        z.writestr(
            "INDICE.tsv",
            "caminho\torigem\tsha256\n01/example.zip\texample.zip\t"
            + hashlib.sha256(data).hexdigest()
            + "\n",
        )
    return path


def test_readonly_integrity_candidate_and_idempotent_stage(tmp_path):
    machine = tmp_path / "machine"
    pieces = machine / "canal/pecas"
    pieces.mkdir(parents=True)
    existing = pieces / "mp-example.js"
    existing.write_text("K.Example = {old:true};")
    original = existing.read_bytes()
    path = archive(tmp_path)
    root = tmp_path / "audit"
    report = inspect(path, machine, root)
    row = report["resources"][0]
    assert row["comparison"] == "changed"
    assert row["namespace_conflicts"] == ["Example"]
    assert select(report, "example", "example")["resources"] == []
    assert select(report, "example", "example", "exploration")["resources"]
    dest = tmp_path / "stage"
    receipt = stage(report, root, dest, [row["id"]])
    assert stage(report, root, dest, [row["id"]]) == receipt
    assert existing.read_bytes() == original
    (dest / "candidates" / row["filename"]).write_text("corrupt")
    with pytest.raises(ValueError, match="corrupted"):
        stage(report, root, dest, [row["id"]])


def test_unsafe_nested_archive_rejected(tmp_path):
    path = tmp_path / "bad.zip"
    with zipfile.ZipFile(path, "w") as z:
        z.writestr("../outside.js", "bad")
    with pytest.raises(ValueError, match="Unsafe"):
        scan_archive(path)


def test_hash_mismatch_blocks_audit(tmp_path):
    path = archive(tmp_path)
    with zipfile.ZipFile(path) as z:
        entries = {n: z.read(n) for n in z.namelist()}
    entries["01/example.zip"] += b"changed"
    with zipfile.ZipFile(path, "w") as z:
        for n, data in entries.items():
            z.writestr(n, data)
    with pytest.raises(ValueError, match="integrity"):
        inspect(path, tmp_path / "machine", tmp_path / "audit")


def test_no_staging_in_production_or_syntax_failed(tmp_path):
    machine = tmp_path / "machine"
    root = tmp_path / "audit"
    report = inspect(archive(tmp_path, b"const = ;"), machine, root)
    row = report["resources"][0]
    with pytest.raises(ValueError, match="separate"):
        stage(report, root, machine / "new", [row["id"]])
    with pytest.raises(ValueError, match="syntax"):
        stage(report, root, tmp_path / "stage", [row["id"]])


def test_duplicate_name_variants_are_not_overwritten(tmp_path):
    a = io.BytesIO()
    with zipfile.ZipFile(a, "w") as z:
        z.writestr("a/canal/pecas/a.js", "K.A = 1")
        z.writestr("b/canal/pecas/a.js", "K.A = 2")
    path = tmp_path / "variants.zip"
    path.write_bytes(a.getvalue())
    rows, _, _, _ = scan_archive(path)
    assert len(rows) == 2
    assert len({r["sha256"] for r in rows}) == 2


def test_constant_namespace_and_cycles_are_detected():
    from autoshorts.library_archive import dependency_plan, symbols

    assert symbols("const NS='MPDifferential'; K[NS] = {}; K.read();") == [
        "MPDifferential"
    ]
    rows = [
        {"id": "a", "namespaces": ["A"], "referenced_symbols": ["B"]},
        {"id": "b", "namespaces": ["B"], "referenced_symbols": ["A"]},
    ]
    result = dependency_plan(rows, [])
    assert result["tentative_order"] == []
    assert result["cycles_or_dependents"] == ["a", "b"]


def test_selector_keeps_other_channel_environments_out():
    verified = [
        {
            "group": "Canais",
            "channel_slug": "other",
            "package_name": "diferencial",
            "assignment_id": "wrong",
        },
        {
            "group": "Canais",
            "channel_slug": "motor-aberto",
            "package_name": "diferencial",
            "assignment_id": "right",
        },
    ]
    result = select({"resources": []}, "motor-aberto", "diferencial", verified=verified)
    assert [r["assignment_id"] for r in result["existing_runtime_candidates"]] == [
        "right"
    ]
    assert result["executable"] is False


def test_manifest_hash_mismatch_is_evidence_not_approval():
    from autoshorts.library_archive import manifest_claims

    row = {
        "filename": "a.js",
        "sha256": "a" * 64,
        "manifest_evidence": [
            {
                "source": "manifest.json",
                "data": {
                    "entrypoint": "canal/pecas/a.js",
                    "sha256": "b" * 64,
                    "version": "1.0",
                    "status": "approved",
                },
            }
        ],
    }
    assert manifest_claims(row)[0]["entry_hash"] == "MISMATCH"
