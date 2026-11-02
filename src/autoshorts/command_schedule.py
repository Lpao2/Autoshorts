"""Separate desktop command slots; never touches the YouTube scheduler database."""

import fcntl
import os
import re
import sqlite3
import subprocess
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from pathlib import Path

SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*\Z")


class CommandSchedule:
    def __init__(self, home=None, executable=None):
        self.home = Path(home or Path.home())
        self.root = self.home / ".config/autoshorts"
        self.executable = Path(
            executable or Path(__file__).resolve().parents[2] / "postar"
        )

    @contextmanager
    def database(self):
        self.root.mkdir(parents=True, exist_ok=True, mode=0o700)
        path = self.root / "command-slots.db"
        fd = os.open(path, os.O_CREAT | os.O_RDWR, 0o600)
        os.close(fd)
        os.chmod(path, 0o600)
        c = sqlite3.connect(path, timeout=10)
        c.row_factory = sqlite3.Row
        c.executescript("""
            CREATE TABLE IF NOT EXISTS slots(
                id INTEGER PRIMARY KEY, slug TEXT NOT NULL, scheduled TEXT NOT NULL,
                rehearsal INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'SCHEDULED',
                attempts INTEGER NOT NULL DEFAULT 0, exit_code INTEGER,
                note TEXT NOT NULL DEFAULT '', UNIQUE(slug,scheduled));
            CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
            INSERT OR IGNORE INTO settings VALUES('enabled','0');
        """)
        try:
            yield c
            c.commit()
        finally:
            c.close()

    def add(self, slug, when, *, rehearsal=True, reviewed=False):
        if not SLUG.fullmatch(slug):
            raise ValueError("Identificador inválido.")
        if not reviewed:
            raise ValueError("Confirme a revisão de conteúdo não explícito.")
        if when.tzinfo is None:
            raise ValueError("Horário precisa incluir fuso.")
        stamp = when.astimezone(UTC).isoformat()
        with self.database() as c:
            c.execute(
                "INSERT OR IGNORE INTO slots(slug,scheduled,rehearsal) VALUES(?,?,?)",
                (slug, stamp, int(rehearsal)),
            )
            return c.execute(
                "SELECT id FROM slots WHERE slug=? AND scheduled=?", (slug, stamp)
            ).fetchone()[0]

    def rows(self):
        with self.database() as c:
            return [
                dict(r) for r in c.execute("SELECT * FROM slots ORDER BY scheduled,id")
            ]

    def enabled(self):
        with self.database() as c:
            return (
                c.execute("SELECT value FROM settings WHERE key='enabled'").fetchone()[
                    0
                ]
                == "1"
            )

    def enable(self, value):
        with self.database() as c:
            c.execute(
                "UPDATE settings SET value=? WHERE key='enabled'", (str(int(value)),)
            )

    def cancel(self, slot):
        with self.database() as c:
            c.execute(
                "UPDATE slots SET state='CANCELLED' WHERE id=? AND state='SCHEDULED'",
                (slot,),
            )

    def resolve(self, slot):
        """Operator acknowledgement after external login or reconciliation."""
        with self.database() as c:
            row = c.execute("SELECT * FROM slots WHERE id=?", (slot,)).fetchone()
            if row is None or row["state"] not in (
                "REVIEW_REQUIRED",
                "AUTH_REQUIRED",
                "CONFIG_REQUIRED",
            ):
                raise ValueError("Selecione um slot com pendência.")
            pending = (
                self.home
                / "autoshorts-postados"
                / row["slug"]
                / "pendente-revisao.json"
            )
            if pending.exists():
                raise ValueError(
                    "Ainda há pendente-revisao.json. Reconcilie no terminal primeiro."
                )
            c.execute(
                "UPDATE slots SET state='RESOLVED',note=? WHERE id=?",
                ("Revisão manual confirmada; este slot não será repetido.", slot),
            )

    def _finish(self, slot, code, state, note, scheduled=None):
        with self.database() as c:
            c.execute(
                "UPDATE slots SET state=?,exit_code=?,note=?,"
                "scheduled=coalesce(?,scheduled) "
                "WHERE id=?",
                (state, code, note, scheduled, slot),
            )
            if code == 2:
                c.execute("UPDATE settings SET value='0' WHERE key='enabled'")

    def run_due(self, *, runner=subprocess.run, now=None):
        """Called by a desktop worker; serializes across windows/processes."""
        now = now or datetime.now(UTC)
        self.root.mkdir(parents=True, exist_ok=True, mode=0o700)
        with (self.root / "command-slots.lock").open("a") as lock:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                return None
            with self.database() as c:
                # A prior worker disappeared: never replay an uncertain operation.
                c.execute(
                    "UPDATE slots SET state='REVIEW_REQUIRED',"
                    "note='Execução interrompida; "
                    "conferir publicação antes de repetir.' WHERE state='RUNNING'"
                )
                if (
                    c.execute(
                        "SELECT value FROM settings WHERE key='enabled'"
                    ).fetchone()[0]
                    != "1"
                ):
                    return None
                blocked = {
                    r[0]
                    for r in c.execute(
                        "SELECT slug FROM slots WHERE state IN "
                        "('REVIEW_REQUIRED','AUTH_REQUIRED')"
                    )
                }
                slot = next(
                    (
                        dict(r)
                        for r in c.execute(
                            "SELECT * FROM slots WHERE state='SCHEDULED' "
                            "AND scheduled<=? "
                            "ORDER BY scheduled,id",
                            (now.astimezone(UTC).isoformat(),),
                        )
                        if r["slug"] not in blocked
                    ),
                    None,
                )
                if slot is None:
                    return None
                pending = (
                    self.home
                    / "autoshorts-postados"
                    / slot["slug"]
                    / "pendente-revisao.json"
                )
                if pending.exists():
                    c.execute(
                        "UPDATE slots SET state='REVIEW_REQUIRED',note=? WHERE id=?",
                        ("Há resultado pendente de revisão manual.", slot["id"]),
                    )
                    return slot["id"]
                # Opening a session and posting both use this profile. Also inspect
                # its Chromium singleton, since the existing opener doesn't flock.
                with (self.root / "postar.lock").open("a") as profile:
                    try:
                        fcntl.flock(profile, fcntl.LOCK_EX | fcntl.LOCK_NB)
                    except BlockingIOError:
                        return None
                    if (self.root / "perfil-privacy" / "SingletonLock").is_symlink():
                        return None
                c.execute(
                    "UPDATE slots SET state='RUNNING',attempts=attempts+1 WHERE id=?",
                    (slot["id"],),
                )
            argv = [str(self.executable), slot["slug"]]
            if slot["rehearsal"]:
                argv.append("--ensaio")
            try:
                # No timeout: don't kill generation or a publication after submission.
                # No media/captions/raw output is copied into the scheduling database.
                result = runner(
                    argv,
                    stdin=subprocess.DEVNULL,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    check=False,
                )
                code = result.returncode
            except OSError:
                code = 6
            state, note = {
                0: (
                    "REHEARSED" if slot["rehearsal"] else "COMPLETED",
                    "Comando concluído.",
                ),
                2: ("CONFIG_REQUIRED", "Revisar seletores/configuração. Fila pausada."),
                3: ("SCHEDULED", "Perfil ocupado; reagendado para daqui a 5 minutos."),
                4: ("AUTH_REQUIRED", "Login manual necessário via abrir-privacy."),
                5: (
                    "REVIEW_REQUIRED",
                    "Resultado incerto; não repetir. Conferir perfil.",
                ),
                6: (
                    "REVIEW_REQUIRED",
                    "Erro sem garantia de não publicação; revisão manual.",
                ),
                7: (
                    "REVIEW_REQUIRED",
                    "Publicado; arquivamento falhou. Reconciliar, não republicar.",
                ),
            }.get(
                code, ("REVIEW_REQUIRED", "Execução interrompida ou erro desconhecido.")
            )
            retry = (now + timedelta(minutes=5)).isoformat() if code == 3 else None
            self._finish(slot["id"], code, state, note, retry)
            return slot["id"]
