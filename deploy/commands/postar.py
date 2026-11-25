#!/usr/bin/env python3
import argparse, fcntl, json, os, re, subprocess, sys, time
from pathlib import Path
from autoshorts.creative.identities import atomic_json
from autoshorts.creative.profiles import canonical_slug
from autoshorts.privacy_runtime import (
    restore_session,
    save_session,
    screenshot_path,
    session_paths,
)
from autoshorts.execution import is_server
from playwright.sync_api import sync_playwright

CONF = Path.home() / ".config/autoshorts"
SEL = CONF / "privacy-seletores.json"
FILA, HIST = Path.home() / "autoshorts-fila", Path.home() / "autoshorts-postados"
MIDIAS = (".png", ".jpg", ".jpeg", ".mp4", ".mov", ".webm")


def reg(slug, legenda, estado):
    alvo = HIST / slug / "publicacao.log"
    alvo.parent.mkdir(parents=True, exist_ok=True)
    with alvo.open("a") as f:
        f.write("x\tx\t" + " ".join(legenda.split()) + "\t" + estado + "\n")


def registro(slug, legenda, arquivos, post_id):
    alvo = HIST / slug / "publicacoes.jsonl"
    alvo.parent.mkdir(parents=True, exist_ok=True)
    with alvo.open("a") as f:
        f.write(json.dumps({
            "data": time.strftime("%Y-%m-%d"),
            "legenda": " ".join(legenda.split()),
            "arquivos": arquivos,
            "post_id": post_id,
        }, ensure_ascii=False) + "\n")


def esperar_thumbs(page, seletor, quantidade, limite_s=20.0):
    fim = time.monotonic() + limite_s
    while time.monotonic() < fim:
        if page.locator(seletor).count() >= quantidade:
            return page.locator(seletor).count()
        page.wait_for_timeout(120)
    return page.locator(seletor).count()


def esperar_uploads(page, quantidade, limite_s=120.0):
    ok = []

    def conta(resp):
        if (
            resp.request.method == "POST"
            and "createUploadUrl" in resp.url
            and 200 <= resp.status < 300
        ):
            ok.append(resp.url)

    page.on("response", conta)
    fim = time.monotonic() + limite_s
    try:
        while time.monotonic() < fim:
            if len(ok) >= quantidade:
                break
            page.wait_for_timeout(200)
    finally:
        page.remove_listener("response", conta)
    return len(ok)


def marcar_pago(page, sel):
    cfg = sel["opcoes"]["pago"]
    no = page.get_by_text(re.compile(cfg["texto"])).first
    if no.count() == 0:
        raise RuntimeError("texto de publicacao paga ausente")
    bloco = no.locator(
        "xpath=ancestor-or-self::*[.//*[contains(@class,'el-switch__input')]][1]"
    )
    caixa = bloco.locator(".el-switch__input").first
    if not caixa.is_checked():
        caixa.locator("xpath=..").click()
        page.wait_for_timeout(400)
    if not caixa.is_checked():
        raise RuntimeError("switch de pago nao marcou")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug", type=canonical_slug)
    ap.add_argument("--dry-run", action="store_true", help="Exibe o plano sem executar.")
    ap.add_argument("--ensaio", action="store_true")
    ap.add_argument("--nao-gerar", action="store_true")
    ap.add_argument("--reconciliar", action="store_true")
    ap.add_argument("--headless", action="store_true")
    ap.add_argument("--pendente", action="store_true")
    ap.add_argument("--pago", dest="pago", action="store_true", default=None)
    ap.add_argument("--gratis", dest="pago", action="store_false")
    a = ap.parse_args()
    try:
        perfil, sessao = session_paths(a.slug, CONF)
    except ValueError as exc:
        ap.error(str(exc))
    if a.dry_run:
        print(json.dumps({
            "slug": a.slug,
            "perfil": perfil.name,
            "sessao": sessao.name,
            "perfil_presente": perfil.is_dir(),
            "sessao_salva": sessao.is_file(),
            "plano_presente": (CONF / f"plano-{a.slug}.json").is_file(),
        }, ensure_ascii=False))
        return 0
    a.headless = a.headless or is_server()
    if a.pago is None:
        try:
            a.pago = json.loads((CONF / f"pago-{a.slug}.json").read_text()).get("pago", True)
        except (OSError, ValueError):
            a.pago = True

    pendente = CONF / f"pendente-revisao-{a.slug}.json"
    if a.pendente or a.reconciliar:
        legado = CONF / "pendente-revisao.json"
        if not pendente.exists() and legado.exists():
            if json.loads(legado.read_text()).get("slug") == a.slug:
                pendente = legado
    if a.pendente:
        print(pendente.read_text() if pendente.exists() else "sem pendente")
        return 2
    if a.reconciliar:
        if not pendente.exists():
            print("nada a reconciliar")
            return 0
        d = json.loads(pendente.read_text())
        if d.get("slug") != a.slug:
            print("O pendente pertence a outro perfil.")
            return 2
        log = HIST / d["slug"] / "publicacao.log"
        if log.exists() and "PUBLICADO" in log.read_text():
            pendente.unlink()
            print("pendente ja publicado; removido")
            return 0
        destino = FILA / d["slug"]
        destino.mkdir(parents=True, exist_ok=True)
        voltaram = 0
        for nome in d.get("arquivos", []):
            for suf in (nome, Path(nome).with_suffix(".txt").name):
                origem = HIST / d["slug"] / suf
                if origem.exists():
                    origem.replace(destino / suf)
                    voltaram += 1
        pendente.unlink()
        print(f"{voltaram} arquivos devolvidos a fila")
        return 0

    if not (perfil.is_dir() or sessao.is_file()):
        print(f"Perfil {a.slug} sem sessão. Use abrir-privacy --modelo {a.slug}.")
        return 3
    lock = (CONF / "postar.lock").open("w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("outra instância rodando")
        return 4

    sel = json.loads(SEL.read_text())
    pasta = FILA / a.slug
    if not a.nao_gerar:
        orc = json.loads((CONF / "orcamento.json").read_text())
        saldo = orc["creditos"] - orc.get("gasto", 0)
        plano = json.loads((CONF / f"plano-{a.slug}.json").read_text())
        custo = plano.get("imagem", 0) + 13 * (
            10 * plano.get("v10", 0)
            + 20 * plano.get("v20", 0)
            + 30 * plano.get("v30", 0)
        )
        if custo > saldo:
            print(f"orcamento: precisa {custo}, saldo {saldo}")
            return 10
        print("gerando próximo item…")
        if subprocess.run(["ciclo", a.slug]).returncode:
            print("ciclo falhou")
            return 1
    arquivos = sorted(p for p in pasta.iterdir() if p.suffix.lower() in MIDIAS) if pasta.is_dir() else []
    if len(arquivos) > 6:
        print(f"{len(arquivos)} midias na fila; maximo 6. Separe em dois posts.")
        return 9
    if not arquivos:
        print("fila vazia")
        return 2

    legenda = ""
    for f in arquivos:
        txt = f.with_suffix(".txt")
        if not txt.exists():
            continue
        r = subprocess.run(["legenda", str(txt)], capture_output=True, text=True)
        saida = (r.stdout or "").strip()
        if not saida:
            print(f"legenda falhou para {f.name}: {r.stderr.strip()[:200]}")
            continue
        legenda = saida
        break
    if not legenda:
        print("nenhuma legenda gerada")
        return 6
    print(f"legenda: {legenda}")

    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            user_data_dir=str(perfil), headless=a.headless, viewport={"width": 1400, "height": 900},
            args=["--no-sandbox", "--disable-blink-features=AutomationControlled"],
        )
        restore_session(ctx, sessao)
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.goto(sel["url_composer"], wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(4000)
        if page.query_selector(sel["sel_login"]):
            print(f"Sessão expirada. Use abrir-privacy --modelo {a.slug}.")
            reg(a.slug, "-", "SESSAO_EXPIRADA")
            return 3
        page.wait_for_selector(sel["sel_arquivo"], state="attached", timeout=30000)
        page.wait_for_selector(sel["sel_legenda"], state="attached", timeout=30000)
        save_session(ctx, sessao)
        page.set_input_files(sel["sel_arquivo"], [str(f) for f in arquivos])
        obtidas = esperar_uploads(page, len(arquivos))
        print(f"uploads: {obtidas}/{len(arquivos)}", flush=True)
        if obtidas < len(arquivos):
            reg(a.slug, "-", "UPLOAD_INCOMPLETO")
            print("upload incompleto")
            return 8
        try:
            if sel.get("dispensar"):
                page.get_by_role("button", name=re.compile(sel["dispensar"]["texto"])).first.click(timeout=4000)
                page.wait_for_timeout(800)
        except Exception:
            pass
        print("campo presente:", page.locator(sel["sel_legenda"]).count())
        try:
            page.evaluate(
                """([s, v]) => {
                    const el = document.querySelector(s);
                    if (!el) return "sem elemento";
                    const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
                    set.call(el, v);
                    el.dispatchEvent(new Event("input", { bubbles: true }));
                    el.dispatchEvent(new Event("change", { bubbles: true }));
                    el.focus();
                    return "js ok";
                }""",
                [sel["sel_legenda"], legenda],
            )
        except Exception as exc:
            print("evaluate falhou:", repr(exc)[:300])
        try:
            page.fill(sel["sel_legenda"], legenda, timeout=5000)
            print("fill de reforco ok")
        except Exception as exc:
            print("fill falhou:", repr(exc)[:200])
        page.wait_for_timeout(800)
        digitado = page.eval_on_selector(sel["sel_legenda"], "e => e.value.length")
        print(f"campo com {digitado} caracteres")
        if not digitado:
            print("legenda não entrou no campo")
            return 7
        page.wait_for_timeout(1500)
        if a.pago:
            try:
                marcar_pago(page, sel)
                print("publicacao paga marcada")
            except Exception as exc:
                reg(a.slug, legenda, "PAGO_FALHOU")
                print(f"nao marcou pago: {exc}")
                return 11
        shot = screenshot_path(f"post-ensaio-{a.slug}.png")
        page.screenshot(path=str(shot), full_page=True)
        print(f"composer preenchido com {len(arquivos)} arquivos; print em {shot}")
        if a.ensaio:
            if not a.headless:
                input("enter para fechar ")
            ctx.close()
            return 0
        try:
            page.get_by_role("button", name=re.compile(sel["publicar"]["texto"])).first.click()
            page.wait_for_selector(sel["sucesso"], timeout=180000)
        except Exception as exc:
            atomic_json(pendente, {"slug": a.slug, "arquivos": [f.name for f in arquivos], "erro": str(exc)[:300]})
            reg(a.slug, legenda, "PENDENTE")
            print(f"falhou após anexar: {exc}")
            return 5
        destino = HIST / a.slug
        destino.mkdir(parents=True, exist_ok=True)
        for f in arquivos:
            for extra in (f, f.with_suffix(".txt")):
                if extra.exists():
                    extra.replace(destino / extra.name)
        post_id = None
        try:
            m = re.search(r"/profile/([^/?#]+)", page.url)
            if m:
                r = page.request.get(
                    f"https://service.privacy.com.br/timelinequeries/profile/0/10/{m.group(1)}")
                if r.ok:
                    for item in r.json().get("items", []):
                        if " ".join(item.get("description", "").split()) == " ".join(legenda.split()):
                            post_id = item.get("postId")
                            break
        except Exception:
            post_id = None
        reg(a.slug, legenda, "PUBLICADO")
        registro(a.slug, legenda, [f.name for f in arquivos], post_id)
        print(f"publicado: {len(arquivos)} arquivos movidos para {destino}"
              + (f" (post {post_id})" if post_id else ""))
        ctx.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
