"""One transport decision for generation, captions and chat; no SSH to self."""

import argparse
import os
import shlex
import socket
import subprocess
from pathlib import Path

SERVER_REPO = Path("/srv/projects/autoshorts")
SERVER_HOST = "autotech"


def is_server():
    return (
        socket.gethostname().split(".")[0] == SERVER_HOST
        and (SERVER_REPO / ".venv/bin/python").is_file()
    )


def mode():
    choice = os.environ.get("AUTOSHORTS_EXECUTION", "auto")
    if choice not in ("auto", "local", "remote"):
        raise ValueError("AUTOSHORTS_EXECUTION: use auto, local ou remote.")
    if choice == "local" and not is_server():
        raise ValueError(
            "Execução local de geração exige o servidor autotech e sua venv."
        )
    return "local" if is_server() and choice != "remote" else "remote"


def prefix():
    return (
        ["bash", "-c"]
        if mode() == "local"
        else ["ssh", "-o", "ConnectTimeout=15", "servidor"]
    )


def shell_argv(command, *, interactive=False):
    if mode() == "local":
        return ["bash", "-c", command]
    result = ["ssh", "-o", "ConnectTimeout=15"]
    if interactive:
        result += ["-t"]
    return result + ["servidor", command]


def python_argv(script):
    return shell_argv(
        "cd /srv/projects/autoshorts && .venv/bin/python -c " + shlex.quote(script)
    )


def transfer_argv(source, destination):
    if mode() == "local":
        return ["cp", "--", str(source), str(destination)]
    return [
        "scp",
        "-o",
        "ConnectTimeout=15",
        "servidor:" + str(source),
        str(destination),
    ]


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--shell", required=True)
    args = p.parse_args(argv)
    return subprocess.run(shell_argv(args.shell), check=False).returncode


if __name__ == "__main__":
    raise SystemExit(main())
