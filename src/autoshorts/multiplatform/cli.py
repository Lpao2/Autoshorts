from __future__ import annotations

import argparse
import getpass
import json
from dataclasses import asdict
from pathlib import Path

from autoshorts.automation_store import AutomationStore, default_automation_config_path
from autoshorts.multiplatform.credentials import AccountCredentials
from autoshorts.multiplatform.instagram import InstagramConnector
from autoshorts.multiplatform.manager import PublicationManager
from autoshorts.multiplatform.onboarding import (
    branding_batch,
    complete_step,
    export_branding,
    export_publication,
    start_onboarding,
)
from autoshorts.multiplatform.publishers import CAPABILITIES, YouTubePublisher, registry
from autoshorts.multiplatform.repository import Repository
from autoshorts.multiplatform.schema import migrate
from autoshorts.state_store import StateStore, default_state_db_path


def build_manager(repo, config):
    from autoshorts.credential_store import FilesystemCredentialStore
    from autoshorts.scheduler import SchedulerService
    from autoshorts.youtube_publishing import YouTubePublicationService

    service = YouTubePublicationService(config, repo.state, FilesystemCredentialStore())
    youtube = YouTubePublisher(service, SchedulerService(config, repo.state, service))
    return PublicationManager(repo, registry(youtube=youtube))


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="Opt-in account and cross-platform publication manager"
    )
    parser.add_argument("--state-db", type=Path, default=default_state_db_path())
    parser.add_argument("--config", type=Path, default=default_automation_config_path())
    sub = parser.add_subparsers(dest="command", required=True)
    migration = sub.add_parser("migrate")
    migration.add_argument("--apply", action="store_true")
    email_migration = sub.add_parser("email-migrate")
    email_migration.add_argument("--apply", action="store_true")
    sub.add_parser("email-preview", help="Local preview only; no network or writes")
    sub.add_parser(
        "email-sync",
        help="Read Cloudflare and reconcile local emails; no remote writes",
    )
    for command in ("summary", "brands", "accounts", "jobs", "history", "capabilities"):
        sub.add_parser(command)
    group = sub.add_parser("rename-group")
    group.add_argument("id")
    group.add_argument("name")
    group.add_argument("--email-reference", default="")
    move = sub.add_parser("move-brand")
    move.add_argument("brand_id")
    move.add_argument("group_id")
    account = sub.add_parser("add-account")
    account.add_argument("brand_id")
    account.add_argument(
        "platform", choices=["instagram", "tiktok", "kwai", "bilibili"]
    )
    account.add_argument("--external-id")
    account.add_argument("--username", default="")
    account.add_argument("--profile-url", default="")
    for command in (
        "enable-account",
        "disconnect",
        "verify-account",
        "refresh-account",
    ):
        cmd = sub.add_parser(command)
        cmd.add_argument("id")
    auth = sub.add_parser("authorize-instagram")
    auth.add_argument("id")
    auth.add_argument("redirect_uri")
    callback = sub.add_parser("complete-instagram")
    callback.add_argument("id")
    onset = sub.add_parser("onboard")
    onset.add_argument("brand_id")
    onset.add_argument("platform")
    step = sub.add_parser("onboarding-step")
    step.add_argument("id")
    step.add_argument("stage")
    step.add_argument("--confirm", action="store_true")
    brand_export = sub.add_parser("export-branding")
    brand_export.add_argument("brand_id")
    brand_export.add_argument("platform")
    brand_export.add_argument("destination", type=Path)
    batch = sub.add_parser("branding-batch")
    batch.add_argument("platform")
    batch.add_argument("group_id")
    batch.add_argument("destination", type=Path)
    asset = sub.add_parser("register-master")
    asset.add_argument("brand_id")
    asset.add_argument("path", type=Path)
    asset.add_argument("metadata", type=Path)
    asset.add_argument("--confirm-ownership", action="store_true")
    prepare = sub.add_parser("prepare")
    prepare.add_argument("asset_id")
    prepare.add_argument("account_id")
    prepare.add_argument("--metadata", type=Path)
    prepare.add_argument("--scheduled-at")
    execute = sub.add_parser("execute")
    execute.add_argument("id")
    execute.add_argument("--confirm", action="store_true")
    revise = sub.add_parser("revise-metadata")
    revise.add_argument("id")
    revise.add_argument("metadata", type=Path)
    revise.add_argument("--confirm", action="store_true")
    enqueue = sub.add_parser("enqueue")
    enqueue.add_argument("id")
    enqueue.add_argument("--confirm", action="store_true")
    due = sub.add_parser("run-due")
    due.add_argument("--limit", type=int, default=1)
    due.add_argument("--confirm", action="store_true")
    reconcile = sub.add_parser("reconcile")
    reconcile.add_argument("id")
    manual = sub.add_parser("confirm-manual")
    manual.add_argument("id")
    manual.add_argument("remote_id")
    manual.add_argument("url")
    manual.add_argument("--confirm", action="store_true")
    export = sub.add_parser("export")
    export.add_argument("id")
    export.add_argument("destination", type=Path)
    release = sub.add_parser("release-master")
    release.add_argument("id")
    release.add_argument("--confirm", action="store_true")
    recover = sub.add_parser("recover")
    recover.add_argument("--confirm-worker-stopped", action="store_true")
    rollout = sub.add_parser("approve-stage")
    rollout.add_argument("platform")
    rollout.add_argument("stage", type=int)
    rollout.add_argument("evidence", type=Path)
    rollout.add_argument("--confirm", action="store_true")
    rollout.add_argument("--allow-real-publish", action="store_true")
    delivery = sub.add_parser("delivery-url")
    delivery.add_argument("id")
    delivery.add_argument("origin")
    serve_cmd = sub.add_parser("serve-media")
    serve_cmd.add_argument("--port", type=int, required=True)
    args = parser.parse_args(argv)
    config = AutomationStore(args.config).load()
    with StateStore(args.state_db) as state:
        if args.command == "migrate":
            result = migrate(state, config, confirm=args.apply)
        elif args.command == "email-migrate":
            from .schema import migrate_email

            result = migrate_email(state, confirm=args.apply)
        elif args.command in {"email-preview", "email-sync"}:
            from .cloudflare_email import EmailRouting

            service = EmailRouting(Repository(state))
            result = (
                service.sync()
                if args.command == "email-sync"
                else {"brands": service.rows(), "mode": "LOCAL_PREVIEW_ONLY"}
            )
        elif args.command == "capabilities":
            result = {p: asdict(c) for p, c in CAPABILITIES.items()}
        else:
            repo = Repository(state)
            manager = build_manager(repo, config)
            cmd = args.command
            if cmd in {"brands", "accounts", "jobs"}:
                result = repo.rows(cmd)
                if cmd == "accounts":
                    result = [
                        {k: v for k, v in r.items() if k != "credentials_ref"}
                        for r in result
                    ]
            elif cmd == "history":
                result = repo.rows("audit")
            elif cmd == "summary":
                result = {
                    t: len(repo.rows(t))
                    for t in ("groups", "brands", "accounts", "assets", "jobs")
                }
            elif cmd == "rename-group":
                result = repo.rename_group(args.id, args.name, args.email_reference)
            elif cmd == "move-brand":
                result = repo.move_brand(args.brand_id, args.group_id)
            elif cmd == "add-account":
                result = repo.add_account(
                    args.brand_id,
                    args.platform,
                    external_id=args.external_id,
                    username=args.username,
                    profile_url=args.profile_url,
                )
            elif cmd == "enable-account":
                result = repo.enable_account(args.id)
            elif cmd == "disconnect":
                result = repo.disconnect(args.id)
            elif cmd in {
                "verify-account",
                "refresh-account",
                "authorize-instagram",
                "complete-instagram",
            }:
                connector = InstagramConnector(repo, AccountCredentials.configured())
                if cmd == "verify-account":
                    result = connector.verify_connection(args.id)
                elif cmd == "refresh-account":
                    result = connector.refresh_authorization(args.id)
                elif cmd == "authorize-instagram":
                    result = connector.start_authorization(args.id, args.redirect_uri)
                else:
                    result = connector.complete_authorization(
                        args.id, getpass.getpass("Callback URL (hidden): ")
                    )
            elif cmd == "onboard":
                result = start_onboarding(repo, args.brand_id, args.platform)
            elif cmd == "onboarding-step":
                result = complete_step(
                    repo, args.id, args.stage, confirmed=args.confirm
                )
            elif cmd == "export-branding":
                result = str(
                    export_branding(
                        repo, args.brand_id, args.platform, args.destination
                    )
                )
            elif cmd == "branding-batch":
                result = branding_batch(
                    repo, args.platform, args.group_id, args.destination
                )
            elif cmd == "register-master":
                result = manager.register_asset(
                    args.brand_id,
                    args.path,
                    json.loads(args.metadata.read_text()),
                    ownership_confirmed=args.confirm_ownership,
                )
            elif cmd == "prepare":
                result = manager.prepare(
                    args.asset_id,
                    args.account_id,
                    overrides=json.loads(args.metadata.read_text())
                    if args.metadata
                    else None,
                    scheduled_at=args.scheduled_at,
                )
            elif cmd == "execute":
                result = manager.execute(args.id, confirm=args.confirm)
            elif cmd == "revise-metadata":
                result = manager.revise_metadata(
                    args.id, json.loads(args.metadata.read_text()), confirm=args.confirm
                )
            elif cmd == "enqueue":
                result = manager.enqueue(args.id, confirm=args.confirm)
            elif cmd == "run-due":
                result = manager.run_due(confirm=args.confirm, limit=args.limit)
            elif cmd == "reconcile":
                result = manager.reconcile(args.id)
            elif cmd == "confirm-manual":
                result = manager.confirm_manual(
                    args.id, args.remote_id, args.url, confirm=args.confirm
                )
            elif cmd == "export":
                result = str(export_publication(repo, args.id, args.destination))
            elif cmd == "release-master":
                result = manager.release_asset(args.id, confirm=args.confirm)
            elif cmd == "recover":
                if not args.confirm_worker_stopped:
                    raise ValueError("Stop previous worker before recovery.")
                result = repo.recover()
            elif cmd == "approve-stage":
                result = repo.approve_stage(
                    args.platform,
                    args.stage,
                    evidence=json.loads(args.evidence.read_text()),
                    confirm=args.confirm,
                    real_publish=args.allow_real_publish,
                )
            elif cmd == "delivery-url":
                from autoshorts.multiplatform.delivery import signed_url

                result = signed_url(args.id, args.origin)
            elif cmd == "serve-media":
                from autoshorts.multiplatform.delivery import serve

                serve(args.state_db, port=args.port)
                result = None
            else:
                raise ValueError("Unknown command.")
        print(json.dumps(result, ensure_ascii=False, indent=2, default=str))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
