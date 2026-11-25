"""Caption generation, with a local dry-run and private HTTP diagnostics."""

import argparse
import json
import os
import re
import sys
from pathlib import Path
from tempfile import mkstemp

import requests

from autoshorts.creative.profiles import canonical_slug, personality_path
from autoshorts.creative.venice import API, TEXT_MODEL, load_key
from autoshorts.execution import is_server

EX = {
 'SAUDACAO': 'oi amorrr 😈 cheguei pra te mostrar o que eu fiz hoje',
 'AFIRMACAO': 'passei o dia deitada sem vontade de levantar 😴',
 'TEASER': 'tem coisa por baixo desse biquini. arrasta pro lado 😈',
 'IMPERATIVO': 'vem ver isso de perto antes que eu mude de ideia 🔥',
 'PERGUNTA': 'voce viria agora ou fica so olhando? 😏',
}


def messages(d):
    modo = d['modo']
    sys_p = ('Voce escreve o que a modelo diria no post dela, como recado pra quem assina. '
     'PERSONA: ' + d['persona'] + ' '
     'MODO OBRIGATORIO: ' + modo + '. '
     'Siga a ESTRUTURA deste exemplo, trocando o conteudo: ' + EX[modo] + '. '
     'Nao copie as palavras do exemplo, copie o formato e o tamanho. ')
    if modo == 'SAUDACAO':
        sys_p += 'Comece com oi, oi amor ou e ai. '
    if modo == 'PERGUNTA':
        sys_p += 'Termine com UMA pergunta. '
    elif modo == 'AFIRMACAO':
        sys_p += 'Termine afirmando; pode usar cade voce, mas sem interrogacao. '
    else:
        sys_p += 'NAO use interrogacao. '
    sys_p += ('O TEXTO ABAIXO E DESCRICAO TECNICA: nao transcreva. '
     'Cite no maximo UMA coisa visual, e so se precisar. PROIBIDO reutilizar a mesma expressao visual das ja publicadas. '
     'PROIBIDO abrir com lugar, postura ou roupa (No, Na, Deitada, Sentada, Camisa, Saia). '
     'PROIBIDO repetir as primeiras palavras destas aberturas: ' + (d.get('aberturas') or 'nenhuma') + '. '
     'Inclua SEMPRE 1 ou 2 emojis no fim. Pode alongar vogal (Oiii, gostouuu). Trate por voce ou amor. '
     'Escreva com acentuacao correta. Maximo 2 linhas, ate 140 caracteres. Sem hashtag, sem aspas. '
     'Nao repita o emoji destas ultimas: ' + (d.get('emojis') or 'nenhum') + '. '
     'Devolva JSON com a chave legenda.')
    if d.get('hist'):
        sys_p += ' JA PUBLICADAS (nao repita assunto): ' + d['hist'][:600]
    return [
        {"role": "system", "content": sys_p},
        {"role": "user", "content": "DESCRICAO TECNICA: " + d["brief"][:200]},
    ]


class CaptionError(RuntimeError):
    pass


def request_caption(payload, *, show_error=False):
    try:
        response = requests.post(
            API + "/chat/completions",
            json=payload,
            headers={"Accept": "application/json", "Authorization": "Bearer " + load_key()},
            timeout=(15, 300),
            allow_redirects=False,
        )
    except requests.RequestException:
        raise CaptionError("Conexão de legenda interrompida.") from None
    if not 200 <= response.status_code < 300:
        state = Path(os.environ.get("XDG_STATE_HOME") or Path.home() / ".local/state")
        folder = state / "autoshorts/venice-caption"
        folder.mkdir(parents=True, exist_ok=True, mode=0o700)
        fd, path = mkstemp(prefix=f"http-{response.status_code}-", suffix=".body", dir=folder)
        with os.fdopen(fd, "wb") as stream:
            stream.write(response.content)
        if show_error:
            sys.stderr.buffer.write(response.content + b"\n")
        raise CaptionError(f"Venice HTTP {response.status_code}; corpo salvo em {path}")
    return response.json()


def normalize_caption(content):
    match = re.search(r"\{.*\}", content, re.S)
    if match:
        try:
            value = json.loads(match.group(0))
            if isinstance(value, dict) and isinstance(value.get("legenda"), str):
                content = value["legenda"]
        except ValueError:
            pass
    content = re.sub(r"^#+\s*", "", content.strip().strip('"').strip())
    lines = [line.strip() for line in content.splitlines() if line.strip()]
    text = "\n".join(lines[:2])
    return text[:165].rsplit(" ", 1)[0] if len(text) > 165 else text


def generate(data, ask):
    payload = {
        "model": TEXT_MODEL,
        "max_tokens": 1200,
        "temperature": 0.95,
        "messages": messages(data),
    }
    for _ in range(3):
        result = ask(payload)
        content = result["choices"][0]["message"].get("content") or ""
        caption = normalize_caption(content)
        if caption and not caption.lower().startswith("the description"):
            return caption
    raise CaptionError("A Venice não retornou uma legenda válida.")


def dry_caption(slug):
    persona = personality_path(Path.home() / ".config/autoshorts", slug).read_text(
        encoding="utf-8"
    ).strip()
    data = {"persona": persona, "modo": "AFIRMACAO", "brief": "Cena de teste local."}
    result = {"choices": [{"message": {"content": '{"legenda":"Prévia local do fluxo ✨"}'}}]}
    return generate(data, lambda _: result)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", metavar="SLUG", type=canonical_slug)
    parser.add_argument("--corpo-erro", action="store_true", help="Exibe o corpo integral no stderr.")
    args = parser.parse_args(argv)
    try:
        if args.dry_run:
            print(dry_caption(args.dry_run))
            return 0
        if not is_server():
            parser.error("A legenda via API deve ser solicitada no servidor.")
        print(generate(json.load(sys.stdin), lambda payload: request_caption(
            payload, show_error=args.corpo_erro
        )))
    except CaptionError as exc:
        print(exc, file=sys.stderr)
        return 1
    except (OSError, TypeError, ValueError, KeyError, IndexError):
        print("Não foi possível ler o brief, a personalidade ou a resposta da legenda.",
              file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
