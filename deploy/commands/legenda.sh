#!/usr/bin/env bash
set -euo pipefail
if [ "${1:-}" = --dry-run ]; then
  exec "${AUTOSHORTS_PY:?wrapper precisa definir AUTOSHORTS_PY}" \
    -m autoshorts.creative.caption "$@"
fi
diagnostico=
if [ "${1:-}" = --corpo-erro ]; then
  diagnostico=--corpo-erro
  shift
fi
arq=${1:?uso: legenda [--corpo-erro] ARQUIVO.txt}
slug=$("${AUTOSHORTS_PY:?wrapper precisa definir AUTOSHORTS_PY}" \
  -m autoshorts.creative.profiles -- "$(basename "$(dirname "$arq")")")
log="$HOME/autoshorts-postados/$slug/publicacao.log"
perso="$HOME/.config/autoshorts/personalidade-$slug.txt"
if [ ! -f "$perso" ]; then
  echo "Personalidade ausente: $(basename "$perso")" >&2
  exit 2
fi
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
printf '%s' "$payload" | "${AUTOSHORTS_PY:?wrapper precisa definir AUTOSHORTS_PY}" \
  -m autoshorts.execution --shell \
  "cd /srv/projects/autoshorts && .venv/bin/python -m autoshorts.creative.caption $diagnostico"
