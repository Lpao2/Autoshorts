"""Compact Email Routing panel, sharing the account manager's worker queue."""

import json
import tkinter as tk
from tkinter import messagebox, simpledialog, ttk

from autoshorts.state_store import StateStore

from .cloudflare_email import CloudflareError, EmailRouting, verified
from .repository import Repository
from .schema import migrate_email

LABELS = {
    "NOT_CONFIGURED": "Não configurado",
    "PREPARED": "Preparado",
    "ACTIVE": "Ativo",
    "DESTINATION_UNVERIFIED": "Destino não verificado",
    "CONFLICT": "Conflito",
    "FAILED": "Falha",
    "REMOTE_UNKNOWN": "Estado remoto desconhecido",
}


class EmailPanel(ttk.Frame):
    def __init__(self, book, manager):
        super().__init__(book, padding=8)
        self.manager = manager
        self.zone, self.account = tk.StringVar(self), tk.StringVar(self)
        self.status = tk.StringVar(
            self, value="Aplique a migração de e-mails para começar."
        )
        self.records = {}
        ttk.Label(self, text="Domínio: autotech.gripe").pack(anchor="w")
        config = ttk.Frame(self)
        config.pack(fill="x")
        for label, variable in (("Zone ID", self.zone), ("Account ID", self.account)):
            ttk.Label(config, text=label).pack(side="left")
            ttk.Entry(config, textvariable=variable, width=34).pack(side="left", padx=4)
        ttk.Label(self, textvariable=self.status).pack(anchor="w")
        actions = ttk.Frame(self)
        actions.pack(fill="x")
        for label, command in (
            ("Migrar e-mails com backup", self.migrate),
            ("Salvar configuração", self.save),
            ("Testar conexão", lambda: self.work(lambda s: s.test_connection())),
            ("Sincronizar Cloudflare", lambda: self.work(lambda s: s.sync())),
            ("Configurar destinos Google", self.groups),
        ):
            ttk.Button(actions, text=label, command=command).pack(side="left", padx=2)
        self.table = manager.table(
            self,
            ("name", "group", "email", "dest", "state"),
            ("Marca", "Google Identity", "E-mail", "Destino", "Estado"),
        )
        buttons = ttk.Frame(self)
        buttons.pack(fill="x")
        for label, command in (
            ("Sugerir endereço", self.suggest),
            ("Alterar sugestão", self.edit),
            ("Criar encaminhamento", self.create),
            ("Consultar regra", self.consult),
            ("Copiar endereço", self.copy),
            ("Preview 60 / dry-run", lambda: self.work(lambda s: s.sync())),
        ):
            ttk.Button(buttons, text=label, command=command).pack(side="left", padx=2)

    def work(self, operation):
        def execute(state, repo, config):
            try:
                return operation(EmailRouting(repo))
            except (CloudflareError, ValueError) as exc:
                return {"state": "FAILED", "error": str(exc)}

        self.manager.run_worker(execute)

    def migrate(self):
        if messagebox.askyesno(
            "Migração local",
            "Criar backup e aplicar a extensão de e-mails? Nenhuma chamada remota.",
            parent=self,
        ):
            self.manager.run_worker(lambda s, r, c: migrate_email(s, confirm=True))

    def save(self):
        zone, account = self.zone.get().strip(), self.account.get().strip()
        self.work(lambda service: service.configure(zone, account))

    def refresh(self, repo):
        if not repo.db.execute(
            "SELECT 1 FROM sqlite_master WHERE name='mp_brand_emails'"
        ).fetchone():
            return
        service = EmailRouting(repo)
        config = service.config()
        if config:
            self.zone.set(config["zone_id"])
            self.account.set(config["account_id"])
        self.status.set(
            "Token: "
            + config.get("token_status", "Não configurado")
            + " · lote: somente preview"
        )
        selection = self.table.selection()
        self.table.delete(*self.table.get_children())
        self.records = {x["brand_id"]: x for x in service.rows()}
        for key, row in self.records.items():
            self.table.insert(
                "",
                "end",
                iid=key,
                values=(
                    row["name"],
                    row["identity_ref"] or "Sem grupo",
                    row["email"] or "",
                    row["destination"] or row["selected_destination"] or "",
                    LABELS[row["state"]],
                ),
            )
        if selection and selection[0] in self.records:
            self.table.selection_set(selection[0])

    def selected(self):
        selection = self.table.selection()
        return self.records.get(selection[0]) if selection else None

    def suggest(self):
        if row := self.selected():
            self.work(lambda s: {"email": s.prepare(row["brand_id"])})

    def edit(self):
        if not (row := self.selected()):
            return
        email = simpledialog.askstring(
            "Sugestão",
            "Endereço completo @autotech.gripe (somente antes de provisionar):",
            initialvalue=row["email"] or "",
            parent=self,
        )
        if email:
            self.work(lambda s: {"email": s.prepare(row["brand_id"], email.strip())})

    def create(self):
        if not (row := self.selected()):
            return
        email, destination = (
            row["email"],
            row["destination"] or row["selected_destination"],
        )
        if not email or not destination or row["state"] != "PREPARED":
            messagebox.showinfo(
                "Revisão necessária",
                "Sincronize e configure um destino verificado antes de criar. "
                "Regras existentes nunca são alteradas.",
                parent=self,
            )
            return
        if messagebox.askyesno(
            "Criar UMA regra Cloudflare",
            f"{row['name']} ({row['identity_ref']})\n{email}\n→ {destination}\n\n"
            "Confirmar criação individual?",
            parent=self,
        ):
            self.work(
                lambda s: s.create(
                    row["brand_id"],
                    confirm=True,
                    expected_email=email,
                    expected_destination=destination,
                )
            )

    def consult(self):
        if row := self.selected():
            self.work(lambda s: s.consult(row["brand_id"]))

    def copy(self):
        if (row := self.selected()) and row["email"]:
            self.clipboard_clear()
            self.clipboard_append(row["email"])

    def groups(self):
        with StateStore(self.manager.db_path) as state:
            try:
                service = EmailRouting(Repository(state))
                destinations = service.destinations()
                groups = service.repo.rows("groups")
                mappings = {
                    x["group_id"]: x["destination"]
                    for x in service.db.execute("SELECT * FROM mp_email_groups")
                }
            except ValueError:
                messagebox.showinfo(
                    "Configuração", "Aplique a migração primeiro.", parent=self
                )
                return
        eligible = {
            x["email"]: x.get("id") or x.get("tag") for x in destinations if verified(x)
        }
        dialog = tk.Toplevel(self)
        dialog.title("Destinos verificados — sincronize antes de selecionar")
        entries = []
        for group in groups:
            line = ttk.Frame(dialog)
            line.pack(fill="x")
            ttk.Label(line, text=group["identity_ref"] or group["name"], width=20).pack(
                side="left"
            )
            value = tk.StringVar(dialog, value=mappings.get(group["id"], ""))
            ttk.Combobox(
                line,
                textvariable=value,
                values=list(eligible),
                state="readonly",
                width=42,
            ).pack(side="left")
            entries.append((group["id"], value))
        pending = [x["email"] for x in destinations if not verified(x)]
        ttk.Label(
            dialog,
            text="Pendentes (inelegíveis): " + json.dumps(pending, ensure_ascii=False),
            wraplength=600,
        ).pack()

        def save():
            choices = [
                (group, eligible[value.get()])
                for group, value in entries
                if value.get() in eligible
            ]

            def apply(service):
                for group, destination in choices:
                    service.map_group(group, destination)
                return {
                    "groups_configured": len(choices),
                    "next": "Sincronize para revisar estados.",
                }

            self.work(apply)
            dialog.destroy()

        ttk.Button(dialog, text="Salvar associações locais", command=save).pack()
