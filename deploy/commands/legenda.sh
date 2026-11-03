#!/usr/bin/env bash
set -euo pipefail
arq=${1:?uso: legenda ARQUIVO.txt}
slug=$(basename "$(dirname "$arq")")
log="$HOME/autoshorts-postados/$slug/publicacao.log"
nome=${slug#*-}
perso="$HOME/.config/autoshorts/personalidade-$slug.txt"
if [ ! -f "$perso" ]; then
  for cand in "$HOME"/.config/autoshorts/personalidade-*"$nome".txt; do
    [ -f "$cand" ] && perso=$cand && break
  done
fi
[ -f "$perso" ] || perso="$HOME/.config/autoshorts/personalidade-generico.txt"
pub() { awk -F"\t" '$4 == "PUBLICADO" && $3 != "-"' "$log" 2>/dev/null || true; }
n=$(pub | wc -l)
case "$slug" in
  1|01-morena-olho-azul) base=1 ;;
  2|02-ruiva) base=2 ;;
  3|03-loirinha-academia) base=3 ;;
  4|04-latina) base=4 ;;
  *) base=1 ;;
esac
n=$(( n + base ))
modos=(SAUDACAO AFIRMACAO TEASER IMPERATIVO PERGUNTA)
modo=${modos[$(( (n + base - 1) % 5 ))]}
echo "modelo=$slug modo=$modo n=$n persona=$(basename "$perso")" >&2
aberturas=$(pub | tail -n 6 | cut -f3 | awk 'NF{print $1, $2, $3}' | tr '\n' '|' || true)
hist=$(pub | tail -n 20 | cut -f3 | grep -vE '^\(|^01-' | awk -F, 'NF<=2' | tail -5 || true)
brief=$(sed -n 's/.*qc=[a-z-]*[[:space:]]*"\(.*\)"[[:space:]]*"\(.*\)".*/\1/p' "$arq" | head -1 || true)
[ -n "$brief" ] || brief=$(cat "$arq")
[ -n "$brief" ] || { echo "brief vazio em $arq" >&2; exit 1; }
emojis=$(pub | tail -n 4 | cut -f3 | python3 -c 'import sys,re;print(" ".join(sorted(set(re.findall(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]", sys.stdin.read())))))' || true)
payload=$(python3 -c 'import json,sys
print(json.dumps({"brief":sys.argv[1],"persona":sys.argv[2],"hist":sys.argv[3],
                  "modo":sys.argv[4],"aberturas":sys.argv[5],"emojis":sys.argv[6]}))' \
  "$brief" "$(cat "$perso")" "$hist" "$modo" "$aberturas" "$emojis")
printf '%s' "$payload" | "${AUTOSHORTS_PY:?wrapper precisa definir AUTOSHORTS_PY}" -m autoshorts.execution --shell "cd /srv/projects/autoshorts && .venv/bin/python -c \"
import json, re, sys
d = json.loads(sys.stdin.read())
EX = {
 'SAUDACAO': 'oi amorrr 😈 cheguei pra te mostrar o que eu fiz hoje',
 'AFIRMACAO': 'passei o dia deitada sem vontade de levantar 😴',
 'TEASER': 'tem coisa por baixo desse biquini. arrasta pro lado 😈',
 'IMPERATIVO': 'vem ver isso de perto antes que eu mude de ideia 🔥',
 'PERGUNTA': 'voce viria agora ou fica so olhando? 😏',
}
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
from autoshorts.creative.venice import VeniceClient, TEXT_MODEL
c = VeniceClient()
txt = ''
for tentativa in range(3):
    r = c.json('/chat/completions', {'model': TEXT_MODEL, 'max_tokens': 1200, 'temperature': 0.95,
     'messages': [{'role': 'system', 'content': sys_p},
                  {'role': 'user', 'content': 'DESCRICAO TECNICA: ' + d['brief'][:200]}]})
    m = r['choices'][0]['message']
    bruto = (m.get('content') or '').strip()
    if not bruto:
        txt = ''
        continue
    achado = re.search(r'\{.*\}', bruto, re.S)
    if achado:
        try: bruto = (json.loads(achado.group(0)).get('legenda') or bruto)
        except Exception: pass
    bruto = bruto.strip().strip('\\\"').strip()
    bruto = re.sub(r'^#+\s*', '', bruto)
    linhas = [l.strip() for l in bruto.split(chr(10)) if l.strip()][:2]
    txt = chr(10).join(linhas)
    if len(txt) > 165:
        corte = txt[:165].rsplit(' ', 1)[0]
        txt = corte
    if txt and not txt.lower().startswith('the description'):
        break
    txt = ''
if not txt: sys.exit(1)
print(txt)
\""
