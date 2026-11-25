import json
import sqlite3

from autoshorts.monitor_remote import apply_catalog


def test_gui_uses_ids_hides_retired_alerts_and_separates_legacy(tmp_path):
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    db.executescript("""CREATE TABLE publications(id INTEGER,publishing_channel_id TEXT,
      video_path TEXT,video_checksum TEXT,status TEXT,title TEXT);
    CREATE TABLE publication_jobs(id INTEGER,publication_id INTEGER);
    """)
    config = dict(
        themes=[
            dict(
                channels=[
                    dict(channel_id="cut", name="Corte Atual", enabled=True),
                    dict(
                        channel_id="3d",
                        name="Canal 3D",
                        enabled=True,
                        production_profile=dict(recipes=["original-3d"]),
                    ),
                    dict(channel_id="reserve", name="Reserva", enabled=False),
                ]
            )
        ]
    )
    folder = tmp_path / "delivery"
    folder.mkdir()
    (folder / "manifest.json").write_text(
        json.dumps(
            dict(
                pipeline="maquina-preguica-3d",
                channel_id="3d",
                checksums=dict(video="hash"),
            )
        )
    )
    db.executemany(
        "INSERT INTO publications VALUES(?,?,?,?,?,?)",
        [
            (
                1,
                "3d",
                str(tmp_path / "legacy.mp4"),
                "old",
                "APPROVED_FOR_PUBLISH",
                "Old cut",
            ),
            (2, "3d", str(folder / "video.mp4"), "hash", "READY_FOR_REVIEW", "New 3D"),
        ],
    )
    db.execute("INSERT INTO publication_jobs VALUES(1,1)")
    data = dict(
        accounts=[
            dict(channel_id=k, channel="Duplicate Name", needs_attention=k == "reserve")
            for k in ["cut", "3d", "reserve"]
        ],
        jobs=[dict(id=1, channel_id="3d", channel="Duplicate Name", title="Old cut")],
        health=[
            dict(
                channel_id="3d",
                channel="Duplicate Name",
                kind="UNSCHEDULED_PUBLICATION",
                detail="Publication 1: old",
            )
        ],
        videos=[dict(title="Keep public history")],
    )
    apply_catalog(data, db, config)
    assert [r["channel"] for r in data["accounts"]] == ["Corte Atual", "Canal 3D"]
    assert data["jobs"] == [] and data["health"] == []
    assert data["originals"][0]["publications"][0]["id"] == 2
    assert sum(r["kind"] == "Corte legado" for r in data["archived"]) == 1
    assert any(r["kind"] == "Reserva/inativo" for r in data["archived"])
    assert data["videos"] == [dict(title="Keep public history")]
    assert db.execute("SELECT count(*) FROM publications").fetchone()[0] == 2
