"""Host/browser preflight and fresh PC shutdown receipt for server cut-over."""

import argparse
import json
import shutil
import socket
import subprocess
import time
from pathlib import Path

from autoshorts.creative.remote.common import atomic_write, json_bytes
from autoshorts.execution import is_server


def prepare_pc():
    if is_server():
        raise ValueError("A preparação do PC não pode rodar no servidor.")

    def ctl(*args):
        return subprocess.run(
            ["systemctl", "--user", *args], capture_output=True, text=True
        )

    result = ctl("disable", "--now", "agenda.timer")
    if result.returncode:
        raise ValueError("Não foi possível desativar o timer no PC.")
    active = ctl("is-active", "agenda.timer").stdout.strip()
    enabled = ctl("is-enabled", "agenda.timer").stdout.strip()
    service = ctl("is-active", "agenda.service").stdout.strip()
    if active not in ("inactive", "failed", "unknown") or enabled not in (
        "disabled",
        "not-found",
        "masked",
    ):
        raise ValueError("Timer do PC ainda ativo/habilitado ou estado indisponível.")
    if service not in ("inactive", "failed", "unknown"):
        raise ValueError("Há execução no PC; aguarde terminar antes da migração.")
    # Fence the source timer until an explicit rollback; preserve its unit first.
    unit = Path.home() / ".config/systemd/user/agenda.timer"
    backup = Path.home() / ".config/autoshorts/migration-backup-20261103/agenda.timer"
    if unit.exists() and not unit.is_symlink():
        backup.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        shutil.copy2(unit, backup)
        unit.unlink()
    if ctl("mask", "agenda.timer").returncode:
        raise ValueError("Não foi possível bloquear o timer do PC.")
    if ctl("is-enabled", "agenda.timer").stdout.strip() != "masked":
        raise ValueError("Timer do PC não foi confirmado como masked.")
    ctl("daemon-reload")
    root = Path.home() / ".config/autoshorts"
    root.mkdir(parents=True, exist_ok=True, mode=0o700)
    path = root / "agenda-pc-disabled.json"
    atomic_write(
        path,
        json_bytes(
            {
                "source_host": socket.gethostname(),
                "target_host": "autotech",
                "checked_at": time.time(),
                "timer_active": False,
                "timer_enabled": False,
                "service_active": False,
                "timer_masked": True,
            }
        ),
    )
    return path


def verify_receipt(path, *, now=None):
    path = Path(path)
    if path.stat().st_mode & 0o077:
        raise ValueError("Recibo do PC precisa de permissão 0600.")
    d = json.loads(path.read_text())
    age = (time.time() if now is None else now) - float(d["checked_at"])
    if not 0 <= age <= 300 or d.get("target_host") != "autotech":
        raise ValueError(
            "Recibo do PC expirado/incorreto; desative e verifique novamente."
        )
    if d.get("source_host") == "autotech" or not d.get("source_host"):
        raise ValueError("Origem do recibo não é o PC.")
    if d.get("timer_masked") is not True:
        raise ValueError("Timer do PC precisa estar masked antes da migração.")
    if any(
        d.get(k) is not False
        for k in ("timer_active", "timer_enabled", "service_active")
    ):
        raise ValueError("Não é seguro ativar o servidor: execução/timer ativo no PC.")
    return True


def browser_check():
    from playwright.sync_api import sync_playwright

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            version = browser.version
            browser.close()
            return version
    except Exception:
        raise ValueError(
            "Chromium/Playwright headless incompatível ou dependências ausentes. "
            "Instale chromium com a venv do servidor antes de ativar."
        ) from None


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--prepare-pc", action="store_true")
    p.add_argument("--check-server", action="store_true")
    p.add_argument("--pc-proof", type=Path)
    args = p.parse_args(argv)
    try:
        if args.prepare_pc:
            print("PC_TIMER_DISABLED", prepare_pc())
            return 0
        if args.check_server:
            if not is_server():
                raise ValueError(
                    "Host incorreto: instalação exige autotech "
                    "em /srv/projects/autoshorts."
                )
            if not args.pc_proof:
                raise ValueError("Informe recibo recente do timer desativado no PC.")
            verify_receipt(args.pc_proof)
            print("CHROMIUM_HEADLESS_OK", browser_check())
            return 0
        p.error("Escolha --prepare-pc ou --check-server.")
    except (ValueError, OSError, KeyError) as exc:
        print("Preflight:", exc)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
