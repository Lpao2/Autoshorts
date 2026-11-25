import os
import threading
import time
import tkinter as tk
from tkinter import ttk

import pytest

from autoshorts.channel_library import ChannelLibrary
from autoshorts.editorial_desktop import EditorialTab
from autoshorts.local_editorial import LocalEditorial

pytestmark = pytest.mark.skipif(
    not os.getenv("DISPLAY"), reason="Run via xvfb-run for actual Tk tests"
)


def test_tk_selection_and_offline_request(tmp_path):
    root = tk.Tk()
    try:
        tabs = ttk.Notebook(root)
        tabs.pack()
        service = LocalEditorial(ChannelLibrary(), tmp_path / "local")
        panel = EditorialTab(tabs, service)
        panel.selected.set("Motor Aberto")
        panel.select()
        panel.prepare()
        root.update()
        assert (
            panel.prompt.get("1.0", "end-1c")
            == service.library.get("motor-aberto").prompt
        )
        assert "motor-aberto" in panel.output.get("1.0", "end")
        panel.selected.set("Biomecânica em Foco")
        panel.select()
        root.update()
        assert (
            panel.prompt.get("1.0", "end-1c")
            == service.library.get("biomecanica-em-foco").prompt
        )
        assert not panel.output.get("1.0", "end-1c")
        assert not panel.history.get_children()
    finally:
        root.destroy()


def test_switching_channel_during_generation_does_not_display_wrong_result(
    tmp_path, monkeypatch
):
    root = tk.Tk()
    started = threading.Event()
    release = threading.Event()
    service = LocalEditorial(ChannelLibrary(), tmp_path / "local")

    def generate(slug, preferences):
        started.set()
        assert release.wait(5)
        p = service.library.get(slug)
        return service.import_proposals(
            slug,
            dict(
                channel_slug=slug,
                youtube_id=p.youtube_id,
                proposals=[dict(topic="Como funciona um pistão?")],
            ),
        )[0]

    monkeypatch.setattr(service, "generate", generate)
    try:
        tabs = ttk.Notebook(root)
        tabs.pack()
        panel = EditorialTab(tabs, service)
        panel.selected.set("Motor Aberto")
        panel.select()
        panel.generate()
        assert started.wait(3)
        panel.selected.set("Biomecânica em Foco")
        panel.select()
        release.set()
        end = time.monotonic() + 5
        while panel.busy and time.monotonic() < end:
            root.update()
            time.sleep(0.02)
        assert not panel.busy
        assert not panel.output.get("1.0", "end-1c")
        assert not panel.history.get_children()
        assert service.history("motor-aberto") and not service.history(
            "biomecanica-em-foco"
        )
    finally:
        release.set()
        root.destroy()


def test_invalid_saved_selection_does_not_silently_choose_another_channel(tmp_path):
    root = tk.Tk()
    service = LocalEditorial(ChannelLibrary(), tmp_path / "local")
    (service.root / "active-channel.json").write_text("[]")
    try:
        tabs = ttk.Notebook(root)
        tabs.pack()
        panel = EditorialTab(tabs, service)
        assert panel.selected.get() == ""
        assert str(panel.generate_button.cget("state")) == "disabled"
        assert (service.root / "active-channel.json").read_text() == "[]"
        panel.selected.set("Motor Aberto")
        panel.select()
        assert service.library.active(service.root).slug == "motor-aberto"
    finally:
        root.destroy()
