"""Leitura e resposta de conversas. Ciclo curto, mesmo lock do postar."""
from __future__ import annotations

import argparse
import fcntl
import hashlib
import json
import re
import subprocess
import sys
import time
from datetime import date
from pathlib import Path

from playwright.sync_api import sync_playwright

from autoshorts.creative.profiles import canonical_slug, personality_path
from autoshorts.execution import is_server, python_argv

CONF = Path.home() / ".config/autoshorts"
PERFIL = CONF / "perfil-01-morena-olho-azul"
SESS = CONF / "sessao-privacy.json"
LOCK = CONF / "postar.lock"
HIST = Path.home() / "autoshorts-chat"
URL = "https://privacy.com.br/chat"

LIMITE_CONVERSA = 3
LIMITE_CICLO = 20
ATRASO_MIN, ATRASO_MAX = 15, 45


def trava_abaixo(texto):
    return re.sub(r"[^a-z0-9]+", "-", texto.lower()).strip("-")[:40] or "sala"


def persona(slug):
    return personality_path(CONF, slug).read_text(encoding="utf-8").strip()


def atraso(texto):
    semente = int(hashlib.sha256(texto.encode()).hexdigest()[:8], 16)
    return ATRASO_MIN + semente % (ATRASO_MAX - ATRASO_MIN + 1)


def responder(hist, perso):
    payload = json.dumps({"hist": hist[-6:], "persona": perso})
    script = r'''
import json, sys
d = json.loads(sys.stdin.read())
sys_p = ("Voce responde mensagens de assinantes no chat, como a modelo. "
 "PERSONA: " + d["persona"] + " "
 "Responda em 1 ou 2 frases curtas, tom de conversa, sem formalidade. "
 "Trate por voce ou amor. Pode usar no maximo 1 emoji. Sem hashtag, sem aspas. "
 "Se a pessoa perguntar preco ou conteudo e voce nao souber, devolva a pergunta. "
 "NAO invente o que existe no perfil. "
 "Mensagens ja trocadas: " + " | ".join(d["hist"][-6:]))
from autoshorts.creative.venice import VeniceClient, TEXT_MODEL
c = VeniceClient()
for _ in range(2):
    r = c.json("/chat/completions", {"model": TEXT_MODEL, "max_tokens": 300,
     "temperature": 0.9, "messages": [{"role": "system", "content": sys_p},
      {"role": "user", "content": "Ultima mensagem: " + d["hist"][-1]}]})
    t = (r["choices"][0]["message"].get("content") or "").strip().strip('"')
    if t:
        print(t)
        break
'''
    r = subprocess.run(
        python_argv(script),
        input=payload, capture_output=True, text=True, timeout=180,
    )
    return (r.stdout or "").strip()


def preparar(ctx):
    estado = json.loads(SESS.read_text()) if SESS.exists() else {}
    if estado.get("cookies"):
        try:
            ctx.add_cookies(estado["cookies"])
        except Exception:
            pass
    if estado.get("origins"):
        ctx.add_init_script(
            "(() => { const d = %s; const o = d.find(x => x.origin === location.origin);"
            " if (o) for (const [k, v] of o.localStorage) localStorage.setItem(k, v); })()"
            % json.dumps(estado["origins"])
        )


def salas(page):
    total = page.locator(".vac-room-item").count()
    dados = []
    for i in range(total):
        item = page.locator(".vac-room-item").nth(i)
        try:
            nome = item.locator(".name").first.inner_text(timeout=3000).strip()
        except Exception:
            nome = f"sala-{i}"
        dados.append((i, nome))
    return dados


def ler(page, indice):
    page.locator(".vac-room-item").nth(indice).click(force=True)
    page.wait_for_timeout(2500)
    return page.evaluate(
        r"""() => {
            const r = document.querySelector('privacy-web-chat').shadowRoot;
            return {
                bloqueio: r.querySelector('.vac-cant-send-message')?.innerText || '',
                bolhas: [...r.querySelectorAll('.vac-message-wrapper-msg')].slice(-6)
                    .map(e => (e.innerText || '').split('\n')
                        .filter(l => !/^\d{1,2}:\d{2}$/.test(l.trim()))
                        .join(' ').trim())
                    .filter(Boolean),
            };
        }"""
    )


def enviar(page, indice, texto):
    page.locator(".vac-room-item").nth(indice).click(force=True)
    page.wait_for_timeout(1500)
    page.locator("privacy-web-contenteditor").first.click(force=True)
    page.wait_for_timeout(1200)
    campo = page.locator("privacy-web-contenteditor .ce-textarea").first
    campo.click(force=True)
    pedacos = [texto] if len(texto) <= 90 else [
        texto[:90].rsplit(" ", 1)[0], texto[90:].strip()
    ]
    for i, pedaco in enumerate(pedacos):
        if i:
            page.wait_for_timeout(4000)
        page.keyboard.type(pedaco)
        page.wait_for_timeout(600)
        page.keyboard.press("Enter")
        page.wait_for_timeout(2500)
    return len(pedacos)


def main(argv):
    ap = argparse.ArgumentParser(prog="chat")
    ap.add_argument("--modelo", default="01-morena-olho-azul")
    ap.add_argument("--listar", action="store_true")
    ap.add_argument("--ensaio", action="store_true")
    ap.add_argument("--headless", action="store_true")
    a = ap.parse_args(argv)
    try:
        a.modelo = canonical_slug(a.modelo)
        perso = persona(a.modelo)
    except (OSError, ValueError) as exc:
        ap.error(str(exc))
    if a.modelo != "01-morena-olho-azul":
        ap.error("Este chat ainda usa a sessão do perfil 01.")
    a.headless = a.headless or is_server()

    trava = LOCK.open("w")
    try:
        fcntl.flock(trava, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("outra instancia no perfil")
        return 4

    pasta = HIST / a.modelo
    pasta.mkdir(parents=True, exist_ok=True)
    hoje = date.today().isoformat()
    respondidos = 0

    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            user_data_dir=str(PERFIL), headless=a.headless,
            viewport={"width": 1400, "height": 900},
            args=["--no-sandbox", "--disable-blink-features=AutomationControlled"],
        )
        preparar(ctx)
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.goto(URL, wait_until="domcontentloaded", timeout=90000)
        page.wait_for_selector(".vac-room-item", timeout=60000)
        if page.locator("input[type=password]").count():
            print("sessao expirada; rode abrir-navegador")
            ctx.close()
            return 3

        for indice, nome in salas(page):
            if respondidos >= LIMITE_CICLO:
                break
            dados = ler(page, indice)
            if dados["bloqueio"] or not dados["bolhas"]:
                continue
            ultima = dados["bolhas"][-1]
            arquivo = pasta / f"{trava_abaixo(nome)}.json"
            estado = json.loads(arquivo.read_text()) if arquivo.exists() else {}
            if estado.get("ultimo") == ultima:
                continue
            if estado.get("data") == hoje and estado.get("contagem", 0) >= LIMITE_CONVERSA:
                continue
            texto = responder(dados["bolhas"], perso)
            if not texto:
                print(f"{nome}: geracao vazia")
                continue
            espera = atraso(texto)
            print(f"{nome}: aguardando {espera}s -> {texto[:70]}")
            if a.ensaio:
                respondidos += 1
                continue
            time.sleep(espera)
            pedacos = enviar(page, indice, texto)
            contagem = estado.get("contagem", 0) + 1 if estado.get("data") == hoje else 1
            arquivo.write_text(json.dumps(
                {"ultimo": texto, "data": hoje, "contagem": contagem,
                 "pedacos": pedacos, "em": time.strftime("%Y-%m-%dT%H:%M:%S")},
                ensure_ascii=False, indent=1))
            respondidos += 1

        print(f"ciclo: {respondidos} conversa(s)")
        ctx.close()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
