#!/usr/bin/env python3
"""Open an owned Privacy profile or check an exported session without posting."""

import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import Error, TimeoutError, sync_playwright

from autoshorts.creative.identities import INITIAL
from autoshorts.creative.profiles import canonical_slug
from autoshorts.execution import is_server
from autoshorts.privacy_runtime import (
    profile_lock,
    restore_session,
    save_session,
    session_paths,
)

CONFIG = Path.home() / ".config/autoshorts"


def composer_status(page, selectors):
    url = selectors["url_composer"]
    response = page.goto(url, wait_until="domcontentloaded", timeout=30_000)
    if response is not None and response.status == 401:
        return "HTTP_401_LOGIN_NECESSARIO"
    if response is not None and response.status == 403:
        if response.header_value("cf-mitigated") == "challenge":
            return "HTTP_403_DESAFIO_DO_SITE"
        return "HTTP_403_ACESSO_RECUSADO"
    try:
        page.locator(selectors["sel_legenda"]).first.wait_for(state="visible", timeout=12_000)
    except TimeoutError:
        pass
    path = urlsplit(page.url).path
    if (
        path.startswith(("/auth", "/login"))
        or page.locator(selectors["sel_login"]).first.is_visible()
    ):
        return "LOGIN_NECESSARIO"
    if (
        urlsplit(page.url).netloc == urlsplit(url).netloc
        and page.locator(selectors["sel_legenda"]).first.is_visible()
        and page.locator(selectors["sel_arquivo"]).first.count()
    ):
        return "AUTENTICADA"
    return "SEM_CONFIRMACAO"


def read_only(route):
    if route.request.method in ("GET", "HEAD", "OPTIONS"):
        route.continue_()
    else:
        route.abort()


def verify(chromium, snapshot, selectors):
    if not snapshot.is_file():
        return "SESSAO_AUSENTE"
    with chromium.launch(headless=True) as browser:
        context = browser.new_context(storage_state=str(snapshot), service_workers="block")
        context.route("**/*", read_only)
        return composer_status(context.new_page(), selectors)


def open_profile(chromium, profile, snapshot, selectors, *, headless, url):
    with chromium.launch_persistent_context(
        user_data_dir=str(profile), headless=headless,
        viewport={"width": 1400, "height": 900},
    ) as context:
        restore_session(context, snapshot)
        page = context.pages[0] if context.pages else context.new_page()
        if url or not headless:
            page.goto(url or selectors["url_composer"], wait_until="domcontentloaded")
        if not headless:
            input("Faça login manualmente e pressione Enter para verificar e salvar. ")
        status = composer_status(page, selectors)
        if status == "AUTENTICADA":
            save_session(context, snapshot)
        return status


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", nargs="?")
    parser.add_argument("--modelo", type=canonical_slug, default=INITIAL[0])
    parser.add_argument("--headless", action="store_true")
    parser.add_argument("--verificar", action="store_true")
    args = parser.parse_args()
    if args.verificar and args.url:
        parser.error("--verificar usa o compositor configurado.")
    try:
        profile, snapshot = session_paths(args.modelo, CONFIG)
        selectors = json.loads((CONFIG / "privacy-seletores.json").read_text())
        with profile_lock(), sync_playwright() as pw:
            if args.verificar:
                status = verify(pw.chromium, snapshot, selectors)
            else:
                status = open_profile(
                    pw.chromium, profile, snapshot, selectors,
                    headless=args.headless or is_server(), url=args.url,
                )
    except BlockingIOError:
        print(f"{args.modelo}: PERFIL_EM_USO")
        return 4
    except (OSError, ValueError, KeyError, EOFError, Error) as exc:
        print(f"{args.modelo}: FALHA_DE_VERIFICACAO ({type(exc).__name__})")
        return 3
    print(f"{args.modelo}: {status}")
    return 0 if status == "AUTENTICADA" else 3


if __name__ == "__main__":
    raise SystemExit(main())
