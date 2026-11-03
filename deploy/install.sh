#!/usr/bin/env bash
# Install a PC-local user timer. Never runs dia/postar directly.
set -euo pipefail
trap 'echo "ERRO: instalação interrompida na linha $LINENO. Confira as mensagens acima." >&2' ERR
fail() { echo "ERRO: $*" >&2; exit 1; }
prepare_only=0
slug=
while [[ $# -gt 0 ]]; do
  case "$1" in
    --modelo) [[ $# -ge 2 ]] || fail "Informe o slug."; slug=$2; shift 2 ;;
    --preparar) prepare_only=1; shift ;;
    *) fail "Uso: $0 --modelo SLUG [--preparar]" ;;
  esac
done
[[ $slug =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]] || fail "Slug inválido."
[[ ${EUID:-$(id -u)} != 0 ]] || fail "Execute como seu usuário do servidor, sem sudo."
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
[[ -x $repo/.venv/bin/python && -f $repo/src/autoshorts/agenda.py ]] || fail "Repo/venv não encontrados."
export PYTHONPATH="$repo/src${PYTHONPATH:+:$PYTHONPATH}"
if [[ $(hostname -s) != autotech || $repo != /srv/projects/autoshorts ]]; then
  "$repo/.venv/bin/python" -m autoshorts.deployment --prepare-pc || true
  fail "Host incorreto: instale somente no servidor autotech em /srv/projects/autoshorts. O timer do PC deve ficar desativado."
fi
"$repo/.venv/bin/python" -m autoshorts.deployment --check-server \
  --pc-proof "$HOME/.config/autoshorts/agenda-pc-disabled.json" || fail "Preflight recusou a ativação; timer não ativado."

for tool in systemctl loginctl install mktemp; do
  command -v "$tool" >/dev/null || fail "Comando necessário ausente: $tool"
done
# Check only executable availability, never read the external programs.
export PATH="$HOME/.local/bin:$PATH"
command -v dia >/dev/null || fail "dia não está instalado no PATH."
command -v postar >/dev/null || fail "postar não está instalado no PATH."
config=$HOME/.config/autoshorts
units=$HOME/.config/systemd/user
[[ -f $config/calendario.json && -f $config/pacotes.json ]] || fail "Calendário/pacotes ausentes em $config."
"$repo/.venv/bin/python" - "$config" <<'PY'
import json,sys
from pathlib import Path
root=Path(sys.argv[1])
for name in ('calendario.json','pacotes.json'):
    data=json.loads((root/name).read_text())
    if not isinstance(data,dict):raise SystemExit('Configuração precisa ser objeto JSON.')
    if name=='calendario.json' and not isinstance(data.get('dias'),dict):
        raise SystemExit('Calendário precisa conter dias.')
print('Configurações JSON: OK')
PY
systemctl --user show-environment >/dev/null || fail "Gerenciador systemd de usuário indisponível; execute na sessão do PC."
install -d -m 700 "$config" "$units" "$HOME/.local/bin"
# Refuse to replace the configuration of an active timer silently.
if systemctl --user is-active --quiet agenda.service; then
  fail "agenda.service está executando. Aguarde terminar antes de instalar."
fi
if systemctl --user is-active --quiet agenda.timer; then
  fail "agenda.timer já está ativo. Pare o timer antes de atualizar a instalação."
fi
install -m 644 "$repo/deploy/agenda.service" "$units/agenda.service"
install -m 644 "$repo/deploy/agenda.timer" "$units/agenda.timer"
# Support this repo's actual location, rather than assuming a fixed HOME path.
install -d -m 700 "$units/agenda.service.d"
# systemd quotes require escaping backslashes/quotes, and %% for literal %.
"$repo/.venv/bin/python" - "$repo" "$units/agenda.service.d/location.conf" <<'PY'
import sys
from pathlib import Path
repo=sys.argv[1].replace('%','%%')
if ' ' in repo:
    raise SystemExit('Caminho com espaço não suportado em WorkingDirectory.')
Path(sys.argv[2]).write_text('[Service]\nWorkingDirectory='+repo+'\n')
PY
wrapper=$(mktemp "$HOME/.local/bin/.agenda-XXXXXX")
printf '#!/usr/bin/env bash\nset -euo pipefail\ncd -- %q\n' "$repo" > "$wrapper"
cat >> "$wrapper" <<'WRAPPER'
export PATH="$HOME/.local/bin:$PATH"
export PYTHONPATH="$PWD/src${PYTHONPATH:+:$PYTHONPATH}"
export AUTOSHORTS_REPO="$PWD"
export AUTOSHORTS_PY="$PWD/.venv/bin/python"
exec .venv/bin/python -m autoshorts.agenda "$@"
WRAPPER
chmod 755 "$wrapper"
mv -f -- "$wrapper" "$HOME/.local/bin/agenda"
env_tmp=$(mktemp "$config/.agenda-env-XXXXXX")
printf 'AUTOSHORTS_MODELO=%s\n' "$slug" > "$env_tmp"
chmod 600 "$env_tmp"
mv -f -- "$env_tmp" "$config/agenda.env"
owner=$(id -un)
echo "Habilitando persistência da sessão systemd para $owner..."
if ! loginctl enable-linger "$owner"; then
  echo "Não foi possível habilitar linger. Execute manualmente:" >&2
  printf '  sudo loginctl enable-linger %q\n' "$owner" >&2
  echo "Depois repita este instalador. O timer não foi ativado." >&2
  exit 1
fi
[[ $(loginctl show-user "$owner" -p Linger --value) == yes ]] || fail "Linger não foi confirmado; timer não ativado."
# Notifications are best effort; no graphical session is required for scheduling.
for variable in DISPLAY WAYLAND_DISPLAY DBUS_SESSION_BUS_ADDRESS XDG_RUNTIME_DIR; do
  if [[ -n ${!variable:-} ]]; then
    systemctl --user import-environment "$variable"
  fi
done
systemctl --user daemon-reload
echo "Unidades prontas para $slug (somente hoje, UTC-3)."
echo "Se os horários de hoje já venceram, o próximo tick poderá gerar/publicar."
if [[ $prepare_only == 1 ]]; then
  echo "PREPARADO: unidades instaladas, linger=yes, timer NÃO ativado."
  exit 0
fi
systemctl --user enable --now agenda.timer
systemctl --user is-enabled --quiet agenda.timer || fail "Timer não habilitado."
systemctl --user is-active --quiet agenda.timer || fail "Timer não está ativo."
echo "OK: linger=yes; agenda.timer habilitado e ativo, a cada 5 minutos."
echo "Execução no servidor 24/7. O PC foi desativado conforme recibo validado."
echo "Status: systemctl --user status agenda.timer"
echo "Logs: journalctl --user -u agenda.service -n 50"
