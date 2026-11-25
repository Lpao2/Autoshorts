"""Consolidated branding validation and read-only migration planning.

No apply operation is exposed. Existing YouTubeBrandingService owns future API writes.
"""

from __future__ import annotations

import csv
import hashlib
import html
import json
import os
import re
import shlex
import subprocess
import unicodedata
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

from autoshorts.brand_assets import BrandAssetType, validate_brand_asset
from autoshorts.youtube_branding import CAPABILITIES, _conservative_branding

PENDING = {
    "casa-em-corte": "PromptLab",
    "campo-em-camadas": "TeseDigital",
    "fabrica-aberta": "Rabisco Divertido",
}
ENGINEERING = "UCBQp-H6k8qxvtQOwMIWizYg"
MANAGE_SCOPES = {
    "https://www.googleapis.com/auth/youtube",
    "https://www.googleapis.com/auth/youtube.force-ssl",
    "https://www.googleapis.com/auth/youtubepartner",
}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def normalized(value):
    return unicodedata.normalize("NFKC", value).strip().casefold()


def write_json(path, value):
    """New audit artifacts only; never overwrite operational inputs or an old audit."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("x", encoding="utf-8") as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.write("\n")
    os.chmod(path, 0o600)


def validate_package(package):
    package = package.resolve(strict=True)
    manifest_path = package / "branding-consolidado.json"
    mapping_path = package / "mapeamento.csv"
    manifest = json.loads(manifest_path.read_text())
    if manifest.get("versao") != 1 or len(manifest.get("canais", [])) != 19:
        raise ValueError("Expected consolidated schema v1 with 19 identities")
    with mapping_path.open(newline="", encoding="utf-8-sig") as stream:
        csv_rows = list(csv.DictReader(stream))
    errors = []
    rows = []
    expected_files = set()
    seen_hashes = {}
    slugs = [r["slug"] for r in manifest["canais"]]
    names = [normalized(r["canal_novo"]) for r in manifest["canais"]]
    if len(set(slugs)) != 19:
        errors.append("DUPLICATE_SLUG")
    if len(set(names)) != 19:
        errors.append("DUPLICATE_NEW_NAME")
    if len(csv_rows) != 19 or len({r["slug"] for r in csv_rows}) != 19:
        errors.append("CSV_ROW_COUNT_OR_DUPLICATE")
    by_slug = {r["slug"]: r for r in csv_rows}
    for item in manifest["canais"]:
        blockers = []
        csv_row = by_slug.get(item["slug"])
        if not re.fullmatch("[a-z0-9]+(?:-[a-z0-9]+)*", item["slug"]):
            blockers.append("INVALID_SLUG")
        if not csv_row or any(
            str(item.get(k) or "") != str(csv_row.get(k) or "")
            for k in (
                "lote",
                "canal_existente",
                "canal_novo",
                "slug",
                "status",
                "youtube_channel_id",
            )
        ):
            blockers.append("CSV_MANIFEST_MISMATCH")
        assets = {}
        for role, kind, limit in [
            ("logo", BrandAssetType.LOGO, 15_000_000),
            ("banner", BrandAssetType.BANNER, 6_000_000),
        ]:
            relative = item[role]
            path = (package / relative).resolve()
            asset = dict(relative_path=relative, path=str(path), valid=False)
            assets[role] = asset
            if (
                Path(relative).is_absolute()
                or not path.is_relative_to(package)
                or any(part == ".." for part in Path(relative).parts)
            ):
                blockers.append("UNSAFE_" + role.upper() + "_PATH")
                continue
            expected_files.add(path)
            try:
                digest = sha(path)
                asset.update(sha256=digest, size_bytes=path.stat().st_size)
                if digest != item["sha256"][role]:
                    raise ValueError("HASH_MISMATCH")
                if asset["size_bytes"] > limit:
                    raise ValueError("YOUTUBE_SIZE_LIMIT")
                width, height = validate_brand_asset(path, kind)
                asset.update(width=width, height=height, valid=True)
                if digest in seen_hashes:
                    blockers.append("DUPLICATE_ASSET_CONTENT:" + seen_hashes[digest])
                seen_hashes[digest] = item["slug"] + "/" + role
            except (OSError, ValueError) as error:
                blockers.append(role.upper() + ":" + str(error))
        rows.append(dict(**item, assets=assets, blockers=blockers))
    actual_files = {p.resolve() for p in package.rglob("*.png")}
    if len(actual_files) != 38 or actual_files != expected_files:
        errors.append("UNEXPECTED_OR_MISSING_PNG_FILES")
    folders = {p.name for p in (package / "canais").iterdir() if p.is_dir()}
    if folders != set(slugs):
        errors.append("CHANNEL_FOLDER_SET_MISMATCH")
    return dict(
        schema_version=1,
        package=str(package),
        manifest_sha256=sha(manifest_path),
        mapping_csv_sha256=sha(mapping_path),
        png_count=len(actual_files),
        folder_count=len(folders),
        valid=not errors and all(not r["blockers"] for r in rows),
        errors=errors,
        channels=rows,
    )


def validate_selection(selection):
    if (
        len(selection) != 30
        or len({r["channel_id"] for r in selection}) != 30
        or len({r["youtube_id"] for r in selection}) != 30
    ):
        raise ValueError("Expected 30 unique audited UUIDs and real YouTube IDs")
    if any(
        not re.fullmatch("UC[A-Za-z0-9_-]{22}", r["youtube_id"])
        or r["youtube_id"] == ENGINEERING
        for r in selection
    ):
        raise ValueError("Invalid/forbidden YouTube ID in selection")


def remote_snapshot(selection, validation):
    validate_selection(selection)
    source = (
        Path(__file__).with_name("assets") / "branding-package-audit.py"
    ).read_text()
    files = [
        dict(relative_path=a["relative_path"], sha256=a["sha256"])
        for c in validation["channels"]
        for a in c["assets"].values()
        if a.get("valid")
    ]
    result = subprocess.run(
        [
            "ssh",
            "-o",
            "BatchMode=yes",
            "-o",
            "StrictHostKeyChecking=yes",
            "-o",
            "ConnectTimeout=15",
            "servidor",
            "/srv/projects/autoshorts/.venv/bin/python -c " + shlex.quote(source),
        ],
        input=json.dumps(dict(selection=selection, files=files)),
        text=True,
        capture_output=True,
        timeout=300,
        check=False,
    )
    if result.returncode:
        # Never echo arbitrary remote stdout/stderr; errors can contain credentials.
        raise RuntimeError("Read-only central audit failed; no remote write requested")
    return json.loads(result.stdout)


def build_plan(validation, selection, snapshot, only_channels=()):
    validate_selection(selection)
    originals = {r["channel_id"]: r for r in selection}
    by_name = {}
    for r in selection:
        by_name.setdefault(normalized(r["name"]), []).append(r)
    verified = {r["channel_id"]: r for r in snapshot["channels"]}
    if len(verified) != 30 or set(verified) != set(originals):
        raise ValueError("Snapshot does not contain exactly the 30 selected UUIDs")
    all_catalog = snapshot["catalog"]
    youtube_counts = Counter(
        c["youtube_channel_id"] for c in all_catalog if c.get("youtube_channel_id")
    )
    credential_counts = Counter(
        r.get("credential_ref") for r in snapshot["channels"] if r.get("credential_ref")
    )
    plan = []
    used = set()
    global_blockers = list(validation["errors"])
    if not validation["valid"]:
        global_blockers.append("INVALID_PACKAGE")
    for key in (
        "config_unchanged",
        "credential_files_unchanged",
        "operational_metadata_unchanged",
    ):
        if snapshot.get(key) is not True:
            global_blockers.append("AUDIT_PRESERVATION_FAILED:" + key)
    name_differences = [
        dict(
            channel_id=r["channel_id"],
            youtube_channel_id=r.get("expected_youtube_id"),
            config_name=r.get("config_name"),
            remote_name=r.get("remote", {}).get("snippet", {}).get("title"),
        )
        for r in snapshot["channels"]
        if r.get("config_name") is not None
        and r.get("config_name") != r.get("remote", {}).get("snippet", {}).get("title")
    ]
    for item in validation["channels"]:
        expected_name = item.get("canal_existente") or PENDING.get(item["slug"])
        matches = by_name.get(normalized(expected_name or ""), [])
        row = dict(
            slug=item["slug"],
            new_name=item["canal_novo"],
            assets=item["assets"],
            old_name=expected_name,
            mapping_status="PENDENTE_APROVACAO"
            if item["slug"] in PENDING
            else "ID_CONFIRMADO",
            approval_required=True,
            execution_authorized=False,
            blockers=list(item["blockers"]),
            warnings=[],
            operations=[],
        )
        plan.append(row)
        # Names only locate a candidate in the frozen, ID-bearing historical selection.
        # Authority is the triple selection UUID/YouTube ID + current binding + own-token GET.  # noqa: E501
        if len(matches) != 1:
            row["blockers"].append("MISSING_OR_AMBIGUOUS_ORIGINAL")
            continue
        original = matches[0]
        used.add(original["channel_id"])
        audit = verified[original["channel_id"]]
        row.update(
            channel_id=original["channel_id"],
            youtube_channel_id=original["youtube_id"],
            credential_ref=audit.get("credential_ref"),
            google_identity_id=audit.get("google_identity_id"),
            oauth_status=audit["status"],
            actual_name=audit.get("remote", {}).get("snippet", {}).get("title"),
            granted_scopes=audit.get("granted_scopes", []),
        )
        row["blockers"].extend(audit.get("blockers", []))
        binding = audit.get("binding", {})
        if (
            audit.get("status") != "VERIFIED"
            or audit.get("expected_youtube_id") != original["youtube_id"]
            or audit.get("remote", {}).get("id") != original["youtube_id"]
            or binding.get("youtube_channel_id") != original["youtube_id"]
            or binding.get("google_identity_id") != row["google_identity_id"]
        ):
            row["blockers"].append("UNVERIFIED_REAL_ID_BINDING")
        if (
            item.get("youtube_channel_id")
            and item["youtube_channel_id"] != original["youtube_id"]
        ):
            row["blockers"].append("PACKAGE_YOUTUBE_ID_MISMATCH")
        if (
            audit.get("enabled") is not False
            or audit.get("scheduler_paused") is not True
        ):
            row["blockers"].append("ORIGINAL_NOT_DISABLED_AND_PAUSED")
        if youtube_counts[original["youtube_id"]] != 1:
            row["blockers"].append("DUPLICATE_CATALOG_YOUTUBE_ID")
        if credential_counts.get(audit.get("credential_ref"), 0) != 1:
            row["blockers"].append("SHARED_CREDENTIAL_REFERENCE")
        collisions = [
            r["id"]
            for r in snapshot.get("public_catalog", [])
            if normalized(r.get("snippet", {}).get("title", ""))
            == normalized(item["canal_novo"])
            and r["id"] != original["youtube_id"]
        ]
        if collisions:
            row["blockers"].append("NAME_COLLISION:" + ",".join(collisions))
        if row["actual_name"] != audit.get("config_name", row["actual_name"]):
            row["warnings"].append(
                "CURRENT_TITLE_DIFFERS_FROM_LOCAL_CONFIG_USE_REAL_ID"
            )
        row["warnings"].append("HANDLE_NOT_PROPOSED_OR_AVAILABILITY_VERIFIED")
        row["warnings"].append("DESCRIPTION_AND_EDITORIAL_PROFILE_NOT_PROVIDED")
        row["warnings"].append("BANNER_SAFE_AREA_REQUIRES_HUMAN_PREVIEW")
        row["api_scope_ready"] = bool(MANAGE_SCOPES.intersection(row["granted_scopes"]))
        if not row["api_scope_ready"]:
            row["warnings"].append("MANAGE_SCOPE_REAUTH_REQUIRED_FOR_API_WRITES")
        roots = []
        for server in snapshot.get("server_assets", []):
            by_path = {r["relative_path"]: r for r in server["files"]}
            if all(
                by_path.get(a["relative_path"], {}).get("sha256") == a.get("sha256")
                and a.get("valid")
                for a in row["assets"].values()
            ):
                roots.append(server["root"])
        row["verified_server_roots"] = roots
        row["sync_required"] = not roots
        if not roots:
            row["warnings"].append("ASSETS_NOT_SYNCED_TO_PRODUCTION")
        current = next(
            (
                (theme, channel)
                for theme in snapshot.get("config_backup", {}).get("themes", [])
                for channel in theme.get("channels", [])
                if channel["channel_id"] == original["channel_id"]
            ),
            None,
        )
        kit = next(
            (
                kit
                for kit in reversed(
                    snapshot.get("metadata_backup", {}).get("channel_brand_kits", [])
                )
                if kit["publishing_channel_id"] == original["channel_id"]
                and kit.get("status") == "APPROVED"
            ),
            None,
        )
        if current:
            theme, channel = current
            row["internal_preview"] = dict(
                current_theme=theme["name"],
                current_theme_key=theme["output_subdirectory"],
                config_name=dict(before=channel["name"], proposed=item["canal_novo"]),
                current_brand_kit=kit,
                brand_public_name=dict(
                    before=kit.get("public_name") if kit else None,
                    proposed=item["canal_novo"],
                ),
                editorial_profile=dict(
                    before=channel.get("editorial_profile"), proposed=None
                ),
                production_profile=dict(
                    before=channel.get("production_profile"), proposed=None
                ),
                posting_policy=dict(
                    before=channel.get("posting_policy"), action="PRESERVE"
                ),
                enabled=dict(before=channel.get("enabled", True), proposed=False),
                youtube_channel_id=dict(
                    before=original["youtube_id"], proposed=original["youtube_id"]
                ),
                google_identity_id=dict(
                    before=row["google_identity_id"], proposed=row["google_identity_id"]
                ),
                scheduler_paused=dict(
                    before=audit.get("scheduler_paused"), proposed=True
                ),
            )
            row["warnings"].append(
                "OLD_CUT_THEME_REQUIRES_EXPLICIT_3D_EDITORIAL_MIGRATION"
            )
        remote = audit.get("remote", {})
        row["api_preview_template"] = dict(
            id=original["youtube_id"],
            brandingSettings=_conservative_branding(remote.get("brandingSettings", {})),
        )
        row["api_preview_placeholders"] = {
            "brandingSettings.image.bannerExternalUrl": "URL returned by a future, separately authorized channelBanners.insert"  # noqa: E501
        }
        row["operations"] = [
            dict(
                field="name",
                current=row["actual_name"],
                proposed=item["canal_novo"],
                mode="STUDIO_SUPERVISION",
                required=row["actual_name"] != item["canal_novo"],
            ),
            dict(
                field="profile_picture",
                proposed=item["assets"]["logo"]["path"],
                mode="STUDIO_SUPERVISION",
                required=True,
            ),
            dict(
                field="banner",
                proposed=item["assets"]["banner"]["path"],
                mode="API_INSERT_THEN_UPDATE_OR_STUDIO",
                required=True,
            ),
            dict(
                field="description",
                mode="API_SUPPORTED",
                required=False,
                proposed=None,
                action="PRESERVE_UNTIL_APPROVED_TEXT",
            ),
            dict(
                field="editorial_internal",
                mode="AUTOSHORTS_CONFIG_AND_APPROVED_BRAND_KIT",
                required=False,
                action="PREVIEW_ONLY_PRESERVE_POLICIES_SCHEDULES_PAUSES",
            ),
        ]
        row["validation_status"] = (
            "BLOCKED"
            if row["blockers"]
            else "VALIDADO_MAPPING_PENDENTE"
            if row["mapping_status"] == "PENDENTE_APROVACAO"
            else "VALIDADO_AGUARDANDO_AUTORIZACAO"
        )
    if len(used) != 19:
        global_blockers.append("MAPPINGS_NOT_19_UNIQUE_ORIGINALS")
    reserves = [r for r in selection if r["channel_id"] not in used]
    if len(reserves) != 11:
        global_blockers.append("RESERVE_COUNT_NOT_11")
    pending = [r for r in plan if r["mapping_status"] == "PENDENTE_APROVACAO"]
    if len(pending) != 3:
        global_blockers.append("PENDING_MAPPING_COUNT_NOT_3")
    if only_channels:
        allowed = {r.get("youtube_channel_id") for r in plan}
        if any(id not in allowed for id in only_channels):
            raise ValueError(
                "--channel requires a mapped real YouTube ID; reserve channels are forbidden"  # noqa: E501
            )
    return dict(
        schema_version=1,
        mode="DRY_RUN_ONLY",
        generated_at=datetime.now(UTC).isoformat(),
        source_snapshot_at=snapshot["collected_at"],
        package_manifest_sha256=validation["manifest_sha256"],
        changes_applied=False,
        global_blockers=global_blockers,
        channels=plan,
        reserves=reserves,
        original_channels=selection,
        name_differences=name_differences,
        selection_youtube_ids=list(only_channels),
        selected_preview=[
            r
            for r in plan
            if not only_channels or r.get("youtube_channel_id") in only_channels
        ],
        capabilities=[
            dict(
                name=c.name,
                api_field=c.api_field,
                writable=c.writable,
                automatic=c.automatic,
            )
            for c in CAPABILITIES
        ],
        audit_preservation={
            k: snapshot[k]
            for k in (
                "config_unchanged",
                "credential_files_unchanged",
                "operational_metadata_unchanged",
            )
        },
    )


def report_markdown(plan):
    lines = [
        "# Simulação de migração — Máquina Preguiça 3D",
        "",
        "**Somente leitura. Nenhuma migração autorizada ou executada.**",
        f"Snapshot: {plan['source_snapshot_at']}",
        f"Bloqueios globais: {', '.join(plan['global_blockers']) or 'nenhum'}",
        "",
        "| Atual | Nova identidade | ID YouTube real | Conta / referência OAuth | Validação |",  # noqa: E501
        "|---|---|---|---|---|",
    ]
    for r in plan["channels"]:
        lines.append(
            f"| {r.get('actual_name') or r['old_name']} | {r['new_name']} | {r.get('youtube_channel_id', 'AUSENTE')} | {r.get('google_identity_id')} / {r.get('credential_ref')} | {r.get('validation_status', 'BLOCKED')} |"  # noqa: E501
        )
    for r in plan["channels"]:
        lines.extend(
            [
                "",
                f"## {r['new_name']}",
                f"- Origem: {r['old_name']} — `{r.get('youtube_channel_id', 'AUSENTE')}`; UUID `{r.get('channel_id', 'AUSENTE')}`.",  # noqa: E501
                f"- Mapeamento: **{r['mapping_status']}**. Autorização para executar: **não**.",  # noqa: E501
                f"- Logo: {r['assets']['logo']['path']}",
                f"- Banner: {r['assets']['banner']['path']}",
                f"- Logo validada: {r['assets']['logo'].get('width')}×{r['assets']['logo'].get('height')}, {r['assets']['logo'].get('size_bytes')} bytes.",  # noqa: E501
                f"- Banner validado: {r['assets']['banner'].get('width')}×{r['assets']['banner'].get('height')}, {r['assets']['banner'].get('size_bytes')} bytes.",  # noqa: E501
                f"- SHA256 logo: `{r['assets']['logo'].get('sha256')}`",
                f"- SHA256 banner: `{r['assets']['banner'].get('sha256')}`",
                f"- Sincronizar assets no servidor: {r.get('sync_required', 'desconhecido')}.",  # noqa: E501
                f"- Escopo de gerenciamento API: {r.get('api_scope_ready', False)}.",
                "- Operações: nome/foto/handle via Studio supervisionado; banner via API ou Studio; descrição via API após aprovar texto; perfil editorial interno via configuração e BrandKit.",  # noqa: E501
                "- Preservar país, público infantil, vídeos, métricas, credenciais, políticas, horários e pausas.",  # noqa: E501
                "- Bloqueios: "
                + ("; ".join(r["blockers"]) or "nenhum técnico identificado"),
                "- Pendências: " + ("; ".join(r["warnings"]) or "nenhuma"),
            ]
        )
    lines.extend(["", "## Diferenças de nomes atuais — IDs confirmados", ""])
    lines.extend(
        f"- `{r['youtube_channel_id']}`: configuração {r['config_name']!r}; YouTube {r['remote_name']!r}. Nenhuma correção aplicada."  # noqa: E501
        for r in plan.get("name_differences", [])
    )
    lines.extend(["", "## 11 reservas — nenhuma alteração prevista", ""])
    lines.extend(
        f"- {r['name']} — `{r['youtube_id']}` — UUID `{r['channel_id']}`"
        for r in plan["reserves"]
    )
    lines.extend(
        [
            "",
            "Os três destinos do lote 3 são propostas: a reserva de 11 considera essas propostas e não representa aprovação.",  # noqa: E501
            "",
            "## Aplicação futura em um canal",
            "",
            "1. Selecionar explicitamente um ID real, fora do lote 3, e aprovar sua identidade e os arquivos.",  # noqa: E501
            "2. Refazer auditoria OAuth e hashes; conferir snapshot/backup fresco e ausência de jobs ativos.",  # noqa: E501
            "3. Sincronizar somente os assets autorizados em staging no servidor, verificar SHA256 e promover atomicamente.",  # noqa: E501
            "4. Preparar texto/handle aprovados e registrar um novo BrandPlan/BrandKit/versão de assets para o mesmo UUID; não sobrescrever o histórico.",  # noqa: E501
            "5. Com autorização posterior, aplicar apenas banner pela operação existente `apply_banner_only`; descrição somente com texto aprovado. Não usar `apply`, que também envia watermark/país/keywords.",  # noqa: E501
            "6. No Studio, conferir o ID da conta, carregar logo e ajustar nome/handle supervisionadamente. Autenticação/MFA e proteções ficam nas mãos do usuário; parar em desafios.",  # noqa: E501
            "7. Consultar o mesmo ID novamente, verificar assets/metadados e manter geração e scheduler pausados.",  # noqa: E501
            "",
            "Este comando não contém implementação de aplicação. Não use o `branding-apply` genérico: o BrandKit atual ainda contém a identidade antiga.",  # noqa: E501
        ]
    )
    return "\n".join(lines) + "\n"


def preview_html(plan):
    """Reference existing PNGs directly; never render or derive image files."""
    cards = []

    def esc(value):
        return html.escape(str(value), quote=True)

    for row in plan["selected_preview"]:
        logo = Path(row["assets"]["logo"]["path"]).as_uri()
        banner = Path(row["assets"]["banner"]["path"]).as_uri()
        cards.append(
            '<article><p class="status">'
            + esc(row["mapping_status"])
            + "</p><h2>"
            + esc(row["new_name"])
            + "</h2><p>Atual: "
            + esc(row.get("actual_name") or row["old_name"])
            + "</p><code>"
            + esc(row.get("youtube_channel_id"))
            + "</code>"
            + "<p>"
            + esc(row.get("google_identity_id"))
            + " / "
            + esc(row.get("credential_ref"))
            + '</p><img class="banner" src="'
            + esc(banner)
            + '" alt="Banner existente"><img class="logo" src="'
            + esc(logo)
            + '" alt="Logo existente">'
            + "<p>"
            + esc(row.get("validation_status"))
            + "</p>"
            + "<p>Nome e foto: Studio supervisionado. Banner: API ou Studio. "
            + "Descrição e perfil editorial: ainda sem novo texto aprovado.</p>"
            + "<p>Sincronização necessária: "
            + esc(row.get("sync_required"))
            + ". Nenhuma alteração será executada por esta página.</p></article>"
        )
    return (
        '<!doctype html><html lang="pt-BR"><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width, initial-scale=1">'
        + "<title>Simulação de branding 3D</title><style>"
        + "body{font:16px system-ui;background:#edf1f7;color:#172237;max-width:1200px;margin:32px auto;padding:20px}"  # noqa: E501
        + "main{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px}"  # noqa: E501
        + "article{background:white;padding:24px;border-radius:16px;overflow-wrap:anywhere}"  # noqa: E501
        + ".banner{width:100%;height:auto}.logo{width:112px;height:112px;object-fit:contain;border-radius:50%;margin:16px 0}"  # noqa: E501
        + ".status{font-weight:bold;color:#805600}code{font-size:13px}"
        + "</style><h1>Prévia de branding — nenhuma mudança aplicada</h1>"
        + "<p>Arquivos PNG originais, sem novas imagens. Três propostas continuam "
        + "pendentes de aprovação. Os 11 canais reserva estão fora das alterações.</p>"
        + "<main>"
        + "".join(cards)
        + "</main></html>"
    )


def run_cli(arguments):
    output = arguments.output.resolve()
    package = arguments.package.resolve(strict=True)
    if output == package or output.is_relative_to(package):
        raise ValueError("Output must be outside the immutable consolidated package")
    if output.exists():
        raise ValueError(
            "Use a new output directory to retain immutable audit evidence"
        )
    output.mkdir(parents=True, mode=0o700)
    validation = validate_package(package)
    write_json(output / "package-validation.json", validation)
    if arguments.command == "branding-package-validate":
        print(
            json.dumps(
                dict(
                    valid=validation["valid"],
                    png_count=validation["png_count"],
                    output=str(output),
                )
            )
        )
        return 0 if validation["valid"] else 2
    if not validation["valid"]:
        print(json.dumps(dict(valid=False, output=str(output))))
        return 2
    selection = json.loads(arguments.selection.read_text())
    validate_selection(selection)
    if arguments.refresh_remote:
        snapshot = remote_snapshot(selection, validation)
    else:
        snapshot = json.loads(arguments.snapshot.read_text())
    write_json(output / "central-snapshot.json", snapshot)
    write_json(output / "backups/automation-config.json", snapshot["config_backup"])
    write_json(
        output / "backups/channel-metadata.json",
        dict(channels=snapshot["channels"], metadata=snapshot["metadata_backup"]),
    )
    plan = build_plan(validation, selection, snapshot, arguments.channel)
    if snapshot.get("policy_backup") is not None:
        write_json(
            output / "backups/editorial-scheduler-policies.json",
            dict(
                collected_at=snapshot.get("policy_backup_at", snapshot["collected_at"]),
                tables=snapshot["policy_backup"],
            ),
        )
    write_json(output / "migration-plan.json", plan)
    write_json(
        output / "resolved-mapping.json",
        dict(
            schema_version=1,
            source_manifest_sha256=validation["manifest_sha256"],
            channels=[
                {
                    k: r.get(k)
                    for k in (
                        "slug",
                        "old_name",
                        "new_name",
                        "channel_id",
                        "youtube_channel_id",
                        "mapping_status",
                        "execution_authorized",
                    )
                }
                for r in plan["channels"]
            ],
        ),
    )
    (output / "relatorio.md").write_text(report_markdown(plan))
    (output / "preview.html").write_text(preview_html(plan))
    integrity = {
        str(p.relative_to(output)): sha(p) for p in output.rglob("*") if p.is_file()
    }
    write_json(output / "checksums.json", integrity)
    print(
        json.dumps(
            dict(
                mode=plan["mode"],
                mapped=len(plan["channels"]),
                reserves=len(plan["reserves"]),
                pending=3,
                global_blockers=plan["global_blockers"],
                blocked=sum(bool(r["blockers"]) for r in plan["channels"]),
                output=str(output),
            ),
            ensure_ascii=False,
        )
    )
    return (
        2
        if plan["global_blockers"] or any(r["blockers"] for r in plan["channels"])
        else 0
    )


def add_commands(commands):
    for name in ("branding-package-validate", "branding-package-dry-run"):
        cmd = commands.add_parser(
            name, help="Read-only consolidated branding audit; never applies changes"
        )
        cmd.add_argument("--package", type=Path, required=True)
        cmd.add_argument("--output", type=Path, required=True)
        if name.endswith("dry-run"):
            cmd.add_argument(
                "--selection",
                type=Path,
                required=True,
                help="Frozen original 30 UUID/YouTube IDs",
            )
            source = cmd.add_mutually_exclusive_group(required=True)
            source.add_argument("--snapshot", type=Path)
            source.add_argument("--refresh-remote", action="store_true")
            cmd.add_argument(
                "--channel",
                action="append",
                default=[],
                help="Explicit real YouTube ID for a pilot preview",
            )
