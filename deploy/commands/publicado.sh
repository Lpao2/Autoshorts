#!/usr/bin/env bash
set -euo pipefail
[ $# -ge 1 ] || { echo "uso: publicado SLUG ARQUIVO"; exit 2; }
slug=$1; arq=$2
mkdir -p "$HOME/autoshorts-postados/$slug"
mv "$HOME/autoshorts-fila/$slug/$arq" "$HOME/autoshorts-postados/$slug/"
mv "$HOME/autoshorts-fila/$slug/${arq%.*}.txt" "$HOME/autoshorts-postados/$slug/" 2>/dev/null || true
echo "publicado: $slug/$arq"
