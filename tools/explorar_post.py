"""Abre o perfil logado, vai até a página pedida e lista os campos da tela."""
import argparse
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

PERFIL = Path.home() / ".config/autoshorts/perfil-privacy"
SAIDA = Path.home() / "Desktop" / "post.png"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("url")
    parser.add_argument("--esperar", type=float, default=6.0)
    args = parser.parse_args()
    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            user_data_dir=str(PERFIL),
            headless=False,
            viewport={"width": 1400, "height": 900},
            args=["--disable-blink-features=AutomationControlled"],
        )
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.goto(args.url, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(int(args.esperar * 1000))
        page.screenshot(path=str(SAIDA), full_page=True)
        print("titulo:", page.title())
        print("url:", page.url)
        print("print:", SAIDA)
        for el in page.query_selector_all(
            "input,textarea,button,[contenteditable=true],select"
        ):
            try:
                print(
                    el.evaluate(
                        "e => [e.tagName, e.type || '', e.name || '', e.id || '',"
                        " e.placeholder || '', (e.innerText || '').slice(0, 40)]"
                        ".join('|')"
                    )
                )
            except Exception:
                pass
        input("enter para fechar ")
        ctx.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
