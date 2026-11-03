#!/usr/bin/env python3
"""Open the owned profile; headless on the server, manual login stays on the PC."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from autoshorts.execution import is_server
from autoshorts.privacy_runtime import profile_lock


def main():
    p=argparse.ArgumentParser()
    p.add_argument('url',nargs='?',default='https://privacy.com.br/publisher')
    p.add_argument('--headless',action='store_true')
    a=p.parse_args();headless=a.headless or is_server()
    config=Path.home()/'.config/autoshorts';session=config/'sessao-privacy.json'
    with profile_lock(),sync_playwright() as pw:
        ctx=pw.chromium.launch_persistent_context(user_data_dir=str(config/'perfil-01-morena-olho-azul'),
               headless=headless,viewport={'width':1400,'height':900})
        if session.exists():
            saved=json.loads(session.read_text())
            if saved.get('cookies'):ctx.add_cookies(saved['cookies'])
        page=ctx.pages[0] if ctx.pages else ctx.new_page()
        page.goto(a.url,wait_until='domcontentloaded',timeout=60000)
        if headless and ('/auth' in page.url or '/login' in page.url):
            print('AUTH_REQUIRED: refaça login no PC e transfira a sessão.');ctx.close();return 4
        if not headless:input('Faça login manualmente e pressione Enter para salvar. ')
        ctx.storage_state(path=str(session));session.chmod(0o600);ctx.close()
    print('Sessão persistida; nenhum cookie foi exibido.');return 0


if __name__=='__main__':raise SystemExit(main())
