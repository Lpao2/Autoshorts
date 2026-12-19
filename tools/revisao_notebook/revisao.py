"""Revisão de vídeos AutoShorts no notebook (só biblioteca padrão do Python).

Uso:
  python revisao.py servir            abre o app em http://127.0.0.1:8777
  python revisao.py decisoes          (usado pelo PC principal) lista decisões não aplicadas
  python revisao.py resultado ID      (usado pelo PC principal) grava o resultado lido do stdin

Pastas (ao lado deste arquivo):
  pendentes/<id>/item.json, video.mp4, capa.png   enviados pelo PC principal
  decisoes/<id>.json                              o que você decidiu no app
  resultados/<id>.json                            o que o PC principal fez com a decisão
"""
import json
import os
import re
import sys
import threading
import time
import webbrowser
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path(__file__).resolve().parent
PENDENTES = BASE / "pendentes"
DECISOES = BASE / "decisoes"
RESULTADOS = BASE / "resultados"
PORTA = 8777
ID_OK = re.compile(r"^[A-Za-z0-9._-]{1,120}$")
LIBERAR_VIDEO_APOS_DIAS = 3
TAGS = ["Movimento", "Câmera", "Cenário", "Personagem", "Roteiro", "Voz", "Trilha e sons",
        "Legenda", "Ilustrações", "Ritmo", "Capa", "Duração", "Erro técnico"]


def _grava(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, path)


def _le(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def itens():
    lista = []
    if not PENDENTES.is_dir():
        return lista
    for pasta in PENDENTES.iterdir():
        item = _le(pasta / "item.json")
        if not item or not ID_OK.match(pasta.name) or item.get("id") != pasta.name:
            continue
        item["decisao"] = _le(DECISOES / (pasta.name + ".json"))
        item["resultado"] = _le(RESULTADOS / (pasta.name + ".json"))
        item["tem_video"] = (pasta / "video.mp4").is_file()
        lista.append(item)
    lista.sort(key=lambda i: (i.get("dia", ""), i.get("enviado_em", ""), i["id"]))
    return lista


def liberar_espaco():
    """Apaga só a CÓPIA de revisão local; o original continua no PC principal."""
    limite = time.time() - LIBERAR_VIDEO_APOS_DIAS * 86400
    for res in RESULTADOS.glob("*.json") if RESULTADOS.is_dir() else ():
        video = PENDENTES / res.stem / "video.mp4"
        if video.is_file() and res.stat().st_mtime < limite:
            try:
                video.unlink()
            except OSError:
                pass


class App(BaseHTTPRequestHandler):
    server_version = "RevisaoAutoShorts/1"

    def log_message(self, fmt, *args):
        pass

    def _json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _arquivo(self, path, tipo):
        if not path.is_file():
            self.send_error(404)
            return
        tamanho = path.stat().st_size
        inicio, fim = 0, tamanho - 1
        faixa = re.match(r"bytes=(\d*)-(\d*)$", self.headers.get("Range", ""))
        if faixa and (faixa.group(1) or faixa.group(2)):
            if faixa.group(1):
                inicio = int(faixa.group(1))
                fim = int(faixa.group(2)) if faixa.group(2) else fim
            else:
                inicio = max(0, tamanho - int(faixa.group(2)))
            fim = min(fim, tamanho - 1)
            if inicio > fim:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{tamanho}")
                self.end_headers()
                return
            self.send_response(206)
            self.send_header("Content-Range", f"bytes {inicio}-{fim}/{tamanho}")
        else:
            self.send_response(200)
        self.send_header("Content-Type", tipo)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(fim - inicio + 1))
        self.end_headers()
        with path.open("rb") as f:
            f.seek(inicio)
            falta = fim - inicio + 1
            try:
                while falta > 0:
                    bloco = f.read(min(1 << 20, falta))
                    if not bloco:
                        break
                    self.wfile.write(bloco)
                    falta -= len(bloco)
            except (ConnectionError, OSError):
                pass

    def do_GET(self):
        caminho = self.path.split("?", 1)[0]
        if caminho == "/":
            body = PAGINA.replace("__TAGS__", json.dumps(TAGS, ensure_ascii=False)).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if caminho == "/api/itens":
            self._json(itens())
            return
        m = re.match(r"^/midia/([A-Za-z0-9._-]+)/(video\.mp4|video-b\.mp4|capa\.png)$", caminho)
        if m and ID_OK.match(m.group(1)):
            tipo = "video/mp4" if m.group(2).endswith(".mp4") else "image/png"
            self._arquivo(PENDENTES / m.group(1) / m.group(2), tipo)
            return
        self.send_error(404)

    def do_POST(self):
        if self.path not in ("/api/decidir", "/api/desfazer"):
            self.send_error(404)
            return
        try:
            dados = json.loads(self.rfile.read(int(self.headers.get("Content-Length", "0") or 0)))
        except ValueError:
            self._json({"erro": "pedido inválido"}, 400)
            return
        ident = str(dados.get("id", ""))
        if not ID_OK.match(ident) or not (PENDENTES / ident / "item.json").is_file():
            self._json({"erro": "vídeo desconhecido"}, 404)
            return
        decisao_path = DECISOES / (ident + ".json")
        anterior = _le(decisao_path)
        if (RESULTADOS / (ident + ".json")).is_file() or (anterior and anterior.get("coletada_em")):
            self._json({"erro": "o PC principal já aplicou essa decisão"}, 409)
            return
        if self.path == "/api/desfazer":
            if decisao_path.is_file():
                decisao_path.unlink()
            self._json({"ok": True})
            return
        item = _le(PENDENTES / ident / "item.json") or {}
        validas = ("prefiro_a", "prefiro_b") if item.get("piloto") else ("aprovar", "rejeitar")
        if dados.get("decisao") not in validas:
            self._json({"erro": "decisão inválida"}, 400)
            return
        tags = [t for t in dados.get("tags", []) if t in TAGS]
        _grava(decisao_path, {
            "id": ident,
            "decisao": dados["decisao"],
            "tags": tags,
            "notas": str(dados.get("notas", ""))[:5000],
            "decidido_em": datetime.now().astimezone().isoformat(timespec="seconds"),
        })
        self._json({"ok": True})


def servir():
    for pasta in (PENDENTES, DECISOES, RESULTADOS):
        pasta.mkdir(exist_ok=True)
    liberar_espaco()
    try:
        servidor = ThreadingHTTPServer(("127.0.0.1", PORTA), App)
    except OSError:
        # Já está aberto em outra janela: só abre o navegador.
        webbrowser.open(f"http://127.0.0.1:{PORTA}/")
        return
    print(f"Revisão AutoShorts em http://127.0.0.1:{PORTA}/  (feche esta janela para encerrar)")
    threading.Timer(0.6, webbrowser.open, (f"http://127.0.0.1:{PORTA}/",)).start()
    servidor.serve_forever()


def cli_decisoes():
    saida = []
    for path in sorted(DECISOES.glob("*.json")) if DECISOES.is_dir() else ():
        if (RESULTADOS / path.name).is_file():
            continue
        dados = _le(path)
        if dados:
            saida.append(dados)
    sys.stdout.buffer.write(json.dumps(saida, ensure_ascii=False).encode("utf-8"))


def cli_resultado(ident):
    if not ID_OK.match(ident):
        raise SystemExit("id inválido")
    dados = json.loads(sys.stdin.buffer.read().decode("utf-8"))
    _grava(RESULTADOS / (ident + ".json"), dados)
    decisao = _le(DECISOES / (ident + ".json"))
    if decisao is not None and not decisao.get("coletada_em"):
        decisao["coletada_em"] = dados.get("aplicado_em")
        _grava(DECISOES / (ident + ".json"), decisao)
    sys.stdout.buffer.write(b"ok")


PAGINA = r"""<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>Revisão AutoShorts</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
:root{--bg:#15171a;--card:#1f2226;--line:#30343a;--txt:#e8e9eb;--dim:#9aa0a8;--ok:#2f9e5b;--no:#c8453c;--acc:#4f8cff;--warn:#d9a030}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--txt);font:15px/1.45 system-ui,Segoe UI,sans-serif}
header{display:flex;gap:12px;align-items:center;padding:10px 18px;border-bottom:1px solid var(--line)}
header h1{font-size:16px;margin:0 12px 0 0}
.filtros button,.nav button{background:var(--card);color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:6px 12px;cursor:pointer}
.filtros button.on{border-color:var(--acc);color:#fff}
.nav{margin-left:auto;display:flex;gap:8px;align-items:center;color:var(--dim)}
main{display:grid;grid-template-columns:minmax(300px,auto) 1fr;gap:22px;padding:18px;max-width:1400px;margin:auto}
.player{height:calc(100vh - 100px);aspect-ratio:9/16;max-width:46vw;background:#000;border-radius:10px;overflow:hidden}
video{width:100%;height:100%;display:block;background:#000}
.lado{min-width:0;display:flex;flex-direction:column;gap:14px}
.canal{color:var(--dim);font-size:13px;text-transform:uppercase;letter-spacing:.05em}
h2{margin:2px 0 4px;font-size:22px}.tema{color:var(--dim)}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{border:1px solid var(--line);border-radius:999px;padding:4px 11px;cursor:pointer;user-select:none;background:var(--card)}
.chip.on{background:var(--acc);border-color:var(--acc);color:#fff}
.aviso{background:#3a2f17;border:1px solid #6b5420;color:#f0d79a;border-radius:6px;padding:6px 10px;font-size:13px}
textarea{width:100%;min-height:110px;background:var(--card);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:10px;font:inherit;resize:vertical}
.botoes{display:flex;gap:10px}
.botoes button{flex:1;border:0;border-radius:8px;padding:13px;font-size:16px;font-weight:600;color:#fff;cursor:pointer}
.aprovar{background:var(--ok)}.rejeitar{background:var(--no)}.desfazer{background:#444!important;flex:0 0 auto!important}
button:disabled{opacity:.45;cursor:default}
.estado{border-radius:8px;padding:10px 12px;background:var(--card);border:1px solid var(--line)}
.estado.ok{border-color:var(--ok)}.estado.no{border-color:var(--no)}.estado.wait{border-color:var(--warn)}
details{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 12px}
details p{margin:6px 0}.capa{max-height:220px;border-radius:6px}
.vazio{padding:60px;text-align:center;color:var(--dim);grid-column:1/-1}
small{color:var(--dim)}
.ab{display:flex;gap:8px;margin-top:8px}.ab button{flex:1;background:var(--card);color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:8px;cursor:pointer}
.ab button.on{border-color:var(--acc);background:#22304a;color:#fff}kbd{background:#333;border-radius:3px;padding:0 5px;font-size:12px}
</style></head><body>
<header><h1>Revisão AutoShorts</h1>
<div class="filtros"><button data-f="pendentes" class="on">Pendentes</button><button data-f="decididos">Decididos</button><button data-f="todos">Todos</button></div>
<div class="nav"><button id="ant">◀</button><span id="pos"></span><button id="prox">▶</button></div></header>
<main id="main"></main>
<script>
const TAGS=__TAGS__;let lista=[],filtro="pendentes",atual=null;
const $=s=>document.querySelector(s);
function esc(s){return String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function visiveis(){return lista.filter(i=>filtro=="todos"||(filtro=="pendentes"?!i.decisao&&!i.resultado:(i.decisao||i.resultado)))}
async function carregar(manter){
  lista=await (await fetch("/api/itens")).json();
  const v=visiveis();
  if(!manter||!v.find(i=>i.id==atual)) atual=v.length?v[0].id:null;
  desenhar();
}
function estadoHtml(i){
  if(i.resultado){const r=i.resultado;const cls=r.estado=="erro"?"no":(r.estado=="agendado"?"ok":"wait");
    return `<div class="estado ${cls}"><b>${esc(r.titulo||r.estado)}</b><br><small>${esc(r.detalhe||"")}</small></div>`}
  if(i.decisao) return `<div class="estado wait"><b>${{aprovar:"Aprovado",rejeitar:"Rejeitado",prefiro_a:"Você prefere A",prefiro_b:"Você prefere B"}[i.decisao.decisao]} — aguardando o PC principal registrar</b><br><small>Leva até 2 minutos. Até lá dá para desfazer.</small></div>`;
  return "";
}
function desenhar(){
  const v=visiveis(),m=$("#main");const k=v.findIndex(i=>i.id==atual);
  $("#pos").textContent=v.length?`${k+1} de ${v.length}`:"";
  if(!v.length){m.innerHTML=`<div class="vazio">${filtro=="pendentes"?"Nenhum vídeo esperando revisão. Novos vídeos aparecem aqui sozinhos.":"Nada aqui ainda."}</div>`;return}
  const i=v[k];const d=i.decisao,travado=!!(i.resultado||(d&&d.coletada_em));
  const tags=new Set(d?d.tags:[]);const p=i.piloto;
  const falas=(i.falas||[]).map((f,n)=>`<p><small>${n+1}.</small> ${esc(f)}</p>`).join("");
  const avisos=(i.avisos||[]).map(a=>`<div class="aviso">${esc(a)}</div>`).join("");
  m.innerHTML=`
  <div><div class="player">${i.tem_video?`<video controls autoplay preload="auto" poster="/midia/${i.id}/capa.png" src="/midia/${i.id}/video.mp4"></video>`:`<div class="vazio">Cópia do vídeo já liberada do notebook.</div>`}</div>
  ${p?`<div class="ab">${p.versoes.map((v,n)=>`<button data-src="${esc(v.arquivo)}" class="${n?"":"on"}">${esc(v.rotulo)} <kbd>${n+1}</kbd></button>`).join("")}</div>`:""}</div>
  <div class="lado">
    <div><div class="canal">${esc(i.canal)} · ${esc(i.dia)}${i.versao?" · "+esc(i.versao):""} · ${esc(i.duracao_txt||"")}</div>
    <h2>${esc(i.titulo)}</h2><div class="tema">${esc(i.tema)}</div></div>
    ${avisos}${estadoHtml(i)}
    <div><b>O que dá para melhorar?</b> <small>(marque e/ou escreva; vale para aprovados também)</small></div>
    <div class="chips">${TAGS.map(t=>`<span class="chip ${tags.has(t)?"on":""}" data-t="${esc(t)}">${esc(t)}</span>`).join("")}</div>
    <textarea id="notas" placeholder="Ex.: a câmera fica parada demais no meio; a trilha some atrás da voz; a capa não mostra a máquina..." ${travado?"disabled":""}>${esc(d?d.notas:"")}</textarea>
    ${p?`<div class="aviso">TESTE A/B — ${esc(p.pergunta)} Nada aqui é agendado.</div>`:""}
    <div class="botoes">
      ${p?`<button class="aprovar" ${travado?"disabled":""} onclick="decidir('prefiro_a')">Prefiro A</button>
      <button class="aprovar" ${travado?"disabled":""} onclick="decidir('prefiro_b')">Prefiro B</button>`
      :`<button class="aprovar" ${travado?"disabled":""} onclick="decidir('aprovar')">✓ Aprovar e agendar <kbd>A</kbd></button>
      <button class="rejeitar" ${travado?"disabled":""} onclick="decidir('rejeitar')">✗ Rejeitar <kbd>R</kbd></button>`}
      ${d&&!travado?`<button class="desfazer" onclick="desfazer()">Desfazer</button>`:""}
    </div>
    ${p?"":`<small>Aprovar agenda no próximo horário do canal. Rejeitar faz o canal refazer o vídeo na rodada das 18h (uma vez por dia).</small>`}
    <details><summary>Capa</summary><img class="capa" src="/midia/${i.id}/capa.png"></details>
    <details><summary>Roteiro (${(i.falas||[]).length} falas)</summary>${falas}</details>
  </div>`;
  if(!travado) document.querySelectorAll(".chip").forEach(c=>c.onclick=()=>c.classList.toggle("on"));
  document.querySelectorAll(".ab button").forEach(b=>b.onclick=()=>trocar(b));
}
function trocar(b){
  const vid=document.querySelector("video");if(!vid||b.classList.contains("on"))return;
  const t=vid.currentTime,tocando=!vid.paused;
  document.querySelectorAll(".ab button").forEach(x=>x.classList.toggle("on",x==b));
  vid.src=`/midia/${atual}/${b.dataset.src}`;
  vid.addEventListener("loadedmetadata",()=>{vid.currentTime=t;if(tocando)vid.play()},{once:true});
}
async function decidir(dec){
  const tags=[...document.querySelectorAll(".chip.on")].map(c=>c.dataset.t),notas=$("#notas").value.trim();
  if(dec=="rejeitar"&&!tags.length&&!notas&&!confirm("Rejeitar sem dizer o que melhorar?"))return;
  const r=await fetch("/api/decidir",{method:"POST",body:JSON.stringify({id:atual,decisao:dec,tags,notas})});
  if(!r.ok){alert((await r.json()).erro);return}
  const v=visiveis();const k=v.findIndex(i=>i.id==atual);const prox=v[k+1]||v[k-1];
  await carregar(true);if(filtro=="pendentes"&&prox){atual=prox.id;desenhar()}
}
async function desfazer(){await fetch("/api/desfazer",{method:"POST",body:JSON.stringify({id:atual})});await carregar(true)}
function mover(d){const v=visiveis();const k=v.findIndex(i=>i.id==atual);if(v[k+d]){atual=v[k+d].id;desenhar()}}
$("#ant").onclick=()=>mover(-1);$("#prox").onclick=()=>mover(1);
document.querySelectorAll(".filtros button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".filtros button").forEach(x=>x.classList.remove("on"));b.classList.add("on");filtro=b.dataset.f;carregar(false)});
document.addEventListener("keydown",e=>{if(e.target.tagName=="TEXTAREA")return;
  if(e.key=="ArrowRight")mover(1);if(e.key=="ArrowLeft")mover(-1);
  if((e.key=="a"||e.key=="A")&&!document.querySelector(".ab"))document.querySelector(".aprovar:not(:disabled)")?.click();
  if(e.key=="r"||e.key=="R")document.querySelector(".rejeitar:not(:disabled)")?.click();
  const ab=document.querySelectorAll(".ab button");if((e.key=="1"||e.key=="2")&&ab.length)trocar(ab[+e.key-1]);});
let sujo=false;
document.addEventListener("input",e=>{if(e.target.id=="notas")sujo=true});
document.addEventListener("click",e=>{if(e.target.classList.contains("chip"))sujo=true});
function assinatura(){return JSON.stringify(visiveis().map(i=>[i.id,i.decisao,i.resultado]))}
setInterval(async()=>{
  const antes=assinatura();
  const novo=await (await fetch("/api/itens")).json();
  const guardado=lista;lista=novo;
  if(assinatura()==antes)return;
  const vid=document.querySelector("video");
  if(sujo||(vid&&!vid.paused)){lista=guardado;return}  // não interrompe quem está vendo/escrevendo
  carregar(true);
},20000);
const _desenhar=desenhar;desenhar=function(){sujo=false;_desenhar()};
carregar(false);
</script></body></html>"""


if __name__ == "__main__":
    comando = sys.argv[1] if len(sys.argv) > 1 else "servir"
    if comando == "servir":
        servir()
    elif comando == "decisoes":
        cli_decisoes()
    elif comando == "resultado" and len(sys.argv) == 3:
        cli_resultado(sys.argv[2])
    else:
        raise SystemExit(__doc__)
