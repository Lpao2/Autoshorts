# ruff: noqa: E501
"""Explicit, resumable branding rollout using existing assets and YouTube service."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shlex
import shutil
import subprocess
import time
from pathlib import Path
from uuid import uuid4

from autoshorts.branding_package import validate_package
from autoshorts.channel_library import ChannelLibrary, local_state_root

REMOTE = """import json,sys,hashlib
from pathlib import Path
import autoshorts.branding_rollout_remote as rollout
import autoshorts.youtube_branding as branding
request=json.load(sys.stdin)
if rollout.RECOVERY_VERSION!=request['version']: raise ValueError('Recovery version mismatch')
for module,key in ((rollout,'remote_sha256'),(branding,'branding_sha256')):
 if hashlib.sha256(Path(module.__file__).read_bytes()).hexdigest()!=request[key]: raise ValueError('Installed code hash mismatch')
base=Path('/srv/autoshorts/data/branding-rollouts')
if request['action'] not in {'inspect','ensure_stage','file_status','commit_file','promote','apply','verify','reconcile'}: raise ValueError('Unsupported operation')
if request['action']=='apply' and request.get('authorized_apply') is not True: raise ValueError('Explicit apply authorization missing')
if request['action'] in {'inspect','ensure_stage','file_status','commit_file','promote'}:
 print(json.dumps(rollout.transfer_action(base,request)))
else:
 checked=rollout.inspect_bundle(base,request['job'])
 if not checked['target']['exists']:
  print(json.dumps(dict(stage='NOT_STARTED',job_id=request['job']['job_id'],next_safe_action='EXPLICIT_APPLY_REQUIRED',transport=checked)))
 elif not checked['target']['valid']:
  raise ValueError('Canonical bundle hash mismatch; no operation')
 else:
  from autoshorts.state_store import StateStore
  from autoshorts.credential_store import FilesystemCredentialStore
  with StateStore('/srv/autoshorts/data/autoshorts.db') as state:
   operation=rollout.reconcile if request['action'] in {'verify','reconcile'} else rollout.apply
   result=operation(base/request['job']['job_id'],Path('/srv/autoshorts/config/automation.local.json'),state,FilesystemCredentialStore('/srv/autoshorts/credentials'))
   print(json.dumps(result))
"""


def safe_diagnostic(value):
    if isinstance(value, bytes):
        value = value.decode(errors="replace")
    value = value or ""
    value = re.sub(
        r"(?i)(authorization[=:\s]+)(?:Bearer|Basic)\s+\S+", r"\1[REDACTED]", value
    )
    value = re.sub(r"(?i)Bearer\s+\S+", "Bearer [REDACTED]", value)
    value = re.sub(
        r"""(?i)(["']?(?:access_token|refresh_token|api_key|authorization|client_secret|password|token)["']?[=:\s]+)(?:["'][^"']*["']|[^\s,;]+)""",
        r"\1[REDACTED]",
        value,
    )
    value = re.sub(
        r"-----BEGIN [^-]*PRIVATE KEY-----.*?-----END [^-]*PRIVATE KEY-----",
        "[REDACTED PRIVATE KEY]",
        value,
        flags=re.S,
    )
    return value[-12000:]


def evidence(bundle, kind, data):
    folder = Path(bundle) / "diagnostics"
    folder.mkdir(exist_ok=True, mode=0o700)
    path = folder / (str(time.time_ns()) + "-" + kind + ".json")
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2))
    path.chmod(0o600)


def rpc(bundle, job, action, **kwargs):
    from autoshorts import branding_rollout_remote, youtube_branding

    request = dict(
        job=job,
        action=action,
        version=branding_rollout_remote.RECOVERY_VERSION,
        remote_sha256=digest(Path(branding_rollout_remote.__file__)),
        branding_sha256=digest(Path(youtube_branding.__file__)),
        **kwargs,
    )
    opts = [
        "-o",
        "BatchMode=yes",
        "-o",
        "StrictHostKeyChecking=yes",
        "-o",
        "ConnectTimeout=15",
    ]
    result = subprocess.run(
        [
            "ssh",
            *opts,
            "servidor",
            "/srv/projects/autoshorts/.venv/bin/python -c " + shlex.quote(REMOTE),
        ],
        input=json.dumps(request),
        text=True,
        capture_output=True,
        timeout=300,
    )
    evidence(
        bundle,
        action,
        dict(
            exit_status=result.returncode,
            stdout=safe_diagnostic(result.stdout),
            stderr=safe_diagnostic(result.stderr),
        ),
    )
    if result.returncode:
        raise RuntimeError(
            f"Operação {action} falhou; detalhes sanitizados em {bundle}/diagnostics"
        )
    return json.loads(result.stdout)


def synchronize_bundle(bundle, job, *, call=None, run=None):
    """Reuse a hash-verified canonical/staged bundle; never overwrite history."""
    call = call or (lambda action, **kw: rpc(bundle, job, action, **kw))
    run = run or subprocess.run
    status = call("inspect")
    if status["target"]["exists"]:
        if not status["target"]["valid"]:
            raise ValueError(
                "Canonical bundle hash mismatch; preserve and repair manually"
            )
        return status
    status = call("ensure_stage")
    remote_stage = "/srv/autoshorts/data/branding-rollouts/." + job["job_id"] + ".part"
    opts = [
        "-o",
        "BatchMode=yes",
        "-o",
        "StrictHostKeyChecking=yes",
        "-o",
        "ConnectTimeout=15",
    ]
    for name in ("logo.png", "banner.png", "profile.json", "job.json"):
        expected = digest(Path(bundle) / name)
        known = status["stage"]["files"][name]
        if known["sha256"] == expected:
            continue
        incoming = ".upload-" + uuid4().hex
        before = call("file_status", incoming=incoming, name=name)
        if before["exists"]:
            raise ValueError("Fresh incoming file unexpectedly exists")
        try:
            result = run(
                [
                    "scp",
                    *opts,
                    str(Path(bundle) / name),
                    "servidor:" + remote_stage + "/" + incoming,
                ],
                text=True,
                capture_output=True,
                timeout=180,
            )
            diagnostic = dict(
                exit_status=result.returncode,
                stdout=safe_diagnostic(result.stdout),
                stderr=safe_diagnostic(result.stderr),
            )
        except subprocess.TimeoutExpired as error:
            diagnostic = dict(
                exit_status=None,
                timeout=True,
                stdout=safe_diagnostic(error.stdout),
                stderr=safe_diagnostic(error.stderr),
            )
        after = call("file_status", incoming=incoming, name=name)
        matches = after["sha256"] == expected
        evidence(
            bundle,
            "scp",
            dict(
                name=name,
                expected_sha256=expected,
                before=before,
                after=after,
                bytes_verified=matches,
                **diagnostic,
            ),
        )
        if not matches:
            raise RuntimeError(
                f"SCP de {name} não foi confirmado por hash; arquivo parcial preservado"
            )
        call("commit_file", incoming=incoming, name=name, sha256=expected)
    return call("promote")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def prepare_folder(output, library, validation):
    output = Path(output).resolve()
    if output.exists():
        raise ValueError("Use uma pasta nova para preservar a entrega anterior")
    output.mkdir(parents=True)
    by_slug = {r["slug"]: r for r in validation["channels"]}
    for i, p in enumerate(library.list(), 1):
        folder = output / f"{i:02d}-{p.slug}"
        folder.mkdir()
        row = p.record
        for role in ("logo", "banner"):
            shutil.copy2(
                by_slug[p.slug]["assets"][role]["path"], folder / (role + ".png")
            )
        (folder / "descricao.txt").write_text(row["descricao_proposta"])
        (folder / "nome.txt").write_text(p.name)
        (folder / "handle-sugerido.txt").write_text(
            row.get("handle_sugerido", "")
            + "\nDisponibilidade não verificada; não trocar automaticamente se indisponível.\n"
        )
        (folder / "canal.json").write_text(
            json.dumps(
                dict(
                    slug=p.slug,
                    name=p.name,
                    youtube_id=p.youtube_id,
                    uuid=p.channel_id,
                    conta=p.oauth_identity,
                    profile_sha256=p.fingerprint,
                ),
                ensure_ascii=False,
                indent=2,
            )
        )
        (folder / "LEIA-ME.md").write_text(
            f"# {p.name}\n\nID: `{p.youtube_id}`\nConta: {p.oauth_identity}\n\nStudio: https://studio.youtube.com/channel/{p.youtube_id}/editing/profile\n\n1. Confirme o ID no endereço.\n2. Foto: carregar logo.png e conferir o corte circular.\n3. Nome: usar nome.txt se diferente.\n4. Handle: sugestão somente se disponível.\n5. Banner e descrição: o comando aplica via API; arquivos presentes para conferência/manual.\n6. Publicar apenas as mudanças de perfil. Não publicar vídeos nem ativar produção.\n"
        )
    ids = [p.youtube_id for p in library.list() if p.slug != "grana-clara"]
    (output / "proximos-18.json").write_text(json.dumps(ids, indent=2))
    (output / "checksums.json").write_text(
        json.dumps(
            {
                str(p.relative_to(output)): digest(p)
                for p in output.rglob("*")
                if p.is_file()
            },
            indent=2,
        )
    )
    return output


def apply_one(
    profile, validation, state_root, *, verify_only=False, reconcile_only=False
):
    if verify_only or reconcile_only:
        matches = []
        if Path(state_root).exists():
            for path in Path(state_root).glob("branding-*/job.json"):
                cached = json.loads(path.read_text())
                if (
                    cached.get("youtube_id") == profile.youtube_id
                    and cached.get("channel_id") == profile.channel_id
                ):
                    matches.append((path.parent, cached))
        if len(matches) > 1:
            raise ValueError(
                "Mais de um job para esse ID; reconcilie explicitamente os recibos antes de continuar"
            )
        if matches:
            bundle, job = matches[0]
            receipt = rpc(bundle, job, "verify" if verify_only else "reconcile")
            from autoshorts.branding_rollout_remote import save_receipt

            save_receipt(bundle / "receipt.json", receipt)
            return receipt
    assets = next(c for c in validation["channels"] if c["slug"] == profile.slug)[
        "assets"
    ]
    serialized = json.dumps(profile.record, ensure_ascii=False, sort_keys=True).encode()
    inputs = dict(
        profile=hashlib.sha256(serialized).hexdigest(),
        logo=assets["logo"]["sha256"],
        banner=assets["banner"]["sha256"],
    )
    job_id = (
        "branding-"
        + hashlib.sha256(json.dumps(inputs, sort_keys=True).encode()).hexdigest()[:24]
    )
    bundle = Path(state_root) / job_id
    bundle.mkdir(parents=True, exist_ok=True, mode=0o700)
    for role in ("logo", "banner"):
        target = bundle / (role + ".png")
        if not target.exists():
            shutil.copy2(assets[role]["path"], target)
        if digest(target) != assets[role]["sha256"]:
            raise ValueError("Local bundle checksum mismatch")
    path = bundle / "profile.json"
    if path.exists() and path.read_bytes() != serialized:
        raise ValueError("Local profile drift")
    if not path.exists():
        path.write_bytes(serialized)
    job = dict(
        schema_version=1,
        job_id=job_id,
        youtube_id=profile.youtube_id,
        channel_id=profile.channel_id,
        source_package_sha256=validation["manifest_sha256"],
        files={
            name: digest(bundle / name)
            for name in ("logo.png", "banner.png", "profile.json")
        },
    )
    path = bundle / "job.json"
    if path.exists():
        previous = json.loads(path.read_text())
        if any(
            previous.get(k) != job[k]
            for k in ("job_id", "youtube_id", "channel_id", "files")
        ):
            raise ValueError("Immutable local job mismatch")
        job = previous
    else:
        path.write_text(json.dumps(job, sort_keys=True))
    if verify_only or reconcile_only:
        receipt = rpc(bundle, job, "verify" if verify_only else "reconcile")
    else:
        synchronize_bundle(bundle, job)
        receipt = rpc(bundle, job, "apply", authorized_apply=True)
    from autoshorts.branding_rollout_remote import save_receipt

    save_receipt(bundle / "receipt.json", receipt)
    if verify_only or reconcile_only or not receipt.get("api_verified"):
        return receipt
    import base64

    from autoshorts.creative.remote.common import file_lock
    from autoshorts.creative_channels import DEFAULT_PROFILES
    from autoshorts.remote_worker import atomic

    target = DEFAULT_PROFILES
    target.parent.mkdir(parents=True, exist_ok=True)
    with file_lock(target.with_suffix(".lock")):
        registry = (
            json.loads(target.read_text())
            if target.exists()
            else dict(schema_version=1, channels={})
        )
        if registry.get("schema_version") != 1:
            raise ValueError("Unsupported worker registry")
        backup = bundle / "worker-registry-before.json"
        if not backup.exists():
            atomic(backup, registry)
        selected = registry["channels"].get(profile.channel_id, {})
        selected.update(
            logo_data_url="data:image/png;base64,"
            + base64.b64encode((bundle / "logo.png").read_bytes()).decode(),
            handle=receipt["remote"]["snippet"].get("customUrl", profile.name),
            visual_direction=profile.record.get("nicho", profile.name)
            + " em animação 3D com os assets aprovados.",
        )
        registry["channels"][profile.channel_id] = selected
        atomic(target, registry)
    return receipt


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--package",
        type=Path,
        default=Path(__file__).resolve().parents[2]
        / "branding/maquina-preguica-3d/canais-consolidados",
    )
    parser.add_argument("--profiles", type=Path)
    parser.add_argument(
        "--state-root",
        type=Path,
        default=local_state_root().parent / "branding-rollouts",
    )
    parser.add_argument("--prepare-folder", type=Path)
    select = parser.add_mutually_exclusive_group()
    select.add_argument("--channel", action="append")
    select.add_argument("--channels-file", type=Path)
    parser.add_argument("--confirm-branding", action="store_true")
    parser.add_argument(
        "--verify-studio",
        action="store_true",
        help="Verify manual logo/name changes without writing to YouTube",
    )
    parser.add_argument(
        "--reconcile",
        action="store_true",
        help="Read-only YouTube reconciliation, no file retransmission",
    )
    args = parser.parse_args(argv)
    try:
        library = ChannelLibrary(args.profiles)
        validation = validate_package(args.package)
        if not validation["valid"]:
            raise ValueError("Pacote de imagens inválido")
        if args.prepare_folder:
            if args.confirm_branding:
                raise ValueError("Preparação não aplica alterações")
            print(prepare_folder(args.prepare_folder, library, validation))
            return 0
        ids = args.channel or (
            json.loads(args.channels_file.read_text()) if args.channels_file else []
        )
        if not isinstance(ids, list) or not ids or len(ids) != len(set(ids)):
            raise ValueError("Selecione IDs reais únicos")
        profiles = {p.youtube_id: p for p in library.list()}
        if any(id not in profiles for id in ids):
            raise ValueError(
                "ID fora dos 19 canais; reservas não podem ser selecionadas"
            )
        if args.confirm_branding and (args.verify_studio or args.reconcile):
            raise ValueError("Não misture aplicação com verificação/reconciliação")
        if not args.confirm_branding and not args.verify_studio and not args.reconcile:
            print(
                json.dumps(
                    dict(
                        mode="PREVIEW",
                        channels=[
                            dict(name=profiles[id].name, youtube_id=id) for id in ids
                        ],
                        will_apply=["banner", "description", "internal_profile"],
                        studio_required=[
                            "profile_picture",
                            "name_if_changed",
                            "handle_if_available",
                        ],
                    ),
                    ensure_ascii=False,
                    indent=2,
                )
            )
            return 0
        needs_reconciliation = False
        for id in ids:
            result = apply_one(
                profiles[id],
                validation,
                args.state_root,
                verify_only=args.verify_studio,
                reconcile_only=args.reconcile,
            )
            needs_reconciliation = (
                needs_reconciliation or result.get("stage") == "NEEDS_RECONCILIATION"
            )
            print(
                json.dumps(
                    dict(channel=profiles[id].name, receipt=result), ensure_ascii=False
                ),
                flush=True,
            )
        return 2 if needs_reconciliation else 0
    except (ValueError, OSError, RuntimeError, subprocess.SubprocessError) as error:
        print(str(error))
        return 2
