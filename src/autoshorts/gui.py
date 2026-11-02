"""Minimal local desktop interface. All Tk calls stay on the main thread."""

from __future__ import annotations

import gc
import importlib.util
import json
import subprocess
import sys
import tkinter as tk
import webbrowser
from dataclasses import replace
from pathlib import Path
from queue import Empty
from threading import Thread
from tkinter import filedialog, messagebox, simpledialog, ttk
from tkinter.scrolledtext import ScrolledText
from typing import cast

from autoshorts.automation_config import (
    AutomationConfig,
    ColorPalette,
    EditorialProfile,
    PostingPolicy,
    ThemePolicy,
    VisualProfile,
)
from autoshorts.automation_events import AutomationEvent
from autoshorts.automation_jobs import AutomationController
from autoshorts.automation_pipeline import AutomationRequest
from autoshorts.automation_store import (
    AutomationStore,
    default_automation_config_path,
    suggest_output_subdirectory,
)
from autoshorts.brand_asset_import import BrandAssetImportService
from autoshorts.brand_assets import (
    BrandAssetService,
    BrandAssetStatus,
    BrandAssetType,
)
from autoshorts.brand_identity import (
    BrandGenerationValidationError,
    BrandKitStatus,
    ChannelBrandKit,
    GeminiBrandIdentityProvider,
    generate_brand_identity_with_retry,
)
from autoshorts.channel_setup import (
    ChannelSetupStatus,
    link_approved_brand_plan,
    resolve_theme_channel_setups,
)
from autoshorts.collection import YouTubeAccess, resolve_deno
from autoshorts.config import OverwritePolicy, Settings, load_settings
from autoshorts.credential_store import FilesystemCredentialStore
from autoshorts.fake_analysis import fake_analysis_provider
from autoshorts.faster_whisper_provider import FasterWhisperProvider
from autoshorts.gemini_analysis_provider import GeminiAnalysisProvider
from autoshorts.gemini_reranker import GeminiCandidateReranker
from autoshorts.gui_jobs import JobController, JobRequest
from autoshorts.oauth_onboarding import (
    authorize_provisioned_channel,
    reconcile_publishing_channels,
)
from autoshorts.pipeline import PipelineResult
from autoshorts.render_events import RenderEvent
from autoshorts.render_plan import RenderPlan
from autoshorts.state_store import (
    ChannelCredentialBinding,
    PublicationStatus,
    StateStore,
    default_state_db_path,
)
from autoshorts.theme_catalog import CatalogProvenance, CatalogStatus
from autoshorts.youtube_branding import YouTubeBrandingService
from autoshorts.youtube_oauth import YouTubeConnectionService
from autoshorts.youtube_playwright import PlaywrightYouTubeAdapter
from autoshorts.youtube_provisioning import YouTubeProvisioningService
from autoshorts.youtube_publishing import (
    PublicationMetadata,
    YouTubePublicationService,
)

LABELS = {
    "rendering": "Renderizando",
    "validating": "Conferindo vídeo",
    "generated": "Pronto",
    "skipped": "Reutilizado",
}
STAGE_PENDING = "○ pendente"
STAGE_RUNNING = "► executando"
STAGE_DONE = "✓ concluído"
STAGE_ERROR = "✕ erro"
POLICIES = {
    "Proteger existentes": "error",
    "Reutilizar válidos": "skip",
    "Substituir existentes": "replace",
}
YOUTUBE_AUTH = {
    "Sem autenticação": None,
    "Brave": "brave",
    "Firefox": "firefox",
}
SKIP_REASONS = {
    "requires_authentication": "Requer autenticação",
    "unavailable": "Indisponível",
    "too_old": "Muito antigo",
    "live": "Transmissão ao vivo",
    "upcoming": "Estreia futura",
    "metadata_error": "Erro de metadados",
    "already_processed": "Já processado anteriormente",
}
OAUTH_STATUS_LABELS = {
    "CONNECTED": "Conectado",
    "INVALID": "Inválido",
    "REVOKED": "Revogado",
    "DISABLED": "Desativado",
}


def _brand_generation_error_message(exc: Exception) -> str:
    raw = str(exc)
    if "503" in raw or "UNAVAILABLE" in raw or "high demand" in raw:
        return (
            "Gemini está temporariamente indisponível. Nenhuma proposta foi "
            "salva. Você pode tentar novamente mais tarde."
        )
    return f"Não foi possível gerar propostas. Nenhum dado foi apagado.\n\n{raw}"


def _identity_display(identity) -> str:
    return f"{identity.label} — {identity.email}"


def _youtube_action_labels(binding) -> tuple[str, ...]:
    if binding is None:
        return ("Conectar YouTube",)
    return ("Verificar conexão", "Reconectar", "Desconectar")


def _latest_asset_statuses(assets) -> dict[str, str]:
    result = {asset_type.value: "PENDING" for asset_type in BrandAssetType}
    for asset in assets:
        result[asset.asset_type.value] = f"{asset.status.value} v{asset.version}"
    return result


def _asset_version_history(assets) -> dict[str, str]:
    result = {asset_type.value: "PENDING" for asset_type in BrandAssetType}
    for asset_type in BrandAssetType:
        versions = [
            f"v{asset.version} {asset.status.value}"
            for asset in assets
            if asset.asset_type == asset_type
        ]
        if versions:
            result[asset_type.value] = " · ".join(versions)
    return result


def _branding_plan_text(plan) -> str:
    return (
        f"Channel:\n{plan.youtube_channel_title}\n{plan.youtube_channel_id}\n\n"
        f"Brand Plan:\n{plan.public_name}\n\n"
        f"Description:\n{plan.description}\n\n"
        f"Banner:\n{plan.banner.file_path}\n"
        f"{plan.banner.width}x{plan.banner.height}\n{plan.banner.checksum}\n\n"
        f"Logo (manual):\n{plan.logo.file_path}\n"
        f"{plan.logo.width}x{plan.logo.height}\n{plan.logo.checksum}\n\n"
        f"Watermark source:\n{plan.logo.file_path}\n\n"
        f"Language: {plan.default_language}\nCountry: {plan.country or 'UNCHANGED'}\n\n"
        f"OAuth scopes: {'OK' if plan.oauth_ready else 'NEEDS_REAUTH'}"
    )


def _binding_display(
    binding: ChannelCredentialBinding | None,
) -> tuple[str, str]:
    if binding is None:
        return "—", "Não conectado"
    channel = f"{binding.youtube_channel_title} ({binding.youtube_channel_id})"
    status = OAUTH_STATUS_LABELS.get(binding.status, binding.status)
    return channel, status


class _StatusSnapshot:
    """Read-only status retained for callers after Tk teardown."""

    def __init__(self, value: str) -> None:
        self._value = value

    def get(self) -> str:
        return self._value


BG = "#0b1220"
PANEL = "#111827"
FIELD = "#182235"
FIELD_ACTIVE = "#22304a"
TEXT = "#e5e7eb"
MUTED = "#aab7c8"
ACCENT = "#60a5fa"


def _download_detail(event: AutomationEvent) -> str:
    parts: list[str] = []
    if event.downloaded_bytes is not None:
        downloaded = event.downloaded_bytes / 1024 / 1024
        if event.total_bytes is not None:
            total = event.total_bytes / 1024 / 1024
            suffix = " estimados" if event.total_is_estimate else ""
            parts.append(f"{downloaded:.1f}/{total:.1f} MB{suffix}")
        else:
            parts.append(f"{downloaded:.1f} MB")
    if event.speed:
        parts.append(f"{event.speed / 1024 / 1024:.1f} MB/s")
    if event.eta is not None:
        minutes, seconds = divmod(event.eta, 60)
        parts.append(f"ETA {minutes:02d}:{seconds:02d}")
    return " | ".join(parts) or "tamanho desconhecido"


class _EntityDialog:
    def __init__(self, parent: tk.Tk, title: str) -> None:
        self.window = tk.Toplevel(parent)
        self.window.title(title)
        self.window.transient(parent)
        self.window.grab_set()
        self.window.resizable(True, False)
        self.body = ttk.Frame(self.window, padding=16)
        self.body.pack(fill="both", expand=True)
        self.body.columnconfigure(1, weight=1)
        self.result: tuple[str, ...] | None = None

    def actions(self, save_command) -> None:
        actions = ttk.Frame(self.body)
        actions.grid(row=20, column=0, columnspan=2, sticky="e", pady=(14, 0))
        ttk.Button(actions, text="Cancelar", command=self.window.destroy).pack(
            side="right"
        )
        ttk.Button(actions, text="Salvar", command=save_command).pack(
            side="right", padx=(0, 8)
        )
        self.window.protocol("WM_DELETE_WINDOW", self.window.destroy)

    def show(self) -> tuple[str, ...] | None:
        self.window.wait_visibility()
        self.window.focus_force()
        self.window.wait_window()
        return self.result


class _ThemeDialog(_EntityDialog):
    def __init__(
        self,
        parent,
        *,
        name="",
        output="",
        prompt="",
        enabled=True,
        videos_per_creator=1,
        maximum_age_days=3650,
    ):
        super().__init__(parent, "Tema")
        self.name = tk.StringVar(master=self.window, value=name)
        self.output = tk.StringVar(master=self.window, value=output)
        self.prompt = tk.StringVar(master=self.window, value=prompt)
        self.enabled = tk.BooleanVar(master=self.window, value=enabled)
        self.videos_per_creator = tk.IntVar(
            master=self.window, value=videos_per_creator
        )
        self.maximum_age_days = tk.IntVar(master=self.window, value=maximum_age_days)
        self._output_is_suggested = not bool(output)
        for row, (label, variable) in enumerate(
            (
                ("Nome", self.name),
                ("Pasta de saída", self.output),
                ("Prompt", self.prompt),
            )
        ):
            ttk.Label(self.body, text=label).grid(row=row, column=0, sticky="w", pady=4)
            entry = ttk.Entry(self.body, textvariable=variable, width=46)
            entry.grid(row=row, column=1, sticky="ew", pady=4)
            if variable is self.output:
                entry.bind(
                    "<KeyPress>",
                    lambda _event: setattr(self, "_output_is_suggested", False),
                )
        ttk.Checkbutton(self.body, text="Ativo", variable=self.enabled).grid(
            row=3, column=1, sticky="w", pady=4
        )
        policy = ttk.Frame(self.body)
        policy.grid(row=4, column=0, columnspan=2, sticky="w", pady=(8, 0))
        ttk.Label(policy, text="Vídeos por criador").pack(side="left")
        ttk.Spinbox(
            policy, from_=1, to=100, textvariable=self.videos_per_creator, width=6
        ).pack(side="left", padx=(5, 14))
        ttk.Label(policy, text="Últimos dias").pack(side="left")
        ttk.Spinbox(
            policy, from_=0, to=3650, textvariable=self.maximum_age_days, width=7
        ).pack(side="left", padx=5)
        self.name.trace_add("write", self._suggest_output)
        self.actions(self._save)

    def _suggest_output(self, *_args) -> None:
        if self._output_is_suggested:
            self.output.set(suggest_output_subdirectory(self.name.get()))

    def _save(self) -> None:
        self.result = (
            self.name.get(),
            self.output.get(),
            self.prompt.get(),
            "1" if self.enabled.get() else "0",
            str(self.videos_per_creator.get()),
            str(self.maximum_age_days.get()),
        )
        self.window.destroy()


class _CreatorDialog(_EntityDialog):
    def __init__(self, parent, *, name="", videos_url="", enabled=True):
        super().__init__(parent, "Criador")
        self.name = tk.StringVar(master=self.window, value=name)
        self.videos_url = tk.StringVar(master=self.window, value=videos_url)
        self.enabled = tk.BooleanVar(master=self.window, value=enabled)
        for row, (label, variable) in enumerate(
            (("Nome", self.name), ("URL da página de vídeos", self.videos_url))
        ):
            ttk.Label(self.body, text=label).grid(row=row, column=0, sticky="w", pady=4)
            ttk.Entry(self.body, textvariable=variable, width=58).grid(
                row=row, column=1, sticky="ew", pady=4
            )
        ttk.Checkbutton(self.body, text="Ativo", variable=self.enabled).grid(
            row=2, column=1, sticky="w", pady=4
        )
        self.actions(self._save)

    def _save(self) -> None:
        self.result = (
            self.name.get(),
            self.videos_url.get(),
            "1" if self.enabled.get() else "0",
        )
        self.window.destroy()


class _ChannelDialog(_EntityDialog):
    def __init__(
        self,
        parent,
        *,
        identities=(),
        name="",
        slot=1,
        enabled=True,
        identity_id="",
        prompt_append="",
        headline_style="",
        tone="",
        primary="#ffffff",
        secondary="#000000",
        accent="#3b82f6",
        crop_preset="default",
        caption_preset="default",
        branding_preset="none",
        posting_enabled=False,
        daily_limit="",
        timezone="America/Sao_Paulo",
    ):
        super().__init__(parent, "Canal de publicação")
        self.name = tk.StringVar(master=self.window, value=name)
        self.slot = tk.IntVar(master=self.window, value=slot)
        self.enabled = tk.BooleanVar(master=self.window, value=enabled)
        self.identity_id = tk.StringVar(master=self.window, value=identity_id)
        self.prompt_append = tk.StringVar(master=self.window, value=prompt_append)
        self.headline_style = tk.StringVar(master=self.window, value=headline_style)
        self.tone = tk.StringVar(master=self.window, value=tone)
        self.primary = tk.StringVar(master=self.window, value=primary)
        self.secondary = tk.StringVar(master=self.window, value=secondary)
        self.accent = tk.StringVar(master=self.window, value=accent)
        self.crop_preset = tk.StringVar(master=self.window, value=crop_preset)
        self.caption_preset = tk.StringVar(master=self.window, value=caption_preset)
        self.branding_preset = tk.StringVar(master=self.window, value=branding_preset)
        self.posting_enabled = tk.BooleanVar(master=self.window, value=posting_enabled)
        self.daily_limit = tk.StringVar(master=self.window, value=daily_limit)
        self.timezone = tk.StringVar(master=self.window, value=timezone)
        ttk.Label(self.body, text="Slot").grid(row=0, column=0, sticky="w", pady=4)
        ttk.Combobox(
            self.body,
            textvariable=self.slot,
            values=(1, 2, 3),
            state="readonly",
            width=6,
        ).grid(row=0, column=1, sticky="w", pady=4)
        fields = (
            ("Nome", self.name),
            ("Google Identity", self.identity_id),
            ("Prompt adicional", self.prompt_append),
            ("Estilo da headline", self.headline_style),
            ("Tom", self.tone),
            ("Cor primária", self.primary),
            ("Cor secundária", self.secondary),
            ("Cor de destaque", self.accent),
            ("Crop preset", self.crop_preset),
            ("Caption preset", self.caption_preset),
            ("Branding preset", self.branding_preset),
            ("Limite diário (vazio = nenhum)", self.daily_limit),
            ("Timezone", self.timezone),
        )
        for row, (label, variable) in enumerate(fields, start=1):
            ttk.Label(self.body, text=label).grid(row=row, column=0, sticky="w", pady=4)
            if variable is self.identity_id:
                ttk.Combobox(
                    self.body,
                    textvariable=variable,
                    values=("", *identities),
                    state="readonly",
                    width=49,
                ).grid(row=row, column=1, sticky="ew", pady=4)
            else:
                ttk.Entry(self.body, textvariable=variable, width=52).grid(
                    row=row, column=1, sticky="ew", pady=4
                )
        ttk.Checkbutton(self.body, text="Ativa", variable=self.enabled).grid(
            row=14, column=1, sticky="w", pady=4
        )
        ttk.Checkbutton(
            self.body,
            text="Posting habilitado (scheduler ainda não implementado)",
            variable=self.posting_enabled,
        ).grid(row=15, column=1, sticky="w", pady=4)
        self.actions(self._save)

    def _save(self) -> None:
        self.result = (
            self.name.get(),
            str(self.slot.get()),
            "1" if self.enabled.get() else "0",
            self.identity_id.get(),
            self.prompt_append.get(),
            self.headline_style.get(),
            self.tone.get(),
            self.primary.get(),
            self.secondary.get(),
            self.accent.get(),
            self.crop_preset.get(),
            self.caption_preset.get(),
            self.branding_preset.get(),
            "1" if self.posting_enabled.get() else "0",
            self.daily_limit.get(),
            self.timezone.get(),
        )
        self.window.destroy()


class _IdentityDialog(_EntityDialog):
    def __init__(self, parent, *, label="", email="", enabled=True):
        super().__init__(parent, "Google Identity")
        self.label = tk.StringVar(master=self.window, value=label)
        self.email = tk.StringVar(master=self.window, value=email)
        self.enabled = tk.BooleanVar(master=self.window, value=enabled)
        for row, (text, variable) in enumerate(
            (("Nome", self.label), ("Email administrativo", self.email))
        ):
            ttk.Label(self.body, text=text).grid(row=row, column=0, sticky="w", pady=4)
            ttk.Entry(self.body, textvariable=variable, width=52).grid(
                row=row, column=1, sticky="ew", pady=4
            )
        ttk.Checkbutton(self.body, text="Ativa", variable=self.enabled).grid(
            row=2, column=1, sticky="w", pady=4
        )
        ttk.Label(self.body, text="Sem senha, token ou OAuth.").grid(
            row=3, column=0, columnspan=2, sticky="w"
        )
        self.actions(self._save)

    def _save(self) -> None:
        self.result = (
            self.label.get(),
            self.email.get(),
            "1" if self.enabled.get() else "0",
        )
        self.window.destroy()


class AutoShortsWindow:
    def __init__(self, root: tk.Tk, settings: Settings) -> None:
        self.root = root
        self.controller = JobController(settings)
        self.automation_controller = AutomationController(
            settings, state_db_path=default_state_db_path()
        )
        self.state_db_path = default_state_db_path()
        self.credential_store = FilesystemCredentialStore()
        self.automation_config: AutomationConfig | None = None
        self.brand_image_provider = None
        self.automation_running = False
        self.automation_finishing = False
        self.publish_running = False
        self.publish_thread: Thread | None = None
        self.automation_rows: dict[tuple[str, str], str] = {}
        self.automation_found = 0
        self.automation_completed = 0
        self.running = False
        self.closing = False
        self.finishing = False
        self.output_folder: Path | None = None
        self.fractions: dict[int, float] = {}
        self.root.title("AutoShorts — Pipeline Monitor")
        self.root.geometry("1040x860")
        self.root.minsize(820, 680)
        self.root.protocol("WM_DELETE_WINDOW", self.close)
        self._configure_style()
        notebook = ttk.Notebook(root)
        notebook.pack(fill="both", expand=True)
        frame = ttk.Frame(notebook, padding=16)
        automatic = ttk.Frame(notebook, padding=16)
        catalog = ttk.Frame(notebook, padding=16)
        publication = ttk.Frame(notebook, padding=16)
        provisioning = ttk.Frame(notebook, padding=16)
        notebook.add(frame, text="Manual")
        notebook.add(automatic, text="Automático")
        notebook.add(catalog, text="Biblioteca de temas")
        notebook.add(publication, text="Publicação YouTube")
        notebook.add(provisioning, text="Provisionamento YouTube")
        from autoshorts.command_schedule_gui import CommandScheduleTab

        self.command_schedule_tab = CommandScheduleTab(notebook)
        frame.columnconfigure(1, weight=1)
        frame.rowconfigure(9, weight=1)
        frame.rowconfigure(10, weight=1)
        frame.rowconfigure(12, weight=3)
        ttk.Label(frame, text="AutoShorts", style="Title.TLabel").grid(
            row=0, column=0, columnspan=3, sticky="w", pady=(0, 10)
        )
        self.controls: list[ttk.Widget] = []
        self.source = tk.StringVar(master=root)
        self.output = tk.StringVar(master=root, value=str(settings.output_dir))
        self._path_row(frame, 1, "Vídeo", self.source, self.choose_source)
        self._path_row(frame, 2, "Pasta de saída", self.output, self.choose_output)
        bar = ttk.Frame(frame)
        bar.grid(row=3, column=0, columnspan=3, sticky="ew", pady=(12, 4))
        ttk.Label(bar, text="Cortes", style="Section.TLabel").pack(side="left")
        button = ttk.Button(bar, text="Abrir arquivo...", command=self.open_cuts)
        button.pack(side="right", padx=3)
        self.controls.append(button)
        self.cuts = ScrolledText(
            frame,
            height=7,
            wrap="none",
            undo=True,
            background=FIELD,
            foreground=TEXT,
            insertbackground=TEXT,
            selectbackground="#2563eb",
            selectforeground="#ffffff",
            borderwidth=0,
            highlightthickness=1,
            highlightbackground="#334155",
            highlightcolor=ACCENT,
            font=("TkFixedFont", 10),
        )
        self.cuts.grid(row=4, column=0, columnspan=3, sticky="nsew")
        self.cuts.insert("1.0", "[00:00 - 00:05] - Primeiro corte\n")
        ttk.Label(
            frame,
            text=f"Formato: [MM:SS - MM:SS] - Título | "
            f"Extensão: +{settings.extra_clip_seconds}s | "
            f"Máximo: {settings.maximum_clip_duration}s | "
            f"Saída: {settings.output_width}×{settings.output_height}",
        ).grid(row=5, column=0, columnspan=3, sticky="w", pady=4)
        options = ttk.Frame(frame)
        options.grid(row=6, column=0, columnspan=3, sticky="ew", pady=8)
        self.policy = ttk.Combobox(
            options, values=list(POLICIES), state="readonly", width=24
        )
        self.policy.set("Proteger existentes")
        self.policy.pack(side="left")
        ttk.Label(options, text="  Processos:").pack(side="left")
        self.workers = ttk.Combobox(
            options, values=[1, 2, 3, 4], state="readonly", width=3
        )
        self.workers.set("1")
        self.workers.pack(side="left")
        self.validate_button = ttk.Button(
            options, text="Validar (desenvolvimento)", command=lambda: self.start(True)
        )
        self.run_button = ttk.Button(
            options, text="Executar", command=lambda: self.start(False)
        )
        self.cancel_button = ttk.Button(
            options, text="Cancelar", command=self.cancel, state="disabled"
        )
        for button in (self.validate_button, self.run_button, self.cancel_button):
            button.pack(side="left", padx=5)
        self.controls.extend([self.validate_button, self.run_button])
        progress_frame = ttk.Frame(frame)
        progress_frame.grid(row=7, column=0, columnspan=3, sticky="ew")
        self.status = tk.StringVar(
            master=root, value="Selecione um vídeo e confira os cortes."
        )
        ttk.Label(progress_frame, textvariable=self.status).pack(anchor="w")
        self.progress = ttk.Progressbar(
            progress_frame, maximum=100, style="Accent.Horizontal.TProgressbar"
        )
        self.progress.pack(fill="x", pady=6)
        ttk.Label(frame, text="Pipeline / checkpoints", style="Section.TLabel").grid(
            row=8, column=0, columnspan=3, sticky="w", pady=(10, 3)
        )
        self.pipeline = ttk.Treeview(
            frame, columns=("stage", "state", "detail"), show="headings", height=7
        )
        for name, label, width in (
            ("stage", "Etapa", 180),
            ("state", "Estado", 150),
            ("detail", "Detalhe", 600),
        ):
            self.pipeline.heading(name, text=label)
            self.pipeline.column(name, width=width, stretch=name == "detail")
        self.pipeline.grid(row=9, column=0, columnspan=3, sticky="nsew", pady=(0, 8))
        for stage in (
            "Configuração",
            "Entrada",
            "FFprobe",
            "Cortes",
            "Planejamento",
            "Renderização",
            "Manifest",
            "Finalização",
        ):
            self.pipeline.insert(
                "", "end", iid=stage, values=(stage, STAGE_PENDING, "")
            )

        table = ttk.Frame(frame)
        table.grid(row=10, column=0, columnspan=3, sticky="nsew", pady=6)
        self.tree = ttk.Treeview(
            table,
            columns=("title", "duration", "status", "pct"),
            show="headings",
            height=6,
        )
        for name, label, width in (
            ("title", "Clipe", 350),
            ("duration", "Duração", 80),
            ("status", "Estado", 150),
            ("pct", "Progresso", 90),
        ):
            self.tree.heading(name, text=label)
            self.tree.column(name, width=width, stretch=name == "title")
        self.tree.grid(row=0, column=0, sticky="nsew")
        scroll = ttk.Scrollbar(table, orient="vertical", command=self.tree.yview)
        scroll.grid(row=0, column=1, sticky="ns")
        self.tree.configure(yscrollcommand=scroll.set)
        table.rowconfigure(0, weight=1)
        table.columnconfigure(0, weight=1)
        ttk.Label(frame, text="Terminal / logs", style="Section.TLabel").grid(
            row=11, column=0, columnspan=3, sticky="w", pady=(8, 3)
        )
        self.logs = ScrolledText(
            frame,
            height=5,
            state="disabled",
            wrap="word",
            background="#0a101c",
            foreground="#cbd5e1",
            insertbackground="#cbd5e1",
            font=("TkFixedFont", 10),
        )
        self.logs.grid(row=12, column=0, columnspan=3, sticky="nsew")
        self.folder_button = ttk.Button(
            frame, text="Abrir pasta gerada", command=self.open_output, state="disabled"
        )
        self.folder_button.grid(row=13, column=0, columnspan=3, sticky="e", pady=(8, 0))
        self._build_automatic_tab(automatic, settings)
        self._build_catalog_tab(catalog)
        self._build_publication_tab(publication)
        self._build_provisioning_tab(provisioning)
        from autoshorts.multiplatform.gui import ChannelManagement

        self.channel_management = ChannelManagement(
            notebook,self.state_db_path,default_automation_config_path()
        )
        notebook.add(self.channel_management,text="Gerenciamento de Canais")
        self.poll_id = self.root.after(75, self.poll)

    def _provisioning_service(self) -> YouTubeProvisioningService:
        config = (
            self.automation_config
            or AutomationStore(default_automation_config_path()).load()
        )
        return YouTubeProvisioningService(
            project_root=Path(__file__).resolve().parents[2],
            state_db_path=self.state_db_path,
            config=config,
            adapter_factory=PlaywrightYouTubeAdapter,
            protected_channels={
                "google-a": ("Lucas Lp",),
                "google-b": ("Marcelo Clic",),
            },
        )

    def _build_provisioning_tab(self, frame: ttk.Frame) -> None:
        frame.columnconfigure(0, weight=1)
        frame.rowconfigure(3, weight=1)
        ttk.Label(frame, text="Provisionamento YouTube", style="Title.TLabel").grid(
            row=0, column=0, sticky="w"
        )
        ttk.Label(
            frame,
            text="Provisionamento web e vínculo OAuth com perfil persistente.",
        ).grid(row=1, column=0, sticky="w", pady=(2, 8))
        controls = ttk.Frame(frame)
        controls.grid(row=2, column=0, sticky="ew", pady=(0, 8))
        self.provisioning_identity = ttk.Combobox(controls, state="readonly", width=20)
        self.provisioning_identity.pack(side="left")
        for label, command in (
            ("Atualizar existentes", self.inspect_provisioning),
            ("Provisionar selecionado", self.provision_selected),
            ("Autorizar OAuth", self.authorize_provisioned_oauth),
            ("Provisionar pendentes", self.provision_pending),
            ("Abrir sessão", self.open_provisioning_session),
            ("Refazer login", self.open_provisioning_session),
            ("Verificar sessão", self.verify_provisioning_session),
            ("Pausar", lambda: self._cancel_provisioning(True)),
            ("Cancelar após atual", lambda: self._cancel_provisioning(True)),
            ("Retomar", self.provision_pending),
        ):
            ttk.Button(controls, text=label, command=command).pack(side="left", padx=2)
        columns = (
            "identity",
            "session",
            "theme",
            "channel",
            "expected_handle",
            "actual_handle",
            "logo",
            "status",
            "oauth",
            "channel_id",
            "error",
        )
        self.provisioning_tree = ttk.Treeview(frame, columns=columns, show="headings")
        for column, label, width in (
            ("identity", "Google Identity", 100),
            ("session", "Sessão web", 100),
            ("theme", "Tema", 110),
            ("channel", "Canal", 150),
            ("expected_handle", "Handle desejado", 160),
            ("actual_handle", "Handle real", 150),
            ("logo", "Logo", 220),
            ("status", "Status", 130),
            ("oauth", "OAuth", 110),
            ("channel_id", "Channel ID", 170),
            ("error", "Último erro", 220),
        ):
            self.provisioning_tree.heading(column, text=label)
            self.provisioning_tree.column(
                column, width=width, stretch=column in {"logo", "error"}
            )
        self.provisioning_tree.grid(row=3, column=0, sticky="nsew")
        self.provisioning_status = tk.StringVar(master=self.root, value="Pronto.")
        ttk.Label(frame, textvariable=self.provisioning_status).grid(
            row=4, column=0, sticky="w", pady=(6, 0)
        )
        self.provisioning_service = self._provisioning_service()
        self.provisioning_thread: Thread | None = None
        identities = self.provisioning_service.list_accounts()
        self.provisioning_identity["values"] = [item.identity_id for item in identities]
        if identities:
            self.provisioning_identity.set(identities[0].identity_id)
        self.refresh_provisioning()

    def refresh_provisioning(self) -> None:
        for iid in self.provisioning_tree.get_children():
            self.provisioning_tree.delete(iid)
        with StateStore(self.state_db_path) as store:
            sessions = store.youtube_web_session_statuses()
            oauth_by_plan = {}
            if self.automation_config is not None:
                for theme in self.automation_config.themes:
                    for channel in theme.channels:
                        if not channel.brand_plan_id:
                            continue
                        binding = store.get_channel_binding(channel.channel_id)
                        oauth_by_plan[channel.brand_plan_id] = (
                            "READY"
                            if binding
                            and binding.status == "CONNECTED"
                            and binding.youtube_channel_id
                            == channel.youtube_channel_id
                            else "MISSING"
                        )
        for item in self.provisioning_service.list_planned_channels():
            request = item.request
            session = sessions.get(request.google_identity_id, ("NEEDS_LOGIN", None))[0]
            self.provisioning_tree.insert(
                "",
                "end",
                iid=request.brand_plan_id,
                values=(
                    request.google_identity_id,
                    session,
                    item.theme_key,
                    request.expected_name,
                    request.handle_candidates[0],
                    item.actual_handle or "",
                    str(request.logo_path),
                    item.status,
                    oauth_by_plan.get(request.brand_plan_id, "MISSING"),
                    item.youtube_channel_id or "",
                    item.last_error or "",
                ),
            )

    def _run_provisioning(self, operation, message: str) -> None:
        if self.provisioning_thread and self.provisioning_thread.is_alive():
            return
        self.provisioning_status.set(message)

        def worker() -> None:
            try:
                operation()
                error = None
            except Exception as exc:
                error = str(exc)
            self.root.after(0, lambda: self._finish_provisioning(error))

        self.provisioning_thread = Thread(
            target=worker, name="youtube-provisioning", daemon=False
        )
        self.provisioning_thread.start()

    def _finish_provisioning(self, error: str | None) -> None:
        self.refresh_provisioning()
        self.provisioning_status.set(error or "Operação concluída.")

    def inspect_provisioning(self) -> None:
        identity = self.provisioning_identity.get()
        self._run_provisioning(
            lambda: self.provisioning_service.inspect_account(identity),
            f"Inspecionando {identity}...",
        )

    def verify_provisioning_session(self) -> None:
        identity = self.provisioning_identity.get()
        self._run_provisioning(
            lambda: self.provisioning_service.verify_session(identity),
            f"Verificando sessão {identity}...",
        )

    def open_provisioning_session(self) -> None:
        self.verify_provisioning_session()

    def provision_selected(self) -> None:
        selected = self.provisioning_tree.selection()
        if selected:
            self._run_provisioning(
                lambda: self.provisioning_service.provision_channel(selected[0]),
                "Provisionando canal selecionado...",
            )

    def authorize_provisioned_oauth(self) -> None:
        selected = self.provisioning_tree.selection()
        if not selected or self.automation_config is None:
            messagebox.showinfo("OAuth YouTube", "Selecione um canal provisionado.")
            return
        identity_id = self.provisioning_identity.get()

        def authorize():
            with StateStore(self.state_db_path) as state:
                mapping = reconcile_publishing_channels(
                    self.automation_config,
                    state,
                    frozenset({identity_id}),
                )
                self.automation_config = self.automation_store.save(mapping.config)
                connection = YouTubeConnectionService(
                    self.automation_config,
                    state,
                    self.credential_store,
                )
                return authorize_provisioned_channel(
                    project_root=self.provisioning_service.project_root,
                    config=self.automation_config,
                    connection_service=connection,
                    brand_plan_id=selected[0],
                )

        self._run_provisioning(authorize, "Aguardando autorização OAuth...")

    def provision_pending(self) -> None:
        identity = self.provisioning_identity.get()
        self._run_provisioning(
            lambda: self.provisioning_service.resume(identity),
            f"Retomando pendentes de {identity}...",
        )

    def _cancel_provisioning(self, after_current: bool) -> None:
        self.provisioning_service.cancel(after_current=after_current)
        self.provisioning_status.set(
            "Cancelamento solicitado; concluirá o canal atual."
        )

    def _build_catalog_tab(self, frame: ttk.Frame) -> None:
        frame.columnconfigure(0, weight=1)
        frame.rowconfigure(2, weight=1)
        ttk.Label(frame, text="Biblioteca de temas", style="Title.TLabel").grid(
            row=0, column=0, sticky="w"
        )
        ttk.Label(
            frame,
            text=(
                "Templates editoriais reutilizáveis. Editar a biblioteca não "
                "ativa produção nem altera canais existentes."
            ),
        ).grid(row=1, column=0, sticky="w", pady=(2, 12))
        panel = ttk.Frame(frame)
        panel.grid(row=2, column=0, sticky="nsew")
        panel.columnconfigure(0, weight=1)
        panel.rowconfigure(0, weight=1)
        self.catalog_tree = ttk.Treeview(
            panel,
            columns=(
                "status",
                "name",
                "origin",
                "readiness",
                "prompt",
                "versions",
                "channels",
                "logos",
                "banners",
                "approved_assets",
            ),
            show="headings",
        )
        for column, label, width in (
            ("status", "Estado", 90),
            ("name", "Tema", 220),
            ("origin", "Origem", 110),
            ("versions", "Versões", 70),
            ("readiness", "Readiness", 90),
            ("prompt", "Prompt ativo", 260),
            ("channels", "3 canais", 80),
            ("logos", "Logos", 85),
            ("banners", "Banners", 85),
            ("approved_assets", "Aprovados", 90),
        ):
            self.catalog_tree.heading(column, text=label)
            self.catalog_tree.column(column, width=width, stretch=column == "name")
        self.catalog_tree.grid(row=0, column=0, sticky="nsew")
        scrollbar = ttk.Scrollbar(panel, command=self.catalog_tree.yview)
        scrollbar.grid(row=0, column=1, sticky="ns")
        self.catalog_tree.configure(yscrollcommand=scrollbar.set)
        actions = ttk.Frame(frame)
        actions.grid(row=3, column=0, sticky="ew", pady=(10, 0))
        ttk.Button(actions, text="Ver detalhes", command=self.view_catalog_theme).pack(
            side="left"
        )
        ttk.Button(actions, text="Editar", command=self.edit_catalog_theme).pack(
            side="left", padx=6
        )
        ttk.Button(actions, text="Atualizar", command=self.refresh_catalog).pack(
            side="left"
        )
        ttk.Button(
            actions, text="Assets de marca", command=self.view_brand_assets
        ).pack(side="left", padx=6)
        ttk.Button(
            actions,
            text="Revisão visual",
            command=self.review_brand_asset_triads,
        ).pack(side="left")
        self.catalog_tree.bind("<Double-1>", lambda _event: self.view_catalog_theme())
        self.refresh_catalog()

    def refresh_catalog(self) -> None:
        for item in self.catalog_tree.get_children():
            self.catalog_tree.delete(item)
        with StateStore(self.state_db_path) as store:
            templates = store.list_theme_templates()
            summaries = {}
            for template in templates:
                plans = store.planned_channel_brands(template.theme_key)
                logos = banners = approved = 0
                for plan in plans:
                    assets = store.brand_assets(plan.brand_plan_id)
                    for asset_type in BrandAssetType:
                        versions = [
                            item for item in assets if item.asset_type == asset_type
                        ]
                        current = (
                            max(versions, key=lambda item: item.version)
                            if versions
                            else None
                        )
                        if current:
                            if asset_type == BrandAssetType.LOGO:
                                logos += 1
                            else:
                                banners += 1
                            if current.status == BrandAssetStatus.APPROVED:
                                approved += 1
                summaries[template.theme_key] = (
                    logos,
                    banners,
                    approved,
                    len(plans),
                )
        for item in templates:
            logos, banners, approved, plan_count = summaries[item.theme_key]
            self.catalog_tree.insert(
                "",
                "end",
                iid=item.theme_key,
                values=(
                    item.status,
                    item.display_name,
                    item.provenance,
                    "Completo" if item.readiness.ready else "Pendente",
                    item.base_prompt[:80],
                    len(item.prompt_versions),
                    len(item.channel_archetypes),
                    f"{logos}/{plan_count}",
                    f"{banners}/{plan_count}",
                    f"{approved}/{plan_count * 2}",
                ),
            )

    def _selected_catalog_theme(self):
        selected = self.catalog_tree.selection()
        if not selected:
            messagebox.showinfo("Biblioteca", "Selecione um tema.")
            return None
        with StateStore(self.state_db_path) as store:
            return store.get_theme_template(selected[0])

    def view_catalog_theme(self) -> None:
        template = self._selected_catalog_theme()
        if template is None:
            return
        with StateStore(self.state_db_path) as store:
            plans = {
                item.slot: item
                for item in store.planned_channel_brands(template.theme_key)
            }
            asset_statuses = {
                item.brand_plan_id: _latest_asset_statuses(
                    store.brand_assets(item.brand_plan_id)
                )
                for item in plans.values()
            }
        archetypes = "\n\n".join(
            f"CANAL {item.slot}: {item.name}\n"
            f"Foco: {', '.join(item.editorial_focus)}\n"
            f"Headline: {item.headline_style}\nTom: {item.tone}\n"
            f"Público: {item.audience}\nPreferências: "
            f"{', '.join(item.content_preferences)}\nEvitar: "
            f"{', '.join(item.content_avoid)}\nPaleta: "
            f"{item.palette.primary}, {item.palette.secondary}, "
            f"{item.palette.accent}\nMarca: "
            f"{', '.join(item.brand_blueprint.keywords)}\n"
            + (
                f"Brand Plan: {plans[item.slot].public_name} — "
                f"{plans[item.slot].preferred_handle}\n"
                f"Backups: {', '.join(plans[item.slot].backup_handles)}\n"
                f"Tagline: {plans[item.slot].tagline}\n"
                f"Status: {plans[item.slot].status}\n"
                f"Logo: {asset_statuses[plans[item.slot].brand_plan_id]['LOGO']}\n"
                f"Banner: {asset_statuses[plans[item.slot].brand_plan_id]['BANNER']}"
                if item.slot in plans
                else "Brand Plan: ainda não planejado"
            )
            for item in template.channel_archetypes
        )
        source = template.source_strategy
        rights = template.rights_profile
        messagebox.showinfo(
            template.display_name,
            f"Estado: {template.status}\nOrigem: {template.provenance}\n"
            f"Readiness: {'completo' if template.readiness.ready else 'pendente'}\n"
            f"Tags: {', '.join(template.tags)}\n\n{template.description}\n\n"
            f"FONTES: {source.description}\nTipos: "
            f"{', '.join(source.source_types)}\n\nDIREITOS: "
            f"{rights.authorization_status} / risco {rights.reuse_risk}\n"
            f"{rights.notes}\n\nPROMPT ATIVO (v{len(template.prompt_versions)}):\n"
            f"{template.base_prompt}\n\n{archetypes}",
        )

    def view_brand_assets(self) -> None:
        template = self._selected_catalog_theme()
        if template is None:
            return
        dialog = tk.Toplevel(self.root)
        dialog.title(f"Assets de marca — {template.display_name}")
        dialog.transient(self.root)
        body = ttk.Frame(dialog, padding=16)
        body.pack(fill="both", expand=True)
        body.columnconfigure(0, weight=1)
        body.rowconfigure(1, weight=1)
        ttk.Label(
            body,
            text=(
                "Geração usa fila retomável e nunca aprova automaticamente. "
                "Previews abrem em arquivo separado."
            ),
        ).grid(row=0, column=0, sticky="w", pady=(0, 8))
        tree = ttk.Treeview(
            body,
            columns=("slot", "name", "logo", "banner", "provider", "version"),
            show="headings",
            height=8,
        )
        for column, label, width in (
            ("slot", "Canal", 55),
            ("name", "Marca", 180),
            ("logo", "Logo", 100),
            ("banner", "Banner", 100),
            ("provider", "Provider", 130),
            ("version", "Versão", 70),
        ):
            tree.heading(column, text=label)
            tree.column(column, width=width, stretch=column == "name")
        tree.grid(row=1, column=0, sticky="nsew")

        def refresh() -> None:
            for row in tree.get_children():
                tree.delete(row)
            with StateStore(self.state_db_path) as store:
                plans = store.planned_channel_brands(template.theme_key)
                for plan in plans:
                    assets = store.brand_assets(plan.brand_plan_id)
                    statuses = _asset_version_history(assets)
                    latest = assets[-1] if assets else None
                    tree.insert(
                        "",
                        "end",
                        iid=plan.brand_plan_id,
                        values=(
                            plan.slot,
                            plan.public_name,
                            statuses["LOGO"],
                            statuses["BANNER"],
                            latest.provider if latest else "—",
                            f"v{latest.version}" if latest else "—",
                        ),
                    )

        def selected_plan():
            selected = tree.selection()
            if not selected:
                messagebox.showinfo("Assets", "Selecione uma marca.")
                return None
            with StateStore(self.state_db_path) as store:
                return next(
                    item
                    for item in store.planned_channel_brands(template.theme_key)
                    if item.brand_plan_id == selected[0]
                )

        def generate(asset_types, *, regenerate=False) -> None:
            plan = selected_plan()
            if plan is None:
                return
            if self.brand_image_provider is None:
                messagebox.showinfo(
                    "Provider de imagem",
                    "Nenhum provider de imagem foi configurado no runtime da GUI.",
                )
                return
            archetype = next(
                item for item in template.channel_archetypes if item.slot == plan.slot
            )
            with StateStore(self.state_db_path) as store:
                service = BrandAssetService(
                    Path(__file__).resolve().parents[2],
                    store,
                    self.brand_image_provider,
                )
                for asset_type in asset_types:
                    service.generate(
                        plan,
                        template,
                        archetype,
                        asset_type,
                        regenerate=regenerate,
                    )
            refresh()

        def review(status: BrandAssetStatus) -> None:
            plan = selected_plan()
            if plan is None:
                return
            with StateStore(self.state_db_path) as store:
                for asset_type in BrandAssetType:
                    asset = store.latest_valid_brand_asset(
                        plan.brand_plan_id, asset_type
                    )
                    if asset:
                        store.set_brand_asset_status(
                            plan.brand_plan_id, asset_type, asset.version, status
                        )
            refresh()

        def visualize() -> None:
            plan = selected_plan()
            if plan is None:
                return
            with StateStore(self.state_db_path) as store:
                for asset in store.brand_assets(plan.brand_plan_id):
                    if asset and asset.preview_path:
                        webbrowser.open(asset.preview_path.resolve().as_uri())

        def generate_pending(*, all_themes: bool) -> None:
            if self.brand_image_provider is None:
                messagebox.showinfo(
                    "Provider de imagem",
                    "Nenhum provider de imagem foi configurado no runtime da GUI.",
                )
                return
            with StateStore(self.state_db_path) as store:
                templates = store.list_theme_templates() if all_themes else (template,)
                requests = []
                for selected_template in templates:
                    archetypes = {
                        item.slot: item for item in selected_template.channel_archetypes
                    }
                    for plan in store.planned_channel_brands(
                        selected_template.theme_key
                    ):
                        for asset_type in BrandAssetType:
                            requests.append(
                                (
                                    plan,
                                    selected_template,
                                    archetypes[plan.slot],
                                    asset_type,
                                )
                            )
                BrandAssetService(
                    Path(__file__).resolve().parents[2],
                    store,
                    self.brand_image_provider,
                ).generate_pending(requests, max_workers=2)
            refresh()

        def import_selected(asset_types) -> None:
            plan = selected_plan()
            if plan is None:
                return
            requests = []
            with StateStore(self.state_db_path) as store:
                importer = BrandAssetImportService(
                    Path(__file__).resolve().parents[2], store
                )
                if len(asset_types) == 2:
                    folder = filedialog.askdirectory(
                        title="Pasta com logo.png e banner.png", parent=dialog
                    )
                    if not folder:
                        return
                    sources = {
                        BrandAssetType.LOGO: Path(folder) / "logo.png",
                        BrandAssetType.BANNER: Path(folder) / "banner.png",
                    }
                else:
                    asset_type = asset_types[0]
                    selected = filedialog.askopenfilename(
                        title=f"Importar {asset_type.value.lower()}",
                        parent=dialog,
                        filetypes=(("PNG", "*.png"),),
                    )
                    if not selected:
                        return
                    sources = {asset_type: Path(selected)}
                requests = tuple(
                    importer.request(plan, asset_type, source)
                    for asset_type, source in sources.items()
                )
            self._import_external_assets(requests, dialog, refresh)

        def import_folder() -> None:
            selected = filedialog.askdirectory(
                title="Pasta de staging de branding", parent=dialog
            )
            if not selected:
                return
            try:
                with StateStore(self.state_db_path) as store:
                    requests = BrandAssetImportService(
                        Path(__file__).resolve().parents[2], store
                    ).discover_staging(Path(selected))
            except (OSError, ValueError) as exc:
                messagebox.showerror("Importação externa", str(exc), parent=dialog)
                return
            self._import_external_assets(requests, dialog, refresh)

        def import_manifest() -> None:
            selected = filedialog.askopenfilename(
                title="Manifest de importação",
                parent=dialog,
                filetypes=(("JSON", "*.json"),),
            )
            if not selected:
                return
            try:
                with StateStore(self.state_db_path) as store:
                    requests = BrandAssetImportService(
                        Path(__file__).resolve().parents[2], store
                    ).read_manifest(Path(selected))
            except (json.JSONDecodeError, OSError, ValueError) as exc:
                messagebox.showerror("Importação externa", str(exc), parent=dialog)
                return
            self._import_external_assets(requests, dialog, refresh)

        actions = ttk.Frame(body)
        actions.grid(row=2, column=0, sticky="ew", pady=(8, 0))
        buttons = (
            ("Gerar logo", lambda: generate((BrandAssetType.LOGO,))),
            ("Gerar banner", lambda: generate((BrandAssetType.BANNER,))),
            ("Gerar ambos", lambda: generate(tuple(BrandAssetType))),
            ("Visualizar", visualize),
            ("Importar logo", lambda: import_selected((BrandAssetType.LOGO,))),
            ("Importar banner", lambda: import_selected((BrandAssetType.BANNER,))),
            ("Importar ambos", lambda: import_selected(tuple(BrandAssetType))),
            ("Aprovar", lambda: review(BrandAssetStatus.APPROVED)),
            ("Rejeitar", lambda: review(BrandAssetStatus.REJECTED)),
            ("Regenerar", lambda: generate(tuple(BrandAssetType), regenerate=True)),
        )
        for label, command in buttons:
            ttk.Button(actions, text=label, command=command).pack(
                side="left", padx=(0, 5)
            )
        batch = ttk.Frame(body)
        batch.grid(row=3, column=0, sticky="ew", pady=(8, 0))
        ttk.Button(
            batch,
            text="Gerar assets pendentes — tema atual",
            command=lambda: generate_pending(all_themes=False),
        ).pack(side="left")
        ttk.Button(
            batch,
            text="Gerar assets pendentes — todos",
            command=lambda: generate_pending(all_themes=True),
        ).pack(side="left", padx=6)
        ttk.Button(batch, text="Importar pasta/lote", command=import_folder).pack(
            side="left"
        )
        ttk.Button(batch, text="Importar manifest JSON", command=import_manifest).pack(
            side="left", padx=6
        )
        refresh()

    def _confirm_external_asset_imports(self, requests, parent) -> bool:
        if not requests:
            messagebox.showinfo(
                "Importação externa", "Nenhum logo ou banner encontrado.", parent=parent
            )
            return False
        dialog = tk.Toplevel(parent)
        dialog.title("Confirmar correspondência dos assets")
        dialog.transient(parent)
        dialog.grab_set()
        body = ttk.Frame(dialog, padding=12)
        body.pack(fill="both", expand=True)
        ttk.Label(
            body,
            text=(
                "Confira a correspondência pelo Brand Plan antes de importar. "
                "Nenhum asset será aprovado automaticamente."
            ),
        ).pack(anchor="w", pady=(0, 8))
        tree = ttk.Treeview(
            body,
            columns=("theme", "name", "type", "source"),
            show="headings",
            height=min(18, max(4, len(requests))),
        )
        for column, label, width in (
            ("theme", "Tema", 150),
            ("name", "Canal", 190),
            ("type", "Asset", 80),
            ("source", "Arquivo externo", 520),
        ):
            tree.heading(column, text=label)
            tree.column(column, width=width, stretch=column == "source")
        for item in requests:
            tree.insert(
                "",
                "end",
                values=(
                    item.theme_key,
                    item.public_name,
                    item.asset_type.value,
                    str(item.source_file),
                ),
            )
        tree.pack(fill="both", expand=True)
        accepted = tk.BooleanVar(value=False)

        def finish(value: bool) -> None:
            accepted.set(value)
            dialog.destroy()

        actions = ttk.Frame(body)
        actions.pack(fill="x", pady=(8, 0))
        ttk.Button(actions, text="Cancelar", command=lambda: finish(False)).pack(
            side="right"
        )
        ttk.Button(
            actions, text="Confirmar importação", command=lambda: finish(True)
        ).pack(side="right", padx=6)
        dialog.protocol("WM_DELETE_WINDOW", lambda: finish(False))
        parent.wait_window(dialog)
        return accepted.get()

    def _import_external_assets(self, requests, parent, refresh) -> None:
        if not self._confirm_external_asset_imports(requests, parent):
            return
        with StateStore(self.state_db_path) as store:
            result = BrandAssetImportService(
                Path(__file__).resolve().parents[2], store
            ).import_requests(requests)
        imported = sum(not item.duplicate for item in result.completed)
        duplicates = sum(item.duplicate for item in result.completed)
        details = "\n".join(
            f"{item.request.public_name} / "
            f"{item.request.asset_type.value}: {item.error}"
            for item in result.failed
        )
        messagebox.showinfo(
            "Importação externa",
            f"Importados: {imported}\nDuplicados: {duplicates}\n"
            f"Falhos: {len(result.failed)}" + (f"\n\n{details}" if details else ""),
            parent=parent,
        )
        refresh()

    def review_brand_asset_triads(self) -> None:
        """Review the three channel brands for every catalog theme."""
        with StateStore(self.state_db_path) as store:
            themes = [
                template
                for template in store.list_theme_templates()
                if store.planned_channel_brands(template.theme_key)
            ]
        if not themes:
            messagebox.showinfo("Revisão visual", "Todos os temas estão aprovados.")
            return

        dialog = tk.Toplevel(self.root)
        dialog.title("Revisão visual das tríades")
        dialog.transient(self.root)
        dialog.geometry("1180x760")
        body = ttk.Frame(dialog, padding=12)
        body.pack(fill="both", expand=True)
        body.columnconfigure(0, weight=1)
        body.rowconfigure(1, weight=1)
        heading = ttk.Label(body, style="Title.TLabel")
        heading.grid(row=0, column=0, sticky="w", pady=(0, 8))
        cards = ttk.Frame(body)
        cards.grid(row=1, column=0, sticky="nsew")
        for column in range(3):
            cards.columnconfigure(column, weight=1, uniform="brand-card")
        cards.rowconfigure(0, weight=1)
        navigation = ttk.Frame(body)
        navigation.grid(row=2, column=0, sticky="ew", pady=(10, 0))
        index = tk.IntVar(value=0)
        image_refs: list[tk.PhotoImage] = []

        def current_context():
            template = themes[index.get()]
            with StateStore(self.state_db_path) as store:
                plans = store.planned_channel_brands(template.theme_key)
                assets = {}
                for plan in plans:
                    versions = store.brand_assets(plan.brand_plan_id)
                    for asset_type in BrandAssetType:
                        matching = [
                            item for item in versions if item.asset_type == asset_type
                        ]
                        assets[(plan.brand_plan_id, asset_type)] = (
                            max(matching, key=lambda item: item.version)
                            if matching
                            else None
                        )
            return template, plans, assets

        def review(plan, asset_types, status: BrandAssetStatus) -> None:
            with StateStore(self.state_db_path) as store:
                for asset_type in asset_types:
                    versions = [
                        item
                        for item in store.brand_assets(plan.brand_plan_id)
                        if item.asset_type == asset_type
                    ]
                    asset = max(versions, key=lambda item: item.version, default=None)
                    if asset:
                        store.set_brand_asset_status(
                            plan.brand_plan_id,
                            asset_type,
                            asset.version,
                            status,
                        )
            render()

        def history(plan) -> None:
            with StateStore(self.state_db_path) as store:
                assets = store.brand_assets(plan.brand_plan_id)
            window = tk.Toplevel(dialog)
            window.title(f"Histórico — {plan.public_name}")
            window.transient(dialog)
            tree = ttk.Treeview(
                window,
                columns=("type", "version", "status", "origin", "source"),
                show="headings",
                height=max(4, len(assets)),
            )
            for column, label, width in (
                ("type", "Asset", 80),
                ("version", "Versão", 70),
                ("status", "Status", 100),
                ("origin", "Origem", 150),
                ("source", "Source", 300),
            ):
                tree.heading(column, text=label)
                tree.column(column, width=width, stretch=column == "source")
            for asset in assets:
                tree.insert(
                    "",
                    "end",
                    values=(
                        asset.asset_type.value,
                        f"v{asset.version}",
                        asset.status.value,
                        asset.provider,
                        asset.source_file or "—",
                    ),
                )
            tree.pack(fill="both", expand=True, padx=10, pady=10)

            def open_previews() -> None:
                for asset in assets:
                    if asset.preview_path and asset.preview_path.is_file():
                        webbrowser.open(asset.preview_path.resolve().as_uri())

            ttk.Button(window, text="Abrir previews", command=open_previews).pack(
                pady=(0, 10)
            )

        def regenerate(plan, asset_type) -> None:
            if self.brand_image_provider is None:
                messagebox.showinfo(
                    "Provider de imagem",
                    "Nenhum provider de imagem foi configurado no runtime da GUI.",
                )
                return
            template = themes[index.get()]
            archetype = next(
                item for item in template.channel_archetypes if item.slot == plan.slot
            )
            with StateStore(self.state_db_path) as store:
                BrandAssetService(
                    Path(__file__).resolve().parents[2],
                    store,
                    self.brand_image_provider,
                ).generate(
                    plan,
                    template,
                    archetype,
                    asset_type,
                    regenerate=True,
                )
            render()

        def import_plan(plan, asset_types) -> None:
            if len(asset_types) == 2:
                selected = filedialog.askdirectory(
                    title="Pasta com logo.png e banner.png", parent=dialog
                )
                if not selected:
                    return
                sources = {
                    BrandAssetType.LOGO: Path(selected) / "logo.png",
                    BrandAssetType.BANNER: Path(selected) / "banner.png",
                }
            else:
                asset_type = asset_types[0]
                selected = filedialog.askopenfilename(
                    title=f"Importar {asset_type.value.lower()}",
                    parent=dialog,
                    filetypes=(("PNG", "*.png"),),
                )
                if not selected:
                    return
                sources = {asset_type: Path(selected)}
            with StateStore(self.state_db_path) as store:
                importer = BrandAssetImportService(
                    Path(__file__).resolve().parents[2], store
                )
                requests = tuple(
                    importer.request(plan, asset_type, source)
                    for asset_type, source in sources.items()
                )
            self._import_external_assets(requests, dialog, render)

        def preview(parent, asset, *, logo: bool) -> None:
            if not asset or not asset.preview_path or not asset.preview_path.is_file():
                ttk.Label(parent, text="Asset pendente", anchor="center").pack(
                    fill="both", expand=True, pady=6
                )
                return
            try:
                image = tk.PhotoImage(file=str(asset.preview_path))
                image = image.subsample(2 if logo else 2)
            except tk.TclError:
                ttk.Label(parent, text="Preview inválido", anchor="center").pack(
                    fill="both", expand=True, pady=6
                )
                return
            image_refs.append(image)
            ttk.Label(parent, image=image).pack(pady=6)

        def render() -> None:
            for child in cards.winfo_children():
                child.destroy()
            image_refs.clear()
            template, plans, assets = current_context()
            heading.configure(
                text=(
                    f"{template.display_name} — tema {index.get() + 1} de {len(themes)}"
                )
            )
            for column, plan in enumerate(plans):
                card = ttk.LabelFrame(
                    cards, text=f"Canal {'ABC'[plan.slot - 1]} — {plan.public_name}"
                )
                card.grid(row=0, column=column, sticky="nsew", padx=5)
                logo = assets[(plan.brand_plan_id, BrandAssetType.LOGO)]
                banner = assets[(plan.brand_plan_id, BrandAssetType.BANNER)]
                preview(card, logo, logo=True)
                ttk.Label(
                    card,
                    text=f"Logo {logo.status.value if logo else 'PENDING'}",
                ).pack()
                preview(card, banner, logo=False)
                ttk.Label(
                    card,
                    text=f"Banner {banner.status.value if banner else 'PENDING'}",
                ).pack()
                row = ttk.Frame(card)
                row.pack(pady=(8, 2))
                ttk.Button(
                    row,
                    text="Aprovar logo",
                    command=lambda item=plan: review(
                        item,
                        (BrandAssetType.LOGO,),
                        BrandAssetStatus.APPROVED,
                    ),
                ).pack(side="left", padx=2)
                ttk.Button(
                    row,
                    text="Aprovar banner",
                    command=lambda item=plan: review(
                        item,
                        (BrandAssetType.BANNER,),
                        BrandAssetStatus.APPROVED,
                    ),
                ).pack(side="left", padx=2)
                ttk.Button(
                    card,
                    text="Aprovar ambos",
                    command=lambda item=plan: review(
                        item, tuple(BrandAssetType), BrandAssetStatus.APPROVED
                    ),
                ).pack(pady=2)
                reject_row = ttk.Frame(card)
                reject_row.pack(pady=2)
                ttk.Button(
                    reject_row,
                    text="Rejeitar logo",
                    command=lambda item=plan: review(
                        item,
                        (BrandAssetType.LOGO,),
                        BrandAssetStatus.REJECTED,
                    ),
                ).pack(side="left", padx=2)
                ttk.Button(
                    reject_row,
                    text="Rejeitar banner",
                    command=lambda item=plan: review(
                        item,
                        (BrandAssetType.BANNER,),
                        BrandAssetStatus.REJECTED,
                    ),
                ).pack(side="left", padx=2)
                import_row = ttk.Frame(card)
                import_row.pack(pady=2)
                ttk.Button(
                    import_row,
                    text="Importar logo",
                    command=lambda item=plan: import_plan(item, (BrandAssetType.LOGO,)),
                ).pack(side="left", padx=2)
                ttk.Button(
                    import_row,
                    text="Importar banner",
                    command=lambda item=plan: import_plan(
                        item, (BrandAssetType.BANNER,)
                    ),
                ).pack(side="left", padx=2)
                ttk.Button(
                    card,
                    text="Importar ambos",
                    command=lambda item=plan: import_plan(item, tuple(BrandAssetType)),
                ).pack(pady=2)
                ttk.Button(
                    card,
                    text="Visualizar histórico",
                    command=lambda item=plan: history(item),
                ).pack(pady=2)
                regenerate_row = ttk.Frame(card)
                regenerate_row.pack(pady=2)
                ttk.Button(
                    regenerate_row,
                    text="Regenerar logo",
                    command=lambda item=plan: regenerate(item, BrandAssetType.LOGO),
                ).pack(side="left", padx=2)
                ttk.Button(
                    regenerate_row,
                    text="Regenerar banner",
                    command=lambda item=plan: regenerate(item, BrandAssetType.BANNER),
                ).pack(side="left", padx=2)
            previous.configure(state="normal" if index.get() else "disabled")
            following.configure(
                state="normal" if index.get() < len(themes) - 1 else "disabled"
            )

        def move(delta: int) -> None:
            index.set(max(0, min(index.get() + delta, len(themes) - 1)))
            render()

        def approve_theme() -> None:
            template, plans, assets = current_context()
            if any(
                (
                    assets[(plan.brand_plan_id, asset_type)] is None
                    or assets[(plan.brand_plan_id, asset_type)].status
                    not in {
                        BrandAssetStatus.VALIDATED,
                        BrandAssetStatus.APPROVED,
                    }
                )
                for plan in plans
                for asset_type in BrandAssetType
            ):
                messagebox.showinfo(
                    "Aprovar tema",
                    "A tríade ainda possui assets pendentes.",
                    parent=dialog,
                )
                return
            if not messagebox.askyesno(
                "Aprovar tema",
                f"Aprovar logos e banners validados de {template.display_name}?",
                parent=dialog,
            ):
                return
            for plan in plans:
                review(plan, tuple(BrandAssetType), BrandAssetStatus.APPROVED)

        previous = ttk.Button(
            navigation, text="Tema anterior", command=lambda: move(-1)
        )
        previous.pack(side="left")
        following = ttk.Button(navigation, text="Próximo tema", command=lambda: move(1))
        following.pack(side="left", padx=6)
        ttk.Button(
            navigation,
            text="Aprovar todos deste tema",
            command=approve_theme,
        ).pack(side="right")
        render()

    def edit_catalog_theme(self) -> None:
        template = self._selected_catalog_theme()
        if template is None:
            return
        dialog = tk.Toplevel(self.root)
        dialog.title(f"Editar template — {template.display_name}")
        dialog.transient(self.root)
        dialog.grab_set()
        body = ttk.Frame(dialog, padding=16)
        body.pack(fill="both", expand=True)
        body.columnconfigure(1, weight=1)
        name = tk.StringVar(dialog, value=template.display_name)
        status = tk.StringVar(dialog, value=template.status)
        ttk.Label(body, text="Nome").grid(row=0, column=0, sticky="w")
        ttk.Entry(body, textvariable=name, width=60).grid(row=0, column=1, sticky="ew")
        ttk.Label(body, text="Estado").grid(row=1, column=0, sticky="w", pady=6)
        ttk.Combobox(
            body, textvariable=status, values=tuple(CatalogStatus), state="readonly"
        ).grid(row=1, column=1, sticky="w")
        ttk.Label(body, text="Descrição").grid(row=2, column=0, sticky="nw")
        description = ScrolledText(
            body,
            width=70,
            height=4,
            background=FIELD,
            foreground=TEXT,
            insertbackground=TEXT,
        )
        description.grid(row=2, column=1, sticky="nsew")
        description.insert("1.0", template.description)
        ttk.Label(body, text="Prompt ativo").grid(row=3, column=0, sticky="nw", pady=6)
        prompt = ScrolledText(
            body,
            width=70,
            height=12,
            background=FIELD,
            foreground=TEXT,
            insertbackground=TEXT,
        )
        prompt.grid(row=3, column=1, sticky="nsew", pady=6)
        prompt.insert("1.0", template.base_prompt)

        def save() -> None:
            updated = replace(
                template,
                display_name=name.get().strip(),
                description=description.get("1.0", "end-1c").strip(),
                base_prompt=prompt.get("1.0", "end-1c").strip(),
                status=CatalogStatus(status.get()),
                provenance=CatalogProvenance.REFINED,
                prompt_versions=(),
            )
            with StateStore(self.state_db_path) as store:
                store.save_theme_template(updated)
            dialog.destroy()
            self.refresh_catalog()

        buttons = ttk.Frame(body)
        buttons.grid(row=4, column=1, sticky="e")
        ttk.Button(buttons, text="Cancelar", command=dialog.destroy).pack(side="right")
        ttk.Button(buttons, text="Salvar", command=save).pack(side="right", padx=6)

    def _build_publication_tab(self, frame: ttk.Frame) -> None:
        frame.columnconfigure(1, weight=1)
        frame.rowconfigure(9, weight=1)
        ttk.Label(frame, text="Publicação YouTube", style="Title.TLabel").grid(
            row=0, column=0, columnspan=3, sticky="w"
        )
        ttk.Label(
            frame,
            text=(
                "Fluxo explícito: criar para revisão → aprovar → dry-run → "
                "upload confirmado. O padrão é private."
            ),
        ).grid(row=1, column=0, columnspan=3, sticky="w", pady=(2, 12))
        self.publish_channel = tk.StringVar(master=self.root)
        self.publish_channel_ids: dict[str, str] = {}
        self.publish_video = tk.StringVar(master=self.root)
        self.publish_title = tk.StringVar(master=self.root)
        self.publish_tags = tk.StringVar(master=self.root)
        self.publish_privacy = tk.StringVar(master=self.root, value="private")
        self.publish_made_for_kids = tk.BooleanVar(master=self.root, value=False)
        self.publish_synthetic = tk.BooleanVar(master=self.root, value=False)
        self.publish_paid = tk.BooleanVar(master=self.root, value=False)
        self.publish_category_id = tk.StringVar(master=self.root)
        self.publish_category_name = tk.StringVar(master=self.root)
        self.publish_language = tk.StringVar(master=self.root, value="pt-BR")
        self.publish_license = tk.StringVar(master=self.root, value="youtube")
        self.publish_embeddable = tk.BooleanVar(master=self.root, value=True)
        self.publish_public_stats = tk.BooleanVar(master=self.root, value=True)
        self.publish_status = tk.StringVar(
            master=self.root, value="Nenhuma publicação selecionada."
        )
        ttk.Label(frame, text="Canal").grid(row=2, column=0, sticky="w", pady=4)
        self.publish_channel_combo = ttk.Combobox(
            frame, textvariable=self.publish_channel, state="readonly"
        )
        self.publish_channel_combo.grid(row=2, column=1, sticky="ew", pady=4)
        ttk.Button(
            frame, text="Vincular Brand Plan", command=self.link_publish_brand_ui
        ).grid(row=2, column=2, padx=(8, 0))
        ttk.Label(frame, text="Vídeo final").grid(row=3, column=0, sticky="w", pady=4)
        ttk.Entry(frame, textvariable=self.publish_video).grid(
            row=3, column=1, sticky="ew", pady=4
        )
        ttk.Button(
            frame, text="Selecionar...", command=self.choose_publication_video
        ).grid(row=3, column=2, padx=(8, 0))
        ttk.Label(frame, text="Título").grid(row=4, column=0, sticky="w", pady=4)
        ttk.Entry(frame, textvariable=self.publish_title).grid(
            row=4, column=1, columnspan=2, sticky="ew", pady=4
        )
        ttk.Label(frame, text="Descrição").grid(row=5, column=0, sticky="nw", pady=4)
        self.publish_description = ScrolledText(frame, height=4, wrap="word")
        self.publish_description.grid(
            row=5, column=1, columnspan=2, sticky="nsew", pady=4
        )
        metadata = ttk.Frame(frame)
        metadata.grid(row=6, column=0, columnspan=3, sticky="ew", pady=4)
        metadata.columnconfigure(1, weight=1)
        ttk.Label(metadata, text="Tags (vírgula)").grid(row=0, column=0, sticky="w")
        ttk.Entry(metadata, textvariable=self.publish_tags).grid(
            row=0, column=1, sticky="ew", padx=8
        )
        ttk.Label(metadata, text="Privacidade").grid(row=0, column=2, sticky="e")
        ttk.Combobox(
            metadata,
            textvariable=self.publish_privacy,
            values=("private", "unlisted", "public"),
            state="readonly",
            width=10,
        ).grid(row=0, column=3, padx=(8, 0))
        declarations = ttk.Frame(frame)
        declarations.grid(row=7, column=0, columnspan=3, sticky="ew", pady=4)
        for column, (label, variable) in enumerate(
            (
                ("Criado para crianças", self.publish_made_for_kids),
                ("Conteúdo sintético/alterado", self.publish_synthetic),
                ("Promoção paga", self.publish_paid),
                ("Incorporação", self.publish_embeddable),
                ("Estatísticas públicas", self.publish_public_stats),
            )
        ):
            ttk.Checkbutton(declarations, text=label, variable=variable).grid(
                row=0, column=column, padx=4
            )
        ttk.Label(declarations, text="Categoria ID/nome").grid(
            row=1, column=0, sticky="e"
        )
        ttk.Entry(declarations, textvariable=self.publish_category_id, width=6).grid(
            row=1, column=1
        )
        ttk.Entry(declarations, textvariable=self.publish_category_name, width=16).grid(
            row=1, column=2
        )
        ttk.Label(declarations, text="Idioma").grid(row=1, column=3, sticky="e")
        ttk.Entry(declarations, textvariable=self.publish_language, width=9).grid(
            row=1, column=4
        )
        ttk.Combobox(
            declarations,
            textvariable=self.publish_license,
            values=("youtube", "creativeCommon"),
            state="readonly",
            width=15,
        ).grid(row=1, column=5)
        actions = ttk.Frame(frame)
        actions.grid(row=8, column=0, columnspan=3, sticky="ew", pady=8)
        for label, command in (
            ("Criar para revisão", self.create_publication_ui),
            ("Salvar revisão", self.revise_publication_ui),
            ("Aprovar selecionada", self.approve_publication_ui),
            ("Dry-run", self.dry_run_publication_ui),
            ("Upload real...", self.upload_publication_ui),
            ("Atualizar", self.refresh_publications),
        ):
            button = ttk.Button(actions, text=label, command=command)
            button.pack(side="left", padx=(0, 6))
            if label == "Upload real...":
                self.publish_upload_button = button
        ttk.Label(frame, textvariable=self.publish_status).grid(
            row=9, column=0, columnspan=3, sticky="w"
        )
        self.publication_tree = ttk.Treeview(
            frame,
            columns=(
                "id",
                "channel",
                "identity",
                "youtube",
                "video",
                "title",
                "privacy",
                "status",
                "remote",
                "error",
            ),
            show="headings",
            height=10,
        )
        for column, label, width in (
            ("id", "ID", 45),
            ("channel", "Canal", 110),
            ("identity", "Google Identity", 110),
            ("youtube", "YouTube Channel ID", 145),
            ("video", "Vídeo", 160),
            ("title", "Título", 180),
            ("privacy", "Privacy", 65),
            ("status", "Status", 145),
            ("remote", "Remote video ID", 120),
            ("error", "Último erro", 200),
        ):
            self.publication_tree.heading(column, text=label)
            self.publication_tree.column(
                column, width=width, stretch=column in {"video", "error"}
            )
        self.publication_tree.grid(
            row=9, column=0, columnspan=3, sticky="nsew", pady=(4, 0)
        )
        self.publication_tree.bind(
            "<<TreeviewSelect>>", lambda _event: self.load_publication_review_ui()
        )
        self.refresh_publications()

    def _build_automatic_tab(self, frame: ttk.Frame, settings: Settings) -> None:
        frame.columnconfigure(1, weight=1)
        frame.rowconfigure(11, weight=1)
        frame.rowconfigure(14, weight=2)
        ttk.Label(frame, text="Automação", style="Title.TLabel").grid(
            row=0, column=0, columnspan=3, sticky="w", pady=(0, 12)
        )
        project_root = Path(__file__).resolve().parents[2]
        project_config = default_automation_config_path(project_root)
        self.auto_config_path = tk.StringVar(
            master=self.root,
            value=str(project_config),
        )
        self.automation_store = AutomationStore(project_config)
        self.auto_workspace = tk.StringVar(
            master=self.root, value=str(Path(settings.output_dir).parent / "automation")
        )
        self.auto_theme = tk.StringVar(master=self.root)
        self.auto_quantity = tk.IntVar(master=self.root, value=1)
        self.auto_age = tk.IntVar(master=self.root, value=3650)
        self.auto_youtube_auth = tk.StringVar(
            master=self.root, value="Sem autenticação"
        )
        self.auto_download_only = tk.BooleanVar(master=self.root, value=True)
        self.auto_fake = tk.BooleanVar(master=self.root, value=False)
        self.auto_gemini = tk.BooleanVar(master=self.root, value=False)
        self.auto_transcription = tk.BooleanVar(master=self.root, value=False)
        self.auto_status = tk.StringVar(
            master=self.root, value="Carregue uma configuração."
        )
        self._automation_path_row(
            frame,
            1,
            "Configuração",
            self.auto_config_path,
            self.choose_automation_config,
        )
        ttk.Button(
            frame, text="Recarregar", command=self.load_automation_config_ui
        ).grid(row=2, column=2, sticky="e")
        ttk.Label(frame, text="Tema").grid(row=2, column=0, sticky="w")
        theme_row = ttk.Frame(frame)
        theme_row.grid(row=2, column=1, sticky="ew", pady=4)
        theme_row.columnconfigure(0, weight=1)
        self.auto_theme_combo = ttk.Combobox(
            theme_row, textvariable=self.auto_theme, state="readonly"
        )
        self.auto_theme_combo.grid(row=0, column=0, sticky="ew")
        self.auto_theme_combo.bind(
            "<<ComboboxSelected>>", lambda _event: self.refresh_theme_details()
        )
        ttk.Button(theme_row, text="Novo", command=self.add_theme_ui).grid(
            row=0, column=1, padx=(6, 0)
        )
        ttk.Button(theme_row, text="Editar", command=self.edit_theme_ui).grid(
            row=0, column=2, padx=(6, 0)
        )
        ttk.Button(theme_row, text="Excluir", command=self.remove_theme_ui).grid(
            row=0, column=3, padx=(6, 0)
        )
        ttk.Label(frame, text="Criadores").grid(row=3, column=0, sticky="nw", pady=4)
        creators_panel = ttk.Frame(frame)
        creators_panel.grid(row=3, column=1, columnspan=2, sticky="nsew", pady=4)
        creators_panel.columnconfigure(0, weight=1)
        creators_panel.rowconfigure(0, weight=1)
        self.auto_creators = ttk.Treeview(
            creators_panel,
            columns=("enabled", "name", "url"),
            show="headings",
            height=3,
            selectmode="extended",
        )
        for column, label, width in (
            ("enabled", "Ativo", 60),
            ("name", "Criador", 180),
            ("url", "URL", 430),
        ):
            self.auto_creators.heading(column, text=label)
            self.auto_creators.column(column, width=width, stretch=column == "url")
        self.auto_creators.grid(row=0, column=0, sticky="nsew")
        creator_actions = ttk.Frame(creators_panel)
        creator_actions.grid(row=1, column=0, sticky="w", pady=(5, 0))
        ttk.Button(creator_actions, text="Adicionar", command=self.add_creator_ui).pack(
            side="left"
        )
        ttk.Button(creator_actions, text="Editar", command=self.edit_creator_ui).pack(
            side="left", padx=6
        )
        ttk.Button(
            creator_actions, text="Remover", command=self.remove_creator_ui
        ).pack(side="left")
        ttk.Label(frame, text="Canais deste tema").grid(
            row=4, column=0, sticky="nw", pady=4
        )
        accounts_panel = ttk.Frame(frame)
        accounts_panel.grid(row=4, column=1, columnspan=2, sticky="nsew", pady=4)
        accounts_panel.columnconfigure(0, weight=1)
        self.auto_accounts = ttk.Treeview(
            accounts_panel,
            columns=(
                "slot",
                "name",
                "profile",
                "identity",
                "branding",
                "youtube",
                "status",
            ),
            show="headings",
            height=3,
            selectmode="browse",
        )
        for column, label, width in (
            ("slot", "Slot", 48),
            ("name", "Canal", 105),
            ("profile", "Perfil", 145),
            ("identity", "Google", 125),
            ("branding", "Branding", 85),
            ("youtube", "YouTube", 130),
            ("status", "Status", 165),
        ):
            self.auto_accounts.heading(column, text=label)
            self.auto_accounts.column(column, width=width, stretch=column == "youtube")
        self.auto_accounts.grid(row=0, column=0, sticky="nsew")
        account_actions = ttk.Frame(accounts_panel)
        account_actions.grid(row=1, column=0, sticky="ew", pady=(5, 0))
        ttk.Button(
            account_actions,
            text="Preparar canal",
            style="Accent.TButton",
            command=self.prepare_channel_ui,
        ).pack(side="left")
        ttk.Button(account_actions, text="Adicionar", command=self.add_channel_ui).pack(
            side="left", padx=(16, 0)
        )
        ttk.Button(account_actions, text="Editar", command=self.edit_channel_ui).pack(
            side="left", padx=6
        )
        ttk.Button(
            account_actions, text="Remover", command=self.remove_channel_ui
        ).pack(side="left")
        self.connect_youtube_button = ttk.Button(
            account_actions, text="Conectar YouTube", command=self.connect_youtube_ui
        )
        self.connect_youtube_button.pack(side="left", padx=(16, 0))
        self.verify_youtube_button = ttk.Button(
            account_actions, text="Verificar conexão", command=self.verify_youtube_ui
        )
        self.verify_youtube_button.pack(side="left", padx=6)
        self.reconnect_youtube_button = ttk.Button(
            account_actions, text="Reconectar", command=self.connect_youtube_ui
        )
        self.reconnect_youtube_button.pack(side="left")
        self.disconnect_youtube_button = ttk.Button(
            account_actions, text="Desconectar", command=self.disconnect_youtube_ui
        )
        self.disconnect_youtube_button.pack(side="left", padx=6)
        ttk.Button(
            account_actions,
            text="Dry-run branding",
            command=self.branding_dry_run_ui,
        ).pack(side="left", padx=(10, 0))
        ttk.Button(
            account_actions,
            text="Aplicar branding",
            command=self.apply_branding_ui,
        ).pack(side="left", padx=6)
        ttk.Button(
            account_actions,
            text="Gerar identidade",
            command=self.generate_brand_identity_ui,
        ).pack(side="left", padx=(10, 0))
        self.auto_accounts.bind(
            "<<TreeviewSelect>>", lambda _event: self._update_youtube_buttons()
        )
        ttk.Label(
            account_actions, text="Short 1→Slot 1  •  Short 2→Slot 2  •  Short 3→Slot 3"
        ).pack(side="right")
        ttk.Label(
            accounts_panel, text="Google Identities", style="Section.TLabel"
        ).grid(row=2, column=0, sticky="w", pady=(10, 4))
        self.auto_identities = ttk.Treeview(
            accounts_panel,
            columns=("enabled", "label", "email", "channels"),
            show="headings",
            height=3,
            selectmode="browse",
        )
        for column, label, width in (
            ("enabled", "Ativa", 55),
            ("label", "Nome", 150),
            ("email", "Email", 280),
            ("channels", "Canais", 65),
        ):
            self.auto_identities.heading(column, text=label)
            self.auto_identities.column(column, width=width, stretch=column == "email")
        self.auto_identities.grid(row=3, column=0, sticky="nsew")
        identity_actions = ttk.Frame(accounts_panel)
        identity_actions.grid(row=4, column=0, sticky="w", pady=(5, 0))
        ttk.Button(
            identity_actions, text="Adicionar identity", command=self.add_identity_ui
        ).pack(side="left")
        ttk.Button(
            identity_actions, text="Editar identity", command=self.edit_identity_ui
        ).pack(side="left", padx=6)
        ttk.Button(
            identity_actions, text="Remover identity", command=self.remove_identity_ui
        ).pack(side="left")
        limits = ttk.Frame(frame)
        limits.grid(row=5, column=0, columnspan=3, sticky="ew", pady=5)
        ttk.Label(limits, text="Vídeos por criador:").pack(side="left")
        ttk.Spinbox(
            limits, from_=1, to=100, textvariable=self.auto_quantity, width=6
        ).pack(side="left", padx=(5, 18))
        ttk.Label(limits, text="Idade máxima (dias):").pack(side="left")
        ttk.Spinbox(limits, from_=0, to=3650, textvariable=self.auto_age, width=7).pack(
            side="left", padx=5
        )
        ttk.Label(limits, text="Autenticação YouTube:").pack(side="left", padx=(18, 5))
        self.auto_auth_combo = ttk.Combobox(
            limits,
            textvariable=self.auto_youtube_auth,
            values=tuple(YOUTUBE_AUTH),
            state="readonly",
            width=18,
        )
        self.auto_auth_combo.pack(side="left")
        self._automation_path_row(
            frame, 6, "Workspace", self.auto_workspace, self.choose_automation_workspace
        )
        modes = ttk.Frame(frame)
        modes.grid(row=7, column=0, columnspan=3, sticky="ew", pady=6)
        ttk.Checkbutton(
            modes,
            text="Somente download",
            variable=self.auto_download_only,
            command=self._sync_analysis_mode,
        ).pack(side="left")
        self.fake_check = ttk.Checkbutton(
            modes,
            text="TEST / DEVELOPMENT ONLY — análise fake",
            variable=self.auto_fake,
        )
        self.fake_check.pack(side="left", padx=14)
        self.gemini_check = ttk.Checkbutton(
            modes,
            text="Gemini — análise real",
            variable=self.auto_gemini,
        )
        self.gemini_check.pack(side="left", padx=(0, 14))
        transcription_available = importlib.util.find_spec("faster_whisper") is not None
        self.transcription_check = ttk.Checkbutton(
            modes,
            text="Transcrição local (Whisper)",
            variable=self.auto_transcription,
            state="normal" if transcription_available else "disabled",
        )
        self.transcription_check.pack(side="left")
        actions = ttk.Frame(frame)
        actions.grid(row=8, column=0, columnspan=3, sticky="ew", pady=8)
        ttk.Button(
            actions, text="Validar configuração", command=self.validate_automation
        ).pack(side="left")
        self.auto_run_button = ttk.Button(
            actions, text="Executar automação", command=self.start_automation
        )
        self.auto_run_button.pack(side="left", padx=6)
        self.auto_cancel_button = ttk.Button(
            actions, text="Cancelar", command=self.cancel_automation, state="disabled"
        )
        self.auto_cancel_button.pack(side="left")
        ttk.Button(
            actions, text="Abrir workspace", command=self.open_automation_workspace
        ).pack(side="right")
        ttk.Label(frame, textvariable=self.auto_status).grid(
            row=9, column=0, columnspan=3, sticky="w"
        )
        self.auto_progress = ttk.Progressbar(
            frame, maximum=100, style="Accent.Horizontal.TProgressbar"
        )
        self.auto_progress.grid(
            row=10, column=0, columnspan=3, sticky="ew", pady=(4, 8)
        )
        self.auto_tree = ttk.Treeview(
            frame,
            columns=("creator", "video", "stage", "progress", "status"),
            show="headings",
            height=6,
        )
        for name, label, width in (
            ("creator", "Criador", 130),
            ("video", "Vídeo", 330),
            ("stage", "Etapa", 110),
            ("progress", "Progresso", 90),
            ("status", "Status", 170),
        ):
            self.auto_tree.heading(name, text=label)
            self.auto_tree.column(name, width=width, stretch=name == "video")
        self.auto_tree.grid(row=11, column=0, columnspan=3, sticky="nsew")
        ttk.Label(frame, text="Logs da automação", style="Section.TLabel").grid(
            row=12, column=0, columnspan=3, sticky="w", pady=(8, 3)
        )
        self.auto_logs = ScrolledText(
            frame,
            height=5,
            state="disabled",
            wrap="word",
            background="#0a101c",
            foreground="#cbd5e1",
            font=("TkFixedFont", 10),
        )
        self.auto_logs.grid(row=14, column=0, columnspan=3, sticky="nsew")
        self._sync_analysis_mode()
        self.load_automation_config_ui(silent=True)

    def _automation_path_row(self, parent, row, label, variable, command) -> None:
        ttk.Label(parent, text=label).grid(row=row, column=0, sticky="w", padx=(0, 8))
        ttk.Entry(parent, textvariable=variable).grid(
            row=row, column=1, sticky="ew", pady=4
        )
        ttk.Button(parent, text="Selecionar...", command=command).grid(
            row=row, column=2, padx=(8, 0)
        )

    def prepare_channel_ui(self) -> None:
        channel_id = self._selected_channel_id()
        if not channel_id or self.automation_config is None:
            messagebox.showinfo("Preparar canal", "Selecione um canal.")
            return
        theme = self.automation_config.theme(self._current_theme_name())
        with StateStore(self.state_db_path) as store:
            template = store.get_theme_template(theme.output_subdirectory)
            if template is None:
                messagebox.showerror("Preparar canal", "Template não encontrado.")
                return
            setups = resolve_theme_channel_setups(
                theme, template, self.automation_config.google_identities, store
            )
        setup = next(x for x in setups if x.publishing_channel.channel_id == channel_id)
        window = tk.Toplevel(self.root)
        window.title(f"Preparar canal — {setup.publishing_channel.name}")
        window.geometry("720x620")
        window.transient(self.root)
        body = ttk.Frame(window, padding=18)
        body.pack(fill="both", expand=True)
        labels = {
            item.identity_id: _identity_display(item)
            for item in self.automation_config.google_identities
            if item.enabled
        }
        identity_by_display = {label: key for key, label in labels.items()}
        current_identity_id = (
            setup.google_identity.identity_id if setup.google_identity else ""
        )
        identity = tk.StringVar(window, value=labels.get(current_identity_id, ""))
        ttk.Label(body, text="1. Configuração básica", style="Section.TLabel").pack(
            anchor="w"
        )
        ttk.Label(
            body,
            text=(
                f"Canal: {setup.publishing_channel.name}\nTema: {theme.name}\n"
                f"Slot: {setup.publishing_channel.slot}\n"
                f"Perfil: {setup.archetype.name}"
            ),
        ).pack(anchor="w", pady=6)
        ttk.Label(body, text="Google Identity").pack(anchor="w")
        combo = ttk.Combobox(
            body,
            textvariable=identity,
            values=tuple(identity_by_display),
            state="readonly",
        )
        combo.pack(fill="x", pady=(2, 8))

        def save_identity() -> None:
            self.automation_config = self.automation_store.edit_channel(
                self.automation_config,
                theme.name,
                channel_id,
                google_identity_id=identity_by_display.get(identity.get()),
            )
            self.refresh_theme_details()

        ttk.Button(body, text="Salvar Google Identity", command=save_identity).pack(
            anchor="w"
        )
        ttk.Separator(body).pack(fill="x", pady=14)
        ttk.Label(body, text="2. Branding", style="Section.TLabel").pack(anchor="w")
        brand_text = (
            f"APPROVED — {setup.brand_kit.public_name} ({setup.brand_kit.handle})"
            if setup.brand_kit
            else "PENDING — nenhuma identidade aprovada"
        )
        ttk.Label(body, text=brand_text).pack(anchor="w", pady=4)
        ttk.Label(
            body,
            text=(
                f"Direção: {setup.archetype.brand_blueprint.name_direction}\n"
                f"Paleta: {setup.archetype.palette.primary}, "
                f"{setup.archetype.palette.secondary}, "
                f"{setup.archetype.palette.accent}"
            ),
            wraplength=660,
        ).pack(anchor="w")
        branding_actions = ttk.Frame(body)
        branding_actions.pack(anchor="w", pady=5)
        ttk.Button(
            branding_actions,
            text="Gerar propostas",
            command=self.generate_brand_identity_ui,
        ).pack(side="left")
        ttk.Button(
            branding_actions,
            text="Preencher manualmente",
            command=lambda: self.manual_brand_kit_ui(setup, window),
        ).pack(side="left", padx=6)
        ttk.Separator(body).pack(fill="x", pady=14)
        ttk.Label(body, text="3. YouTube", style="Section.TLabel").pack(anchor="w")
        if setup.channel_binding:
            binding = setup.channel_binding
            ttk.Label(
                body,
                text=(
                    f"Conectado a: {binding.youtube_channel_title}\n"
                    f"Status: Conectado\nID do YouTube: {binding.youtube_channel_id}"
                ),
            ).pack(anchor="w", pady=4)
        elif setup.brand_kit:
            ttk.Label(
                body,
                text=(
                    f"Crie manualmente o canal com:\nNome: "
                    f"{setup.brand_kit.public_name}\nHandle: {setup.brand_kit.handle}\n"
                    f"Descrição: {setup.brand_kit.description}"
                ),
                wraplength=660,
            ).pack(anchor="w", pady=4)
            utilities = ttk.Frame(body)
            utilities.pack(anchor="w", pady=4)

            def copy_value(value: str) -> None:
                self.root.clipboard_clear()
                self.root.clipboard_append(value)

            for label, value in (
                ("Copiar nome", setup.brand_kit.public_name),
                ("Copiar handle", setup.brand_kit.handle),
                ("Copiar descrição", setup.brand_kit.description),
            ):
                ttk.Button(
                    utilities, text=label, command=lambda text=value: copy_value(text)
                ).pack(side="left", padx=(0, 6))
            ttk.Button(
                utilities,
                text="Abrir YouTube",
                command=lambda: webbrowser.open("https://www.youtube.com/"),
            ).pack(side="left")
        else:
            ttk.Label(body, text="Disponível após revisar o branding.").pack(anchor="w")
        youtube_actions = ttk.Frame(body)
        youtube_actions.pack(anchor="w", pady=5)
        if setup.channel_binding:
            commands = (
                self.verify_youtube_ui,
                self.connect_youtube_ui,
                self.disconnect_youtube_ui,
            )
            for label, command in zip(
                _youtube_action_labels(setup.channel_binding), commands, strict=True
            ):
                ttk.Button(youtube_actions, text=label, command=command).pack(
                    side="left", padx=(0, 6)
                )
        else:
            ttk.Button(
                youtube_actions,
                text=_youtube_action_labels(None)[0],
                command=self.connect_youtube_ui,
            ).pack(side="left")
        ttk.Separator(body).pack(fill="x", pady=14)
        ttk.Label(body, text="Resumo", style="Section.TLabel").pack(anchor="w")
        ttk.Label(
            body,
            text=(
                f"Branding: {'APPROVED' if setup.brand_kit else 'PENDING'}\n"
                f"YouTube: {'CONNECTED' if setup.channel_binding else 'PENDING'}\n"
                f"Scheduler: NOT CONFIGURED\nStatus: {setup.setup_status}"
            ),
        ).pack(anchor="w", pady=4)

    def manual_brand_kit_ui(self, setup, parent=None) -> None:
        window = tk.Toplevel(parent or self.root)
        window.title(f"Identidade manual — {setup.publishing_channel.name}")
        window.transient(parent or self.root)
        body = ttk.Frame(window, padding=16)
        body.pack(fill="both", expand=True)
        body.columnconfigure(1, weight=1)
        blueprint = setup.archetype.brand_blueprint
        palette = setup.archetype.palette
        initial = setup.brand_kit
        variables = {
            "public_name": tk.StringVar(
                window, value=initial.public_name if initial else ""
            ),
            "handle": tk.StringVar(window, value=initial.handle if initial else ""),
            "description": tk.StringVar(
                window, value=initial.description if initial else ""
            ),
            "tagline": tk.StringVar(window, value=initial.tagline if initial else ""),
            "palette": tk.StringVar(
                window,
                value=", ".join(
                    initial.palette
                    if initial
                    else (
                        palette.primary,
                        palette.secondary,
                        palette.accent,
                        palette.background,
                    )
                ),
            ),
            "logo_brief": tk.StringVar(
                window, value=initial.logo_brief if initial else blueprint.logo_brief
            ),
            "banner_brief": tk.StringVar(
                window,
                value=initial.banner_brief if initial else blueprint.banner_brief,
            ),
        }
        for row, (key, label) in enumerate(
            (
                ("public_name", "Nome público"),
                ("handle", "Handle"),
                ("description", "Descrição"),
                ("tagline", "Tagline"),
                ("palette", "Paleta — 4 cores separadas por vírgula"),
                ("logo_brief", "Brief do logo"),
                ("banner_brief", "Brief do banner"),
            )
        ):
            ttk.Label(body, text=label).grid(row=row, column=0, sticky="w", pady=4)
            ttk.Entry(body, textvariable=variables[key], width=65).grid(
                row=row, column=1, sticky="ew", pady=4
            )
        ttk.Label(
            body,
            text=(
                "Os briefs e a paleta começaram no BrandBlueprint. Revise tudo "
                "antes de aprovar. A disponibilidade do handle permanece UNKNOWN."
            ),
            wraplength=650,
        ).grid(row=7, column=0, columnspan=2, sticky="w", pady=8)

        def approve() -> None:
            try:
                colors = tuple(x.strip() for x in variables["palette"].get().split(","))
                kit = ChannelBrandKit(
                    publishing_channel_id=setup.publishing_channel.channel_id,
                    public_name=variables["public_name"].get().strip(),
                    handle=variables["handle"].get().strip().lower(),
                    description=variables["description"].get().strip(),
                    tagline=variables["tagline"].get().strip(),
                    brand_keywords=blueprint.keywords,
                    visual_direction=setup.archetype.visual_direction,
                    palette=colors,
                    logo_brief=variables["logo_brief"].get().strip(),
                    banner_brief=variables["banner_brief"].get().strip(),
                    status=BrandKitStatus.APPROVED,
                    version=0,
                )
                with StateStore(self.state_db_path) as store:
                    approved = store.approve_brand_kit(kit)
            except (ValueError, OSError) as exc:
                messagebox.showerror("Identidade inválida", str(exc), parent=window)
                return
            messagebox.showinfo(
                "Identidade aprovada",
                f"{approved.public_name} — versão {approved.version} APPROVED",
                parent=window,
            )
            window.destroy()
            self.refresh_theme_details()

        ttk.Button(body, text="Aprovar identidade", command=approve).grid(
            row=8, column=1, sticky="e", pady=(8, 0)
        )

    def generate_brand_identity_ui(self) -> None:
        if self.automation_config is None or not self._current_theme_name():
            messagebox.showinfo("Identidade", "Selecione um tema operacional.")
            return
        theme_profile = self.automation_config.theme(self._current_theme_name())
        if sum(channel.enabled for channel in theme_profile.channels) != 3:
            messagebox.showerror(
                "Identidade",
                "A geração coordenada exige exatamente três canais ativos.",
            )
            return
        with StateStore(self.state_db_path) as store:
            template = store.get_theme_template(theme_profile.output_subdirectory)
        if template is None:
            messagebox.showerror("Identidade", "Template do tema não encontrado.")
            return
        if not messagebox.askyesno(
            "Gerar identidade",
            "Fazer uma chamada Gemini para gerar 5 propostas para cada canal?",
        ):
            return
        try:
            channels = tuple(
                (template.channel_archetypes[channel.slot - 1], channel)
                for channel in sorted(
                    theme_profile.channels, key=lambda item: item.slot
                )
            )

            def progress(attempt: int, total: int) -> None:
                self.auto_status.set(
                    f"Gerando propostas... Tentativa {attempt} de {total}..."
                )
                self.root.update_idletasks()

            result, attempts = generate_brand_identity_with_retry(
                GeminiBrandIdentityProvider(),
                template,
                channels,
                on_attempt=progress,
            )
            with StateStore(self.state_db_path) as store:
                generation_id = store.save_brand_generation(result)
            self.auto_status.set(
                f"15 propostas geradas em {attempts} tentativa(s). Revisão necessária."
            )
            self._show_brand_candidates(generation_id, theme_profile)
        except Exception as exc:
            if isinstance(exc, BrandGenerationValidationError):
                with StateStore(self.state_db_path) as store:
                    store.save_brand_generation_failure(
                        provider=exc.provider,
                        model=exc.model,
                        usage=exc.usage,
                        status="VALIDATION_FAILED",
                        error=str(exc),
                    )
            self.auto_status.set("Geração não concluída; dados existentes preservados.")
            use_manual = messagebox.askyesno(
                "Gemini indisponível",
                _brand_generation_error_message(exc)
                + "\n\nDeseja preencher a identidade manualmente agora?",
            )
            if use_manual:
                channel_id = self._selected_channel_id()
                with StateStore(self.state_db_path) as store:
                    setups = resolve_theme_channel_setups(
                        theme_profile,
                        template,
                        self.automation_config.google_identities,
                        store,
                    )
                setup = next(
                    item
                    for item in setups
                    if item.publishing_channel.channel_id == channel_id
                )
                self.manual_brand_kit_ui(setup)

    def _show_brand_candidates(self, generation_id, theme_profile) -> None:
        with StateStore(self.state_db_path) as store:
            candidates = store.brand_candidates(generation_id)
        window = tk.Toplevel(self.root)
        window.title("Candidatos de identidade — revisão necessária")
        window.geometry("1000x620")
        panel = ttk.Frame(window, padding=12)
        panel.pack(fill="both", expand=True)
        tree = ttk.Treeview(
            panel,
            columns=("channel", "name", "handles", "tagline"),
            show="tree headings",
            height=15,
        )
        tree.heading("#0", text="Grupo")
        tree.column("#0", width=90, stretch=False)
        for key, label, width in (
            ("channel", "Canal interno", 110),
            ("name", "Nome", 180),
            ("handles", "Handles (não verificados)", 330),
            ("tagline", "Tagline", 280),
        ):
            tree.heading(key, text=label)
            tree.column(key, width=width, stretch=key in {"handles", "tagline"})
        names = {item.channel_id: item.name for item in theme_profile.channels}
        parents = {}
        for channel in sorted(theme_profile.channels, key=lambda item: item.slot):
            parent = f"group-{channel.channel_id}"
            parents[channel.channel_id] = parent
            tree.insert("", "end", iid=parent, text=channel.name, open=True)
        for index, item in enumerate(candidates):
            tree.insert(
                parents[item.publishing_channel_id],
                "end",
                iid=f"candidate-{index}",
                values=(
                    names[item.publishing_channel_id],
                    item.public_name,
                    ", ".join(item.handle_candidates),
                    item.tagline,
                ),
            )
        tree.pack(fill="both", expand=True)
        detail = ScrolledText(panel, height=10, background=FIELD, foreground=TEXT)
        detail.pack(fill="x", pady=(8, 0))

        def show(_event=None):
            selected = tree.selection()
            if not selected or not selected[0].startswith("candidate-"):
                return
            item = candidates[int(selected[0].removeprefix("candidate-"))]
            detail.delete("1.0", "end")
            detail.insert(
                "1.0",
                f"Descrição: {item.description}\n\nPalavras-chave: "
                f"{', '.join(item.brand_keywords)}\n\nLogo: {item.logo_brief}\n\n"
                f"Banner: {item.banner_brief}\n\nMotivo: {item.reason}\n\n"
                "Disponibilidade dos handles: UNKNOWN. Nenhum candidato foi aprovado.",
            )

        tree.bind("<<TreeviewSelect>>", show)
        ttk.Button(
            panel,
            text="Editar e aprovar selecionado",
            command=lambda: self._approve_brand_candidate(
                candidates, tree, theme_profile, window
            ),
        ).pack(anchor="e", pady=(8, 0))

    def _approve_brand_candidate(self, candidates, tree, theme_profile, window) -> None:
        selected = tree.selection()
        if not selected or not selected[0].startswith("candidate-"):
            messagebox.showinfo("Identidade", "Selecione um candidato.")
            return
        candidate = candidates[int(selected[0].removeprefix("candidate-"))]
        values = {}
        for key, label, initial in (
            ("public_name", "Nome público", candidate.public_name),
            ("handle", "Handle escolhido", candidate.handle_candidates[0]),
            ("description", "Descrição", candidate.description),
            ("tagline", "Tagline", candidate.tagline),
            ("logo_brief", "Brief do logo", candidate.logo_brief),
            ("banner_brief", "Brief do banner", candidate.banner_brief),
        ):
            value = simpledialog.askstring(
                "Revisar identidade", label, initialvalue=initial, parent=window
            )
            if value is None:
                return
            values[key] = value.strip()
        channel = next(
            item
            for item in theme_profile.channels
            if item.channel_id == candidate.publishing_channel_id
        )
        palette = channel.visual_profile.palette
        kit = ChannelBrandKit(
            publishing_channel_id=channel.channel_id,
            brand_keywords=candidate.brand_keywords,
            visual_direction=channel.visual_profile.branding_preset,
            palette=(
                palette.primary,
                palette.secondary,
                palette.accent,
                palette.background,
            ),
            status=BrandKitStatus.APPROVED,
            version=0,
            **values,
        )
        if not messagebox.askyesno(
            "Aprovar identidade",
            f"Aprovar '{kit.public_name}' exatamente como revisado?",
            parent=window,
        ):
            return
        with StateStore(self.state_db_path) as store:
            approved = store.approve_brand_kit(kit)
        messagebox.showinfo(
            "Identidade aprovada",
            f"{approved.public_name} — versão {approved.version} APPROVED",
            parent=window,
        )

    def _sync_analysis_mode(self) -> None:
        self.fake_check.configure(
            state="disabled" if self.auto_download_only.get() else "normal"
        )
        self.gemini_check.configure(
            state="disabled" if self.auto_download_only.get() else "normal"
        )
        if importlib.util.find_spec("faster_whisper") is not None:
            self.transcription_check.configure(
                state="disabled" if self.auto_download_only.get() else "normal"
            )

    def _configure_style(self) -> None:
        style = ttk.Style(self.root)
        try:
            style.theme_use("clam")
        except tk.TclError:
            pass
        style.configure(".", background=BG, foreground=TEXT, borderwidth=0)
        style.configure("TFrame", background=BG)
        style.configure("TLabel", background=BG, foreground=TEXT)
        style.configure("Title.TLabel", font=("sans", 21, "bold"), foreground="#f8fafc")
        style.configure("Section.TLabel", font=("sans", 11, "bold"), foreground=ACCENT)
        style.configure(
            "TButton",
            padding=(10, 6),
            background="#1e293b",
            foreground=TEXT,
            bordercolor="#475569",
            lightcolor="#475569",
            darkcolor="#0f172a",
        )
        style.map(
            "TButton",
            background=[
                ("pressed", "#1d4ed8"),
                ("active", FIELD_ACTIVE),
                ("disabled", "#172033"),
            ],
            foreground=[("disabled", "#64748b"), ("active", "#ffffff")],
        )
        style.configure("Accent.TButton", background="#2563eb", foreground="white")
        style.configure(
            "TEntry",
            fieldbackground=FIELD,
            foreground=TEXT,
            insertcolor=TEXT,
            bordercolor="#334155",
            lightcolor="#334155",
            darkcolor="#0f172a",
            padding=6,
        )
        style.map(
            "TEntry",
            fieldbackground=[("disabled", "#121a2a")],
            foreground=[("disabled", MUTED)],
        )
        style.configure(
            "TCombobox",
            fieldbackground=FIELD,
            background=FIELD,
            foreground=TEXT,
            arrowcolor=TEXT,
            bordercolor="#334155",
            lightcolor="#334155",
            darkcolor="#0f172a",
            padding=4,
        )
        style.map(
            "TCombobox",
            fieldbackground=[("readonly", FIELD), ("disabled", "#121a2a")],
            foreground=[("readonly", TEXT), ("disabled", MUTED)],
            selectbackground=[("readonly", FIELD_ACTIVE)],
            selectforeground=[("readonly", TEXT)],
        )
        style.configure(
            "Accent.Horizontal.TProgressbar",
            troughcolor="#1f2937",
            background="#3b82f6",
            bordercolor="#1f2937",
            lightcolor="#60a5fa",
            darkcolor="#1d4ed8",
        )
        style.configure(
            "Treeview",
            background=PANEL,
            fieldbackground=PANEL,
            foreground=TEXT,
            rowheight=27,
        )
        style.configure(
            "Treeview.Heading",
            background="#263449",
            foreground="#f8fafc",
            padding=(6, 6),
        )
        style.map(
            "Treeview",
            background=[("selected", "#1d4ed8")],
            foreground=[("selected", "#ffffff")],
        )
        self.root.configure(background=BG)
        self.root.option_add("*TCombobox*Listbox.background", FIELD)
        self.root.option_add("*TCombobox*Listbox.foreground", TEXT)
        self.root.option_add("*TCombobox*Listbox.selectBackground", "#2563eb")
        self.root.option_add("*TCombobox*Listbox.selectForeground", "#ffffff")

    def _path_row(self, parent, row, label, variable, command) -> None:
        ttk.Label(parent, text=label).grid(row=row, column=0, sticky="w", padx=(0, 8))
        entry = ttk.Entry(parent, textvariable=variable)
        entry.grid(row=row, column=1, sticky="ew", pady=4)
        button = ttk.Button(parent, text="Selecionar...", command=command)
        button.grid(row=row, column=2, padx=(8, 0))
        self.controls.extend([entry, button])

    def choose_source(self) -> None:
        path = filedialog.askopenfilename(title="Selecionar vídeo")
        if path:
            self.source.set(path)

    def choose_automation_config(self) -> None:
        path = filedialog.askopenfilename(
            title="Configuração da automação",
            filetypes=[("JSON", "*.json"), ("Todos", "*")],
        )
        if path:
            self.auto_config_path.set(path)
            self.automation_store = AutomationStore(path)
            self.load_automation_config_ui()

    def choose_automation_workspace(self) -> None:
        path = filedialog.askdirectory(title="Workspace da automação", mustexist=False)
        if path:
            self.auto_workspace.set(path)

    def load_automation_config_ui(self, *, silent: bool = False) -> None:
        try:
            self.automation_store = AutomationStore(self.auto_config_path.get())
            self.automation_config = self.automation_store.load()
            labels = [
                theme.name if theme.enabled else f"{theme.name} (inativo)"
                for theme in self.automation_config.themes
            ]
            self.auto_theme_combo.configure(values=labels)
            current = self._current_theme_name()
            names = [theme.name for theme in self.automation_config.themes]
            selected = current if current in names else (names[0] if names else "")
            self._set_theme(selected)
            self.refresh_theme_details()
            if hasattr(self, "publication_tree"):
                self.refresh_publications()
            self.auto_status.set(f"Configuração pronta: {len(names)} tema(s).")
            if not silent:
                self.auto_log(f"Configuração carregada: {self.auto_config_path.get()}")
        except Exception as exc:
            self.auto_status.set(f"Não foi possível atualizar: {exc}")
            if not silent:
                messagebox.showerror("Não foi possível atualizar", str(exc))

    def refresh_creators(self) -> None:
        for row in self.auto_creators.get_children():
            self.auto_creators.delete(row)
        if self.automation_config is None or not self.auto_theme.get():
            return
        theme = self.automation_config.theme(self._current_theme_name())
        for index, creator in enumerate(theme.creators):
            iid = f"creator-{index}"
            self.auto_creators.insert(
                "",
                "end",
                iid=iid,
                values=(
                    "✓" if creator.enabled else "—",
                    creator.name,
                    creator.videos_url,
                ),
                tags=("enabled" if creator.enabled else "disabled",),
            )
            if creator.enabled:
                self.auto_creators.selection_add(iid)
        self.auto_creators.tag_configure("disabled", foreground=MUTED)

    def refresh_accounts(self) -> None:
        selected = self._selected_channel_id()
        for row in self.auto_accounts.get_children():
            self.auto_accounts.delete(row)
        if self.automation_config is None or not self.auto_theme.get():
            self._update_youtube_buttons({})
            return
        theme = self.automation_config.theme(self._current_theme_name())
        try:
            with StateStore(self.state_db_path) as state_store:
                template = state_store.get_theme_template(theme.output_subdirectory)
                if template is None:
                    raise ValueError("Template do tema não encontrado.")
                setups = resolve_theme_channel_setups(
                    theme,
                    template,
                    self.automation_config.google_identities,
                    state_store,
                )
        except Exception as exc:
            self.auto_status.set(f"Erro ao ler estado dos canais: {exc}")
            return
        bindings = {
            item.publishing_channel.channel_id: item.channel_binding for item in setups
        }
        labels = {
            ChannelSetupStatus.UNCONFIGURED: "Não preparado",
            ChannelSetupStatus.BRANDING_PENDING: "Branding pendente",
            ChannelSetupStatus.YOUTUBE_PENDING: "YouTube pendente",
            ChannelSetupStatus.READY_FOR_SCHEDULING: "Pronto para agendar",
            ChannelSetupStatus.ACTIVE: "Ativo",
            ChannelSetupStatus.ERROR: "Requer atenção",
        }
        for setup in setups:
            channel = setup.publishing_channel
            binding = setup.channel_binding
            youtube_channel, _oauth_status = _binding_display(binding)
            self.auto_accounts.insert(
                "",
                "end",
                iid=channel.channel_id,
                values=(
                    channel.slot,
                    channel.name,
                    setup.archetype.name,
                    setup.google_identity.label if setup.google_identity else "—",
                    "Aprovado" if setup.brand_kit else "Pendente",
                    youtube_channel if binding else "—",
                    labels[setup.setup_status],
                ),
                tags=(
                    "connected"
                    if binding and binding.status == "CONNECTED"
                    else "enabled"
                    if channel.enabled
                    else "disabled",
                ),
            )
        self.auto_accounts.tag_configure("disabled", foreground=MUTED)
        self.auto_accounts.tag_configure("connected", foreground="#86efac")
        if selected and self.auto_accounts.exists(selected):
            self.auto_accounts.selection_set(selected)
            self.auto_accounts.focus(selected)
        self._update_youtube_buttons(bindings)

    def refresh_identities(self) -> None:
        for row in self.auto_identities.get_children():
            self.auto_identities.delete(row)
        if self.automation_config is None:
            return
        for identity in self.automation_config.google_identities:
            count = sum(
                channel.google_identity_id == identity.identity_id
                for theme in self.automation_config.themes
                for channel in theme.channels
            )
            self.auto_identities.insert(
                "",
                "end",
                iid=identity.identity_id,
                values=(
                    "✓" if identity.enabled else "—",
                    identity.label,
                    identity.email,
                    count,
                ),
                tags=("enabled" if identity.enabled else "disabled",),
            )
        self.auto_identities.tag_configure("disabled", foreground=MUTED)

    def refresh_theme_details(self) -> None:
        self.refresh_creators()
        self.refresh_accounts()
        self.refresh_identities()
        if self.automation_config is None or not self._current_theme_name():
            return
        policy = self.automation_config.theme(self._current_theme_name()).policy
        self.auto_quantity.set(policy.videos_per_creator)
        self.auto_age.set(policy.maximum_age_days)

    def _current_theme_name(self) -> str:
        return self.auto_theme.get().removesuffix(" (inativo)")

    def _set_theme(self, name: str) -> None:
        if not name or self.automation_config is None:
            self.auto_theme.set("")
            return
        theme = self.automation_config.theme(name)
        self.auto_theme.set(name if theme.enabled else f"{name} (inativo)")

    def add_theme_ui(self) -> None:
        result = _ThemeDialog(self.root).show()
        if not result:
            return
        name, output, prompt, enabled, quantity, age = result
        try:
            config = self.automation_config or self.automation_store.load()
            self.automation_config = self.automation_store.add_theme(
                config,
                name=name,
                output_subdirectory=output,
                prompt=prompt,
                enabled=enabled == "1",
                policy=ThemePolicy(int(quantity), int(age)),
            )
        except (OSError, ValueError) as exc:
            messagebox.showerror("Tema inválido", str(exc))
            return
        self.load_automation_config_ui(silent=True)
        self._set_theme(name.strip())
        self.refresh_theme_details()

    def edit_theme_ui(self) -> None:
        if self.automation_config is None or not self._current_theme_name():
            messagebox.showinfo("Tema", "Selecione um tema para editar.")
            return
        original = self._current_theme_name()
        theme = self.automation_config.theme(original)
        result = _ThemeDialog(
            self.root,
            name=theme.name,
            output=theme.output_subdirectory,
            prompt=theme.prompt,
            enabled=theme.enabled,
            videos_per_creator=theme.policy.videos_per_creator,
            maximum_age_days=theme.policy.maximum_age_days,
        ).show()
        if not result:
            return
        name, output, prompt, enabled, quantity, age = result
        try:
            self.automation_config = self.automation_store.edit_theme(
                self.automation_config,
                original,
                name=name,
                output_subdirectory=output,
                prompt=prompt,
                enabled=enabled == "1",
                policy=ThemePolicy(int(quantity), int(age)),
            )
        except (OSError, ValueError) as exc:
            messagebox.showerror("Tema inválido", str(exc))
            return
        self.load_automation_config_ui(silent=True)
        self._set_theme(name.strip())
        self.refresh_theme_details()

    def remove_theme_ui(self) -> None:
        name = self._current_theme_name()
        if self.automation_config is None or not name:
            return
        if not messagebox.askyesno("Excluir tema", f"Excluir o tema '{name}'?"):
            return
        self.automation_config = self.automation_store.remove_theme(
            self.automation_config, name
        )
        self.load_automation_config_ui(silent=True)

    def _selected_creator_name(self) -> str | None:
        selected = self.auto_creators.selection()
        if not selected:
            return None
        values = self.auto_creators.item(selected[0], "values")
        return str(values[1]) if values else None

    def add_creator_ui(self) -> None:
        theme_name = self._current_theme_name()
        if self.automation_config is None or not theme_name:
            messagebox.showinfo("Criador", "Crie ou selecione um tema primeiro.")
            return
        result = _CreatorDialog(self.root).show()
        if not result:
            return
        name, url, enabled = result
        try:
            self.automation_config = self.automation_store.add_creator(
                self.automation_config,
                theme_name,
                name=name,
                videos_url=url,
                enabled=enabled == "1",
            )
        except (OSError, ValueError) as exc:
            messagebox.showerror("Criador inválido", str(exc))
            return
        self.load_automation_config_ui(silent=True)
        self._set_theme(theme_name)
        self.refresh_theme_details()

    def edit_creator_ui(self) -> None:
        theme_name = self._current_theme_name()
        creator_name = self._selected_creator_name()
        if self.automation_config is None or not theme_name or not creator_name:
            messagebox.showinfo("Criador", "Selecione um criador para editar.")
            return
        theme = self.automation_config.theme(theme_name)
        creator = next(item for item in theme.creators if item.name == creator_name)
        result = _CreatorDialog(
            self.root,
            name=creator.name,
            videos_url=creator.videos_url,
            enabled=creator.enabled,
        ).show()
        if not result:
            return
        name, url, enabled = result
        try:
            self.automation_config = self.automation_store.edit_creator(
                self.automation_config,
                theme_name,
                creator_name,
                name=name,
                videos_url=url,
                enabled=enabled == "1",
            )
        except (OSError, ValueError) as exc:
            messagebox.showerror("Criador inválido", str(exc))
            return
        self.load_automation_config_ui(silent=True)
        self._set_theme(theme_name)
        self.refresh_theme_details()

    def remove_creator_ui(self) -> None:
        theme_name = self._current_theme_name()
        creator_name = self._selected_creator_name()
        if self.automation_config is None or not theme_name or not creator_name:
            return
        if not messagebox.askyesno(
            "Remover criador", f"Remover '{creator_name}' do tema '{theme_name}'?"
        ):
            return
        self.automation_config = self.automation_store.remove_creator(
            self.automation_config, theme_name, creator_name
        )
        self.load_automation_config_ui(silent=True)
        self._set_theme(theme_name)
        self.refresh_theme_details()

    def _selected_channel_id(self) -> str | None:
        selected = self.auto_accounts.selection()
        return selected[0] if selected else None

    def _update_youtube_buttons(
        self,
        bindings: dict[str, ChannelCredentialBinding | None] | None = None,
    ) -> None:
        channel_id = self._selected_channel_id()
        binding = None
        if channel_id:
            if bindings is not None:
                binding = bindings.get(channel_id)
            else:
                with StateStore(self.state_db_path) as state_store:
                    binding = state_store.get_channel_binding(channel_id)
        has_binding = binding is not None
        has_selection = channel_id is not None
        self.connect_youtube_button.configure(
            state="normal" if has_selection and not has_binding else "disabled"
        )
        binding_state = "normal" if has_selection and has_binding else "disabled"
        self.verify_youtube_button.configure(state=binding_state)
        self.reconnect_youtube_button.configure(state=binding_state)
        self.disconnect_youtube_button.configure(state=binding_state)

    def add_channel_ui(self) -> None:
        theme_name = self._current_theme_name()
        if self.automation_config is None or not theme_name:
            messagebox.showinfo("Canal", "Crie ou selecione um tema primeiro.")
            return
        identity_ids = tuple(
            x.identity_id for x in self.automation_config.google_identities
        )
        result = _ChannelDialog(self.root, identities=identity_ids).show()
        if not result:
            return
        try:
            profiles = self._channel_profiles(result)
            self.automation_config = self.automation_store.add_channel(
                self.automation_config,
                theme_name,
                name=result[0],
                slot=int(result[1]),
                enabled=result[2] == "1",
                google_identity_id=result[3] or None,
                **profiles,
            )
        except (OSError, ValueError) as exc:
            messagebox.showerror("Canal inválido", str(exc))
            return
        self.load_automation_config_ui(silent=True)
        self._set_theme(theme_name)
        self.refresh_theme_details()

    def edit_channel_ui(self) -> None:
        theme_name = self._current_theme_name()
        channel_id = self._selected_channel_id()
        if self.automation_config is None or not theme_name or not channel_id:
            messagebox.showinfo("Canal", "Selecione um canal para editar.")
            return
        theme = self.automation_config.theme(theme_name)
        channel = next(item for item in theme.channels if item.channel_id == channel_id)
        result = _ChannelDialog(
            self.root,
            identities=tuple(
                x.identity_id for x in self.automation_config.google_identities
            ),
            name=channel.name,
            slot=channel.slot,
            enabled=channel.enabled,
            identity_id=channel.google_identity_id or "",
            prompt_append=channel.editorial_profile.prompt_append,
            headline_style=channel.editorial_profile.headline_style,
            tone=channel.editorial_profile.tone,
            primary=channel.visual_profile.palette.primary,
            secondary=channel.visual_profile.palette.secondary,
            accent=channel.visual_profile.palette.accent,
            crop_preset=channel.visual_profile.crop_preset,
            caption_preset=channel.visual_profile.caption_preset,
            branding_preset=channel.visual_profile.branding_preset,
            posting_enabled=channel.posting_policy.enabled,
            daily_limit=channel.posting_policy.daily_limit or "",
            timezone=channel.posting_policy.timezone,
        ).show()
        if not result:
            return
        try:
            self.automation_config = self.automation_store.edit_channel(
                self.automation_config,
                theme_name,
                channel_id,
                name=result[0].strip(),
                slot=int(result[1]),
                enabled=result[2] == "1",
                google_identity_id=result[3] or None,
                **self._channel_profiles(result),
            )
        except (OSError, ValueError) as exc:
            messagebox.showerror("Canal inválido", str(exc))
            return
        self.load_automation_config_ui(silent=True)
        self._set_theme(theme_name)
        self.refresh_theme_details()

    def remove_channel_ui(self) -> None:
        theme_name = self._current_theme_name()
        channel_id = self._selected_channel_id()
        if self.automation_config is None or not theme_name or not channel_id:
            return
        if not messagebox.askyesno(
            "Remover canal", "Remover o canal selecionado deste tema?"
        ):
            return
        self.automation_config = self.automation_store.remove_channel(
            self.automation_config, theme_name, channel_id
        )
        self.load_automation_config_ui(silent=True)
        self._set_theme(theme_name)
        self.refresh_theme_details()

    def choose_publication_video(self) -> None:
        path = filedialog.askopenfilename(
            title="Selecionar vídeo final",
            filetypes=[("Vídeo", "*.mp4 *.mov *.mkv *.webm"), ("Todos", "*")],
        )
        if path:
            self.publish_video.set(path)

    def refresh_publications(self) -> None:
        if not hasattr(self, "publication_tree"):
            return
        selected = self.publication_tree.selection()
        for row in self.publication_tree.get_children():
            self.publication_tree.delete(row)
        self.publish_channel_ids = {}
        if self.automation_config is not None:
            for theme in self.automation_config.themes:
                for channel in theme.channels:
                    label = f"{theme.name} · Slot {channel.slot} · {channel.name}"
                    self.publish_channel_ids[label] = channel.channel_id
            labels = tuple(self.publish_channel_ids)
            self.publish_channel_combo.configure(values=labels)
            if labels and self.publish_channel.get() not in self.publish_channel_ids:
                self.publish_channel.set(labels[0])
        configured_themes = (
            self.automation_config.themes if self.automation_config else ()
        )
        names = {
            channel.channel_id: channel.name
            for theme in configured_themes
            for channel in theme.channels
        }
        with StateStore(self.state_db_path) as store:
            publications = store.publications()
        for item in publications:
            iid = f"publication-{item.publication_id}"
            self.publication_tree.insert(
                "",
                "end",
                iid=iid,
                values=(
                    item.publication_id,
                    names.get(item.publishing_channel_id, item.publishing_channel_id),
                    item.google_identity_id,
                    item.youtube_channel_id,
                    item.video_path.name,
                    item.title,
                    item.privacy_status,
                    item.status.value,
                    item.remote_video_id or "—",
                    item.last_error or "—",
                ),
            )
        if selected and self.publication_tree.exists(selected[0]):
            self.publication_tree.selection_set(selected[0])
        self.publish_status.set(f"{len(publications)} publicação(ões) persistida(s).")

    def _selected_publication_id(self, *, notify: bool = True) -> int | None:
        selected = self.publication_tree.selection()
        if not selected:
            if notify:
                messagebox.showinfo("Publicação", "Selecione uma publicação.")
            return None
        return int(selected[0].removeprefix("publication-"))

    def load_publication_review_ui(self) -> None:
        publication_id = self._selected_publication_id(notify=False)
        if publication_id is None:
            return
        with StateStore(self.state_db_path) as store:
            item = store.publication(publication_id)
        if item is None:
            return
        self.publish_video.set(str(item.video_path))
        self.publish_title.set(item.title)
        self.publish_description.delete("1.0", "end")
        self.publish_description.insert("1.0", item.description)
        self.publish_tags.set(", ".join(item.tags))
        self.publish_privacy.set(item.privacy_status)
        self.publish_made_for_kids.set(bool(item.made_for_kids))
        self.publish_synthetic.set(bool(item.contains_synthetic_media))
        self.publish_paid.set(bool(item.has_paid_product_placement))
        self.publish_category_id.set(item.category_id or "")
        self.publish_category_name.set(item.category_name or "")
        self.publish_language.set(item.default_language or "pt-BR")
        self.publish_license.set(item.license or "youtube")
        self.publish_embeddable.set(bool(item.embeddable))
        self.publish_public_stats.set(bool(item.public_stats_viewable))
        self.publish_status.set(
            f"Publicação {item.publication_id}: {item.status.value}"
        )

    def _publishing_channel_context(self):
        if self.automation_config is None:
            raise ValueError("Carregue a configuração de automação.")
        channel_id = self.publish_channel_ids.get(self.publish_channel.get())
        if not channel_id:
            raise ValueError("Selecione um canal de publicação.")
        for theme in self.automation_config.themes:
            for channel in theme.channels:
                if channel.channel_id == channel_id:
                    return theme, channel
        raise KeyError(f"Publishing channel not found: {channel_id}")

    def _publication_metadata_ui(self, theme, tags) -> PublicationMetadata:
        return PublicationMetadata(
            title=self.publish_title.get(),
            description=self.publish_description.get("1.0", "end-1c"),
            tags=tags,
            privacy_status=self.publish_privacy.get(),
            made_for_kids=self.publish_made_for_kids.get(),
            contains_synthetic_media=self.publish_synthetic.get(),
            has_paid_product_placement=self.publish_paid.get(),
            category_id=self.publish_category_id.get().strip()
            or theme.youtube_category_id,
            category_name=self.publish_category_name.get().strip()
            or theme.youtube_category_name,
            default_language=self.publish_language.get(),
            license=self.publish_license.get(),
            embeddable=self.publish_embeddable.get(),
            public_stats_viewable=self.publish_public_stats.get(),
        )

    def link_publish_brand_ui(self) -> None:
        try:
            theme, channel = self._publishing_channel_context()
            with StateStore(self.state_db_path) as store:
                plan = next(
                    (
                        item
                        for item in store.planned_channel_brands(
                            theme.output_subdirectory
                        )
                        if item.slot == channel.slot
                    ),
                    None,
                )
                if plan is None:
                    raise ValueError("Nenhum Brand Plan corresponde ao tema e slot.")
                if not messagebox.askyesno(
                    "Vincular Brand Plan",
                    f"Canal operacional: {channel.name}\n"
                    f"Brand Plan: {plan.public_name}\n\n"
                    "Confirmar o vínculo explícito?",
                ):
                    return
                kit = link_approved_brand_plan(
                    theme=theme,
                    publishing_channel=channel,
                    planned_brand=plan,
                    state_store=store,
                )
        except Exception as exc:
            messagebox.showerror("Vínculo de branding", str(exc))
            return
        self.refresh_theme_details()
        messagebox.showinfo(
            "Vínculo de branding", f"Brand Plan vinculado: {kit.public_name}"
        )

    def create_publication_ui(self) -> None:
        try:
            theme, channel = self._publishing_channel_context()
            tags = tuple(item.strip() for item in self.publish_tags.get().split(","))
            metadata = self._publication_metadata_ui(theme, tags)
            with StateStore(self.state_db_path) as store:
                service = YouTubePublicationService(
                    self.automation_config,
                    store,
                    self.credential_store,
                )
                record = service.create_for_review(
                    channel.channel_id, Path(self.publish_video.get()), metadata
                )
        except Exception as exc:
            messagebox.showerror("Criar publicação", str(exc))
            return
        self.refresh_publications()
        self.publication_tree.selection_set(f"publication-{record.publication_id}")
        messagebox.showinfo(
            "Publicação", f"Pacote {record.publication_id} pronto para revisão."
        )

    def revise_publication_ui(self) -> None:
        publication_id = self._selected_publication_id()
        if publication_id is None or self.automation_config is None:
            return
        theme, _channel = self._publishing_channel_context()
        metadata = self._publication_metadata_ui(
            theme, tuple(item.strip() for item in self.publish_tags.get().split(","))
        )
        try:
            with StateStore(self.state_db_path) as store:
                record = YouTubePublicationService(
                    self.automation_config, store, self.credential_store
                ).revise(publication_id, metadata)
        except Exception as exc:
            messagebox.showerror("Revisar publicação", str(exc))
            return
        self.refresh_publications()
        self.publication_tree.selection_set(f"publication-{record.publication_id}")
        messagebox.showinfo("Publicação", "Revisão salva; aprovação é necessária.")

    def approve_publication_ui(self) -> None:
        publication_id = self._selected_publication_id()
        if publication_id is None or self.automation_config is None:
            return
        if not messagebox.askyesno(
            "Aprovar publicação",
            "Aprovar metadata, vídeo e destino para um upload posterior?",
        ):
            return
        try:
            with StateStore(self.state_db_path) as store:
                record = YouTubePublicationService(
                    self.automation_config, store, self.credential_store
                ).approve(publication_id)
        except Exception as exc:
            messagebox.showerror("Aprovar publicação", str(exc))
            return
        self.refresh_publications()
        messagebox.showinfo("Publicação", f"Status: {record.status.value}")

    def dry_run_publication_ui(self) -> None:
        publication_id = self._selected_publication_id()
        if publication_id is None or self.automation_config is None:
            return
        try:
            with StateStore(self.state_db_path) as store:
                result = YouTubePublicationService(
                    self.automation_config, store, self.credential_store
                ).preflight(publication_id)
        except Exception as exc:
            messagebox.showerror("Dry-run de publicação", str(exc))
            self.refresh_publications()
            return
        self.refresh_publications()
        publication = result.publication
        synthetic = "YES" if publication.contains_synthetic_media else "NO"
        paid = "YES" if publication.has_paid_product_placement else "NO"
        category = publication.category_name or publication.category_id
        public_stats = "YES" if publication.public_stats_viewable else "NO"
        messagebox.showinfo(
            "Dry-run concluído",
            f"Canal: {result.youtube_channel_title}\n"
            f"Google Identity: {result.google_identity_label}\n"
            f"Vídeo: {result.media.width}×{result.media.height}\n"
            f"Privacy: {result.publication.privacy_status}\n\n"
            f"Made for kids: {'YES' if result.publication.made_for_kids else 'NO'}\n"
            f"Synthetic/altered media: {synthetic}\n"
            f"Paid product placement: {paid}\n"
            f"Category: {category}\n"
            f"Language: {result.publication.default_language}\n"
            f"License: {result.publication.license}\n"
            f"Embeddable: {'YES' if result.publication.embeddable else 'NO'}\n"
            f"Public stats: {public_stats}\n\n"
            "Nenhum vídeo foi enviado.",
        )

    def upload_publication_ui(self) -> None:
        publication_id = self._selected_publication_id()
        if publication_id is None or self.automation_config is None:
            return
        with StateStore(self.state_db_path) as store:
            record = store.publication(publication_id)
        if record is None:
            return
        if record.status != PublicationStatus.APPROVED_FOR_PUBLISH:
            messagebox.showerror(
                "Upload YouTube", "A publicação precisa estar explicitamente aprovada."
            )
            return
        if not messagebox.askyesno(
            "Confirmar upload real",
            f"Isto enviará um vídeo REAL ao YouTube.\n\n"
            f"Channel ID: {record.youtube_channel_id}\n"
            f"Privacy: {record.privacy_status}\n"
            f"Arquivo: {record.video_path.name}\n\nContinuar?",
        ):
            return
        if record.privacy_status == "public" and not messagebox.askyesno(
            "Confirmação adicional",
            "O vídeo ficará PÚBLICO. Confirma novamente?",
        ):
            return
        config = self.automation_config
        self.publish_upload_button.configure(state="disabled")
        self.publish_status.set("Upload real em andamento...")

        def worker() -> None:
            try:
                with StateStore(self.state_db_path) as store:
                    uploaded = YouTubePublicationService(
                        config, store, self.credential_store
                    ).upload_approved(publication_id)
            except Exception as exc:
                error = str(exc)
                self.root.after(0, lambda: self._finish_upload_ui(None, error))
                return
            self.root.after(0, lambda: self._finish_upload_ui(uploaded, None))

        self.publish_running = True
        self.publish_thread = Thread(target=worker, name="youtube-upload", daemon=False)
        self.publish_thread.start()

    def _finish_upload_ui(self, uploaded, error: str | None) -> None:
        self.publish_running = False
        self.publish_upload_button.configure(state="normal")
        self.refresh_publications()
        if self.closing:
            self.publish_status.set(
                "Upload encerrado; fechando AutoShorts..."
                if not error
                else f"Upload encerrado com erro: {error}"
            )
            return
        if error:
            messagebox.showerror("Upload YouTube", error)
            return
        messagebox.showinfo(
            "Upload concluído",
            f"Remote video ID: {uploaded.remote_video_id}\n"
            f"Status: {uploaded.status.value}",
        )

    def connect_youtube_ui(self) -> None:
        channel_id = self._selected_channel_id()
        if self.automation_config is None or not channel_id:
            messagebox.showinfo("YouTube", "Selecione um canal de publicação.")
            return
        try:
            with StateStore(self.state_db_path) as state_store:
                service = YouTubeConnectionService(
                    self.automation_config,
                    state_store,
                    self.credential_store,
                )
                pending = service.begin_connection(channel_id)
                confirmed = messagebox.askyesno(
                    "Confirmar canal YouTube",
                    "Você está conectando:\n\n"
                    f"Canal: {pending.channel.title}\n"
                    f"Channel ID: {pending.channel.channel_id}\n\n"
                    "Confirmar este binding?",
                )
                if not confirmed:
                    return
                service.confirm_connection(pending)
        except Exception as exc:
            messagebox.showerror("Conexão YouTube", str(exc))
            return
        self.refresh_theme_details()
        messagebox.showinfo("YouTube", "Canal conectado e binding confirmado.")

    def verify_youtube_ui(self) -> None:
        channel_id = self._selected_channel_id()
        if self.automation_config is None or not channel_id:
            return
        try:
            with StateStore(self.state_db_path) as state_store:
                service = YouTubeConnectionService(
                    self.automation_config,
                    state_store,
                    self.credential_store,
                )
                binding = service.verify_binding(channel_id)
        except Exception as exc:
            messagebox.showerror("Verificação YouTube", str(exc))
            return
        self.refresh_theme_details()
        messagebox.showinfo(
            "YouTube",
            f"Conexão válida: {binding.youtube_channel_title}\n"
            f"{binding.youtube_channel_id}",
        )

    def disconnect_youtube_ui(self) -> None:
        channel_id = self._selected_channel_id()
        if self.automation_config is None or not channel_id:
            return
        if not messagebox.askyesno(
            "Desconectar YouTube",
            "Remover a credencial e o binding deste canal?",
        ):
            return
        with StateStore(self.state_db_path) as state_store:
            service = YouTubeConnectionService(
                self.automation_config,
                state_store,
                self.credential_store,
            )
            service.disconnect(channel_id)
        self.refresh_theme_details()

    def branding_dry_run_ui(self) -> None:
        channel_id = self._selected_channel_id()
        if self.automation_config is None or not channel_id:
            messagebox.showinfo("Branding YouTube", "Selecione um canal.")
            return
        try:
            with StateStore(self.state_db_path) as state_store:
                plan = YouTubeBrandingService(
                    self.automation_config, state_store, self.credential_store
                ).dry_run(channel_id)
        except Exception as exc:
            messagebox.showerror("Branding YouTube", str(exc))
            return
        messagebox.showinfo("Dry-run de branding", _branding_plan_text(plan))

    def apply_branding_ui(self) -> None:
        channel_id = self._selected_channel_id()
        if self.automation_config is None or not channel_id:
            messagebox.showinfo("Branding YouTube", "Selecione um canal.")
            return
        try:
            with StateStore(self.state_db_path) as state_store:
                service = YouTubeBrandingService(
                    self.automation_config, state_store, self.credential_store
                )
                plan = service.dry_run(channel_id)
                if not plan.oauth_ready:
                    raise ValueError(
                        "OAuth precisa ser reconectado antes de aplicar o branding."
                    )
                if not messagebox.askyesno(
                    "Confirmar branding remoto",
                    _branding_plan_text(plan)
                    + "\n\nAplicar descrição, keywords, idioma, país, banner "
                    "e watermark?",
                ):
                    return
                result = service.apply(channel_id)
        except Exception as exc:
            messagebox.showerror("Branding YouTube", str(exc))
            return
        messagebox.showinfo(
            "Branding YouTube",
            "Branding aplicado e validado.\n"
            f"Banner remoto: {'PASS' if result.banner_active else 'FAIL'}\n"
            f"Watermark remoto: {'PASS' if result.watermark_set else 'FAIL'}\n"
            "Foto de perfil e handle permanecem manuais.",
        )

    @staticmethod
    def _channel_profiles(result: tuple[str, ...]) -> dict[str, object]:
        daily_limit = int(result[14]) if result[14].strip() else None
        return {
            "editorial_profile": EditorialProfile(result[4], result[5], result[6]),
            "visual_profile": VisualProfile(
                ColorPalette(result[7], result[8], result[9]),
                result[10],
                result[11],
                result[12],
            ),
            "posting_policy": PostingPolicy(result[13] == "1", daily_limit, result[15]),
        }

    def _selected_identity_id(self) -> str | None:
        selected = self.auto_identities.selection()
        return selected[0] if selected else None

    def add_identity_ui(self) -> None:
        result = _IdentityDialog(self.root).show()
        if not result or self.automation_config is None:
            return
        try:
            self.automation_config = self.automation_store.add_google_identity(
                self.automation_config,
                label=result[0],
                email=result[1],
                enabled=result[2] == "1",
            )
        except (OSError, ValueError) as exc:
            messagebox.showerror("Google Identity inválida", str(exc))
            return
        self.load_automation_config_ui(silent=True)

    def edit_identity_ui(self) -> None:
        identity_id = self._selected_identity_id()
        if self.automation_config is None or not identity_id:
            return
        identity = next(
            x
            for x in self.automation_config.google_identities
            if x.identity_id == identity_id
        )
        result = _IdentityDialog(
            self.root,
            label=identity.label,
            email=identity.email,
            enabled=identity.enabled,
        ).show()
        if not result:
            return
        try:
            self.automation_config = self.automation_store.edit_google_identity(
                self.automation_config,
                identity_id,
                label=result[0],
                email=result[1],
                enabled=result[2] == "1",
            )
        except (OSError, ValueError) as exc:
            messagebox.showerror("Google Identity inválida", str(exc))
            return
        self.load_automation_config_ui(silent=True)

    def remove_identity_ui(self) -> None:
        identity_id = self._selected_identity_id()
        if self.automation_config is None or not identity_id:
            return
        try:
            self.automation_config = self.automation_store.remove_google_identity(
                self.automation_config, identity_id
            )
        except (KeyError, ValueError) as exc:
            messagebox.showerror("Google Identity em uso", str(exc))
            return
        self.load_automation_config_ui(silent=True)

    def validate_automation(self) -> None:
        quantity = self.auto_quantity.get()
        age = self.auto_age.get()
        self.load_automation_config_ui(silent=True)
        self.auto_quantity.set(quantity)
        self.auto_age.set(age)
        if self.automation_config is None:
            messagebox.showerror("Automação", self.auto_status.get())
            return
        try:
            self._automation_request()
        except (ValueError, tk.TclError) as exc:
            messagebox.showerror("Automação", str(exc))
            return
        self.auto_status.set("Configuração pronta para execução.")
        self.auto_log(f"Tema selecionado: {self.auto_theme.get()}")

    def _automation_request(self) -> AutomationRequest:
        selected = tuple(
            str(self.auto_creators.item(row, "values")[1])
            for row in self.auto_creators.selection()
            if self.auto_creators.item(row, "values")[0] == "✓"
        )
        if not selected:
            raise ValueError("Selecione pelo menos um criador.")
        theme = self.automation_config.theme(self._current_theme_name())
        if not theme.enabled:
            raise ValueError("Ative o tema antes de executar a automação.")
        workspace = Path(self.auto_workspace.get()).expanduser()
        if workspace.exists() and not workspace.is_dir():
            raise ValueError("O workspace precisa ser uma pasta.")
        quantity = int(self.auto_quantity.get())
        age = int(self.auto_age.get())
        if quantity < 1:
            raise ValueError("A quantidade deve ser pelo menos 1.")
        if not 0 <= age <= 3650:
            raise ValueError("A idade máxima deve ficar entre 0 e 3650 dias.")
        return AutomationRequest(
            self._current_theme_name(),
            quantity,
            age,
            workspace,
            download_only=self.auto_download_only.get(),
            selected_creators=selected,
            youtube_access=YouTubeAccess(YOUTUBE_AUTH[self.auto_youtube_auth.get()]),
        )

    def start_automation(self) -> None:
        if self.automation_controller.busy:
            return
        self.validate_automation()
        if self.automation_config is None:
            return
        try:
            request = self._automation_request()
        except (ValueError, tk.TclError) as exc:
            messagebox.showerror("Automação", str(exc))
            return
        analyze = None
        reranker = None
        transcribe = None
        if resolve_deno() is None:
            warning = (
                "Runtime JavaScript Deno não encontrado. "
                "A extração do YouTube pode falhar."
            )
            self.auto_status.set(warning)
            self.auto_log(warning)
            messagebox.showwarning("Deno não encontrado", warning)
        if not request.download_only:
            if self.auto_gemini.get() and self.auto_fake.get():
                messagebox.showerror(
                    "Provider ambíguo", "Selecione Gemini ou análise fake, não ambos."
                )
                return
            if self.auto_gemini.get():
                if not self.auto_transcription.get():
                    messagebox.showerror(
                        "Transcrição necessária",
                        "A análise Gemini exige Transcrição local (Whisper).",
                    )
                    return
                try:
                    analyze = GeminiAnalysisProvider()
                    reranker = GeminiCandidateReranker.configured(model=analyze.model)
                except RuntimeError as exc:
                    messagebox.showerror("Gemini", str(exc))
                    return
            elif self.auto_fake.get():
                analyze = fake_analysis_provider
            else:
                messagebox.showerror(
                    "Provider ausente",
                    "Selecione Gemini, o provider TEST / DEVELOPMENT ONLY "
                    "ou use Somente download.",
                )
                return
            if self.auto_transcription.get():
                transcribe = FasterWhisperProvider()
        self.automation_rows.clear()
        self.automation_found = 0
        self.automation_completed = 0
        for row in self.auto_tree.get_children():
            self.auto_tree.delete(row)
        self.auto_progress.configure(mode="determinate", value=0)
        self.automation_running = True
        self.auto_run_button.configure(state="disabled")
        self.auto_cancel_button.configure(state="normal")
        self.auto_status.set("Iniciando automação...")
        self.automation_controller.start(
            request,
            self.automation_config,
            analyze=analyze,
            transcribe=transcribe,
            reranker=reranker,
        )

    def cancel_automation(self) -> None:
        self.automation_controller.cancel()
        self.auto_cancel_button.configure(state="disabled")
        self.auto_status.set("Cancelando automação...")
        self.auto_log("Cancelamento solicitado.")

    def auto_log(self, text: str) -> None:
        from datetime import datetime

        self.auto_logs.configure(state="normal")
        self.auto_logs.insert("end", f"[{datetime.now():%H:%M:%S}] {text}\n")
        self.auto_logs.see("end")
        self.auto_logs.configure(state="disabled")

    def open_automation_workspace(self) -> None:
        path = Path(self.auto_workspace.get()).expanduser()
        try:
            path.mkdir(parents=True, exist_ok=True)
            subprocess.Popen(["xdg-open", str(path)])
        except OSError as exc:
            messagebox.showerror("Não foi possível abrir o workspace", str(exc))

    def choose_output(self) -> None:
        path = filedialog.askdirectory(title="Pasta de saída", mustexist=False)
        if path:
            self.output.set(path)

    def open_cuts(self) -> None:
        path = filedialog.askopenfilename(
            title="Abrir cortes", filetypes=[("Texto", "*.txt"), ("Todos", "*")]
        )
        if path:
            try:
                text = Path(path).read_text(encoding="utf-8-sig")
            except (OSError, UnicodeError) as exc:
                messagebox.showerror("Não foi possível abrir", str(exc))
                return
            self.cuts.delete("1.0", "end")
            self.cuts.insert("1.0", text)

    def save_cuts(self) -> None:
        path = filedialog.asksaveasfilename(
            title="Salvar cortes", defaultextension=".txt"
        )
        if path:
            try:
                Path(path).write_text(self.cuts.get("1.0", "end-1c"), encoding="utf-8")
            except OSError as exc:
                messagebox.showerror("Não foi possível salvar", str(exc))

    def set_busy(self, busy: bool) -> None:
        self.running = busy
        for control in self.controls:
            control.configure(state="disabled" if busy else "normal")
        for combo in (self.policy, self.workers):
            combo.configure(state="disabled" if busy else "readonly")
        self.cuts.configure(state="disabled" if busy else "normal")
        self.cancel_button.configure(state="normal" if busy else "disabled")

    def start(self, validate_only: bool) -> None:
        if self.running:
            return
        if not validate_only and self.policy.get() == "Substituir existentes":
            if not messagebox.askyesno(
                "Substituir arquivos",
                "Os clipes existentes com "
                "os mesmos nomes serão substituídos. Continuar?",
            ):
                return
        request = JobRequest(
            self.source.get(),
            self.cuts.get("1.0", "end-1c"),
            self.output.get(),
            cast(OverwritePolicy, POLICIES[self.policy.get()]),
            int(self.workers.get()),
        )
        self.output_folder = None
        self.folder_button.configure(state="disabled")
        self.progress["value"] = 0
        self.fractions.clear()
        for row in self.tree.get_children():
            self.tree.delete(row)
        self.set_busy(True)
        self.status.set("Validando vídeo e cortes...")
        self.log("Validando entradas. Nenhum arquivo é gerado na validação.")
        self.controller.start(request, validate_only=validate_only)

    def cancel(self) -> None:
        self.controller.cancel()
        self.cancel_button.configure(state="disabled")
        self.status.set("Cancelando... aguardando encerramento seguro.")
        self.log("Cancelamento solicitado. Clipes já prontos serão preservados.")

    def log(self, text: str) -> None:
        from datetime import datetime

        text = f"[{datetime.now():%H:%M:%S}] {text}"
        self.logs.configure(state="normal")
        self.logs.insert("end", text + "\n")
        self.logs.see("end")
        self.logs.configure(state="disabled")

    def handle(self, kind: str, payload: object) -> None:
        if kind == "plan":
            self._stage("Entrada", STAGE_DONE, "Caminho de entrada verificado")
            self._stage("FFprobe", STAGE_DONE, "Mídia inspecionada e válida")
            self._stage("Cortes", STAGE_DONE, "Lista de cortes analisada")
            self._stage("Planejamento", STAGE_DONE, "Plano de renderização criado")
            self._stage("Renderização", STAGE_RUNNING, "Aguardando clipes")
            plan = cast(RenderPlan, payload)
            for item in plan.clips:
                self.fractions[item.index] = 0
                self.tree.insert(
                    "",
                    "end",
                    iid=str(item.index),
                    values=(
                        item.clip.title,
                        f"{item.duration_seconds:.2f}s",
                        "Na fila",
                        "0%",
                    ),
                )
            self.log(f"Plano válido: {len(plan.clips)} clipe(s).")
            self.status.set("Processando...")
        elif kind == "progress":
            event = cast(RenderEvent, payload)
            self._stage(
                "Renderização", STAGE_RUNNING, f"Clipe {event.index} em processamento"
            )
            self.fractions[event.index] = event.progress
            values = list(self.tree.item(str(event.index), "values"))
            old = values[2]
            values[2:] = [
                LABELS.get(event.status, event.status),
                f"{event.progress:.0%}",
            ]
            self.tree.item(str(event.index), values=values)
            self.progress["value"] = (
                100 * sum(self.fractions.values()) / len(self.fractions)
            )
            if old != values[2]:
                self.log(f"Clipe {event.index}: {values[2]} - {values[0]}")
            if event.status in {"generated", "skipped"}:
                done = sum(value >= 1 for value in self.fractions.values())
                self._stage(
                    "Renderização",
                    STAGE_DONE if done == len(self.fractions) else STAGE_RUNNING,
                    f"{done}/{len(self.fractions)} clipe(s) concluído(s)",
                )
        elif kind == "validated":
            self._stage(
                "Manifest", STAGE_DONE, "Plano validado; nenhum vídeo renderizado"
            )
            self._stage("Finalização", STAGE_DONE, "Validação concluída")
            self.status.set(
                "Validação concluída. Confira o plano e clique em Executar."
            )
            self.log("Validação concluída; nenhum MP4 ou manifest foi criado.")
        elif kind == "completed":
            result = cast(PipelineResult, payload)
            self.output_folder = result.manifest_path.parent
            self.folder_button.configure(state="normal")
            self.progress["value"] = 100
            self.status.set(f"Sucesso: {len(result.renders)} clipe(s) pronto(s).")
            self.log(f"Concluído. Manifest: {result.manifest_path}")
            self._stage(
                "Renderização",
                STAGE_DONE,
                f"{len(result.renders)} clipe(s) processado(s)",
            )
            self._stage("Manifest", STAGE_DONE, str(result.manifest_path.name))
            self._stage("Finalização", STAGE_DONE, "Execução concluída")
        elif kind in {"failed", "cancelled"}:
            label = "Cancelado" if kind == "cancelled" else "Erro"
            self.status.set(f"{label}. Veja os detalhes abaixo.")
            self.log(f"{label}: {payload}")
            self._stage(
                "Renderização",
                STAGE_ERROR if kind == "failed" else "■ cancelado",
                str(payload),
            )
            manifest = getattr(payload, "manifest_path", None)
            if manifest is not None:
                self.output_folder = manifest.parent
                self.folder_button.configure(state="normal")
                self.log(f"Manifest: {manifest}")
            for row in self.tree.get_children():
                values = list(self.tree.item(row, "values"))
                if values[2] not in {"Pronto", "Reutilizado"}:
                    values[2] = "Cancelado" if kind == "cancelled" else "Não concluído"
                    self.tree.item(row, values=values)
        elif kind == "finished":
            self.finishing = True

    def _stage(self, stage: str, state: str, detail: str) -> None:
        if self.pipeline.exists(stage):
            self.pipeline.item(stage, values=(stage, state, detail))

    def handle_automation_event(self, event: AutomationEvent) -> None:
        labels = {
            "discovery_started": "Descobrindo",
            "download_started": "Baixando",
            "analysis_started": "Analisando",
            "render_started": "Renderizando",
            "automation_completed": "Concluído",
        }
        if event.kind == "candidate_found":
            self.automation_found += 1
            key = (event.creator or "", event.url or event.title or "")
            row = f"auto-{len(self.automation_rows) + 1}"
            self.automation_rows[key] = row
            self.auto_tree.insert(
                "",
                "end",
                iid=row,
                values=(event.creator, event.title, "Encontrado", "-", "Na fila"),
            )
            self.auto_log(f"Encontrado: {event.title}")
            return
        if event.kind == "candidate_skipped":
            reason = SKIP_REASONS.get(event.message or "", event.message or "Ignorado")
            row = f"auto-{len(self.automation_rows) + 1}"
            self.auto_tree.insert(
                "",
                "end",
                iid=row,
                values=(event.creator, event.title, "Ignorado", "-", reason),
            )
            self.auto_log(f"{event.creator} | {event.title} | Ignorado | {reason}")
            detail = event.data.get("technical_detail")
            if detail:
                self.auto_log(f"Detalhe técnico: {detail}")
            if event.message == "requires_authentication" and not YOUTUBE_AUTH.get(
                self.auto_youtube_auth.get()
            ):
                self.auto_status.set(
                    "YouTube exige autenticação. Selecione Brave ou Firefox em "
                    "Autenticação YouTube."
                )
            return
        if event.kind == "recovery_started":
            self.auto_status.set(f"Retomando vídeo em {event.message}")
            self.auto_log(
                f"Retomada: {event.title} | {event.message} | "
                f"{event.data.get('reason', '')}"
            )
            return
        if event.kind == "source_reused":
            self.auto_status.set("Source validado e reutilizado na retomada")
            self.auto_log(f"Retomada sem novo download: {event.path}")
            return
        if event.kind == "recovery_failed":
            self.auto_status.set("Retomada exige intervenção")
            self.auto_log(f"Retomada bloqueada: {event.message}")
            return
        if event.kind == "discovery_started":
            self.auto_status.set(f"Descobrindo vídeos de {event.creator}...")
            self.auto_log(f"Descobrindo vídeos de {event.creator}")
            return
        if event.kind == "discovery_finished":
            self.auto_log(f"{event.creator}: {event.total or 0} vídeo(s) encontrado(s)")
            return
        key = (event.creator or "", event.url or event.title or "")
        row = self.automation_rows.get(key)
        if row is None and event.creator and event.title:
            for candidate_key, candidate_row in self.automation_rows.items():
                if candidate_key[0] == event.creator:
                    values = self.auto_tree.item(candidate_row, "values")
                    if values and values[1] == event.title:
                        row = candidate_row
                        break
        if event.kind == "download_progress":
            if event.progress is None:
                self.auto_progress.configure(mode="indeterminate")
                self.auto_progress.start(12)
                progress_text = "-"
            else:
                self.auto_progress.stop()
                self.auto_progress.configure(
                    mode="determinate", value=event.progress * 100
                )
                progress_text = f"{event.progress:.0%}"
            if row:
                values = list(self.auto_tree.item(row, "values"))
                values[2:] = ["Download", progress_text, "Baixando"]
                self.auto_tree.item(row, values=values)
            detail = _download_detail(event)
            self.auto_status.set(f"Baixando {event.title or ''} — {detail}")
            return
        if event.kind == "transcription_started":
            self.auto_status.set("Transcrevendo...")
            self.auto_log(f"Transcrição local iniciada: {event.title}")
            return
        if event.kind == "transcription_progress":
            if event.progress is None:
                self.auto_status.set("Transcrevendo...")
            else:
                self.auto_progress.stop()
                self.auto_progress.configure(
                    mode="determinate", value=event.progress * 100
                )
                self.auto_status.set(f"Transcrevendo {event.progress:.0%}")
            return
        if event.kind == "transcription_finished":
            self.auto_status.set("Transcrição concluída")
            self.auto_log(
                f"Transcrição concluída ({event.data.get('language', '?')}): "
                f"{event.path}"
            )
            return
        if event.kind == "analysis_finished" and event.data.get("model"):
            cost = float(event.data.get("cost_usd", 0))
            month = float(event.data.get("month_cost_usd", 0))
            budget = float(event.data.get("budget_usd", 8))
            self.auto_status.set(
                f"{event.data['model']} · Tokens: {event.data.get('tokens', 0)} · "
                f"US$ {cost:.4f} · mês US$ {month:.4f} / US$ {budget:.2f}"
            )
            self.auto_log(self.auto_status.get())
            return
        if event.kind == "render_progress":
            progress = event.progress or 0.0
            clip = event.index or 0
            total = event.total or 3
            self.auto_progress.stop()
            self.auto_progress.configure(
                mode="determinate", value=((clip - 1) + progress) * 100 / total
            )
            self.auto_status.set(f"Render {clip}/{total}")
            if row:
                values = list(self.auto_tree.item(row, "values"))
                values[2:] = [
                    "Render",
                    f"{clip}/{total}",
                    event.message or "Renderizando",
                ]
                self.auto_tree.item(row, values=values)
            return
        if event.kind == "queue_finished":
            self.auto_status.set("QUEUED — 3 Shorts nas filas das contas")
        elif event.kind == "cleanup_warning":
            self.auto_log(
                f"Aviso: Shorts continuam QUEUED, mas o source não foi removido: "
                f"{event.message}"
            )
        if event.kind in labels:
            self.auto_status.set(labels[event.kind])
        if row:
            values = list(self.auto_tree.item(row, "values"))
            stage = event.kind.replace("_started", "").replace("_finished", "")
            status = (
                "Concluído"
                if event.kind.endswith("finished")
                else labels.get(event.kind, event.kind)
            )
            progress_text = "100%" if event.kind == "item_finished" else values[3]
            values[2:] = [stage.title(), progress_text, status]
            self.auto_tree.item(row, values=values)
        if event.kind == "item_finished":
            self.automation_completed += 1
            total = max(self.automation_found, 1)
            self.auto_progress.configure(
                mode="determinate", value=100 * self.automation_completed / total
            )
            self.auto_status.set(
                f"{self.automation_completed} / {self.automation_found} "
                "vídeos concluídos"
            )
        elif event.kind.endswith("_failed"):
            self.auto_log(f"Erro em {event.title or event.creator}: {event.message}")
        elif event.kind not in {"download_progress", "automation_started"}:
            subject = event.title or event.creator or ""
            self.auto_log(f"{labels.get(event.kind, event.kind)}: {subject}")

    def handle_automation_message(self, kind: str, payload: object) -> None:
        if kind == "event":
            self.handle_automation_event(cast(AutomationEvent, payload))
        elif kind == "completed":
            results = cast(tuple, payload)
            failures = sum(bool(getattr(item, "error", None)) for item in results)
            successes = len(results) - failures
            self.auto_status.set(
                f"Automação concluída: {successes} sucesso(s), {failures} falha(s)."
            )
            self.auto_log(self.auto_status.get())
        elif kind == "cancelled":
            self.auto_status.set("Automação cancelada.")
            self.auto_log(str(payload))
        elif kind == "failed":
            self.auto_status.set(f"Automação falhou: {payload}")
            self.auto_log(self.auto_status.get())
        elif kind == "finished":
            self.automation_finishing = True

    def poll(self) -> None:
        for _ in range(200):
            try:
                kind, payload = self.controller.messages.get_nowait()
            except Empty:
                break
            self.handle(kind, payload)
        for _ in range(300):
            try:
                kind, payload = self.automation_controller.messages.get_nowait()
            except Empty:
                break
            self.handle_automation_message(kind, payload)
        if self.finishing and not self.controller.busy:
            self.finishing = False
            self.set_busy(False)
        if self.automation_finishing and not self.automation_controller.busy:
            self.automation_finishing = False
            self.automation_running = False
            self.auto_run_button.configure(state="normal")
            self.auto_cancel_button.configure(state="disabled")
        if (
            self.closing
            and not self.running
            and not self.controller.busy
            and not self.automation_running
            and not self.automation_controller.busy
            and not self.publish_running
        ):
            self.destroy()
            return
        self.poll_id = self.root.after(75, self.poll)

    def close(self) -> None:
        if self.running or self.automation_running or self.publish_running:
            if not messagebox.askyesno(
                "Fechar AutoShorts",
                "Fechar após os trabalhos em andamento encerrarem com segurança?",
            ):
                return
            self.closing = True
            if self.running:
                self.cancel()
            if self.automation_running:
                self.cancel_automation()
            if self.publish_running:
                self.publish_status.set(
                    "Aguardando o upload terminar com segurança antes de fechar..."
                )
        else:
            self.destroy()

    def destroy(self) -> None:
        self.root.after_cancel(self.poll_id)
        status_value = self.status.get()
        auto_status_value = self.auto_status.get()
        self.source = None
        self.output = None
        self.status = None
        self.auto_config_path = None
        self.auto_workspace = None
        self.auto_theme = None
        self.auto_quantity = None
        self.auto_age = None
        self.auto_download_only = None
        self.auto_fake = None
        self.auto_transcription = None
        self.auto_status = None
        # Finalize Tk variables while Tcl is still alive, never from a later
        # worker/finalizer phase after root.destroy().
        gc.collect()
        self.status = _StatusSnapshot(status_value)
        self.auto_status = _StatusSnapshot(auto_status_value)
        self.root.destroy()

    def open_output(self) -> None:
        if self.output_folder is not None:
            try:
                subprocess.Popen(["xdg-open", str(self.output_folder)])
            except OSError as exc:
                messagebox.showerror("Não foi possível abrir a pasta", str(exc))


def main() -> int:
    try:
        root = tk.Tk()
    except tk.TclError as exc:
        print(f"AutoShorts: abra numa sessão gráfica Linux. {exc}", file=sys.stderr)
        return 2
    try:
        settings = load_settings()
    except (OSError, ValueError, RuntimeError) as exc:
        root.withdraw()
        messagebox.showerror("Configuração inválida", str(exc))
        root.destroy()
        return 2
    AutoShortsWindow(root, settings)
    root.mainloop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
