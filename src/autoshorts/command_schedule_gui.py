"""Desktop controls for independent, explicitly reviewed command slots."""

import tkinter as tk
from datetime import datetime
from threading import Thread
from tkinter import messagebox, ttk
from zoneinfo import ZoneInfo

from autoshorts.command_schedule import CommandSchedule


class CommandScheduleTab:
    def __init__(self, notebook):
        self.frame = ttk.Frame(notebook, padding=16)
        notebook.add(self.frame, text="Outras publicações")
        self.schedule = CommandSchedule()
        self.busy = False
        self.worker_error = None
        self.status = tk.StringVar(
            value="Fila separada do YouTube · pausada por padrão"
        )
        ttk.Label(
            self.frame, text="Agendamento de comandos", font=("DejaVu Sans", 15, "bold")
        ).pack(anchor="w")
        ttk.Label(
            self.frame,
            text="Somente conteúdo não explícito revisado. Executa postar <slug> "
            "no PC; a janela do app precisa permanecer aberta.",
            wraplength=850,
        ).pack(anchor="w", pady=8)
        form = ttk.Frame(self.frame)
        form.pack(fill="x")
        self.slug = tk.StringVar()
        self.when = tk.StringVar(
            value=datetime.now(ZoneInfo("America/Sao_Paulo")).strftime("%Y-%m-%d %H:%M")
        )
        for label, variable in [
            ("Modelo (slug)", self.slug),
            ("Horário Brasília (AAAA-MM-DD HH:MM)", self.when),
        ]:
            ttk.Label(form, text=label).pack(side="left", padx=4)
            ttk.Entry(form, textvariable=variable, width=24).pack(side="left", padx=4)
        self.reviewed = tk.BooleanVar(value=False)
        self.rehearsal = tk.BooleanVar(value=True)
        ttk.Checkbutton(
            self.frame,
            text="Confirmo conteúdo não explícito e plano revisado",
            variable=self.reviewed,
        ).pack(anchor="w", pady=8)
        ttk.Checkbutton(
            self.frame, text="Ensaio: não publicar", variable=self.rehearsal
        ).pack(anchor="w")
        actions = ttk.Frame(self.frame)
        actions.pack(fill="x", pady=12)
        for text, callback in [
            ("Agendar", self.add),
            ("Ativar fila", self.enable),
            ("Pausar fila", self.pause),
            ("Cancelar slot", self.cancel),
            ("Liberar após revisão", self.resolve),
        ]:
            ttk.Button(actions, text=text, command=callback).pack(side="left", padx=4)
        columns = ("id", "slug", "when", "mode", "state", "code", "note")
        self.tree = ttk.Treeview(
            self.frame, columns=columns, show="headings", height=10
        )
        for col, title in zip(
            columns,
            [
                "Slot",
                "Modelo",
                "Horário Brasília",
                "Modo",
                "Estado",
                "Código",
                "Ação / resultado",
            ],
            strict=True,
        ):
            self.tree.heading(col, text=title)
            self.tree.column(col, width=250 if col == "note" else 120, minwidth=45)
        self.tree.pack(fill="both", expand=True)
        ttk.Label(self.frame, textvariable=self.status, wraplength=900).pack(
            anchor="w", pady=8
        )
        ttk.Label(
            self.frame,
            text="Login e reconciliação são manuais. Erros incertos bloqueiam "
            "os próximos slots do mesmo modelo. Não há geração/publicação ao agendar.",
            wraplength=900,
        ).pack(anchor="w")
        self.refresh()
        self.frame.after(1000, self.tick)

    def add(self):
        try:
            when = datetime.strptime(self.when.get(), "%Y-%m-%d %H:%M").replace(
                tzinfo=ZoneInfo("America/Sao_Paulo")
            )
            self.schedule.add(
                self.slug.get(),
                when,
                rehearsal=self.rehearsal.get(),
                reviewed=self.reviewed.get(),
            )
            self.refresh()
        except (ValueError, OSError) as exc:
            messagebox.showerror("Agendamento", str(exc), parent=self.frame)

    def enable(self):
        if messagebox.askyesno(
            "Ativar fila",
            "Executar os slots vencidos e futuros enquanto este app estiver aberto? "
            "Slots sem ensaio podem gerar custos e publicar.",
            parent=self.frame,
        ):
            self.schedule.enable(True)
            self.refresh()

    def pause(self):
        self.schedule.enable(False)
        self.refresh()

    def cancel(self):
        for item in self.tree.selection():
            self.schedule.cancel(int(item))
        self.refresh()

    def resolve(self):
        if not self.tree.selection():
            return
        if not messagebox.askyesno(
            "Revisão manual",
            "Você concluiu o login ou conferiu o perfil e reconciliou "
            "o item pelo terminal? "
            "Este slot será encerrado sem repetir a publicação.",
            parent=self.frame,
        ):
            return
        try:
            self.schedule.resolve(int(self.tree.selection()[0]))
            self.refresh()
        except ValueError as exc:
            messagebox.showerror("Revisão", str(exc), parent=self.frame)

    def refresh(self):
        self.tree.delete(*self.tree.get_children())
        rows = self.schedule.rows()
        for r in rows:
            when = datetime.fromisoformat(r["scheduled"]).astimezone(
                ZoneInfo("America/Sao_Paulo")
            )
            self.tree.insert(
                "",
                "end",
                iid=str(r["id"]),
                values=(
                    r["id"],
                    r["slug"],
                    when.strftime("%d/%m %H:%M"),
                    "Ensaio" if r["rehearsal"] else "Publicar",
                    r["state"],
                    r["exit_code"],
                    r["note"],
                ),
            )
        alerts = sum(
            r["state"] in ("REVIEW_REQUIRED", "AUTH_REQUIRED", "CONFIG_REQUIRED")
            for r in rows
        )
        self.status.set(
            f"Fila {'ativa' if self.schedule.enabled() else 'pausada'} · "
            f"{alerts} pendência(s) · "
            "Uma execução por vez. Pausar não interrompe o comando em andamento."
        )

    def tick(self):
        if self.worker_error is not None:
            self.status.set(self.worker_error)
            return
        if not self.busy:
            self.busy = True

            def work():
                try:
                    self.schedule.run_due()
                except Exception:
                    self.worker_error = (
                        "Worker interrompido por erro local. Feche e reabra o app; "
                        "confira slots em revisão antes de ativar a fila."
                    )
                    try:
                        self.schedule.enable(False)
                    except Exception:
                        pass
                finally:
                    self.busy = False

            Thread(target=work, daemon=True).start()
            self.refresh()
        self.frame.after(5000, self.tick)
