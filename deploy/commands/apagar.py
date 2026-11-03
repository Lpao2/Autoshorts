#!/usr/bin/env python3
"""apagar SLUG — remove a postagem no Privacy (vai para a lixeira, 30 dias).

Sem --legenda e sem --indice, apaga a postagem mais recente do perfil.
"""
import argparse
import fcntl
import json
import os
import re
import socket
import sys
import tempfile
import time
import unicodedata
from pathlib import Path

from playwright.sync_api import sync_playwright

CONF = Path.home() / ".config/autoshorts"
HANDLE_PADRAO = "helenaolhosazuis"
PERFIL = CONF / "perfil-01-morena-olho-azul"
LOCK = CONF / "postar.lock"
HIST = Path.home() / "autoshorts-postados"


def normaliza(t):
    t = unicodedata.normalize("NFKD", t or "")
    t = "".join(c for c in t if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", t).strip().lower()


def trava():
    CONF.mkdir(parents=True, exist_ok=True)
    fh = open(LOCK, "w")
    try:
        fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("outra execucao segura o perfil (postar.lock)", file=sys.stderr)
        sys.exit(12)
    return fh


def captions(page):
    return page.evaluate(r"""() => {
        const sr = document.querySelector('privacy-web-timeline')?.shadowRoot;
        if (!sr) return [];
        return [...sr.querySelectorAll('.card')].map(c => (c.querySelector('.post-text')?.innerText || '').trim());
    }""")


def descartar(slug, legenda, dia):
    registro = HIST / slug / "publicacoes.jsonl"
    if not registro.exists():
        return
    chave = normaliza(legenda)[:60]
    alvo = None
    for linha in registro.read_text().splitlines():
        try:
            d = json.loads(linha)
        except Exception:
            continue
        if normaliza(d.get("legenda", ""))[:60] == chave:
            alvo = d
    if not alvo:
        return
    destino = HIST / slug / "_descartados" / dia
    destino.mkdir(parents=True, exist_ok=True)
    movidos = 0
    for nome in alvo.get("arquivos", []):
        for suf in (nome, Path(nome).with_suffix(".txt").name):
            origem = HIST / slug / suf
            if origem.exists():
                origem.replace(destino / suf)
                movidos += 1
    print(f"{movidos} arquivos descartados em {destino}")


def liberar_dia(slug, dia):
    estado = CONF / "agenda-estado.json"
    if not estado.exists():
        return
    trava = open(CONF / "agenda.lock", "a")
    try:
        for _ in range(90):
            try:
                fcntl.flock(trava, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except BlockingIOError:
                time.sleep(1)
        else:
            print("agenda.lock ocupado; dia NAO liberado", file=sys.stderr)
            return
        d = json.loads(estado.read_text())
        mudou = False
        for etapa in ("gerar", "postar"):
            chave = f"{slug}|{dia}|{etapa}"
            if chave in d:
                del d[chave]
                mudou = True
        if mudou:
            fd, tmp = tempfile.mkstemp(prefix=".apagar-", suffix=".tmp", dir=estado.parent)
            with os.fdopen(fd, "w") as f:
                json.dump(d, f, ensure_ascii=False, indent=2)
            os.replace(tmp, estado)
            print(f"dia liberado no agendador: {dia}")
    finally:
        fcntl.flock(trava, fcntl.LOCK_UN)
        trava.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--handle", default=HANDLE_PADRAO)
    ap.add_argument("--legenda", default=None, help="trecho da legenda para localizar o post")
    ap.add_argument("--indice", type=int, default=0, help="0 = mais recente")
    ap.add_argument("--data", default=time.strftime("%Y-%m-%d"))
    ap.add_argument("--sim", action="store_true", help="para no modal, sem confirmar")
    ap.add_argument("--visivel", action="store_true")
    a = ap.parse_args()

    print(f"host: {socket.gethostname()}")
    trava()

    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            user_data_dir=str(PERFIL), headless=not a.visivel,
            viewport={"width": 1400, "height": 900},
            args=["--no-sandbox", "--disable-blink-features=AutomationControlled"],
        )
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        try:
            page.goto(f"https://privacy.com.br/profile/{a.handle}",
                      wait_until="domcontentloaded", timeout=90000)
            page.wait_for_timeout(4000)
            if "/checkout/" in page.url:
                print("sessao sem permissao de dono (redirecionou para checkout)", file=sys.stderr)
                return 10
            if "/login" in page.url or "entrar" in page.url:
                print("sessao caiu: nao esta logado", file=sys.stderr)
                return 10

            aba = page.get_by_role("button", name=re.compile("Postagens"))
            for _ in range(60):
                if aba.count():
                    break
                page.wait_for_timeout(1000)
            if not aba.count():
                print(f"aba Postagens nao encontrada | url={page.url} | titulo={page.title()!r}",
                      file=sys.stderr)
                return 10
            aba.first.click()

            alvo = page.locator("privacy-web-timeline .card")
            for _ in range(40):
                if alvo.count():
                    break
                page.wait_for_timeout(500)
            if not alvo.count():
                print("nenhuma postagem carregada", file=sys.stderr)
                return 10

            textos = captions(page)
            print(f"postagens no perfil: {len(textos)}")
            for i, t in enumerate(textos[:5]):
                print(f"  [{i}] {t[:70]}")

            if a.legenda:
                chave = normaliza(a.legenda)[:40]
                achados = [i for i, t in enumerate(textos) if chave in normaliza(t)]
                if not achados:
                    print(f"legenda nao encontrada: {a.legenda!r}", file=sys.stderr)
                    return 10
                idx = achados[0]
            else:
                idx = a.indice

            if idx >= alvo.count():
                print(f"indice {idx} fora do alcance", file=sys.stderr)
                return 10

            print(f"\nalvo [{idx}]: {textos[idx][:90]}")
            card = alvo.nth(idx)
            card.scroll_into_view_if_needed()
            page.wait_for_timeout(400)

            card.locator("svg[aria-haspopup=menu]").first.click(timeout=15000)
            card.locator(".el-dropdown__popper").first.wait_for(state="visible", timeout=15000)
            page.wait_for_timeout(600)
            card.locator(".menu-action-delete button").first.click(timeout=15000)
            page.wait_for_timeout(1500)

            titulo = page.locator(".confirmation-modal__title")
            titulo.wait_for(state="visible", timeout=15000)
            if "Remover" not in titulo.inner_text():
                print(f"modal inesperado: {titulo.inner_text()!r}", file=sys.stderr)
                return 10
            print("modal de confirmacao aberto")

            if a.sim:
                print("--sim: parando sem confirmar")
                return 0

            page.locator(".confirmation-modal button.el-button--primary").first.click(timeout=15000)
            page.wait_for_timeout(2500)

            for _ in range(20):
                if normaliza(textos[idx])[:40] not in [normaliza(t)[:40] for t in captions(page)]:
                    break
                page.wait_for_timeout(500)
            resto = captions(page)
            if normaliza(textos[idx])[:40] in [normaliza(t)[:40] for t in resto]:
                print("postagem ainda aparece apos confirmar", file=sys.stderr)
                return 10

            descartar(a.slug, textos[idx], a.data)
            liberar_dia(a.slug, a.data)
            print(f"removida. postagens restantes: {len(resto)}")
            return 0
        finally:
            ctx.close()


if __name__ == "__main__":
    sys.exit(main())
