#!/usr/bin/env bash
# Run the creative pipeline checks without queuing media or posting.
set -euo pipefail
umask 077

if [ "$#" -ne 1 ]; then
  echo "Uso: ensaio-sombrio.sh SLUG" >&2
  exit 2
fi
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
cd -- "$repo"
export PYTHONPATH="$repo/src"
export AUTOSHORTS_PY="$repo/.venv/bin/python"

slug=$("$AUTOSHORTS_PY" -m autoshorts.creative.profiles -- "$1")
"$AUTOSHORTS_PY" -m autoshorts.creative.desktop_commands planejar-perfil "$slug"
bash "$repo/deploy/commands/legenda.sh" --dry-run "$slug"
"$AUTOSHORTS_PY" "$repo/deploy/commands/postar.py" "$slug" --dry-run
exec "$AUTOSHORTS_PY" "$repo/deploy/commands/abrir-navegador.py" --modelo "$slug" --verificar
