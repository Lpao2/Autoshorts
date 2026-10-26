"""Optional expiring, job-scoped HTTPS origin behind a user-managed proxy."""

from __future__ import annotations

import hashlib
import hmac
import os
import re
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


def secret() -> bytes:
    value = os.environ.get("AUTOSHORTS_MP_DELIVERY_SECRET", "")
    if len(value) < 32:
        raise ValueError(
            "Configure a random delivery secret of at least 32 characters."
        )
    return value.encode()


def signed_url(job_id: str, origin: str, *, ttl: int = 3600) -> str:
    parsed = urlparse(origin)
    if parsed.scheme != "https" or not parsed.netloc or parsed.query or parsed.fragment:
        raise ValueError("An externally reachable HTTPS origin is required.")
    if not re.fullmatch(r"[a-f0-9-]{36}", job_id) or not 60 <= ttl <= 86400:
        raise ValueError("Invalid job or delivery expiry.")
    expiry = int(time.time()) + ttl
    path = f"/media/{job_id}/{expiry}"
    signature = hmac.new(secret(), path.encode(), hashlib.sha256).hexdigest()
    return origin.rstrip("/") + path + "/" + signature


def resolve_request(db_path: Path, request_path: str) -> Path:
    parts = urlparse(request_path).path.split("/")
    if len(parts) != 5 or parts[1] != "media" or not parts[3].isdigit():
        raise ValueError("Not found.")
    expiry = int(parts[3])
    if not time.time() < expiry <= time.time() + 86400:
        raise ValueError("Expired.")
    expected = hmac.new(
        secret(), f"/media/{parts[2]}/{expiry}".encode(), hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(expected, parts[4]):
        raise ValueError("Invalid signature.")
    with sqlite3.connect(f"file:{db_path}?mode=ro", uri=True) as db:
        row = db.execute(
            "SELECT a.master_path FROM mp_jobs j JOIN mp_assets a ON a.id=j.asset_id "
            "WHERE j.id=? AND j.state NOT IN('PUBLISHED','CANCELLED')",
            (parts[2],),
        ).fetchone()
    if not row:
        raise ValueError("Delivery revoked.")
    return Path(row[0]).resolve(strict=True)


def serve(db_path: Path, *, port: int):
    secret()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass  # Signed delivery URLs must never appear in logs.

        def do_HEAD(self):
            self.deliver(head=True)

        def do_GET(self):
            self.deliver(head=False)

        def deliver(self, head):
            try:
                path = resolve_request(db_path, self.path)
                size = path.stat().st_size
                start, end = 0, size - 1
                requested = self.headers.get("Range")
                if requested:
                    match = re.fullmatch(r"bytes=(\d+)-(\d*)", requested)
                    if not match:
                        self.send_error(416)
                        return
                    start = int(match[1])
                    end = min(int(match[2]) if match[2] else end, end)
                    if start > end:
                        self.send_error(416)
                        return
                self.send_response(206 if requested else 200)
                self.send_header("Content-Type", "video/mp4")
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Cache-Control", "private, no-store")
                self.send_header("Content-Length", str(end - start + 1))
                if requested:
                    self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                self.end_headers()
                if not head:
                    with path.open("rb") as stream:
                        stream.seek(start)
                        remaining = end - start + 1
                        while remaining:
                            chunk = stream.read(min(1024 * 1024, remaining))
                            if not chunk:
                                break
                            self.wfile.write(chunk)
                            remaining -= len(chunk)
            except (ValueError, OSError, sqlite3.Error):
                self.send_error(404)

    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
