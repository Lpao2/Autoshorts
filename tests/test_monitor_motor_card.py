import os
import time
import tkinter as tk

import pytest

from autoshorts.monitor import Monitor

pytestmark = pytest.mark.skipif(not os.getenv("DISPLAY"), reason="Run via xvfb-run")


def test_motor_card_updates_even_when_remote_metrics_are_offline(monkeypatch, tmp_path):
    def offline():
        raise RuntimeError("Servidor indisponível")

    video = tmp_path / "video.mp4"
    video.write_bytes(b"verified fixture")
    data = dict(
        status="running",
        timer_enabled=True,
        updated_at="2026-11-09T18:00:00Z",
        current=dict(
            channel="Prato Limpo",
            topic="Troca térmica",
            stage="Validando a fala",
            started_at=None,
        ),
        last_attempt=dict(channel="Colheita 3D", outcome="Falhou"),
        last_failure=dict(channel="Colheita 3D", reason="Máquina afundada 7 cm."),
        recent=[
            dict(
                channel="Fábrica Aberta",
                title="Fuso CNC",
                duration=77,
                state="Agendado",
                video=str(video),
            )
        ],
        progress=dict(current=3, completed=[0, 1, 2], failed=False),
    )
    monkeypatch.setattr("autoshorts.monitor.fetch_snapshot", offline)
    monkeypatch.setattr("autoshorts.motor_status.snapshot", lambda: data)
    root = tk.Tk()
    try:
        app = Monitor(root, initial_tab="3d")
        deadline = time.monotonic() + 3
        while (
            "Prato Limpo" not in app.motor_lines["current"].get()
            and time.monotonic() < deadline
        ):
            root.update()
            time.sleep(0.02)
        assert "Prato Limpo" in app.motor_lines["current"].get()
        assert "afundada" in app.motor_lines["failure"].get()
        assert len(app.motor_recent.get_children()) == 1
        assert app.motor_progress.value["current"] == 3
        assert (
            "4 de 8: Narração"
            in [
                app.motor_progress.itemcget(i, "text")
                for i in app.motor_progress.find_all()
                if app.motor_progress.type(i) == "text"
            ][-1]
        )
        notebook = app.tabs
        assert notebook.select() == str(app.originals.tab_frame)
        assert "Produção 3D" == notebook.tab(notebook.select(), "text")
        app.display_motor(data)
        assert len(app.motor_recent.get_children()) == 1
        app.display_motor(dict(data, status="paused"))
        assert "pausado" in app.motor_title.get()
        assert "sem execução ativa" in app.motor_lines["current"].get()
    finally:
        root.destroy()
