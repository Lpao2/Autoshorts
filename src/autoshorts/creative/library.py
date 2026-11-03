"""Independent, bounded creative brief sampler. Never generates media."""

import argparse
import fcntl
import hashlib
import json
import os
import random
import re
import sys
from datetime import UTC, datetime
from pathlib import Path

from autoshorts.creative.identities import ModelLibrary, atomic_json, check_slug

AXES = ("cenarios", "poses", "enquadramentos", "roupa", "intensidade", "luz")
GENITAL = {"R01", "R02", "R06", "R09", "R12"}
SURFACES = {"cama", "chao", "assento", "agua", "parede", "qualquer"}
SIGNATURES = {"cenarios": "cenarios_assinatura", "poses": "poses_assinatura"}
MAX_ATTEMPTS = 40


INTENSITIES = {"I1": "soft", "I2": "moderate", "I3": "intense"}
SUPPORT = {"cama", "chao", "assento"}
SUPPORTED_POSE = re.compile(
    r"\b(?:lying|reclining|kneeling|kneel|deitad\w*|ajoelhad\w*)\b",
    re.IGNORECASE,
)


def intensity_level(row):
    level = INTENSITIES.get(row["id"], row.get("en"))
    if level not in ("soft", "moderate", "intense"):
        raise ValueError("Intensidade precisa mapear para soft, moderate ou intense.")
    return level


def framing_compatible(scene, framing, pose=None):
    # Views/orientations deliberately do not participate in compatibility.
    if set(scene["classes"]) & set(framing.get("bloqueia", [])):
        return False
    return pose is None or pose["id"] not in framing.get("poses_bloqueadas", [])


def compatible(scene, pose):
    posture = " ".join([pose.get("en", ""), pose.get("label", ""), *pose["classes"]])
    if SUPPORTED_POSE.search(posture) and not set(scene["classes"]) & SUPPORT:
        return False
    if scene.get("so_apoio") and pose.get("postura") == "em_pe":
        return False
    scene_classes = set(scene["classes"]) & SURFACES
    pose_classes = set(pose["classes"]) & SURFACES
    return (
        "qualquer" in scene_classes
        or "qualquer" in pose_classes
        or bool(scene_classes & pose_classes)
    )


class BriefLibrary:
    def __init__(self, root, model, rng=None):
        self.root, self.model = Path(root), model
        self.slug = check_slug(model["slug"])
        self.rng = rng or random.SystemRandom()
        self.axes = {}
        for axis in AXES:
            rows = json.loads((self.root / (axis + ".json")).read_text())
            if not isinstance(rows, list) or not rows:
                raise ValueError(f"Eixo {axis}: esperado array não vazio.")
            by_id = {}
            for row in rows:
                if not isinstance(row, dict) or not isinstance(row.get("id"), str):
                    raise ValueError(f"Eixo {axis}: item sem id textual.")
                identifier = row["id"]
                if not identifier or identifier in by_id:
                    raise ValueError(f"Eixo {axis}: id vazio ou duplicado.")
                if axis != "intensidade" and (
                    not isinstance(row.get("en"), str) or not row["en"].strip()
                ):
                    raise ValueError(f"Eixo {axis}: item {identifier} sem en.")
                if axis == "intensidade" and not isinstance(row.get("label"), str):
                    raise ValueError("Eixo intensidade: label obrigatório.")
                if axis == "intensidade":
                    intensity_level(row)
                if axis == "enquadramentos":
                    for field in ("bloqueia", "poses_bloqueadas"):
                        if not isinstance(row.get(field, []), list) or not all(
                            isinstance(value, str) and value
                            for value in row.get(field, [])
                        ):
                            raise ValueError(
                                f"Enquadramento {identifier}: {field} inválido."
                            )
                    if not set(row.get("bloqueia", [])) <= SURFACES:
                        raise ValueError(
                            f"Enquadramento {identifier}: superfície inválida."
                        )
                if axis in ("cenarios", "poses"):
                    classes = row.get("classes")
                    if (
                        not isinstance(classes, list)
                        or not classes
                        or not all(isinstance(c, str) and c for c in classes)
                        or not set(classes) & SURFACES
                    ):
                        raise ValueError(
                            f"Eixo {axis}: classes de superfície inválidas."
                        )
                if axis == "poses" and (
                    not isinstance(row.get("movimento"), str)
                    or not row["movimento"].strip()
                ):
                    raise ValueError(f"Pose {identifier}: movimento obrigatório.")
                by_id[identifier] = row
            self.axes[axis] = by_id
        for framing in self.axes["enquadramentos"].values():
            if any(
                identifier not in self.axes["poses"]
                for identifier in framing.get("poses_bloqueadas", [])
            ):
                raise ValueError(
                    f"Enquadramento {framing['id']}: pose bloqueada inexistente."
                )
        for axis, field in SIGNATURES.items():
            values = model.get(field, [])
            if not isinstance(values, list) or not all(
                isinstance(v, str) for v in values
            ):
                raise ValueError(f"{field}: esperado array de IDs.")
            if any(value not in self.axes[axis] for value in values):
                raise ValueError(f"{field}: id de assinatura inexistente.")
        self.history_path = self.root / "historico" / (self.slug + ".json")
        self.queue_path = self.root / "fila" / (self.slug + ".json")
        self.journal_path = self.root / ("." + self.slug + ".transaction.json")

    def pick(self, axis, values):
        signature = self.model.get(SIGNATURES.get(axis, ""), [])
        return self.rng.choices(
            values,
            weights=[2 if value["id"] in signature else 1 for value in values],
            k=1,
        )[0]

    @staticmethod
    def combination(axes):
        return tuple(axes[axis] for axis in AXES)

    def draw(self, records, intensidade=None, trava=None, situacao_unica=False):
        available = {}
        for axis, rows in self.axes.items():
            window = 0 if situacao_unica else (5 if len(rows) >= 6 else 1)
            recent = (
                {record["axes"][axis] for record in records[-window:]}
                if window
                else set()
            )
            available[axis] = [
                row for identifier, row in rows.items() if identifier not in recent
            ]
            if not available[axis] and not (axis == "intensidade" and intensidade is not None):
                return None, {
                    "reason": "VARIETY_EXHAUSTED",
                    "axis": axis,
                    "attempts": 0,
                }
        alvo_nivel = None
        if intensidade is not None:
            alvo_nivel = INTENSITIES.get(intensidade.upper(), intensidade).lower()
            pool = [r for r in available["roupa"] if alvo_nivel in r.get("niveis", [])]
            if pool:
                available["roupa"] = pool
        locked = getattr(self, "_travados", None) or {}
        if getattr(self, "_trava_path", None) is None:
            self._trava_path = self.root / "trava" / f"{self.slug}.json"
        for axis, row in locked.items():
            if axis != "roupa":
                available[axis] = [row]
        # Choose scene ONCE. An incompatible pose may never replace the scene.
        scene = self.pick("cenarios", available["cenarios"])
        roupa = self.pick("roupa", available["roupa"])
        exige_genital = roupa["id"] in GENITAL
        framings = [
            row
            for row in available["enquadramentos"]
            if framing_compatible(scene, row)
            and (not exige_genital or row.get("genitais"))
        ]
        framing = self.pick("enquadramentos", framings) if framings else None
        exact = {self.combination(record["axes"]) for record in records}
        reason = "NO_COMPATIBLE_POSE"
        anterior = records[-1].get("postura") if records else None
        for _attempt in range(1, MAX_ATTEMPTS + 1):
            pose = self.pick("poses", available["poses"])
            if _attempt <= 12 and anterior and pose.get("postura") == anterior:
                continue
            if not compatible(scene, pose):
                continue
            if not framings:
                reason = "NO_COMPATIBLE_FRAMING"
                continue
            if not framing_compatible(scene, framing, pose):
                reason = "POSE_BLOCKED_BY_FRAMING"
                continue
            chosen = {
                "cenarios": scene,
                "poses": pose,
                "enquadramentos": framing,
                "roupa": roupa,
            }
            for axis in ("intensidade", "luz"):
                chosen[axis] = self.pick(axis, available[axis])
            if trava:
                for eixo, valor in trava.items():
                    alvo = [row for row in self.axes[eixo].values() if row["id"] == valor]
                    if alvo:
                        chosen[eixo] = alvo[0]
            permitido = {
                axis: row
                for axis, row in locked.items()
                if axis != "roupa"
                or situacao_unica
                or (alvo_nivel is not None and alvo_nivel in row.get("niveis", []))
            }
            if permitido:
                chosen.update(permitido)
            elif situacao_unica:
                self._travados = {
                    axis: chosen[axis] for axis in ("cenarios", "roupa", "luz")
                }
                try:
                    self._trava_path.parent.mkdir(parents=True, exist_ok=True)
                    self._trava_path.write_text(
                        json.dumps(
                            {
                                "data": getattr(self, "_trava_data", None)
                                or __import__("datetime").date.today().isoformat(),
                                "axes": {
                                    axis: row["id"]
                                    for axis, row in self._travados.items()
                                },
                            }
                        )
                    )
                    os.chmod(self._trava_path, 0o600)
                except OSError:
                    pass
            if intensidade is not None:
                nivel = INTENSITIES.get(intensidade.upper(), intensidade).lower()
                forçado = [row for row in self.axes["intensidade"].values() if row["id"] == intensidade or intensity_level(row) == nivel]
                if not forçado:
                    return None, {"reason": "INTENSIDADE_INEXISTENTE"}
                chosen["intensidade"] = forçado[0]
            axes = {axis: row["id"] for axis, row in chosen.items()}
            if self.combination(axes) in exact:
                reason = "EXACT_REPEAT"
                continue
            brief = (
                ". ".join(
                    chosen[axis]["en"].strip().rstrip(".")
                    for axis in ("enquadramentos", "cenarios", "roupa", "poses", "luz")
                )
                + ". intensity: "
                + intensity_level(chosen["intensidade"])
            )
            identity = self.model.get("identidade", "")
            motion = pose["movimento"]
            if identity and (identity in brief or identity in motion):
                reason = "IDENTITY_PRESENT_IN_LIBRARY_TEXT"
                continue
            payload = {
                "slug": self.slug,
                "axes": axes,
                "brief": brief,
                "movimento": motion,
                "postura": pose.get("postura"),
            }
            payload["id"] = hashlib.sha256(
                json.dumps(
                    payload,
                    sort_keys=True,
                    ensure_ascii=False,
                ).encode()
            ).hexdigest()[:24]
            return payload, None
        return None, {
            "reason": reason,
            "attempts": MAX_ATTEMPTS,
            "cenario_id": scene["id"],
        }

    def history(self):
        # An interrupted commit is treated as reserved even in a read-only dry-run.
        if self.journal_path.exists():
            return json.loads(self.journal_path.read_text())["history"]
        if not self.history_path.exists():
            return []
        raw = json.loads(self.history_path.read_text())
        records = raw if isinstance(raw, list) else raw["records"]
        for record in records:
            if not isinstance(record, dict) or not all(
                isinstance(record.get("axes", {}).get(axis), str) for axis in AXES
            ):
                raise ValueError("Histórico inválido; não foi sobrescrito.")
        return records

    def recover(self):
        if self.journal_path.exists():
            journal = json.loads(self.journal_path.read_text())
            if journal.get("queue") is not None:
                atomic_json(self.queue_path, journal["queue"])
            atomic_json(
                self.history_path, {"version": 1, "records": journal["history"]}
            )
            self.journal_path.unlink()

    def sample(self, count, *, intensidades=None, trava=None, situacao_unica=False, trava_data=None, dry_run=False, queue=False, emit=None):
        if type(count) is not int or not 1 <= count <= 1000:
            raise ValueError("qtd deve estar entre 1 e 1000.")
        if intensidades is not None and len(intensidades) != count:
            raise ValueError("intensidades deve ter o mesmo tamanho de count.")
        if intensidades:
            intensidades = [item.upper() for item in intensidades]
        self._travados = None
        self._trava_data = trava_data or __import__("datetime").date.today().isoformat()
        trava_path = self.root / "trava" / f"{self.slug}.json"
        self._trava_path = trava_path
        if situacao_unica:
            try:
                salvo = json.loads(trava_path.read_text())
                if salvo.get("data") == self._trava_data:
                    self._travados = {}
                    for eixo, ident in salvo["axes"].items():
                        linha = [
                            row
                            for row in self.axes.get(eixo, {}).values()
                            if row["id"] == ident
                        ]
                        if linha:
                            self._travados[eixo] = linha[0]
            except (OSError, ValueError, KeyError):
                self._travados = None
        lock = None
        if not dry_run:
            lock = (self.root / ("." + self.slug + ".lock")).open("a")
            try:
                os.chmod(lock.name, 0o600)
                fcntl.flock(lock, fcntl.LOCK_EX)
                self.recover()
            except BaseException:
                lock.close()
                raise
        try:
            records = list(self.history())
            briefs, skipped = [], []
            for index in range(count):
                alvo = intensidades[index] if intensidades else None
                brief, failure = self.draw(records, alvo, trava, situacao_unica)
                if brief is None:
                    skipped.append({"index": index + 1, **failure})
                    continue
                briefs.append(brief)
                records.append({**brief, "used_at": datetime.now(UTC).isoformat()})
            result = {
                "slug": self.slug,
                "briefs": briefs,
                "skipped": skipped,
                "dry_run": dry_run,
                "queued": len(briefs) if queue else 0,
            }
            # A failed stdout consumer never consumes history. Queues commit on disk.
            if emit is not None and not queue:
                emit(result)
            if not dry_run:
                if briefs:
                    pending = None
                    if queue:
                        pending = (
                            json.loads(self.queue_path.read_text())
                            if self.queue_path.exists()
                            else []
                        )
                        pending += [{**brief, "state": "PENDING"} for brief in briefs]
                    atomic_json(
                        self.journal_path, {"history": records, "queue": pending}
                    )
                    self.recover()
                if skipped:
                    log = self.root / "registros" / (self.slug + ".json")
                    previous = json.loads(log.read_text()) if log.exists() else []
                    atomic_json(
                        log,
                        previous
                        + [
                            {
                                "at": datetime.now(UTC).isoformat(),
                                **failure,
                            }
                            for failure in skipped
                        ],
                    )
            return result
        finally:
            if lock is not None:
                lock.close()


def main(argv=None):
    parser = argparse.ArgumentParser(description="Sortear briefs sem gerar mídia")
    parser.add_argument("--modelo", required=True)
    parser.add_argument("--qtd", type=int, default=1)
    parser.add_argument("--intensidades")
    parser.add_argument("--situacao-unica", action="store_true")
    parser.add_argument("--trava-data", help="Data AAAA-MM-DD da trava.")
    parser.add_argument("--json", action="store_true")
    parser.add_argument("--fila", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument(
        "--library", type=Path, default=Path("/srv/autoshorts/config/library")
    )
    parser.add_argument(
        "--models", type=Path, default=Path("/srv/autoshorts/config/models")
    )
    args = parser.parse_args(argv)
    intensidades = args.intensidades.split(",") if args.intensidades else None

    def emit(result):
        if args.json:
            print(json.dumps(result, ensure_ascii=False, indent=2), flush=True)
        else:
            for brief in result["briefs"]:
                print(
                    f"[{brief['id']}] {brief['brief']}\n"
                    f"Movimento: {brief['movimento']}",
                    flush=True,
                )
            for failure in result["skipped"]:
                print(
                    f"Pulado {failure['index']}: {failure['reason']} "
                    f"({failure['attempts']} tentativas)",
                    file=sys.stderr,
                )

    try:
        card = ModelLibrary(args.models).read(args.modelo)
        library = BriefLibrary(args.library, card)
        result = library.sample(
            args.qtd,
            intensidades=intensidades,
            situacao_unica=args.situacao_unica,
            trava_data=args.trava_data,
            dry_run=args.dry_run,
            queue=args.fila,
            emit=emit
        )
        if args.fila:
            summary = {k: v for k, v in result.items() if k != "briefs"}
            print(
                json.dumps(summary, ensure_ascii=False)
                if args.json
                else f"{result['queued']} briefs "
                + (
                    "simulados; fila e histórico intactos."
                    if args.dry_run
                    else "enfileirados; nenhuma geração iniciada."
                )
            )
        return 0 if len(result["briefs"]) == args.qtd else 1
    except ValueError as exc:
        print(f"Sorteio não concluído: {exc}", file=sys.stderr)
        return 2
    except (OSError, KeyError, TypeError) as exc:
        print(
            f"Sorteio não concluído: confira eixos, IDs de assinatura e histórico."
            f" [{type(exc).__name__}: {exc}]",
            file=sys.stderr,
        )
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
