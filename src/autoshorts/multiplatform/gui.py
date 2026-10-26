"""Compact Tk account manager; network work never touches Tk from workers."""

from __future__ import annotations

import json
import queue
import threading
import tkinter as tk
import webbrowser
from pathlib import Path
from tkinter import filedialog, messagebox, simpledialog, ttk
from tkinter.scrolledtext import ScrolledText

from autoshorts.automation_store import AutomationStore
from autoshorts.multiplatform.cli import build_manager
from autoshorts.multiplatform.cloudflare_email_gui import EmailPanel
from autoshorts.multiplatform.credentials import AccountCredentials
from autoshorts.multiplatform.instagram import InstagramConnector
from autoshorts.multiplatform.models import Platform
from autoshorts.multiplatform.onboarding import (
    branding,
    branding_batch,
    complete_step,
    export_branding,
    export_publication,
    start_onboarding,
)
from autoshorts.multiplatform.publishers import CAPABILITIES
from autoshorts.multiplatform.repository import Repository
from autoshorts.multiplatform.schema import installed, migrate
from autoshorts.state_store import StateStore


class ChannelManagement(ttk.Frame):
    def __init__(self, parent, db_path: Path, config_path: Path):
        super().__init__(parent, padding=10)
        self.db_path = db_path
        self.config_path = config_path
        self.events = queue.Queue()
        self.busy = False
        self.cancel_event = threading.Event()
        self.search = tk.StringVar(self)
        self.theme = tk.StringVar(self, value="Todos")
        self.group = tk.StringVar(self, value="Todos")
        self.platform = tk.StringVar(self, value="Todas")
        self.summary = tk.StringVar(
            self, value="Migração opcional: visualize antes de aplicar."
        )
        top = ttk.Frame(self)
        top.pack(fill="x")
        for text, command in [
            ("Atualizar", self.refresh),
            ("Preview migração", self.preview),
            ("Migrar com backup", self.apply_migration),
        ]:
            ttk.Button(top, text=text, command=command).pack(side="left", padx=3)
        ttk.Button(top, text="Cancelar operação", command=self.cancel_event.set).pack(
            side="right"
        )
        ttk.Label(self, textvariable=self.summary, wraplength=950).pack(
            anchor="w", pady=5
        )
        book = ttk.Notebook(self)
        book.pack(fill="both", expand=True)
        brands = ttk.Frame(book, padding=8)
        groups = ttk.Frame(book, padding=8)
        jobs = ttk.Frame(book, padding=8)
        rollout = ttk.Frame(book, padding=8)
        book.add(brands, text="Marcas e contas")
        book.add(groups, text="Grupos Google")
        book.add(jobs, text="Publicações e histórico")
        book.add(rollout, text="Rollout")
        self.email_panel = EmailPanel(book, self)
        book.add(self.email_panel, text="E-mails / Cloudflare")
        self.account_book = book
        filters = ttk.Frame(brands)
        filters.pack(fill="x")
        ttk.Entry(filters, textvariable=self.search, width=20).pack(side="left")
        self.theme_filter = ttk.Combobox(
            filters,
            textvariable=self.theme,
            values=["Todos"],
            width=20,
            state="readonly",
        )
        self.group_filter = ttk.Combobox(
            filters,
            textvariable=self.group,
            values=["Todos"],
            width=18,
            state="readonly",
        )
        for widget in (self.theme_filter, self.group_filter):
            widget.pack(side="left", padx=3)
        ttk.Combobox(
            filters,
            textvariable=self.platform,
            values=["Todas", *[p.value for p in Platform]],
            width=13,
            state="readonly",
        ).pack(side="left")
        ttk.Button(filters, text="Filtrar", command=self.refresh).pack(
            side="left", padx=3
        )
        self.brands = self.table(
            brands,
            ("name", "theme", "group", "platforms"),
            ("Marca", "Tema", "Grupo", "Contas / estados"),
        )
        self.brands.bind("<Double-1>", lambda event: self.details())
        bar = ttk.Frame(brands)
        bar.pack(fill="x")
        for text, command in [
            ("Detalhes / conectar", self.details),
            ("Mover de grupo", self.move_brand),
            ("Registrar mestre", self.register_master),
        ]:
            ttk.Button(bar, text=text, command=command).pack(side="left", padx=3)
        self.groups = self.table(
            groups,
            ("name", "brands", "accounts", "attention"),
            ("Grupo", "Marcas", "Contas por plataforma", "Precisam atenção"),
        )
        ttk.Button(
            groups, text="Renomear / referência de e-mail", command=self.rename_group
        ).pack(anchor="e")
        self.jobs = self.table(
            jobs,
            ("brand", "platform", "state", "remote", "error"),
            ("Marca", "Destino", "Estado", "ID remoto", "Erro"),
        )
        bar = ttk.Frame(jobs)
        bar.pack(fill="x")
        for text, command in [
            ("Preparar destino", self.prepare_job),
            ("Dry-run", self.dry_run),
            ("Revisar metadata", self.review_metadata),
            ("Enfileirar", self.enqueue_job),
            ("Executar confirmado", self.execute),
            ("Consultar resultado", self.reconcile),
            ("Exportar manual", self.export_job),
            ("Confirmar manual", self.confirm_manual),
            ("Histórico", self.history),
        ]:
            ttk.Button(bar, text=text, command=command).pack(side="left", padx=2)
        for button in bar.winfo_children():
            button.pack_forget()
        for index, button in enumerate(bar.winfo_children()):
            button.grid(row=index // 5, column=index % 5, padx=2, pady=2, sticky="ew")
        self.rollouts = self.table(
            rollout,
            ("stage", "maximum", "enabled", "publish", "bulk", "support"),
            ("Fase", "Teto", "Ativo", "Publicação real", "Branding lote", "Suporte"),
        )
        bar = ttk.Frame(rollout)
        bar.pack(fill="x")
        ttk.Button(bar, text="Aprovar fase", command=self.approve_rollout).pack(
            side="left"
        )
        ttk.Button(bar, text="Preparar branding em lote", command=self.batch).pack(
            side="left", padx=4
        )
        self.log = ScrolledText(self, height=5, wrap="word")
        self.log.pack(fill="x", pady=5)
        self.refresh()
        self.poll_id = self.after(100, self.poll)
        self.bind("<Destroy>", self.on_destroy, add=True)

    def on_destroy(self, event):
        if event.widget is self:
            self.cancel_event.set()
            try:
                self.after_cancel(self.poll_id)
            except tk.TclError:
                pass

    def table(self, parent, columns, labels):
        tree = ttk.Treeview(parent, columns=columns, show="headings", height=10)
        for key, label in zip(columns, labels, strict=True):
            tree.heading(key, text=label)
            tree.column(key, width=145)
        tree.pack(fill="both", expand=True, pady=5)
        return tree

    def selected(self, tree):
        selection = tree.selection()
        if not selection:
            raise ValueError("Selecione um registro.")
        return selection[0]

    def report(self, value):
        self.log.delete("1.0", "end")
        self.log.insert(
            "end", json.dumps(value, ensure_ascii=False, indent=2, default=str)
        )

    def run_worker(self, operation):
        import gc

        if self.busy:
            return
        # Dispose detached Tk variables on the main thread before starting a worker.
        gc.collect()
        self.busy = True
        self.cancel_event.clear()
        self.summary.set("Operação em andamento…")
        db_path, config_path, events = self.db_path, self.config_path, self.events

        def worker():
            try:
                with StateStore(db_path) as state:
                    config = AutomationStore(config_path).load()
                    repo = Repository(state) if installed(state) else None
                    result = operation(state, repo, config)
                events.put((True, result))
            except Exception as exc:
                # Never send raw HTTP errors, callbacks or credentials to the GUI.
                from autoshorts.multiplatform.models import PublisherError

                text = (
                    exc.category
                    if isinstance(exc, PublisherError)
                    else type(exc).__name__
                )
                events.put((False, text))

        threading.Thread(target=worker, daemon=True).start()

    def poll(self):
        try:
            while True:
                ok, result = self.events.get_nowait()
                self.busy = False
                self.refresh()
                self.summary.set(
                    "Operação concluída."
                    if ok
                    else "Operação exige atenção: " + str(result)
                )
                self.report(result)
        except queue.Empty:
            pass
        if self.winfo_exists():
            self.poll_id = self.after(100, self.poll)

    def refresh(self):
        try:
            with StateStore(self.db_path) as state:
                if not installed(state):
                    return
                repo = Repository(state)
                groups = repo.rows("groups")
                brands = repo.rows("brands")
                accounts = repo.rows("accounts")
                self.email_panel.refresh(repo)
                names = {g["id"]: g["name"] for g in groups}
                self.theme_filter["values"] = [
                    "Todos",
                    *sorted({b["theme_id"] for b in brands}),
                ]
                self.group_filter["values"] = ["Todos", *names.values()]
                for tree in (self.brands, self.groups, self.jobs, self.rollouts):
                    for item in tree.get_children():
                        tree.delete(item)
                for brand in brands:
                    linked = [a for a in accounts if a["brand_id"] == brand["id"]]
                    if self.search.get().casefold() not in brand["name"].casefold():
                        continue
                    if (
                        self.theme.get() != "Todos"
                        and brand["theme_id"] != self.theme.get()
                    ):
                        continue
                    if (
                        self.group.get() != "Todos"
                        and names.get(brand["group_id"]) != self.group.get()
                    ):
                        continue
                    if self.platform.get() != "Todas" and not any(
                        a["platform"] == self.platform.get() for a in linked
                    ):
                        continue
                    self.brands.insert(
                        "",
                        "end",
                        iid=brand["id"],
                        values=(
                            brand["name"],
                            brand["theme_id"],
                            names.get(brand["group_id"], "Classificar"),
                            " · ".join(
                                a["platform"] + ":" + a["connection_status"]
                                for a in linked
                            ),
                        ),
                    )
                for group in groups:
                    ids = {b["id"] for b in brands if b["group_id"] == group["id"]}
                    linked = [a for a in accounts if a["brand_id"] in ids]
                    counts = " · ".join(
                        f"{p.value}:{sum(a['platform'] == p.value for a in linked)}"
                        for p in Platform
                    )
                    attention = sum(
                        a["connection_status"] not in {"AUTHORIZED", "CONNECTED"}
                        for a in linked
                    )
                    self.groups.insert(
                        "",
                        "end",
                        iid=group["id"],
                        values=(group["name"], len(ids), counts, attention),
                    )
                brand_names = {b["id"]: b["name"] for b in brands}
                account_map = {a["id"]: a for a in accounts}
                for job in repo.rows("jobs"):
                    account = account_map[job["account_id"]]
                    self.jobs.insert(
                        "",
                        "end",
                        iid=job["id"],
                        values=(
                            brand_names[account["brand_id"]],
                            account["platform"],
                            job["state"],
                            job["remote_id"] or "",
                            job["error_category"] or "",
                        ),
                    )
                for row in repo.rows("rollout"):
                    self.rollouts.insert(
                        "",
                        "end",
                        iid=row["platform"],
                        values=(
                            row["stage"],
                            row["maximum"],
                            bool(row["enabled"]),
                            bool(row["allow_real_publish"]),
                            bool(row["allow_bulk_onboarding"]),
                            CAPABILITIES[row["platform"]].direct_publish,
                        ),
                    )
                self.summary.set(
                    f"{len(brands)} marcas · {len(groups)} grupos"
                    f" · {len(accounts)} contas"
                    " · novas plataformas exigem aprovação"
                )
        except Exception as exc:
            self.summary.set("Gerenciamento precisa de atenção: " + type(exc).__name__)

    def preview(self):
        self.run_worker(lambda state, repo, config: migrate(state, config))

    def apply_migration(self):
        if messagebox.askyesno(
            "Migração", "Aplicar migração aditiva com backup SQLite?", parent=self
        ):
            self.run_worker(
                lambda state, repo, config: migrate(state, config, confirm=True)
            )

    def details(self):
        try:
            brand_id = self.selected(self.brands)
            with StateStore(self.db_path) as state:
                repo = Repository(state)
                brand = repo.get("brands", brand_id)
                accounts = [
                    a for a in repo.rows("accounts") if a["brand_id"] == brand_id
                ]
                profiles = {
                    p.value: branding(repo, brand_id, p.value) for p in Platform
                }
            dialog = tk.Toplevel(self)
            dialog.title(brand["name"])
            dialog.geometry("900x620")
            ttk.Label(dialog, text=f"{brand['name']} · {brand_id}").pack(
                anchor="w", padx=10, pady=5
            )
            book = ttk.Notebook(dialog)
            book.pack(fill="both", expand=True)
            for platform, profile in profiles.items():
                frame = ttk.Frame(book, padding=12)
                book.add(frame, text=platform)
                account = next(
                    (a for a in accounts if a["platform"] == platform and a["enabled"]),
                    next((a for a in accounts if a["platform"] == platform), None),
                )
                info = {
                    "username": profile.username,
                    "bio": profile.bio,
                    "assets": profile.assets,
                    "pending_actions": profile.pending_actions,
                    "capabilities": CAPABILITIES[platform].notes,
                }
                if account:
                    info.update(
                        {k: v for k, v in account.items() if k != "credentials_ref"}
                    )
                text = ScrolledText(frame, height=16, wrap="word")
                text.pack(fill="both", expand=True)
                text.insert("end", json.dumps(info, ensure_ascii=False, indent=2))
                actions = ttk.Frame(frame)
                actions.pack(fill="x")
                ttk.Button(
                    actions,
                    text="Cadastro assistido",
                    command=lambda p=platform: self.onboard(brand_id, p),
                ).pack(side="left")
                ttk.Button(
                    actions,
                    text="Exportar branding",
                    command=lambda p=platform: self.export_brand(brand_id, p),
                ).pack(side="left", padx=3)
                if platform != "youtube":
                    ttk.Button(
                        actions,
                        text="Registrar conta",
                        command=lambda p=platform: self.register_account(brand_id, p),
                    ).pack(side="left")
                if account and platform != "youtube":
                    aid = account["id"]
                    ttk.Button(
                        actions,
                        text="Ativar",
                        command=lambda i=aid: self.run_worker(
                            lambda s, r, c: r.enable_account(i)
                        ),
                    ).pack(side="left")
                    ttk.Button(
                        actions,
                        text="Desconectar",
                        command=lambda i=aid: self.disconnect(i),
                    ).pack(side="left")
                    if platform == "instagram":
                        ttk.Button(
                            actions, text="OAuth", command=lambda i=aid: self.oauth(i)
                        ).pack(side="left")
                        ttk.Button(
                            actions,
                            text="Concluir OAuth",
                            command=lambda i=aid: self.callback(i),
                        ).pack(side="left")
                        ttk.Button(
                            actions,
                            text="Verificar",
                            command=lambda i=aid: self.run_worker(
                                lambda s, r, c: InstagramConnector(
                                    r, AccountCredentials.configured()
                                ).verify_connection(i)
                            ),
                        ).pack(side="left")
        except (ValueError, StopIteration) as exc:
            messagebox.showinfo("Seleção", str(exc), parent=self)

    def onboard(self, brand_id, platform):
        with StateStore(self.db_path) as state:
            result = start_onboarding(Repository(state), brand_id, platform)
        self.report(result)
        webbrowser.open(result["official_url"])
        wizard = tk.Toplevel(self)
        wizard.title("Conferência do cadastro assistido")
        text = ScrolledText(wizard, width=85, height=18, wrap="word")
        text.pack(fill="both", expand=True)
        text.insert("end", json.dumps(result["profile"], ensure_ascii=False, indent=2))
        email = result["profile"].get("email_routing", {}).get("email")
        if email:

            def copy_email():
                self.clipboard_clear()
                self.clipboard_append(email)

            ttk.Button(wizard, text="Copiar e-mail", command=copy_email).pack()
        ttk.Button(
            wizard,
            text="Configurar encaminhamento Cloudflare",
            command=lambda: self.account_book.select(self.email_panel),
        ).pack()
        for label, step in [
            ("Perfil criado", "CREATED"),
            ("Branding aplicado", "BRANDED"),
            ("Operação manual", "MANUAL_ONLY"),
            ("Validar READY", "READY"),
        ]:
            ttk.Button(
                wizard,
                text=label,
                command=lambda stage=step: self.run_worker(
                    lambda s, r, c: complete_step(
                        r, result["id"], stage, confirmed=True
                    )
                ),
            ).pack(side="left", padx=4, pady=8)

    def register_account(self, brand_id, platform):
        username = simpledialog.askstring(
            "Conta", "Username real (disponibilidade não verificada):", parent=self
        )
        if username is None:
            return
        external = simpledialog.askstring(
            "Conta", "ID externo, se conhecido (opcional):", parent=self
        )
        url = simpledialog.askstring("Conta", "URL HTTPS do perfil real:", parent=self)
        if url is None:
            return
        self.run_worker(
            lambda s, r, c: r.add_account(
                brand_id,
                platform,
                username=username,
                external_id=external or None,
                profile_url=url,
            )
        )

    def disconnect(self, account_id):
        if messagebox.askyesno(
            "Desconectar", "Desativar autorização local desta conta?", parent=self
        ):
            self.run_worker(lambda s, r, c: r.disconnect(account_id))

    def oauth(self, account_id):
        redirect = simpledialog.askstring(
            "Instagram Login", "Redirect URI HTTPS registrado na Meta:", parent=self
        )
        if not redirect:
            return
        with StateStore(self.db_path) as state:
            url = InstagramConnector(
                Repository(state), AccountCredentials.configured()
            ).start_authorization(account_id, redirect)
        webbrowser.open(url)

    def callback(self, account_id):
        value = simpledialog.askstring(
            "OAuth",
            "Cole a URL de retorno (não será exibida nos logs):",
            show="*",
            parent=self,
        )
        if value:
            self.run_worker(
                lambda s, r, c: InstagramConnector(
                    r, AccountCredentials.configured()
                ).complete_authorization(account_id, value)
            )

    def export_brand(self, brand_id, platform):
        folder = filedialog.askdirectory(parent=self)
        if folder:
            self.run_worker(
                lambda s, r, c: str(
                    export_branding(r, brand_id, platform, Path(folder))
                )
            )

    def move_brand(self):
        brand_id = self.selected(self.brands)
        with StateStore(self.db_path) as state:
            groups = Repository(state).rows("groups")
        choice = simpledialog.askstring(
            "Grupo",
            "Nome do grupo: " + ", ".join(g["name"] for g in groups),
            parent=self,
        )
        group = next((g for g in groups if g["name"] == choice), None)
        if group:
            self.run_worker(lambda s, r, c: r.move_brand(brand_id, group["id"]))

    def rename_group(self):
        identifier = self.selected(self.groups)
        name = simpledialog.askstring("Grupo", "Novo nome:", parent=self)
        if not name:
            return
        reference = simpledialog.askstring(
            "Grupo", "Referência/e-mail real (opcional):", parent=self
        )
        self.run_worker(
            lambda s, r, c: r.rename_group(identifier, name, reference or "")
        )

    def register_master(self):
        brand_id = self.selected(self.brands)
        filename = filedialog.askopenfilename(parent=self, filetypes=[("MP4", "*.mp4")])
        if not filename:
            return
        title = simpledialog.askstring(
            "Metadata", "Título/caption aprovado:", parent=self
        )
        if title and messagebox.askyesno(
            "Marca",
            "Confirmar que este mestre pertence à marca selecionada?",
            parent=self,
        ):
            self.run_worker(
                lambda s, r, c: build_manager(r, c).register_asset(
                    brand_id,
                    Path(filename),
                    {"title": title, "caption": title},
                    ownership_confirmed=True,
                )
            )

    def prepare_job(self):
        with StateStore(self.db_path) as state:
            repo = Repository(state)
            assets = repo.rows("assets")
            accounts = repo.rows("accounts")
        dialog = tk.Toplevel(self)
        dialog.title("Selecionar mestre e destino")
        asset_value = tk.StringVar(dialog)
        account_value = tk.StringVar(dialog)
        ttk.Label(dialog, text="Mestre (ID / marca)").pack()
        ttk.Combobox(
            dialog,
            textvariable=asset_value,
            values=[a["id"] for a in assets],
            width=55,
            state="readonly",
        ).pack()
        ttk.Label(dialog, text="Conta de destino (um job independente)").pack()
        ttk.Combobox(
            dialog,
            textvariable=account_value,
            values=[a["id"] for a in accounts],
            width=55,
            state="readonly",
        ).pack()
        ttk.Label(
            dialog, text="IDs e nomes estão disponíveis nos detalhes da marca."
        ).pack()

        def prepare():
            asset_id, account_id = asset_value.get(), account_value.get()
            if asset_id and account_id:
                self.run_worker(
                    lambda s, r, c: build_manager(r, c).prepare(asset_id, account_id)
                )
                dialog.destroy()

        ttk.Button(dialog, text="Preparar / validar", command=prepare).pack(pady=10)

    def dry_run(self):
        job_id = self.selected(self.jobs)
        self.run_worker(lambda s, r, c: build_manager(r, c).dry_run(job_id))

    def review_metadata(self):
        job_id = self.selected(self.jobs)
        with StateStore(self.db_path) as state:
            metadata = json.loads(
                Repository(state).get("jobs", job_id)["metadata_json"]
            )
        dialog = tk.Toplevel(self)
        dialog.title("Metadata do destino — revisão explícita")
        fields = {}
        for name in (
            "title",
            "caption",
            "description",
            "video_url",
            "delivery_checksum",
            "privacy_status",
        ):
            ttk.Label(dialog, text=name).pack(anchor="w")
            variable = tk.StringVar(dialog, value=str(metadata.get(name, "")))
            ttk.Entry(dialog, textvariable=variable, width=90).pack(fill="x")
            fields[name] = variable
        checks = {}
        for name in (
            "rights_confirmed",
            "music_rights_confirmed",
            "branding_reviewed",
            "has_promotional_branding",
            "delivery_verified",
        ):
            value = tk.BooleanVar(dialog, value=metadata.get(name) is True)
            ttk.Checkbutton(dialog, text=name, variable=value).pack(anchor="w")
            checks[name] = value

        def save():
            overrides = {k: v.get() for k, v in fields.items()}
            overrides.update({k: v.get() for k, v in checks.items()})
            self.run_worker(
                lambda s, r, c: build_manager(r, c).revise_metadata(
                    job_id, overrides, confirm=True
                )
            )
            dialog.destroy()

        ttk.Button(dialog, text="Salvar revisão", command=save).pack(pady=8)

    def enqueue_job(self):
        job_id = self.selected(self.jobs)
        if messagebox.askyesno(
            "Agendamento", "Autorizar este destino no runner opt-in?", parent=self
        ):
            self.run_worker(
                lambda s, r, c: build_manager(r, c).enqueue(job_id, confirm=True)
            )

    def execute(self):
        job_id = self.selected(self.jobs)
        if messagebox.askyesno(
            "Publicação real",
            "Confirma o envio deste job para a conta selecionada? "
            "Revise o dry-run primeiro.",
            parent=self,
        ):
            self.run_worker(
                lambda s, r, c: build_manager(r, c).execute(
                    job_id, confirm=True, cancel=self.cancel_event
                )
            )

    def reconcile(self):
        job_id = self.selected(self.jobs)
        self.run_worker(lambda s, r, c: build_manager(r, c).reconcile(job_id))

    def export_job(self):
        job_id = self.selected(self.jobs)
        folder = filedialog.askdirectory(parent=self)
        if folder:
            self.run_worker(
                lambda s, r, c: str(export_publication(r, job_id, Path(folder)))
            )

    def confirm_manual(self):
        job_id = self.selected(self.jobs)
        remote = simpledialog.askstring(
            "Resultado", "ID real da publicação concluída:", parent=self
        )
        url = simpledialog.askstring(
            "Resultado", "URL HTTPS da publicação:", parent=self
        )
        if (
            remote
            and url
            and messagebox.askyesno(
                "Confirmar", "Você conferiu a publicação na conta correta?", parent=self
            )
        ):
            self.run_worker(
                lambda s, r, c: build_manager(r, c).confirm_manual(
                    job_id, remote, url, confirm=True
                )
            )

    def history(self):
        self.run_worker(lambda s, r, c: r.rows("audit"))

    def approve_rollout(self):
        platform = self.selected(self.rollouts)
        dialog = tk.Toplevel(self)
        dialog.title("Aprovação explícita de rollout")
        stage = tk.IntVar(dialog, value=1)
        ttk.Combobox(
            dialog, textvariable=stage, values=[1, 2, 3, 4], state="readonly"
        ).pack()
        checks = {
            k: tk.BooleanVar(dialog)
            for k in ["tests", "connector", "accounts", "history", "no_critical_blocks"]
        }
        for key, var in checks.items():
            ttk.Checkbutton(dialog, text=key, variable=var).pack(anchor="w")
        note = tk.StringVar(dialog)
        ttk.Entry(dialog, textvariable=note, width=60).pack()
        publish = tk.BooleanVar(dialog)
        ttk.Checkbutton(
            dialog,
            text="Autorizar publicação real (somente Instagram elegível)",
            variable=publish,
        ).pack()

        def approve():
            evidence = {k: v.get() for k, v in checks.items()}
            evidence["note"] = note.get()
            selected = stage.get()
            real = publish.get()
            self.run_worker(
                lambda s, r, c: r.approve_stage(
                    platform,
                    selected,
                    evidence=evidence,
                    confirm=True,
                    real_publish=real,
                )
            )
            dialog.destroy()

        ttk.Button(dialog, text="Registrar aprovação", command=approve).pack(pady=8)

    def batch(self):
        platform = self.selected(self.rollouts)
        with StateStore(self.db_path) as state:
            groups = Repository(state).rows("groups")
        name = simpledialog.askstring(
            "Lote", "Grupo: " + ", ".join(g["name"] for g in groups), parent=self
        )
        group = next((g for g in groups if g["name"] == name), None)
        folder = filedialog.askdirectory(parent=self)
        if group and folder:
            self.run_worker(
                lambda s, r, c: branding_batch(r, platform, group["id"], Path(folder))
            )
