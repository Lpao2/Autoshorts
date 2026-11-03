"""Resumable creative generation with injected provider adapters."""

import hashlib
import json
import os
from pathlib import Path

from autoshorts.creative.identities import validate_identity

STEPS = ("venice_rewrite", "venice_images", "venice_video")


class ReviewRequired(RuntimeError):
    """A provider or ambiguous request requires human review."""


class CreativePipeline:
    def __init__(self, root: Path):
        self.root = root

    def create(self, situation: str, guidelines: str, *, config=None) -> Path:
        if not situation.strip() or not guidelines.strip():
            raise ValueError("Defina a situação e as diretrizes antes de criar o job.")
        persona = (config or {}).get("persona")
        if persona is not None:
            validate_identity(persona)
        job_id = hashlib.sha256(
            json.dumps(
                [2, situation, guidelines, config or {}],
                ensure_ascii=False,
                sort_keys=True,
            ).encode()
        ).hexdigest()[:24]
        folder = self.root / persona["slug"] / job_id if persona else self.root / job_id
        folder.mkdir(parents=True, exist_ok=True, mode=0o700)
        path = folder / "manifest.json"
        if not path.exists():
            payload = {
                "id": job_id,
                "schema": 4,
                "duration": (config or {}).get("duration", "15s"),
                "slug": persona["slug"] if persona else None,
                "identity_review": "REQUIRES_VISUAL_REVIEW" if persona else None,
                "config": config or {},
                "situation": situation,
                "guidelines": guidelines,
                "steps": {},
                "status": "PLANNED",
            }
            try:
                with path.open("x", encoding="utf-8") as stream:
                    json.dump(payload, stream, ensure_ascii=False, indent=2)
                path.chmod(0o600)
            except FileExistsError:
                pass
        return folder

    def run(self, folder: Path, adapters: dict, steps=STEPS):
        folder = folder.resolve()
        root = self.root.resolve()
        if folder.parent != root and folder.parent.parent != root:
            raise ValueError("Job fora da pasta configurada.")
        lock = folder / ".lock"
        try:
            fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        except FileExistsError:
            raise ReviewRequired(
                "Job ocupado; confira o processo antes de retomar."
            ) from None
        os.close(fd)
        try:
            path = folder / "manifest.json"
            data = json.loads(path.read_text())
            for step in steps:
                previous = data["steps"].get(step, {})
                if previous.get("state") == "DONE":
                    for item in previous.get("files", []):
                        artifact = folder / item["name"]
                        if (
                            hashlib.sha256(artifact.read_bytes()).hexdigest()
                            != item["sha256"]
                        ):
                            raise ReviewRequired("Artefato ausente ou alterado.")
                    continue
                resumable_video = step == "venice_video" and (
                    previous.get("remote")
                    or previous.get("clips")
                    or previous.get("assembled")
                    or previous.get("plan")
                )
                if (
                    previous.get("state") in ("RUNNING", "UNCERTAIN")
                    and not resumable_video
                ):
                    raise ReviewRequired("Pedido anterior incerto; não será reenviado.")
                if step not in adapters:
                    data["status"] = "NEEDS_CONFIGURATION"
                    self.save(path, data)
                    return data
                data["steps"][step] = {
                    **previous,
                    "state": previous.get("state", "PENDING")
                    if step == "venice_video"
                    else "RUNNING",
                }
                data["status"] = step
                self.save(path, data)
                try:
                    result = adapters[step](data, folder)
                    # Adapters return text and local files, never credentials.
                    files = []
                    for name in result.get("files", []):
                        artifact = (folder / name).resolve()
                        if (
                            not artifact.is_relative_to(folder)
                            or not artifact.is_file()
                        ):
                            raise ValueError("Artefato fora do job ou inexistente.")
                        files.append(
                            {
                                "name": str(artifact.relative_to(folder)),
                                "sha256": hashlib.sha256(
                                    artifact.read_bytes()
                                ).hexdigest(),
                            }
                        )
                    if step in ("venice_images", "venice_video") and not files:
                        raise ValueError("Geração não entregou arquivo local.")
                    if step == "venice_rewrite" and not result.get("text", "").strip():
                        raise ValueError("Prompt vazio.")
                    data["steps"][step] = {
                        **data["steps"][step],
                        "state": "DONE",
                        "text": result.get("text"),
                        "usage": result.get("usage"),
                        "files": files,
                    }
                    self.save(path, data)
                except Exception as exc:
                    if data["steps"][step].get("state") != "REJECTED":
                        data["steps"][step]["state"] = "UNCERTAIN"
                    data["steps"][step]["error"] = str(exc)[:300]
                    data["status"] = "NEEDS_HUMAN"
                    self.save(path, data)
                    raise ReviewRequired(
                        f"Etapa interrompida: {exc}"
                    ) from exc
            data["status"] = "VIDEO_READY" if "venice_video" in steps else "IMAGE_READY"
            self.save(path, data)
            return data
        finally:
            lock.unlink(missing_ok=True)

    @staticmethod
    def save(path, data):
        temporary = path.with_suffix(".tmp")
        with temporary.open("w", encoding="utf-8") as stream:
            json.dump(data, stream, ensure_ascii=False, indent=2)
            stream.flush()
            os.fsync(stream.fileno())
        temporary.chmod(0o600)
        temporary.replace(path)
