"""Local, ID-allowlisted Studio branding using existing provisioning sessions."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import time
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlparse

from autoshorts.remote_worker import atomic

ALLOWED_IDS = frozenset(
    """UCwIclRNC6kcv6_fgi5OKn_Q UC7YrH40Ty-POs_ld6_yPNNA
UCtHbRd3N4O36l8AbQJ3Yc2g UCXEER2imtvon7vcx_ZoglXQ UCbCDnAqnIMTz3KwClxufpEg
UCkARgoUN74loenQfFg-h9DA UCE67-JtfcT9f18-_NKfKVmg UC6CGDaSCgky7hHlLtWdwINA
UClQWWPnEM94GAM0Rqo4W-yQ UCE4sLIf4piaMjIXeDj5eRqg UClfUJMVhOvDcupmf9K4iNUw
UCFCdFDM4AS12Olr0dKn2Htg UCkk5QMiMICKlF6zLdQoul2w UClOOYes179TOuea0IJFMlcA
UCEfdvicqIBbwpS25MAfVMNQ UClRX0-L7gjxHQrq7Lh-1XRQ UCzPnvGtL8FDIVHZBA_kJVvQ
UCHme58OWkPOJFeuiYnk7X9w""".split()
)
FIELDS = {
    "description": (
        'ytcp-channel-editing-profile-tab #description-textbox [contenteditable="true"]'
    ),
    "handle": "ytcp-channel-editing-channel-handle input",
    "name": "ytcp-channel-editing-channel-name input",
}
IMAGES = {"banner": "ytcp-banner-upload", "logo": "ytcp-profile-image-upload"}
PUBLISH = re.compile(r"^(Publicar|Publish|Salvar|Save)$", re.I)
UNAVAILABLE = re.compile(
    r"indispon[ií]vel|n[aã]o est[aá] dispon[ií]vel|n[aã]o pode ser usado|"
    r"j[aá] (?:est[aá] )?em uso|not available|unavailable|already (?:taken|in use)",
    re.I,
)
STATE = Path.home() / ".local/state/autoshorts/studio-branding-v2"


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def handle_candidates(base, limit=20):
    base = base.strip().lstrip("@")
    if not re.fullmatch(r"[A-Za-z0-9._-]{3,30}", base):
        raise ValueError("Identificador planejado inválido")
    yield base
    for n in range(1, limit + 1):
        candidate = f"{base}oficial{n}"
        if len(candidate) <= 30:
            yield candidate


def acceptable_handle(actual, base):
    a, b = actual.lstrip("@").casefold(), base.lstrip("@").casefold()
    return a == b or bool(re.fullmatch(re.escape(b) + r"oficial(?:[1-9][0-9]*)?", a))


def load_targets(root):
    base = root / "branding/maquina-preguica-3d/entrega-manual-19"
    ids = json.loads((base / "proximos-18.json").read_text())
    if len(ids) != 18 or set(ids) != ALLOWED_IDS:
        raise ValueError(
            "Allowlist alterada: esperados exatamente os 18 IDs autorizados"
        )
    canonical = json.loads(
        (
            root
            / "branding/maquina-preguica-3d/preparacao-local"
            / "perfis-editoriais-propostos.json"
        ).read_text()
    )["canais"]
    profiles = {p["youtube_id"]: p for p in canonical}
    if len(profiles) != len(canonical):
        raise ValueError("IDs duplicados nos perfis editoriais")
    manifest = json.loads(
        (
            root
            / "branding/maquina-preguica-3d"
            / "canais-consolidados/branding-consolidado.json"
        ).read_text()
    )
    assets_by_slug = {p["slug"]: p["sha256"] for p in manifest["canais"]}
    found = {}
    for folder in sorted(base.iterdir()):
        if not folder.is_dir() or not (folder / "canal.json").is_file():
            continue
        item = json.loads((folder / "canal.json").read_text())
        cid = item["youtube_id"]
        if cid not in ALLOWED_IDS:
            continue
        if cid in found:
            raise ValueError(f"Pacote duplicado: {cid}")
        p = profiles[cid]
        if item["slug"] != p["slug"]:
            raise ValueError(f"Slug não corresponde ao ID: {cid}")
        name = (folder / "nome.txt").read_text().strip()
        description = (folder / "descricao.txt").read_text().strip()
        handle = (folder / "handle-sugerido.txt").read_text().splitlines()[0].strip()
        if (
            name != p["canal_novo"]
            or name != item["name"]
            or description != p["descricao_proposta"].strip()
            or handle != p["handle_sugerido"]
            or item["conta"] != p["conta_oauth"]
        ):
            raise ValueError(f"Metadados contraditórios: {cid}")
        list(handle_candidates(handle))
        from autoshorts.brand_assets import BrandAssetType, validate_brand_asset

        assets = {}
        for role in IMAGES:
            path = folder / f"{role}.png"
            w, h = validate_brand_asset(path, BrandAssetType(role.upper()))
            if path.stat().st_size > (6 if role == "banner" else 4) * 1024 * 1024:
                raise ValueError(f"Imagem grande demais: {path}")
            if role == "banner" and (w < 2048 or h < 1152):
                raise ValueError(f"Banner pequeno demais: {path}")
            sha256 = digest(path)
            if sha256 != assets_by_slug[p["slug"]][role]:
                raise ValueError(
                    f"SHA256 não corresponde ao branding consolidado: {path}"
                )
            assets[role] = {"path": str(path.resolve()), "sha256": sha256}
        found[cid] = dict(
            id=cid,
            account=item["conta"],
            name=name,
            description=description,
            handle=handle.lstrip("@"),
            assets=assets,
        )
    if set(found) != ALLOWED_IDS:
        raise ValueError("Pacotes ausentes para IDs autorizados")
    return [found[cid] for cid in ids]


def field(page, kind):
    loc = page.locator(FIELDS[kind])  # CSS locators pierce open shadow roots.
    loc.wait_for(state="visible", timeout=20000)
    if loc.count() != 1:
        raise RuntimeError(f"Campo {kind} ambíguo")
    loc.scroll_into_view_if_needed()
    return loc


def value(loc):
    return loc.evaluate("e => ('value' in e ? e.value : e.innerText || '').trim()")


def current_fields(page):
    return {kind: value(field(page, kind)) for kind in FIELDS}


def fill_checked(page, kind, desired):
    loc = field(page, kind)
    if value(loc) == desired:
        return False
    loc.click()
    loc.press("ControlOrMeta+A")
    loc.press("Backspace")
    # Sequential key events are necessary for the Studio custom components.
    loc.press_sequentially(desired, delay=5 if kind == "description" else 25)
    if value(loc) != desired:
        raise RuntimeError(f"{kind}: valor digitado não confere")
    loc.press("Tab")
    page.wait_for_timeout(600)
    if value(field(page, kind)) != desired:
        raise RuntimeError(f"{kind}: Studio reverteu a edição")
    print(f"  {kind}: confirmado no formulário", flush=True)
    return True


def dismiss_welcome(page):
    for _ in range(8):
        dialogs = page.locator("ytcp-warm-welcome-dialog, ytcp-welcome-dialog")
        visible = [
            d
            for d in dialogs.all()
            if any(b.is_visible() for b in d.get_by_role("button").all())
        ]
        if not visible:
            return
        if len(visible) != 1:
            raise RuntimeError("Mais de um modal de boas-vindas ativo")
        buttons = visible[0].get_by_role(
            "button",
            name=re.compile(
                r"^(Entendi|Continuar|Próximo|Avançar|Começar|Vamos lá|Fechar|"
                r"Agora não|Pular|Concluir|Got it|Next|Continue|Get started|"
                r"Close|Not now|Skip|Done|OK)$",
                re.I,
            ),
        )
        matches = [b for b in buttons.all() if b.is_visible() and b.is_enabled()]
        close = [
            b
            for b in matches
            if re.fullmatch(
                r"Entendi|Fechar|Agora não|Pular|Got it|Close|Not now|Skip|OK",
                b.inner_text().strip(),
                re.I,
            )
        ]
        if len(close) == 1:
            matches = close
        if len(matches) != 1:
            raise RuntimeError("Boas-vindas sem uma ação inequívoca")
        matches[0].click()
        page.wait_for_timeout(600)
    raise RuntimeError("Boas-vindas não fechou")


def card_id(card):
    data = card.evaluate("e => e.data || e.__data || {}")
    for token in (
        data.get("serviceEndpoint", {})
        .get("selectActiveIdentityEndpoint", {})
        .get("supportedTokens", [])
    ):
        key = token.get("offlineCacheKeyToken", {}).get("clientCacheKey")
        if key:
            return "UC" + key
    return None


def assert_channel(page, cid):
    if cid not in ALLOWED_IDS:
        raise ValueError("Canal fora da allowlist")
    u = urlparse(page.url)
    if u.hostname != "studio.youtube.com" or not u.path.startswith(f"/channel/{cid}/"):
        raise RuntimeError("ID da URL Studio não confere")
    loc = page.locator("input.ytcpChannelUrlReadonlyInput")
    if (
        loc.count() != 1
        or value(loc).rstrip("/") != f"https://www.youtube.com/channel/{cid}"
    ):
        raise RuntimeError("ID do canal no formulário não confere com a seleção")


def select_channel(adapter, cid):
    if cid not in ALLOWED_IDS:
        raise ValueError("Canal proibido")
    # Keep the authenticated context, but isolate each channel's Studio SPA.
    # Reusing a mounted Studio tab can leave the next channel's form unmounted.
    previous_page = adapter.page
    adapter.page = adapter.context.new_page()
    adapter.page.set_default_timeout(20000)
    previous_page.close(run_before_unload=False)
    adapter._open_channel_management()
    cards = adapter.page.locator("ytd-account-item-renderer")
    matches = [c for c in cards.all() if card_id(c) == cid]
    if len(matches) != 1:
        raise RuntimeError("Canal não localizado univocamente na conta autenticada")
    matches[0].click()
    page = adapter.page
    guard_navigation(page)
    page.wait_for_timeout(1500)
    page.goto(
        f"https://studio.youtube.com/channel/{cid}/editing/profile",
        wait_until="commit",
        timeout=60000,
    )
    wait_profile(page)
    field(page, "description")
    assert_channel(page, cid)
    return page


def wait_profile(page):
    from playwright.sync_api import TimeoutError as PlaywrightTimeoutError

    # On first entry, onboarding may prevent the profile component from mounting.
    # Dismiss it before waiting for the form, also allowing Studio's sttick redirect.
    profile = page.locator("ytcp-channel-editing-profile-tab")
    for attempt in range(3):
        page.wait_for_timeout(1000)
        dismiss_welcome(page)
        try:
            profile.wait_for(state="visible", timeout=15000)
            break
        except PlaywrightTimeoutError:
            if attempt == 2 or "accounts.google.com" in page.url:
                raise
    dismiss_welcome(page)


def guard_navigation(page):
    if getattr(page, "_studio_branding_dialog_guard", False):
        return

    # Explicit reload/navigation discards drafts only after they are journaled.
    # Playwright otherwise dismisses beforeunload, cancelling the navigation.
    def handle_dialog(dialog):
        try:
            if dialog.type == "beforeunload":
                dialog.accept()
            else:
                dialog.dismiss()
        except Exception as exc:
            # A queued event can arrive after its tab has already closed.
            if not re.search(
                r"Not attached|has been closed|No dialog is showing", str(exc), re.I
            ):
                raise

    page.on("dialog", handle_dialog)
    page._studio_branding_dialog_guard = True


def image_source(page, role):
    section = page.locator(IMAGES[role])
    if section.count() != 1:
        raise RuntimeError(f"Seção {role} ambígua")
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        ready = section.locator("img, image").evaluate_all("""es => es.some(e => {
          const s=e.currentSrc || e.getAttribute('src') || e.getAttribute('href');
          return s && !s.startsWith('blob:');
        })""")
        if ready:
            break
        page.wait_for_timeout(300)
    # Sources are evidence, never compare screenshots or button positions.
    return section.locator("img, image").evaluate_all("""async es => {
      const sources = es.map(e => e.currentSrc || e.getAttribute('src') ||
          e.getAttribute('href')).filter(s => s && !s.startsWith('blob:'));
      const hashes = await Promise.all(sources.map(async s => {
        const bytes = new TextEncoder().encode(s);
        const hash = await crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(hash))
            .map(b => b.toString(16).padStart(2, '0')).join('');
      }));
      return [...new Set(hashes)].sort().join('|');
    }""")


def banner_comparison(page, asset):
    """Compare banner pixels, not screenshots, across Studio's rendered previews."""
    import base64

    expected = (
        "data:image/png;base64,"
        + base64.b64encode(Path(asset["path"]).read_bytes()).decode()
    )
    result = page.locator(IMAGES["banner"]).evaluate(
        r"""async (section, expected) => {
      const load = async s => {
        const i = new Image(); i.src=s; await i.decode();return i;
      };
      const ref = await load(expected), width=256, height=144;
      const pixels = image => {
        const c=document.createElement('canvas');c.width=width;c.height=height;
        const x=c.getContext('2d', {willReadFrequently:true});
        x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
        x.fillStyle='white';x.fillRect(0,0,width,height);
        x.drawImage(image,0,0,width,height);
        return x.getImageData(0,0,width,height).data;
      };
      const wanted=pixels(ref), results=[];
      const sources=[...new Set([...section.querySelectorAll('image, img')].map(e=>
        e.currentSrc||e.getAttribute('href')||e.getAttribute('src')).filter(s=>s?.startsWith('data:image/')))];
      for(const source of sources) {try {
        const image=await load(source);
        if(Math.abs(image.width/image.height-ref.width/ref.height)>0.01)continue;
        const actual=pixels(image);let absolute=0,squared=0;
        for(let i=0;i<wanted.length;i++){
          if(i%4===3)continue;
          const d=(wanted[i]-actual[i])/255;absolute+=Math.abs(d);squared+=d*d;
        }
        results.push({mae:absolute/(width*height*3),mse:squared/(width*height*3)});
      }catch{}}
      results.sort((a,b)=>a.mse-b.mse);
      return {candidates:results.length,best:results[0]||null};
    }""",
        expected,
    )
    best = result.get("best")
    # CDN recompression differs slightly from the original PNG. These bounds
    # allow <1.6% RMS color error and <0.8% mean absolute error at 256x144.
    result["matches"] = bool(best and best["mse"] <= 0.00025 and best["mae"] <= 0.008)
    return result


def upload_image(page, asset, role):
    dismiss_welcome(page)
    section = page.locator(IMAGES[role])
    if section.count() != 1:
        raise RuntimeError(f"Seção {role} não identificada")
    chooser = section.locator("input[type=file]")
    if chooser.count() != 1:
        raise RuntimeError(f"Upload {role} ambíguo")
    section.scroll_into_view_if_needed()
    chooser.set_input_files(asset["path"])
    done_names = re.compile(
        r"^(Concluído|Concluir|Pronto|Done|Salvar|Save|Aplicar|Apply|Selecionar|Select)$",
        re.I,
    )
    deadline = time.monotonic() + 35
    while time.monotonic() < deadline:
        done = page.get_by_role("button", name=done_names)
        matches = []
        for b in done.all():
            if (
                b.is_visible()
                and b.is_enabled()
                and b.evaluate(
                    """e => {
                      for(let n=e;n;n=n.parentElement || n.getRootNode()?.host){
                        if(n.getAttribute('role')==='dialog' ||
                            /dialog|crop-modal|image-crop/.test(n.localName))
                          return true;
                      }
                      return false;
                    }"""
                )
            ):
                matches.append(b)
        if len(matches) == 1:
            matches[0].click()
            page.wait_for_timeout(1200)
            print(f"  {role}: arquivo enviado e recorte confirmado", flush=True)
            return
        page.wait_for_timeout(300)
    raise RuntimeError(f"Recorte de {role} não confirmado")


def handle_error(page):
    host = page.locator("ytcp-channel-editing-channel-handle")
    text = host.inner_text()
    invalid = field(page, "handle").get_attribute("aria-invalid") == "true"
    errors = host.locator("[role=alert], .error, [invalid], ytcp-form-error-tip").all()
    messages = [
        e.inner_text() for e in errors if e.is_visible() and e.inner_text().strip()
    ]
    if UNAVAILABLE.search(text):
        return "UNAVAILABLE", text[-1000:]
    if invalid or messages:
        return "REJECTED", "\n".join(messages) or text[-1000:]
    # Explicit rate-limit messages must never trigger candidate cycling.
    if re.search(
        r"(?:14 (?:dias|days)|duas vezes).*(?:aguarde|tente novamente)|"
        r"(?:try again|cannot change|n[aã]o pode alterar|limite atingido)",
        text,
        re.I,
    ):
        return "REJECTED", text[-1000:]
    return None, ""


def choose_handle(page, base):
    original = value(field(page, "handle")).lstrip("@")
    if acceptable_handle(original, base):
        return original, False, None
    for candidate in handle_candidates(base):
        fill_checked(page, "handle", candidate)
        page.wait_for_timeout(1800)
        kind, message = handle_error(page)
        if kind is None:
            return candidate, True, None
        print(f"  handle {candidate}: {kind}", flush=True)
        if kind != "UNAVAILABLE":
            break
    fill_checked(page, "handle", original)
    page.wait_for_timeout(1200)
    if handle_error(page)[0] is not None:
        raise RuntimeError("Identificador anterior não pôde ser restaurado")
    return original, False, message or "Alternativas indisponíveis"


def save_receipt(state, cid, receipt):
    state.mkdir(parents=True, exist_ok=True)
    history = state / cid
    history.mkdir(exist_ok=True)
    atomic(history / f"{time.time_ns()}.json", receipt)
    atomic(state / f"{cid}.json", receipt)


def reusable_image(previous, role, asset, source):
    prior = previous.get("images", {}).get(role, {})
    return (
        prior.get("status") == "CONFIRMED"
        and prior.get("sha256") == asset["sha256"]
        and bool(source)
        and prior.get("source") == source
    )


def complete_for(previous, item):
    """An explicit --pending run can preserve prior, unchanged confirmations."""
    after = previous.get("after", {})
    return (
        previous.get("status") == "COMPLETE"
        and previous.get("id") == item["id"]
        and after.get("name") == item["name"]
        and after.get("description") == item["description"]
        and acceptable_handle(after.get("handle", ""), item["handle"])
        and all(
            previous.get("images", {}).get(r, {}).get("sha256") == a["sha256"]
            for r, a in item["assets"].items()
        )
    )


def reconcile_images(previous, item, sources):
    """Recover an interrupted publish from persisted image evidence, read-only."""
    for role, asset in item["assets"].items():
        if role == "banner":
            continue  # Banner confirmation requires the PNG pixel comparison.
        prior = previous.get("images", {}).get(role, {})
        source = sources[role]
        if (
            prior.get("status") == "UNCERTAIN"
            and prior.get("sha256") == asset["sha256"]
            and source
            and (
                source != prior.get("before_source")
                or source == prior.get("prepared_source")
            )
        ):
            prior.update(status="CONFIRMED", source=source)


def verify_persisted_images(page, item, receipt):
    """Bounded read-side checks; never upload to repair a stale CDN read."""
    for role, asset in item["assets"].items():
        source = image_source(page, role)
        entry = receipt["images"].setdefault(role, {})
        if role == "banner":
            try:
                comparison = banner_comparison(page, asset)
            except Exception:
                comparison = {"matches": False}
            receipt["banner_comparison"] = comparison
            confirmed = comparison["matches"]
            entry["pixel_comparison"] = comparison
        else:
            confirmed = (
                bool(source)
                and entry.get("sha256") == asset["sha256"]
                and (
                    (
                        entry.get("status") == "CONFIRMED"
                        and source == entry.get("source")
                    )
                    or (
                        entry.get("status") == "UNCERTAIN"
                        and entry.get("before_source")
                        and (
                            source != entry["before_source"]
                            or source == entry.get("prepared_source")
                        )
                    )
                )
            )
        entry.update(
            status="CONFIRMED" if confirmed else "UNCERTAIN",
            source=source,
            sha256=asset["sha256"],
        )
    return all(e.get("status") == "CONFIRMED" for e in receipt["images"].values())


def run_channel(adapter, item, *, apply=False, state=STATE):
    cid = item["id"]
    receipt = dict(
        schema_version=2,
        id=cid,
        account=item["account"],
        name=item["name"],
        at=datetime.now(UTC).isoformat(),
        status="STARTED",
        images={},
        fields={},
    )
    prior_path = state / f"{cid}.json"
    previous = json.loads(prior_path.read_text()) if prior_path.exists() else {}
    receipt["images"] = json.loads(json.dumps(previous.get("images", {})))
    save_receipt(state, cid, receipt) if apply else None
    try:
        page = select_channel(adapter, cid)
        before = current_fields(page)
        sources = {r: image_source(page, r) for r in IMAGES}
        reconcile_images(previous, item, sources)
        try:
            comparison = banner_comparison(page, item["assets"]["banner"])
        except Exception:
            comparison = {"matches": False, "reason": "PREVIEW_UNAVAILABLE"}
        receipt["banner_comparison"] = comparison
        if comparison["matches"]:
            sources["banner"] = image_source(page, "banner")
            previous.setdefault("images", {})["banner"] = dict(
                status="CONFIRMED",
                sha256=item["assets"]["banner"]["sha256"],
                source=sources["banner"],
                pixel_comparison=comparison,
            )
        receipt["before"] = before
        receipt["plan"] = {
            "texts": {k: {"current": before[k], "desired": item[k]} for k in FIELDS},
            "images": {
                r: "REUSE_CONFIRMED"
                if reusable_image(previous, r, item["assets"][r], sources[r])
                else "UNKNOWN_LOCAL_HASH_NOT_PROVABLE"
                for r in IMAGES
            },
        }
        if not apply:
            receipt["status"] = "PLAN"
            return receipt
        changed = fill_checked(page, "description", item["description"])
        selected, handle_changed, pending = choose_handle(page, item["handle"])
        changed |= handle_changed
        receipt["selected_handle"] = selected
        receipt["handle_pending"] = pending
        changed |= fill_checked(page, "name", item["name"])
        uploaded = []
        for role in ("banner", "logo"):
            asset = item["assets"][role]
            if (role != "banner" or comparison["matches"]) and reusable_image(
                previous, role, asset, sources[role]
            ):
                receipt["images"][role] = previous["images"][role]
            elif (
                previous.get("images", {}).get(role, {}).get("status") == "UNCERTAIN"
                and previous["images"][role].get("sha256") == asset["sha256"]
                and not (
                    role == "banner"
                    and comparison.get("best")
                    and comparison["best"]["mse"] > 0.0025
                )
            ):
                receipt["images"][role] = previous["images"][role]
                print(
                    f"  {role}: envio anterior incerto; preservado para revisão",
                    flush=True,
                )
            else:
                assert_channel(page, cid)
                upload_image(page, asset, role)
                receipt["images"][role] = dict(
                    sha256=asset["sha256"],
                    status="UNCERTAIN",
                    before_source=sources[role],
                    prepared_source=image_source(page, role),
                )
                receipt["status"] = "DRAFT_PREPARED"
                save_receipt(state, cid, receipt)
                uploaded.append(role)
                changed = True
        # Completing the profile-photo dialog can refresh the channel model,
        # discarding the unsaved banner too. Restore that draft before texts/save.
        if "banner" in uploaded:
            checked = banner_comparison(page, item["assets"]["banner"])
            if not checked["matches"]:
                print(
                    "  Studio restaurou o banner antigo após a logo; "
                    "restaurando o banner desejado",
                    flush=True,
                )
                upload_image(page, item["assets"]["banner"], "banner")
                checked = banner_comparison(page, item["assets"]["banner"])
                receipt["images"]["banner"]["prepared_source"] = image_source(
                    page, "banner"
                )
            receipt["banner_before_publish"] = checked
            if not checked["matches"]:
                raise RuntimeError("Banner divergente antes de publicar")
        expected = {
            "description": item["description"],
            "handle": selected,
            "name": item["name"],
        }
        # The image editor refreshes the backing channel model and can restore
        # the saved handle. Reconcile text drafts once after closing both crops.
        # Preserve the requested initial order; never save a silently reset draft.
        actual = current_fields(page)
        if actual != expected:
            print(
                "  Studio recarregou textos após o recorte; restaurando rascunho",
                flush=True,
            )
            changed |= fill_checked(page, "description", expected["description"])
            if actual["handle"] != selected:
                selected, retry_changed, pending = choose_handle(page, item["handle"])
                changed |= retry_changed
                receipt["selected_handle"] = selected
                receipt["handle_pending"] = pending
                expected["handle"] = selected
            changed |= fill_checked(page, "name", expected["name"])
        receipt["before_publish"] = current_fields(page)
        if receipt["before_publish"] != expected:
            fields = [
                k for k in expected if receipt["before_publish"][k] != expected[k]
            ]
            raise RuntimeError(f"Textos divergentes antes de publicar: {fields}")
        assert_channel(page, cid)
        publish = page.get_by_role("button", name=PUBLISH)
        if publish.count() != 1:
            raise RuntimeError("Publicar não é único")
        responses = []

        def observe(response):
            url = urlparse(response.url)
            if (
                (url.hostname or "").endswith("youtube.com")
                and "/youtubei/v1/" in url.path
                and re.search(r"update|set_|customiz|branding", url.path, re.I)
            ):
                responses.append({"path": url.path, "status": response.status})

        page.on("response", observe)
        if changed:
            if not publish.is_enabled():
                raise RuntimeError("Publicar desabilitado apesar das edições")
            receipt["status"] = "PUBLISH_INTENT"
            # Journal uncertainty before click to prevent duplicate uploads.
            for role in uploaded:
                receipt["images"][role]["status"] = "UNCERTAIN"
            save_receipt(state, cid, receipt)
            publish.click(timeout=15000)
            receipt["status"] = "PUBLISH_CLICKED_UNVERIFIED"
            save_receipt(state, cid, receipt)
            print("  Publicação acionada; aguardando 10 segundos...", flush=True)
            page.wait_for_timeout(10000)
            receipt["publish_responses"] = responses
            receipt["publish_button_disabled"] = not publish.is_enabled()
        page.remove_listener("response", observe)
        persisted = False
        for delay in (1000, 3000, 6000):
            page.reload(wait_until="commit", timeout=45000)
            wait_profile(page)
            page.wait_for_timeout(delay)
            dismiss_welcome(page)
            assert_channel(page, cid)
            actual = current_fields(page)
            receipt["after"] = actual
            images_ok = verify_persisted_images(page, item, receipt)
            if actual == expected and (images_ok or delay == 6000):
                persisted = True
                break
        if not persisted:
            receipt["status"] = "PUBLISH_UNCONFIRMED" if changed else "PENDING"
        else:
            receipt["fields"] = {k: "CONFIRMED" for k in FIELDS}
            images_ok = all(
                receipt["images"].get(r, {}).get("status") == "CONFIRMED"
                for r in IMAGES
            )
            # Image-only updates require independent source evidence after reload.
            receipt["status"] = (
                "COMPLETE" if images_ok and not pending else "PUBLISHED_WITH_PENDING"
            )
        save_receipt(state, cid, receipt)
        return receipt
    except Exception as exc:
        receipt["status_before_error"] = receipt["status"]
        receipt["status"] = (
            "ERROR"
            if receipt["status"] not in ("PUBLISH_INTENT", "PUBLISH_CLICKED_UNVERIFIED")
            else "PUBLISH_UNCONFIRMED"
        )
        receipt["error"] = f"{type(exc).__name__}: {str(exc)[:1500]}"
        debug_page = getattr(adapter, "page", None)
        if debug_page is not None and hasattr(debug_page, "screenshot"):
            try:
                destination = state / cid / f"{time.time_ns()}-error.png"
                destination.parent.mkdir(parents=True, exist_ok=True)
                debug_page.screenshot(path=str(destination), timeout=5000)
                receipt["diagnostic_screenshot"] = str(destination)
            except Exception:
                pass
        if apply:
            save_receipt(state, cid, receipt)
        raise


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--root", type=Path, default=Path(__file__).resolve().parents[2]
    )
    select = parser.add_mutually_exclusive_group(required=True)
    select.add_argument("--all", action="store_true")
    select.add_argument("--one", choices=sorted(ALLOWED_IDS))
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--plan", action="store_true")
    mode.add_argument("--apply", action="store_true")
    parser.add_argument("--state-dir", type=Path, default=STATE)
    parser.add_argument(
        "--pending",
        action="store_true",
        help="Retomar apenas canais sem recibo COMPLETE correspondente",
    )
    args = parser.parse_args(argv)
    items = load_targets(args.root)
    if args.one:
        items = [i for i in items if i["id"] == args.one]
    from autoshorts.automation_store import (
        AutomationStore,
        default_automation_config_path,
    )
    from autoshorts.creative.remote.common import file_lock
    from autoshorts.youtube_playwright import PlaywrightYouTubeAdapter
    from autoshorts.youtube_provisioning import persistent_profile_path

    config = AutomationStore(default_automation_config_path(args.root)).load()
    identities = {i.identity_id: i for i in config.google_identities}
    results = []
    # Serialize runs: persistent Chromium profiles cannot be shared.
    args.state_dir.mkdir(parents=True, exist_ok=True)
    with file_lock(args.state_dir / ".run.lock"):
        if args.pending:
            pending_items = []
            for item in items:
                path = args.state_dir / f"{item['id']}.json"
                prior = json.loads(path.read_text()) if path.exists() else {}
                if complete_for(prior, item):
                    print(
                        f"Preservado por recibo confirmado: {item['name']}", flush=True
                    )
                else:
                    pending_items.append(item)
            items = pending_items
        for account in sorted({i["account"] for i in items}):
            adapter = PlaywrightYouTubeAdapter()
            try:
                adapter.open(
                    identities[account], persistent_profile_path(args.root, account)
                )
                if not adapter.verify_session():
                    raise RuntimeError(
                        f"Sessão expirada em {account}; execute verify-session"
                    )
                actual_ids = {c.channel_id for c in adapter.inspect_channels()}
                batch = [i for i in items if i["account"] == account]
                if not {i["id"] for i in batch} <= actual_ids:
                    raise RuntimeError(
                        f"IDs do pacote não pertencem à sessão {account}"
                    )
                for item in batch:
                    print(
                        f"\n=== {item['name']} ({item['id']}) [{account}] ===",
                        flush=True,
                    )
                    try:
                        result = run_channel(
                            adapter, item, apply=args.apply, state=args.state_dir
                        )
                    except Exception as exc:
                        print(f"  ERRO: {exc}", flush=True)
                        result = {
                            "id": item["id"],
                            "name": item["name"],
                            "status": "ERROR",
                            "error": str(exc)[:1500],
                        }
                        # A failed draft may have a beforeunload prompt. Close
                        # that tab instead of letting it block the whole batch.
                        adapter.page.close(run_before_unload=False)
                        adapter.page = adapter.context.new_page()
                        adapter.page.set_default_timeout(20000)
                    results.append(result)
                    atomic(
                        args.state_dir
                        / ("last-apply.json" if args.apply else "last-plan.json"),
                        {"at": datetime.now(UTC).isoformat(), "channels": results},
                    )
                    print(f"  Resultado: {result['status']}", flush=True)
            finally:
                adapter.close()
        path = args.state_dir / ("last-apply.json" if args.apply else "last-plan.json")
        atomic(path, {"at": datetime.now(UTC).isoformat(), "channels": results})
    print(f"\nRelatório: {path}", flush=True)
    return int(any(r["status"] not in ("COMPLETE", "PLAN") for r in results))
