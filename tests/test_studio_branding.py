from pathlib import Path
from types import SimpleNamespace

import pytest

from autoshorts import studio_branding as s

ROOT = Path(__file__).resolve().parents[1]
CID = "UCtHbRd3N4O36l8AbQJ3Yc2g"


def test_package_is_mapped_by_id_not_order():
    targets = s.load_targets(ROOT)
    assert len(targets) == 18
    assert {i["id"] for i in targets} == s.ALLOWED_IDS
    item = next(i for i in targets if i["id"] == CID)
    assert item["name"] == "Motor Aberto"
    assert item["account"] == "google-a"
    assert all(len(a["sha256"]) == 64 for a in item["assets"].values())
    assert "UCnPVVz0pFpN0qSJc7mSrr5Q" not in s.ALLOWED_IDS


def test_candidates_and_existing_alternatives():
    assert list(s.handle_candidates("@motoraberto", 2)) == [
        "motoraberto",
        "motorabertooficial1",
        "motorabertooficial2",
    ]
    assert s.acceptable_handle("@MotorAbertoOficial2", "motoraberto")
    assert not s.acceptable_handle("motorabertox", "motoraberto")
    assert not s.acceptable_handle("motorabertooficial0", "motoraberto")
    with pytest.raises(ValueError):
        list(s.handle_candidates("@bad/name"))


@pytest.fixture
def browser_page():
    from playwright.sync_api import sync_playwright

    from autoshorts.browser_runtime import persistent_context_browser_options

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True, **persistent_context_browser_options()
        )
        page = browser.new_page()
        yield page
        browser.close()


def form(page):
    # Description is deliberately not a textarea; components also exercise shadow DOM.
    page.set_content("""<ytcp-channel-editing-profile-tab>
    <ytcp-channel-editing-channel-name><input value="Old">
    </ytcp-channel-editing-channel-name>
    <ytcp-channel-editing-channel-handle><input value="oldhandle">
    </ytcp-channel-editing-channel-handle>
    <div id="description-textbox"></div>
    <textarea id="unrelated">untouched</textarea>
    <ytcp-banner-upload><input type=file><button>Alterar</button></ytcp-banner-upload>
    <ytcp-profile-image-upload><input type=file><button>Alterar</button>
    </ytcp-profile-image-upload>
    </ytcp-channel-editing-profile-tab>""")
    page.locator("#description-textbox").evaluate(
        "e => e.attachShadow({mode:'open'}).innerHTML="
        "'<div contenteditable=\"true\">old description</div>'"
    )


def test_real_component_selectors_and_checked_typing(browser_page):
    page = browser_page
    form(page)
    assert s.fill_checked(page, "description", "Descrição em português.")
    assert s.fill_checked(page, "name", "Motor Aberto")
    assert s.current_fields(page) == {
        "description": "Descrição em português.",
        "name": "Motor Aberto",
        "handle": "oldhandle",
    }
    assert page.locator("#unrelated").input_value() == "untouched"
    assert not s.fill_checked(page, "name", "Motor Aberto")


def test_scope_is_checked_before_navigation():
    with pytest.raises(ValueError):
        s.select_channel(None, "UCnPVVz0pFpN0qSJc7mSrr5Q")


def test_handle_fallback_only_on_unavailability(monkeypatch):
    current = ["old"]
    writes = []
    monkeypatch.setattr(s, "field", lambda *a: current)
    monkeypatch.setattr(s, "value", lambda a: a[0])

    def fill(page, kind, desired):
        current[0] = desired
        writes.append(desired)
        return True

    monkeypatch.setattr(s, "fill_checked", fill)
    monkeypatch.setattr(
        s,
        "handle_error",
        lambda page: (
            ("UNAVAILABLE", "taken") if current[0] == "motoraberto" else (None, "")
        ),
    )
    chosen, changed, pending = s.choose_handle(
        SimpleNamespace(wait_for_timeout=lambda n: None), "motoraberto"
    )
    assert chosen == "motorabertooficial1" and changed and not pending
    assert writes == ["motoraberto", "motorabertooficial1"]


def test_handle_rate_limit_restores_existing(monkeypatch):
    current = ["old"]
    writes = []
    monkeypatch.setattr(s, "field", lambda *a: current)
    monkeypatch.setattr(s, "value", lambda a: a[0])

    def fill(page, kind, desired):
        current[0] = desired
        writes.append(desired)
        return True

    monkeypatch.setattr(s, "fill_checked", fill)
    monkeypatch.setattr(
        s,
        "handle_error",
        lambda page: ("REJECTED", "rate limit") if current[0] != "old" else (None, ""),
    )
    chosen, changed, pending = s.choose_handle(
        SimpleNamespace(wait_for_timeout=lambda n: None), "motoraberto"
    )
    assert (chosen, changed, pending) == ("old", False, "rate limit")
    assert writes == ["motoraberto", "old"]


def test_welcome_only_known_modal(browser_page):
    page = browser_page
    page.set_content(
        '<div role=dialog><button onclick="this.remove()">Continuar</button></div>'
    )
    s.dismiss_welcome(page)
    assert page.get_by_role("button").count() == 1  # unrelated dialogs are untouched
    page.set_content(
        "<ytcp-warm-welcome-dialog><button "
        'onclick="this.parentElement.remove()">Entendi</button>'
        "</ytcp-warm-welcome-dialog>"
    )
    s.dismiss_welcome(page)
    assert page.locator("ytcp-warm-welcome-dialog").count() == 0


def test_uncertain_receipt_reconciles_from_persisted_source():
    old = {
        "images": {
            "logo": {"status": "UNCERTAIN", "sha256": "abc", "before_source": "old"}
        }
    }
    item = {"assets": {"logo": {"sha256": "abc"}}}
    s.reconcile_images(old, item, {"logo": "new"})
    assert s.reusable_image(old, "logo", item["assets"]["logo"], "new")
    assert not s.reusable_image(old, "logo", {"sha256": "other"}, "new")


@pytest.fixture
def mocked_run(monkeypatch, tmp_path):
    events = []
    values = {"description": "old", "handle": "old", "name": "old"}
    sources = {"banner": "old-banner", "logo": "old-logo"}

    class Publish:
        def count(self):
            return 1

        def is_enabled(self):
            return "click" not in events

        def click(self, **kw):
            events.append("click")

    class Page:
        def get_by_role(self, *a, **kw):
            return Publish()

        def on(self, *a):
            pass

        def remove_listener(self, *a):
            pass

        def wait_for_timeout(self, n):
            events.append(n)

        def reload(self, **kw):
            events.append("reload")

    page = Page()
    monkeypatch.setattr(s, "select_channel", lambda *a: page)
    monkeypatch.setattr(s, "current_fields", lambda p: dict(values))
    monkeypatch.setattr(s, "image_source", lambda p, r: sources[r])
    monkeypatch.setattr(
        s,
        "banner_comparison",
        lambda p, a: {"matches": sources["banner"].startswith("new-")},
    )
    monkeypatch.setattr(s, "assert_channel", lambda *a: events.append("assert-id"))
    monkeypatch.setattr(s, "dismiss_welcome", lambda *a: None)
    monkeypatch.setattr(s, "wait_profile", lambda *a: None)

    def fill(p, k, v):
        changed = values[k] != v
        values[k] = v
        events.append(k)
        return changed

    def choose(p, base):
        values["handle"] = base
        events.append("handle")
        return base, True, None

    def upload(p, asset, role):
        events.append(role)
        sources[role] = "new-" + role

    monkeypatch.setattr(s, "fill_checked", fill)
    monkeypatch.setattr(s, "choose_handle", choose)
    monkeypatch.setattr(s, "upload_image", upload)
    item = dict(
        id=CID,
        account="google-a",
        name="Motor Aberto",
        description="Expected",
        handle="motoraberto",
        assets={r: {"sha256": r, "path": r} for r in s.IMAGES},
    )
    return SimpleNamespace(page=page), item, events, values, tmp_path


def test_full_order_publish_delay_and_resume(mocked_run, monkeypatch):
    adapter, item, events, values, state = mocked_run
    receipt = s.run_channel(adapter, item, apply=True, state=state)
    assert receipt["status"] == "COMPLETE"
    order = [
        e
        for e in events
        if e in ["description", "handle", "name", "banner", "logo", "click"]
    ]
    assert order == ["description", "handle", "name", "banner", "logo", "click"]
    assert events.index("click") < events.index(10000) < events.index("reload")
    assert len(list((state / CID).glob("*.json"))) >= 3
    events.clear()
    monkeypatch.setattr(s, "choose_handle", lambda p, base: (base, False, None))
    again = s.run_channel(adapter, item, apply=True, state=state)
    assert again["status"] == "COMPLETE"
    assert "click" not in events and "banner" not in events and "logo" not in events


def test_plan_does_not_edit_or_publish(mocked_run):
    adapter, item, events, values, state = mocked_run
    assert s.run_channel(adapter, item, apply=False, state=state)["status"] == "PLAN"
    assert events == [] and not list(state.iterdir())


def test_error_never_publishes_and_is_journaled(mocked_run, monkeypatch):
    adapter, item, events, values, state = mocked_run

    def fail(*a):
        raise RuntimeError("crop failed")

    monkeypatch.setattr(s, "upload_image", fail)
    with pytest.raises(RuntimeError):
        s.run_channel(adapter, item, apply=True, state=state)
    import json

    receipt = json.loads((state / f"{CID}.json").read_text())
    assert receipt["status"] == "ERROR" and "click" not in events


def test_clicked_is_not_success_if_reload_diverges(mocked_run, monkeypatch):
    adapter, item, events, values, state = mocked_run
    original = adapter.page.reload

    def stale(**kw):
        original(**kw)
        values["description"] = "wrong persisted description"

    monkeypatch.setattr(adapter.page, "reload", stale)
    result = s.run_channel(adapter, item, apply=True, state=state)
    assert result["status"] == "PUBLISH_UNCONFIRMED"
    assert not result["fields"]


def test_crop_resetting_text_drafts_is_repaired_before_publish(mocked_run, monkeypatch):
    adapter, item, events, values, state = mocked_run
    upload = s.upload_image

    def reset(page, asset, role):
        upload(page, asset, role)
        values["handle"] = "old"
        values["name"] = "Old name"

    monkeypatch.setattr(s, "upload_image", reset)
    result = s.run_channel(adapter, item, apply=True, state=state)
    assert result["status"] == "COMPLETE"
    assert events.index("logo") < len(events) - 1
    assert result["before_publish"]["handle"] == "motoraberto"
    assert result["before_publish"]["name"] == "Motor Aberto"


def test_uncertain_same_source_is_not_assumed_confirmed():
    old = {
        "images": {
            "banner": {"status": "UNCERTAIN", "sha256": "abc", "before_source": "old"}
        }
    }
    s.reconcile_images(
        old, {"assets": {"banner": {"sha256": "abc"}}}, {"banner": "old"}
    )
    assert old["images"]["banner"]["status"] == "UNCERTAIN"


def test_native_beforeunload_does_not_cancel_explicit_reload():
    handlers = {}
    page = SimpleNamespace(
        on=lambda event, handler: handlers.setdefault(event, handler)
    )
    s.guard_navigation(page)
    events = []
    dialog = SimpleNamespace(
        type="beforeunload",
        accept=lambda: events.append("accept"),
        dismiss=lambda: events.append("dismiss"),
    )
    handlers["dialog"](dialog)
    assert events == ["accept"]
    dialog.type = "alert"
    handlers["dialog"](dialog)
    assert events == ["accept", "dismiss"]
    assert page._studio_branding_dialog_guard


def test_banner_pixels_match_asset_and_reject_other_channel(browser_page):
    import base64

    base = ROOT / "branding/maquina-preguica-3d/entrega-manual-19"
    assets = sorted(base.glob("*/banner.png"))
    ref = assets[1]
    encoded = base64.b64encode(ref.read_bytes()).decode()
    browser_page.set_content(
        '<ytcp-banner-upload><img src="data:image/png;base64,'
        + encoded
        + '"></ytcp-banner-upload>'
    )
    match = s.banner_comparison(browser_page, {"path": str(ref)})
    assert match["matches"] and match["best"]["mse"] == 0
    for other in assets:
        if other != ref:
            different = s.banner_comparison(browser_page, {"path": str(other)})
            assert not different["matches"], other.parent.name


def test_pending_selection_preserves_only_matching_complete_receipt(mocked_run):
    adapter, item, events, values, state = mocked_run
    receipt = s.run_channel(adapter, item, apply=True, state=state)
    assert s.complete_for(receipt, item)
    item["assets"]["banner"]["sha256"] = "changed"
    assert not s.complete_for(receipt, item)


def test_welcome_display_contents_and_skip_button(browser_page):
    browser_page.set_content("""<ytcp-warm-welcome-dialog style="display:contents">
    <button onclick="this.parentElement.remove()">Pular</button>
    <button>Continuar</button></ytcp-warm-welcome-dialog>""")
    s.dismiss_welcome(browser_page)
    assert browser_page.locator("ytcp-warm-welcome-dialog").count() == 0


def test_package_rejects_asset_different_from_approved_manifest(monkeypatch):
    monkeypatch.setattr(s, "digest", lambda path: "not-the-approved-asset")
    with pytest.raises(ValueError, match="SHA256"):
        s.load_targets(ROOT)


def test_logo_refresh_discarding_banner_is_repaired_before_publish(
    mocked_run, monkeypatch
):
    adapter, item, events, values, state = mocked_run

    def comparison(page, asset):
        count = events.count("banner")
        return {"matches": count >= (2 if "logo" in events else 1)}

    monkeypatch.setattr(s, "banner_comparison", comparison)
    result = s.run_channel(adapter, item, apply=True, state=state)
    assert events.count("banner") == 2
    assert result["status"] == "COMPLETE"
    assert events.index("logo") < len(events) - 1
    assert result["banner_before_publish"]["matches"]


def test_late_dialog_event_on_closed_tab_is_ignored():
    handlers = {}
    page = SimpleNamespace(on=lambda e, h: handlers.setdefault(e, h))
    s.guard_navigation(page)

    def gone():
        raise RuntimeError("Not attached to an active page")

    handlers["dialog"](SimpleNamespace(type="beforeunload", accept=gone))


def test_late_banner_read_retries_without_second_upload(mocked_run, monkeypatch):
    adapter, item, events, values, state = mocked_run

    def comparison(page, asset):
        ready = events.count("banner") > 0
        if events.count("reload") == 1:
            ready = False
        return {"matches": ready}

    monkeypatch.setattr(s, "banner_comparison", comparison)
    result = s.run_channel(adapter, item, apply=True, state=state)
    assert result["status"] == "COMPLETE"
    assert events.count("reload") == 2
    assert events.count("banner") == 1


def test_partial_crop_checkpoint_is_preserved_if_next_crop_fails(
    mocked_run, monkeypatch
):
    adapter, item, events, values, state = mocked_run
    upload = s.upload_image

    def fail_logo(page, asset, role):
        if role == "logo":
            raise RuntimeError("logo crop failed")
        upload(page, asset, role)

    monkeypatch.setattr(s, "upload_image", fail_logo)
    with pytest.raises(RuntimeError):
        s.run_channel(adapter, item, apply=True, state=state)
    import json

    receipt = json.loads((state / f"{CID}.json").read_text())
    assert receipt["images"]["banner"]["status"] == "UNCERTAIN"
    assert receipt["images"]["banner"]["sha256"] == item["assets"]["banner"]["sha256"]
    assert "click" not in events


@pytest.mark.parametrize(
    "label",
    [
        "Adicionar ou gerir os seus canais",
        "Adicionar ou gerenciar canais",
        "Add or manage your channels",
    ],
)
def test_channel_management_label_matches_current_portuguese_ui(label):
    from autoshorts.youtube_playwright import ADD_OR_MANAGE

    assert ADD_OR_MANAGE.fullmatch(label)
