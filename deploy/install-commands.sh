#!/usr/bin/env bash
set -euo pipefail
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
mkdir -p "$HOME/.local/bin"
for name in postar legenda produzir publicado abrir-navegador lote dia chat agenda; do
  target="$HOME/.local/bin/$name"
  tmp=$(mktemp "$HOME/.local/bin/.autoshorts-command-XXXXXX")
  printf '#!/usr/bin/env bash\nset -euo pipefail\ncd -- %q\n' "$repo" > "$tmp"
  cat >> "$tmp" <<'ENV'
export PATH="$HOME/.local/bin:$PATH"
export PYTHONPATH="$PWD/src${PYTHONPATH:+:$PYTHONPATH}"
export AUTOSHORTS_REPO="$PWD"
export AUTOSHORTS_PY="$PWD/.venv/bin/python"
umask 077
ENV
  case "$name" in
    postar|abrir-navegador) printf 'exec "$AUTOSHORTS_PY" "${AUTOSHORTS_REPO}/deploy/commands/%s.py" "$@"\n' "$name" >> "$tmp" ;;
    legenda|produzir|publicado) printf 'exec bash "${AUTOSHORTS_REPO}/deploy/commands/%s.sh" "$@"\n' "$name" >> "$tmp" ;;
    chat|agenda) printf 'exec "$AUTOSHORTS_PY" -m autoshorts.%s "$@"\n' "$name" >> "$tmp" ;;
    lote|dia) printf 'exec "$AUTOSHORTS_PY" -m autoshorts.creative.desktop_commands %s "$@"\n' "$name" >> "$tmp" ;;
  esac
  chmod 755 "$tmp"; mv -f "$tmp" "$target"
done
