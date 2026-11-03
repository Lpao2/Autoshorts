#!/usr/bin/env bash
set -euo pipefail
[ $# -ge 1 ] || { echo "uso: produzir SLUG [--video --duracao 10s]"; exit 2; }
slug=$1; shift
dest="$HOME/autoshorts-fila/$slug"
mkdir -p "$dest" "$HOME/autoshorts-review/$slug" "$HOME/Videos/venice-review/$slug"
marca=$(mktemp); sleep 0.1; touch "$marca"
lote "$slug" 1 --manter "$@" || exit $?
novo=$(find ~/autoshorts-review/"$slug" ~/Videos/venice-review/"$slug" -maxdepth 2 -type f \
  \( -name '*.png' -o -name '*.mp4' \) -newer "$marca" 2>/dev/null | head -1)
rm -f "$marca"
[ -n "$novo" ] || { echo "nada novo produzido"; exit 1; }
base=$(dirname "$novo"); nome=$(basename "$novo")
manifest="$base/manifesto.txt"
[ -f "$manifest" ] || manifest="$HOME/autoshorts-review/$slug/manifesto.txt"
grep -F "$nome" "$manifest" | tail -1 > "$dest/${nome%.*}.txt" || true
mv "$novo" "$dest/"
echo "na fila: $dest/$nome"
