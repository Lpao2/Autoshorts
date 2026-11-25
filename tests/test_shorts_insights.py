from datetime import UTC, datetime

from autoshorts import shorts_insights as insights


def test_studio_import_keeps_direct_hook_rate_and_converts_minutes():
    raw = (
        "Conteúdo;Visualizações;Continuaram a ver (%);Duração média da visualização;"
        "Percentagem média de visualização;Visualizações ativas\n"
        "r8wbbr0H4oQ;63;40,3%;00:00:14;15,1%;26\n"
        "Total;63;40,3%;00:00:14;15,1%;26\n"
    )
    (item,) = insights.merge_snapshots(
        [], insights.csv_records(raw, "2026-11-24", "since_publication")
    )
    assert item["metrics"] == {
        "stayed_pct": 40.3,
        "average_seconds": 14,
        "average_pct": 15.1,
        "engaged_views": 26,
    }
    curve = "Tempo do vídeo;Retenção do público (%)\n0:00;110%\n0:04;70,5%\n"
    measure = insights.csv_records(
        curve, "2026-11-24", "since_publication", "r8wbbr0H4oQ"
    )
    (updated,) = insights.merge_snapshots([item], measure)
    assert updated["metrics"] == item["metrics"]
    assert updated["retention"]["points"] == [(0.0, 1.1), (4.0, 0.705)]
    assert updated["retention"]["axis"] == "seconds"


def test_drops_keep_presenter_opening_and_machine_explanation_separate():
    phrases = [
        {"plano": "pergunta", "inicio": 0.1, "texto": "Por que a nota fica presa?"},
        {
            "plano": "comeca",
            "inicio": 4.0,
            "texto": "Olhe bem o que acontece.",
            "palavras": [{"texto": "acontece", "inicio": 5.0}],
        },
        {"plano": "peca", "inicio": 9.0, "texto": "O rolete empurra o papel."},
    ]
    shots = {
        "pergunta": {"camera": "ator"},
        "comeca": {"camera": "ator"},
        "peca": {"camera": "detalhe", "target": "rolete"},
    }
    points = [(0.04, 1.1), (0.06, 0.64), (0.09, 0.59), (0.15, 0.57), (0.18, 0.37)]
    first, second = insights.drops(points, 100, phrases, shots)
    assert first["phase"] == "Gancho" and first["speech"] == "acontece"
    assert second["phase"] == "Demonstração" and second["target"] == "rolete"


def test_comparison_requires_same_channel_duration_and_age_but_uses_older_snapshot():
    ids = [f"vid_{i:07d}" for i in range(6)]
    catalog = [
        {
            "video_id": vid,
            "youtube_channel_id": channel,
            "duration": length,
            "published_at": "2026-11-20T10:00:00Z",
        }
        for vid, channel, length in zip(
            ids, ("a", "a", "a", "b", "a", "a"), (100, 93, 107, 100, 70, 100)
        )
    ]
    snapshots = [
        dict(
            video_id=vid,
            period="since_publication",
            through=day,
            metrics={"stayed_pct": stayed},
        )
        for vid, day, stayed in zip(
            ids, ["2026-11-23"] * 5 + ["2026-11-24"], (31, 40, 50, 99, 99, 99)
        )
    ]
    snapshots.append(
        snapshots[1] | {"through": "2026-11-24", "metrics": {"stayed_pct": 99}}
    )
    result = insights.build_report(
        catalog, snapshots, now=datetime(2026, 11, 24, 10, tzinfo=UTC)
    )
    assert result["videos"][0]["comparison"] == {
        "stayed_pct": {"median": 45, "videos": 2}
    }
