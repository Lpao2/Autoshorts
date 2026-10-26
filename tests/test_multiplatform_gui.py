import threading
import time

import pytest
from test_multiplatform import configuration

from autoshorts.automation_store import AutomationStore
from autoshorts.multiplatform.gui import ChannelManagement
from autoshorts.multiplatform.schema import migrate
from autoshorts.state_store import StateStore


@pytest.fixture
def panel(tmp_path):
    tk = pytest.importorskip("tkinter")
    try:
        root = tk.Tk()
    except tk.TclError:
        pytest.skip("Tk display required")
    config = configuration()
    path = tmp_path / "config.json"
    AutomationStore(path).save(config)
    with StateStore(tmp_path / "state.db") as state:
        migrate(state, config, confirm=True)
    errors = []
    root.report_callback_exception = lambda *args: errors.append(args)
    view = ChannelManagement(root, tmp_path / "state.db", path)
    view.pack(fill="both", expand=True)
    yield view, root
    view.destroy()
    root.destroy()
    assert not errors


def test_manager_displays_60_brands_four_groups_and_disabled_rollout(panel):
    view, root = panel
    assert len(view.brands.get_children()) == 60
    assert len(view.groups.get_children()) == 4
    assert len(view.rollouts.get_children()) == 4
    assert "60 marcas" in view.summary.get()


def test_email_panel_preview_and_sync_share_nonblocking_worker(panel, monkeypatch):
    from test_cloudflare_email import ACCOUNT, ZONE, FakeAPI

    from autoshorts.multiplatform.cloudflare_email import EmailRouting
    from autoshorts.multiplatform.repository import Repository

    view, root = panel
    email_panel = view.email_panel
    assert len(email_panel.table.get_children()) == 60
    assert "E-mails / Cloudflare" in [
        view.account_book.tab(t, "text") for t in view.account_book.tabs()
    ]
    with StateStore(view.db_path) as state:
        EmailRouting(Repository(state)).configure(ZONE, ACCOUNT)
    api = FakeAPI()
    release = threading.Event()
    original = api.list_rules

    def delayed_rules():
        release.wait(2)
        return original()

    api.list_rules = delayed_rules
    monkeypatch.setattr(
        "autoshorts.multiplatform.cloudflare_email.CloudflareClient", lambda *args: api
    )
    ticks = []
    email_panel.work(lambda service: service.sync())
    root.after(20, lambda: ticks.append(1))
    root.after(80, release.set)
    deadline = time.monotonic() + 3
    while view.busy and time.monotonic() < deadline:
        root.update()
        time.sleep(0.01)
    assert ticks and not view.busy and not api.posts
    assert len(email_panel.records) == 60
    assert all(row["email"] for row in email_panel.records.values())


def test_email_creation_requires_gui_confirmation(panel, monkeypatch):
    view, root = panel
    email_panel = view.email_panel
    row = next(iter(email_panel.records.values()))
    email_panel.table.selection_set(row["brand_id"])
    row.update(
        email="test@autotech.gripe", destination="group@example.test", state="PREPARED"
    )
    monkeypatch.setattr(
        "autoshorts.multiplatform.cloudflare_email_gui.messagebox.askyesno",
        lambda *a, **k: False,
    )
    calls = []
    monkeypatch.setattr(email_panel, "work", lambda operation: calls.append(operation))
    email_panel.create()
    assert not calls
    monkeypatch.setattr(
        "autoshorts.multiplatform.cloudflare_email_gui.messagebox.askyesno",
        lambda *a, **k: True,
    )
    email_panel.create()
    assert len(calls) == 1


def test_gui_worker_does_not_block_mainloop_and_sanitizes_errors(panel):
    view, root = panel
    done = threading.Event()
    ticks = []

    def operation(*args):
        done.wait(2)
        raise RuntimeError("access_token=TOP_SECRET")

    view.run_worker(operation)
    root.after(20, lambda: ticks.append(1))
    root.after(80, done.set)
    deadline = time.monotonic() + 3
    while view.busy and time.monotonic() < deadline:
        root.update()
        time.sleep(0.01)
    assert ticks and not view.busy
    assert "TOP_SECRET" not in view.log.get("1.0", "end")


def test_onboarding_opens_only_official_url_and_keeps_authorization_pending(
    panel, monkeypatch
):
    view, root = panel
    urls = []
    monkeypatch.setattr("autoshorts.multiplatform.gui.webbrowser.open", urls.append)
    brand_id = view.brands.get_children()[0]
    view.onboard(brand_id, "instagram")
    assert urls == ["https://www.instagram.com/accounts/emailsignup/"]
    with StateStore(view.db_path) as state:
        assert (
            state.connection.execute("select stage from mp_onboarding").fetchone()[0]
            == "NEEDS_ACTION"
        )
    for widget in root.winfo_children():
        if widget.winfo_class() == "Toplevel":
            widget.destroy()


def test_filters_by_name_and_group(panel):
    view, root = panel
    view.search.set("Brand 0 ")
    view.refresh()
    assert len(view.brands.get_children()) == 3
    view.search.set("")
    view.group.set("Google 1")
    view.refresh()
    assert len(view.brands.get_children()) == 15
