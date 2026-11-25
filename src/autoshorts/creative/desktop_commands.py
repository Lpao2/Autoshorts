"""Small local commands controlling the creative pipeline over SSH."""

import argparse
from datetime import date
import hashlib
import json
import re
import shlex
import subprocess
import sys
import tempfile
from decimal import Decimal, InvalidOperation
from pathlib import Path

from autoshorts.creative.durations import duration_plan, normalize_duration, duracao_efetiva
from autoshorts.creative.identities import check_slug
from autoshorts.creative.profiles import canonical_slug
from autoshorts.execution import prefix, shell_argv, transfer_argv
from autoshorts.creative.remote.common import atomic_write

CONFIG = "/srv/autoshorts/config/creative.test.json"
SSH = prefix()

# User text travels only through stdin, never interpolated into shell code.
UPDATE = """
import fcntl,json,os,re,tempfile
from pathlib import Path
path=Path('/srv/autoshorts/config/creative.test.json')
request=json.load(__import__('sys').stdin)
fields=('prompt_inicial','diretrizes','movimento','aspecto','duration','base')
if request['field'] not in fields:
    raise ValueError('Campo inválido')
text=request['text']
if request['field']=='duration':
    from autoshorts.creative.durations import normalize_duration
    text=normalize_duration(text)
if request['field']=='aspecto' and text not in ('3:4','9:16'):
    raise ValueError('Aspecto inválido')
if not isinstance(text,str) or not text.strip():
    raise ValueError('Texto vazio')
if len(text.encode())>10000:
    raise ValueError('Texto muito longo')
with path.with_suffix('.edit.lock').open('w') as lock:
    os.chmod(lock.name,0o600)
    fcntl.flock(lock,fcntl.LOCK_EX)
    original=path.read_bytes()
    data=json.loads(original)
    data[request['field']]=text
    encoded=json.dumps(data,ensure_ascii=False,indent=2).encode()+b'\\n'
    destinations=((path.with_suffix('.json.bak'),original),(path,encoded))
    for destination,content in destinations:
        fd,name=tempfile.mkstemp(dir=path.parent,prefix='.creative-edit-')
        try:
            with os.fdopen(fd,'wb') as stream:
                stream.write(content)
                stream.flush()
                os.fsync(stream.fileno())
            os.replace(name,destination)
        finally:
            if os.path.exists(name): os.unlink(name)
print('Campo atualizado. Nenhuma geração iniciada.')
"""


def prompt(argv):
    parser = argparse.ArgumentParser(
        prog="prompt",
        description="Editar o brief Venice no servidor.",
        epilog="Sem texto: abre nano. --colar: cole o texto e termine com Ctrl+D.",
    )
    parser.add_argument(
        "text", nargs="*", help="Texto novo, preferencialmente entre aspas"
    )
    parser.add_argument(
        "--campo",
        choices=(
            "cena",
            "movimento",
            "aspecto",
            "diretrizes",
            "prompt_inicial",
            "duration",
        ),
        default="cena",
    )
    parser.add_argument("--colar", action="store_true")
    args = parser.parse_args(argv)
    if args.colar and args.text:
        parser.error("Use texto ou --colar, não os dois.")
    if not args.text and not args.colar:
        return subprocess.run(
            shell_argv("nano " + shlex.quote(CONFIG), interactive=True),
        ).returncode
    if args.colar:
        print("Cole o texto; termine com Ctrl+D. Nada será gerado.", file=sys.stderr)
        text = sys.stdin.read()
    else:
        text = " ".join(args.text)
    if args.campo == "duration":
        try:
            text = normalize_duration(text)
        except ValueError as exc:
            parser.error(str(exc))
    if not text.strip():
        parser.error("O texto não pode estar vazio.")
    if len(text.encode()) > 10000:
        parser.error("Texto muito longo (máximo 10000 bytes).")
    request = json.dumps(
        {
            "field": "prompt_inicial" if args.campo == "cena" else args.campo,
            "text": text,
        },
        ensure_ascii=False,
    )
    result = subprocess.run(
        SSH + ["python3 -c " + shlex.quote(UPDATE)],
        input=request,
        text=True,
        capture_output=True,
    )
    if result.returncode:
        # Do not echo remote tracebacks or the user's private brief.
        print(
            "Não foi possível atualizar. Confira conexão, JSON e acesso ao servidor.",
            file=sys.stderr,
        )
    else:
        print("Campo atualizado. As outras configurações foram preservadas.")
    return result.returncode


def modelo(argv):
    parser = argparse.ArgumentParser(
        prog="modelo", description="Identidades persistidas no servidor"
    )
    parser.add_argument("action", help="list, ver, novo ou slug da modelo")
    parser.add_argument("slug", nargs="?")
    args = parser.parse_args(argv)
    if args.action in ("ver", "novo") and not args.slug:
        parser.error("Informe o slug.")
    command = [".venv/bin/python", "-m", "autoshorts.creative.identities", args.action]
    if args.slug:
        command.append(args.slug)
    return subprocess.run(
        SSH + ["cd /srv/projects/autoshorts && " + shlex.join(command)]
    ).returncode


def video(argv):
    parser = argparse.ArgumentParser(
        prog="video",
        description="Gerar vídeo Venice; limite diário da chave: US$ 10.",
        epilog="Mesmo brief reutiliza o job. Pedidos incertos não são reenviados.",
    )
    parser.add_argument(
        "--planejar",
        action="store_true",
        help="Apenas cotar/verificar credencial, sem gerar mídia",
    )
    parser.add_argument("budget", nargs="?", help="Teto opcional em USD (ex.: 2.00)")
    args = parser.parse_args(argv)
    if args.budget is not None:
        try:
            budget = Decimal(args.budget)
            if not budget.is_finite() or budget <= 0:
                raise InvalidOperation()
        except InvalidOperation:
            parser.error("Informe um teto positivo em USD, por exemplo 2.00.")
    remote = (
        "cd /srv/projects/autoshorts && .venv/bin/python -m autoshorts.creative "
        "--config " + shlex.quote(CONFIG) + " --output /srv/autoshorts/data/creative "
    )
    remote += "--check-auth" if args.planejar else "--run"
    if args.budget is not None and not args.planejar:
        remote += " --confirm-cost " + shlex.quote(str(budget))
    if not args.planejar:
        print(
            "Executando no servidor. "
            + (
                f"Teto opcional: US$ {budget}."
                if args.budget is not None
                else "Sem teto por vídeo; limite diário da chave permanece ativo."
            ),
            flush=True,
        )
    if args.planejar:
        return subprocess.run(SSH + [remote]).returncode
    code, folder = run_video_job(remote)
    if code:
        return code
    if folder is None:
        print("Nenhum resultado VIDEO_READY confirmado; nenhum vídeo foi aberto.")
        return 2
    return download_and_open(folder)


def stderr_excerpt(stderr, private_values=()):
    if isinstance(stderr, bytes):
        stderr = stderr.decode("utf-8", errors="replace")
    text = stderr or ""
    for value in private_values:
        if not isinstance(value, str) or not value:
            continue
        variants = {
            value,
            repr(value)[1:-1],
            json.dumps(value, ensure_ascii=False)[1:-1],
            json.dumps(value, ensure_ascii=True)[1:-1],
        }
        variants.update(line for line in value.splitlines() if len(line) >= 6)
        for candidate in sorted(variants, key=len, reverse=True):
            text = text.replace(candidate, "[texto do brief omitido]")
    text = re.sub(r"(?i)Bearer\s+\S+", "Bearer [omitido]", text)
    text = re.sub(
        r"(?i)\b(api[_-]?key|authorization|access_token|refresh_token|"
        r"client_secret|password|secret)\b\s*[:=]\s*[^\s,]+",
        r"\1=[omitido]",
        text,
    ).strip()
    if len(text) > 1200:
        text = "… " + text[-1200:]
    return text or "(stderr remoto vazio)"


def remote_failure(stage, result, private_values=()):
    print(
        f"{stage}: código {result.returncode}. "
        + stderr_excerpt(getattr(result, "stderr", ""), private_values),
        file=sys.stderr,
    )


def remote_helper(module, *arguments, payload=None):
    command = [
        ".venv/bin/python",
        "-m",
        "autoshorts.creative.remote." + module,
        *map(str, arguments),
    ]
    return subprocess.run(
        SSH + ["cd /srv/projects/autoshorts && " + shlex.join(command)],
        input=json.dumps(payload, ensure_ascii=False) if payload is not None else None,
        capture_output=True,
        text=True,
    )


def planejar_perfil(argv):
    parser = argparse.ArgumentParser(
        prog="desktop_commands planejar-perfil",
        description="Validar ficha e prompt no servidor e cotar um vídeo.",
    )
    parser.add_argument("slug", type=canonical_slug)
    args = parser.parse_args(argv)
    result = remote_helper("profile_plan", args.slug)
    if result.returncode:
        print("Falha ao validar ficha, prompt ou cotação no servidor.", file=sys.stderr)
    else:
        print(result.stdout.strip())
    return result.returncode


def run_video_job(remote, marker="VIDEO_READY", *, private_values=()):
    """Stream stdout, retain bounded diagnostics, and never retry a paid request."""
    with tempfile.TemporaryFile() as errors:
        process = subprocess.Popen(
            SSH + [remote.replace(".venv/bin/python -m", ".venv/bin/python -u -m")],
            stdout=subprocess.PIPE,
            stderr=errors,
            text=True,
            bufsize=1,
        )
        ready, folder = False, None
        try:
            for line in process.stdout:
                print(line, end="", flush=True)
                if line.strip() == "Estado: " + marker:
                    ready = True
                match = re.fullmatch(
                    r"Arquivos: (/srv/autoshorts/data/creative/"
                    r"(?:[0-9]{2}-[a-z0-9-]+/)?[0-9a-f]{24})",
                    line.strip(),
                )
                if match:
                    folder = match[1]
            code = process.wait()
        except BaseException:
            # Stop only the local SSH client, never send a second generation.
            process.terminate()
            process.wait()
            raise
        finally:
            process.stdout.close()
        if code or not ready or folder is None:
            errors.seek(0)
            remote_failure(
                "Geração remota",
                subprocess.CompletedProcess(
                    [],
                    code,
                    stderr=errors.read().decode("utf-8", errors="replace"),
                ),
                private_values,
            )
        return code, folder if ready else None


READ_OUTPUT = """
import json,sys
from pathlib import Path
folder=Path(sys.argv[1])
data=json.loads((folder/'manifest.json').read_text())
assert data['status']=='VIDEO_READY'
step=data['steps']['venice_video']
assert step['state']=='DONE'
files={item['name']:item['sha256'] for item in step['files']}
name='video.mp4' if 'video.mp4' in files else 'video-original.mp4'
assert name in files and (folder/name).is_file()
print(json.dumps({'name':name,'sha256':files[name]}))
"""


def download_and_open(folder, abrir=True):
    if not re.fullmatch(
        r"/srv/autoshorts/data/creative/(?:[0-9]{2}-[a-z0-9-]+/)?[0-9a-f]{24}", folder
    ):
        raise ValueError("Pasta remota inválida.")
    metadata = subprocess.run(
        SSH + ["python3 -c " + shlex.quote(READ_OUTPUT) + " " + shlex.quote(folder)],
        capture_output=True,
        text=True,
    )
    if metadata.returncode:
        remote_failure("Leitura do vídeo para download", metadata)
        print("Vídeo concluído, mas não foi possível confirmar o arquivo para baixar.")
        return 2
    try:
        item = json.loads(metadata.stdout)
        name, checksum = item["name"], item["sha256"]
        if name not in ("video.mp4", "video-original.mp4") or not re.fullmatch(
            r"[0-9a-f]{64}", checksum
        ):
            raise ValueError()
    except (ValueError, KeyError, TypeError):
        print("Resposta de download inválida; nenhum vídeo foi aberto.")
        return 2
    relative = Path(folder).relative_to("/srv/autoshorts/data/creative")
    directory = Path.home() / "Videos" / "venice-review" / relative
    directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    target = directory / name

    def matches(path):
        if not path.is_file():
            return False
        with path.open("rb") as stream:
            return hashlib.file_digest(stream, "sha256").hexdigest() == checksum

    if not matches(target):
        temporary = target.with_suffix(".mp4.part")
        print("Baixando o vídeo para o PC principal…", flush=True)
        try:
            result = subprocess.run(
                transfer_argv(folder + "/" + name, temporary),
                capture_output=True,
                text=True,
            )
            if result.returncode or not matches(temporary):
                remote_failure("Download do vídeo falhou", result)
                print("Download incompleto ou checksum divergente; vídeo não aberto.")
                return 2
            temporary.chmod(0o600)
            temporary.replace(target)
        finally:
            temporary.unlink(missing_ok=True)
    print(f"Vídeo salvo: {target}", flush=True)
    if abrir:
        result = subprocess.run(["xdg-open", str(target)])
        if result.returncode:
            print("Arquivo salvo; não foi possível abrir o player padrão.")
        return result.returncode
    return 0


def sortear(argv):
    command = [".venv/bin/python", "-m", "autoshorts.creative.library", *argv]
    return subprocess.run(
        SSH + ["cd /srv/projects/autoshorts && " + shlex.join(command)]
    ).returncode


def imagem(argv):
    parser = argparse.ArgumentParser(
        prog="imagem",
        description="Gerar apenas a imagem, sem video.",
        epilog="Mesmo brief reutiliza o job.",
    )
    parser.add_argument("--planejar", action="store_true")
    args = parser.parse_args(argv)
    remote = (
        "cd /srv/projects/autoshorts && .venv/bin/python -m autoshorts.creative "
        "--config " + shlex.quote(CONFIG) + " --output /srv/autoshorts/data/creative "
    )
    remote += "--check-auth" if args.planejar else "--run --only-images"
    if args.planejar:
        return subprocess.run(SSH + [remote]).returncode
    code, folder = run_video_job(remote, "IMAGE_READY")
    if code:
        return code
    if folder is None:
        print("Nenhum resultado IMAGE_READY confirmado.")
        return 2
    destino = Path.home() / "autoshorts-review"
    destino.mkdir(parents=True, exist_ok=True)
    arquivo = destino / (Path(folder).name + ".png")
    with open(arquivo, "wb") as saida:
        subprocess.run(
            SSH + ["cat " + shlex.quote(folder + "/image.png")],
            stdout=saida,
            check=True,
        )
    print(arquivo)
    subprocess.run(["xdg-open", str(arquivo)])
    return 0


def ler_json(texto):
    decoder, itens, posicao = json.JSONDecoder(), [], 0
    while posicao < len(texto):
        while posicao < len(texto) and texto[posicao].isspace():
            posicao += 1
        if posicao >= len(texto):
            break
        item, posicao = decoder.raw_decode(texto, posicao)
        itens.append(item)
    return itens


def duracao_valor(value):
    try:
        return normalize_duration(value)
    except ValueError as exc:
        raise argparse.ArgumentTypeError(str(exc)) from None


def lote(argv):
    parser = argparse.ArgumentParser(
        description="Sortear e gerar imagens ou vídeos em lote"
    )
    parser.add_argument("modelo")
    parser.add_argument("qtd", type=int)
    parser.add_argument("--manter", action="store_true")
    parser.add_argument("--video", action="store_true")
    parser.add_argument(
        "--duracao",
        type=duracao_valor,
        choices=["10s", "15s", "20s", "30s"],
        help="Preset v10/v15/v20/v30 (também aceita segundos).",
        default="10s",
    )
    parser.add_argument("--intensidades")
    parser.add_argument("--situacao-unica", action="store_true")
    parser.add_argument("--cena", help="Cenário temático do dia, aplicado ao prompt.")
    parser.add_argument("--trava-data", help="Data AAAA-MM-DD da trava.")
    args = parser.parse_args(argv)
    if not 1 <= args.qtd <= 20:
        parser.error("qtd: use de 1 a 20.")
    try:
        check_slug(args.modelo)
    except ValueError:
        parser.error("Slug inválido.")
    if modelo([args.modelo]):
        return 2
    sorteio = subprocess.run(
        SSH
        + [
            "cd /srv/projects/autoshorts && "
            + shlex.join(
                [
                    ".venv/bin/python",
                    "-m",
                    "autoshorts.creative.library",
                    "--modelo",
                    args.modelo,
                    "--qtd",
                    str(args.qtd),
                    "--json",
                    "--fila",
                ] + (["--intensidades", args.intensidades] if args.intensidades else []) + (["--situacao-unica"] if args.situacao_unica else [])
                + (["--trava-data", args.trava_data] if args.trava_data else [])
            )
        ],
        capture_output=True,
        text=True,
    )
    try:
        count = next(
            item["queued"]
            for item in ler_json(sorteio.stdout)
            if isinstance(item, dict) and type(item.get("queued")) is int
        )
        if not 1 <= count <= args.qtd:
            raise ValueError()
    except (ValueError, StopIteration):
        remote_failure("Sorteio não concluído", sorteio)
        return 2
    if sorteio.returncode:
        remote_failure("Sorteio parcial", sorteio)
    leitura = remote_helper("queue_read", args.modelo, count)
    if leitura.returncode:
        remote_failure("Leitura da fila", leitura)
        return 2
    try:
        pacote = json.loads(leitura.stdout)
        briefs, indices = pacote["briefs"], pacote["indices"]
        if (
            not isinstance(briefs, list)
            or not isinstance(indices, list)
            or len(briefs) != count
            or len(indices) != count
            or not all(type(index) is int and index >= 0 for index in indices)
            or len(set(indices)) != len(indices)
        ):
            raise ValueError()
    except (ValueError, KeyError, TypeError):
        remote_failure("Resposta de fila inválida", leitura)
        return 2
    private_values = [
        item.get(key, "")
        for item in briefs
        if isinstance(item, dict)
        for key in ("brief", "movimento")
    ]
    duracoes = [duracao_efetiva(args.duracao) if args.video else None for _ in briefs]
    if args.video:
        segundos = sum(int(duration[:-1]) for duration in duracoes)
        print(f"Estimativa: {len(duracoes) + segundos * 13} créditos ({segundos}s de vídeo)", flush=True)
    destino = Path.home() / "autoshorts-review" / args.modelo
    destino.mkdir(parents=True, exist_ok=True, mode=0o700)
    linhas, bons, ruins = [], [], []
    qc_rejected = False
    for ordem, (indice, brief) in enumerate(zip(indices, briefs, strict=True), 1):
        ident = brief.get("id") if isinstance(brief, dict) else None
        try:
            if (
                not isinstance(ident, str)
                or not re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", ident)
                or not isinstance(brief.get("brief"), str)
                or not isinstance(brief.get("movimento"), str)
            ):
                raise ValueError("Item inválido na fila.")
            print(f"\n[{ordem}/{count}] {ident}: {brief['brief']}", flush=True)
            # Never strip, expand placeholders or otherwise rewrite either string.
            aplicado = remote_helper(
                "apply_brief",
                "--config",
                CONFIG,
                payload={
                    "prompt_inicial": (args.cena + ". " if args.cena else "")
                    + brief["brief"],
                    "movimento": brief["movimento"],
                },
            )
            if aplicado.returncode:
                remote_failure("Aplicação falhou", aplicado, private_values)
                ruins.append((indice, ident))
                continue
            duration = duracoes[ordem - 1]
            remote = (
                "cd /srv/projects/autoshorts && "
                ".venv/bin/python -m autoshorts.creative --config "
                + shlex.quote(CONFIG)
                + " --output /srv/autoshorts/data/creative "
                "--run"
            )
            marker = "VIDEO_READY" if args.video else "IMAGE_READY"
            if args.video:
                remote += " --duration " + shlex.quote(duration)
                print(f"Duração efetiva: {duration}", flush=True)
            else:
                remote += " --only-images"
            codigo, pasta = run_video_job(remote, marker, private_values=private_values)
            if codigo or pasta is None:
                print("Geração falhou; próximo item será processado.", file=sys.stderr)
                ruins.append((indice, ident))
                continue
            if not re.fullmatch(
                r"/srv/autoshorts/data/creative/(?:[0-9]{2}-[a-z0-9-]+/)?[0-9a-f]{24}",
                pasta,
            ):
                raise ValueError("Pasta remota inválida.")
            if args.video:
                if download_and_open(pasta, abrir=False):
                    print("Download do vídeo falhou.", file=sys.stderr)
                    ruins.append((indice, ident))
                    continue
                local = (
                    Path.home()
                    / "Videos"
                    / "venice-review"
                    / Path(pasta).relative_to("/srv/autoshorts/data/creative")
                )
                arquivo = local / "video.mp4"
                if not arquivo.is_file():
                    arquivo = local / "video-original.mp4"
                if not arquivo.is_file():
                    raise ValueError("Vídeo não encontrado após download.")
            else:
                arquivo = destino / f"{ordem:02d}-{ident}-{Path(pasta).name}.png"
                temporary = arquivo.with_suffix(".png.part")
                try:
                    with temporary.open("wb") as stream:
                        downloaded = subprocess.run(
                            SSH + ["cat " + shlex.quote(pasta + "/image.png")],
                            stdout=stream,
                            stderr=subprocess.PIPE,
                        )
                    with temporary.open("rb") as stream:
                        valid_png = stream.read(8) == b"\x89PNG\r\n\x1a\n"
                    if downloaded.returncode or not valid_png:
                        remote_failure(
                            "Download falhou ou PNG inválido",
                            downloaded,
                            private_values,
                        )
                        ruins.append((indice, ident))
                        continue
                    temporary.chmod(0o600)
                    temporary.replace(arquivo)
                finally:
                    temporary.unlink(missing_ok=True)
            print(f"  Salvo: {arquivo}", flush=True)
            measured, verdict = None, "not-applicable"
            if args.video:
                from autoshorts.creative import qc

                try:
                    metrics = qc.medir(str(arquivo))
                    measured = metrics.get("duracao")
                    esperada = int(duration_plan({"duration": duration})[0][:-1])
                    verdict = qc.veredito(metrics, dur_esperada=esperada)
                except (OSError, ValueError, KeyError, subprocess.SubprocessError):
                    verdict = "qc-error"
                if verdict != "ok":
                    qc_rejected = True
                    print(
                        f"QC reprovado: {verdict}; arquivo preservado.", file=sys.stderr
                    )
            linhas.append(
                "\t".join(
                    (
                        arquivo.name,
                        ident,
                        f"arquivo={arquivo}",
                        f"duracao_base={args.duracao if args.video else '-'}",
                        f"duracao_efetiva={duration or '-'}",
                        f"duracao_medida={measured if measured is not None else '-'}",
                        f"qc={verdict}",
                        json.dumps(brief["brief"], ensure_ascii=False),
                        json.dumps(brief["movimento"], ensure_ascii=False),
                    )
                )
            )
            if args.video and verdict != "ok":
                ruins.append((indice, ident))
            else:
                bons.append((indice, ident))
            if not args.manter:
                subprocess.run(["xdg-open", str(arquivo)])
        except (OSError, ValueError, subprocess.SubprocessError) as exc:
            print(
                "Item falhou: " + stderr_excerpt(str(exc), private_values),
                file=sys.stderr,
            )
            if (indice, ident) not in bons and (indice, ident) not in ruins:
                ruins.append((indice, ident))
    manifest_ok = True
    if linhas:
        try:
            path = destino / "manifesto.txt"
            original = path.read_bytes() if path.exists() else b""
            atomic_write(path, original + ("\n".join(linhas) + "\n").encode("utf-8"))
        except OSError as exc:
            manifest_ok = False
            print("Manifesto não gravado: " + stderr_excerpt(str(exc)), file=sys.stderr)
            ruins.extend(bons)
            bons.clear()
    marks_ok = True
    for state, group in (("USED", bons), ("FAILED", ruins)):
        if not group:
            continue
        valid = [
            (index, identifier)
            for index, identifier in group
            if isinstance(identifier, str)
        ]
        if len(valid) != len(group):
            marks_ok = False
        if valid:
            marked = remote_helper(
                "queue_mark",
                args.modelo,
                state,
                payload={
                    "indices": [item[0] for item in valid],
                    "expected_ids": [item[1] for item in valid],
                },
            )
            if marked.returncode:
                marks_ok = False
                remote_failure("Marcação da fila falhou", marked, private_values)
    print(f"\n{len(linhas)} de {count} arquivos salvos. Manifesto em {destino}")
    if qc_rejected:
        return 3
    return (
        0
        if (
            len(bons) == args.qtd
            and manifest_ok
            and marks_ok
            and not sorteio.returncode
        )
        else 1
    )


def arquivar(pasta: Path) -> None:
    """Tira a midia do dia anterior do caminho, sem apagar."""
    from datetime import datetime

    if not pasta.is_dir() or not any(pasta.iterdir()):
        return
    alvo = pasta.parent / "_antigos" / datetime.now().strftime("%Y%m%d-%H%M%S")
    alvo.mkdir(parents=True, exist_ok=True)
    for item in pasta.iterdir():
        item.replace(alvo / item.name)


def produzir(argv: list[str]) -> int:
    return subprocess.run(["produzir", *argv], check=False).returncode


def dia(argv):
    parser = argparse.ArgumentParser(prog="desktop_commands dia")
    parser.add_argument("--modelo", required=True)
    parser.add_argument("--data")
    parser.add_argument("--sim", action="store_true")
    parser.add_argument("--estrito", action="store_true")
    args = parser.parse_args(argv)

    conf = Path.home() / ".config" / "autoshorts"

    def carrega(nome):
        alvo = conf / nome
        if not alvo.exists():
            raise SystemExit(f"config ausente: {alvo}")
        return json.loads(alvo.read_text(encoding="utf-8"))

    calendario = carrega("calendario.json")
    pacotes = carrega("pacotes.json")
    festas = carrega("festividades.json")["datas"]
    orc = carrega("orcamento.json")

    hoje = date.fromisoformat(args.data) if args.data else date.today()
    mes = hoje.strftime("%Y-%m")
    if orc.get("mes") != mes:
        orc = {"mes": mes, "creditos": orc.get("creditos", 7500), "gasto": 0}

    dias = calendario["dias"]
    escolhido = str(hoje.day)
    tema = festas.get(hoje.strftime("%m-%d"))
    lista = list(dias.get(escolhido, {}).get("pacotes") or [])
    if tema and not lista:
        lista = ["P3", "V10"]
        print(f"feriado {tema['tema']}: pacote temático P3 + V10 no dia {hoje.day}", flush=True)
    elif tema and not any(i["tipo"] == "video" for n in lista for i in pacotes[n]):
        lista.append("V10")
        print(f"feriado {tema['tema']}: vídeo de 10s acrescentado ao dia {hoje.day}", flush=True)
    if not lista:
        print(f"dia {hoje.day}: sem postagem", flush=True)
        return 0

    custo = 0
    plano = []
    for nome in lista:
        itens = pacotes[nome]
        niveis = [i["nivel"] for i in itens if i["tipo"] == "imagem"]
        segs = [i["segundos"] for i in itens if i["tipo"] == "video"]
        custo += len(niveis) + sum(segs) * 13
        plano.append((nome, niveis, segs))

    saldo = orc["creditos"] - orc["gasto"]
    print(f"dia {hoje.day} modelo {args.modelo}: " + ", ".join(n for n, _, _ in plano), flush=True)
    if tema:
        print(f"tema: {tema['tema']} — {tema['cenario']}", flush=True)
    pago = bool(dias.get(escolhido, {}).get("pago"))
    preco = int(dias.get(escolhido, {}).get("preco") or 0)
    print(f"publicação: {"paga R$" + str(preco) if pago else "grátis"}", flush=True)
    print(f"custo: {custo} créditos | saldo {mes}: {saldo}", flush=True)
    if custo > saldo:
        print(f"ABORTADO: faltam {custo - saldo} créditos no mês", flush=True)
        return 3
    if args.sim:
        return 0

    plano_path = conf / f"plano-{args.modelo}.json"
    contagem = {"imagem": 0, "v10": 0, "v20": 0, "v30": 0}
    for _, niveis, segs in plano:
        contagem["imagem"] += len(niveis)
        for seg in segs:
            contagem[f"v{seg}"] = contagem.get(f"v{seg}", 0) + 1
    plano_path.write_text(json.dumps(contagem), encoding="utf-8")
    (conf / f"pago-{args.modelo}.json").write_text(
        json.dumps({"data": str(hoje), "pago": pago, "preco": preco}), encoding="utf-8"
    )

    arquivar(Path.home() / "autoshorts-fila" / args.modelo)

    extra = ["--cena", tema["cenario"]] if tema else []
    if args.data:
        extra += ["--trava-data", args.data]
    erros: list[str] = []
    gasto_real = 0
    for nome, niveis, _ in plano:
        for nivel in niveis:
            if produzir([args.modelo, "--intensidades", nivel, "--situacao-unica"] + extra):
                erros.append(f"{nome}/{nivel}")
                if args.estrito:
                    break
            else:
                gasto_real += 1
    maior = max((n for _, niveis, _ in plano for n in niveis), default=None)
    for nome, _, segs in plano:
        for seg in segs:
            if produzir(
                [args.modelo, "--video", "--duracao", f"{seg}s", "--situacao-unica"]
                + (["--intensidades", maior] if maior else [])
                + extra
            ):
                erros.append(f"{nome}/video{seg}s")
                if args.estrito:
                    break
            else:
                gasto_real += seg * 13

    if not gasto_real:
        print("nada gerado; orcamento nao cobrado", flush=True)
        return 1
    orc["gasto"] += gasto_real
    (conf / "orcamento.json").write_text(
        json.dumps(orc, ensure_ascii=False), encoding="utf-8"
    )
    for e in erros:
        print(f"falha: {e}", flush=True)
    print(f"gasto do mes: {orc['gasto']}/{orc['creditos']}", flush=True)
    return 1 if erros else 0


def main():
    if len(sys.argv) < 2 or sys.argv[1] not in (
        "prompt",
        "video",
        "imagem",
        "modelo",
        "planejar-perfil",
        "sortear",
        "lote",
        "dia",
    ):
        print(
            "Uso: desktop_commands {prompt|video|imagem|modelo|planejar-perfil|sortear|lote|dia} ...",
            file=sys.stderr,
        )
        return 2
    try:
        return {
            "prompt": prompt,
            "video": video,
            "imagem": imagem,
            "modelo": modelo,
            "planejar-perfil": planejar_perfil,
            "sortear": sortear,
            "lote": lote,
            "dia": dia,
        }[sys.argv[1]](sys.argv[2:])
    except KeyboardInterrupt:
        print(
            "\nInterrompido. Confira o job antes de repetir uma geração enviada.",
            file=sys.stderr,
        )
        return 130
    except OSError:
        print("Não foi possível executar o SSH.", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
