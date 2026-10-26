"""New-platform secrets: Linux keyring first; file fallback is explicit."""

from __future__ import annotations

import json
import os
from pathlib import Path

from autoshorts.credential_store import FilesystemCredentialStore


def cloudflare_email_token() -> str:
    """Read the existing libsecret item; never pass a secret as process arguments."""
    import subprocess

    try:
        result = subprocess.run(
            [
                "secret-tool",
                "lookup",
                "application",
                "autoshorts",
                "service",
                "cloudflare-email-routing",
            ],
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        raise RuntimeError("CLOUDFLARE_SECRET_UNAVAILABLE") from None
    if result.returncode or not result.stdout.strip():
        raise RuntimeError("CLOUDFLARE_SECRET_UNAVAILABLE")
    return result.stdout.strip()


class AccountCredentials:
    def __init__(self, *, backend: str = "keyring", root: Path | None = None):
        if backend not in {"keyring", "file"}:
            raise ValueError(
                "Credentials backend must be keyring or explicitly configured file."
            )
        self.backend = backend
        if backend == "file" and root is None:
            raise ValueError(
                "Explicit credential directory required for file fallback."
            )
        self.files = FilesystemCredentialStore(root) if backend == "file" else None

    @classmethod
    def configured(cls):
        backend = os.getenv("AUTOSHORTS_MP_CREDENTIAL_BACKEND", "keyring")
        root = os.getenv("AUTOSHORTS_MP_CREDENTIAL_DIR")
        return cls(backend=backend, root=Path(root) if root else None)

    def write(self, account_id: str, payload: dict) -> str:
        FilesystemCredentialStore._validate_id(account_id)
        encoded = json.dumps(payload)
        if self.files:
            return "file:" + self.files.write(account_id, encoded)
        try:
            import keyring

            if keyring.get_keyring().priority <= 0:
                raise RuntimeError("No secure system keyring available.")
            keyring.set_password("autoshorts-platform-accounts", account_id, encoded)
        except Exception:
            raise RuntimeError(
                "Secure keyring unavailable; configure an explicit fallback."
            ) from None
        return "keyring:" + account_id

    def read(self, ref: str) -> dict:
        backend, identifier = ref.split(":", 1)
        if backend == "file" and self.files:
            return json.loads(self.files.read(identifier))
        if backend == "keyring" and self.backend == "keyring":
            import keyring

            value = keyring.get_password("autoshorts-platform-accounts", identifier)
            if value:
                return json.loads(value)
        raise ValueError("Credential missing or backend mismatch.")

    def delete(self, ref: str):
        backend, identifier = ref.split(":", 1)
        if backend == "file" and self.files:
            self.files.delete(identifier)
        elif backend == "keyring" and self.backend == "keyring":
            import keyring

            keyring.delete_password("autoshorts-platform-accounts", identifier)
