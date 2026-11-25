"""Offline channel selection and assisted topics embedded in the existing Tk monitor."""

import json
import tkinter as tk
from pathlib import Path
from queue import Empty, Queue
from threading import Thread
from tkinter import filedialog, messagebox, ttk

from autoshorts.channel_library import ChannelLibrary
from autoshorts.local_editorial import LocalEditorial


class EditorialTab:
    def __init__(self, tabs, service=None):
        self.frame = ttk.Frame(tabs, padding=12)
        tabs.add(self.frame, text="Pautas 3D · local")
        self.results = Queue()
        self.busy = False
        try:
            self.service = service or LocalEditorial(ChannelLibrary())
        except (ValueError, OSError) as error:
            ttk.Label(self.frame, text=str(error), wraplength=900).pack()
            return
        self.profiles = self.service.library.list()
        self.by_name = {p.name: p for p in self.profiles}
        row = ttk.Frame(self.frame)
        row.pack(fill="x")
        ttk.Label(row, text="Canal editorial:").pack(side="left")
        self.selected = tk.StringVar()
        self.selector = ttk.Combobox(
            row,
            textvariable=self.selected,
            values=list(self.by_name),
            state="readonly",
            width=32,
        )
        self.selector.pack(side="left", padx=8)
        self.selector.bind("<<ComboboxSelected>>", lambda _: self.select())
        self.identity = tk.StringVar()
        ttk.Label(self.frame, textvariable=self.identity, wraplength=1000).pack(
            anchor="w", pady=6
        )
        ttk.Label(self.frame, text="Preferências da pauta (opcional):").pack(anchor="w")
        self.preferences = ttk.Entry(self.frame)
        self.preferences.pack(fill="x", pady=(0, 8))
        controls = ttk.Frame(self.frame)
        controls.pack(fill="x")
        ttk.Button(
            controls, text="Preparar solicitação · offline", command=self.prepare
        ).pack(side="left")
        ttk.Button(controls, text="Exportar solicitação", command=self.export).pack(
            side="left", padx=6
        )
        ttk.Button(
            controls, text="Importar pautas JSON", command=self.import_file
        ).pack(side="left")
        self.generate_button = ttk.Button(
            controls, text="Gerar 1 pauta · Gemini", command=self.generate
        )
        self.generate_button.pack(side="left", padx=6)
        self.status = tk.StringVar(
            value="Produção e publicação não são acionadas nesta aba."
        )
        ttk.Label(self.frame, textvariable=self.status, wraplength=1000).pack(
            anchor="w", pady=6
        )
        sections = ttk.Notebook(self.frame)
        sections.pack(fill="both", expand=True)
        self.prompt = self.text_section(sections, "Perfil completo")
        self.output = self.text_section(sections, "Solicitação / resultado")
        history_frame = ttk.Frame(sections)
        sections.add(history_frame, text="Histórico do canal")
        self.history = ttk.Treeview(
            history_frame, columns=("title", "state"), show="headings"
        )
        self.history.heading("title", text="Pauta")
        self.history.heading("state", text="Estado")
        self.history.column("title", width=600)
        self.history.pack(fill="both", expand=True)
        self.history.bind("<<TreeviewSelect>>", self.show_history)
        try:
            active = self.service.library.active(self.service.root)
        except ValueError:
            self.status.set("Seleção salva inválida; escolha explicitamente um canal.")
            self.generate_button.configure(state="disabled")
        else:
            self.selected.set(active.name if active else self.profiles[0].name)
            self.select()
        self.frame.after(150, self.poll)

    def text_section(self, notebook, name):
        frame = ttk.Frame(notebook)
        notebook.add(frame, text=name)
        text = tk.Text(
            frame, wrap="word", height=12, background="#182235", foreground="#e5e7eb"
        )
        scroll = ttk.Scrollbar(frame, command=text.yview)
        text.configure(yscrollcommand=scroll.set)
        scroll.pack(side="right", fill="y")
        text.pack(fill="both", expand=True)
        text.configure(state="disabled")
        return text

    @staticmethod
    def put(widget, text):
        widget.configure(state="normal")
        widget.delete("1.0", "end")
        widget.insert("1.0", text)
        widget.configure(state="disabled")

    def profile(self):
        profile = self.by_name.get(self.selected.get())
        if profile is None:
            raise ValueError("Selecione um canal editorial")
        return profile

    def select(self):
        p = self.profile()
        if not self.busy:
            self.generate_button.configure(state="normal")
        self.service.library.select(p.slug, self.service.root)
        self.identity.set(
            f"{p.slug} · Original: {p.original_name} · YouTube: {p.youtube_id} · {p.oauth_identity}"  # noqa: E501
        )
        self.preferences.delete(0, "end")
        self.put(self.prompt, p.prompt)
        self.put(self.output, "")
        self.reload_history()
        self.status.set(
            "Perfil selecionado localmente; nenhuma conta ou publicação alterada."
        )

    def reload_history(self):
        self.history.delete(*self.history.get_children())
        self.rows = {r["plan_id"]: r for r in self.service.history(self.profile().slug)}
        for id, row in self.rows.items():
            value = json.loads(row["result_json"]) if row["result_json"] else {}
            self.history.insert(
                "",
                "end",
                iid=id,
                values=(value.get("title", "Requisição sem resultado"), row["state"]),
            )

    def show_history(self, event=None):
        selected = self.history.selection()
        if selected:
            self.put(
                self.output,
                json.dumps(self.rows[selected[0]], ensure_ascii=False, indent=2),
            )

    def request(self):
        from autoshorts.local_editorial import SCHEMA, SYSTEM

        p = self.profile()
        return dict(
            system_instruction=SYSTEM,
            request=self.service.prepare(p.slug, self.preferences.get()),
            response_schema=SCHEMA,
            import_template=dict(
                channel_slug=p.slug,
                youtube_id=p.youtube_id,
                profile_sha256=p.fingerprint,
                proposals=[],
            ),
        )

    def prepare(self):
        try:
            self.put(
                self.output, json.dumps(self.request(), ensure_ascii=False, indent=2)
            )
            self.status.set(
                "Solicitação estruturada preparada offline; prompt integral preservado."
            )
        except ValueError as e:
            messagebox.showerror("Pautas 3D", str(e), parent=self.frame)

    def export(self):
        try:
            request = self.request()
            name = filedialog.asksaveasfilename(
                parent=self.frame,
                defaultextension=".json",
                initialfile="solicitacao-" + self.profile().slug + ".json",
            )
            if not name:
                return
            with Path(name).open("x") as f:
                json.dump(request, f, ensure_ascii=False, indent=2)
            self.status.set("Solicitação salva em " + name)
        except (OSError, ValueError) as e:
            messagebox.showerror("Pautas 3D", str(e), parent=self.frame)

    def import_file(self):
        name = filedialog.askopenfilename(
            parent=self.frame, filetypes=[("Pautas JSON", "*.json")]
        )
        if not name:
            return
        try:
            rows = self.service.import_proposals(
                self.profile().slug, json.loads(Path(name).read_text())
            )
            self.put(self.output, json.dumps(rows, ensure_ascii=False, indent=2))
            self.reload_history()
            self.status.set(
                f"{len(rows)} proposta(s) recebida(s); confira duplicatas e revisão no histórico."  # noqa: E501
            )
        except (ValueError, OSError) as e:
            messagebox.showerror("Pautas 3D", str(e), parent=self.frame)

    def generate(self):
        if self.busy:
            return
        try:
            profile = self.profile()
        except ValueError as error:
            messagebox.showerror("Pautas 3D", str(error), parent=self.frame)
            return
        prefs = self.preferences.get()
        self.busy = True
        self.generate_button.configure(state="disabled")
        self.status.set("Gerando uma pauta no Gemini; sem produção de vídeo…")

        def work():
            try:
                result = self.service.generate(profile.slug, prefs)
                error = None
            except Exception as e:
                result = None
                error = f"Falha ({type(e).__name__}). Confira configuração Gemini e histórico; não houve repetição automática."  # noqa: E501
            self.results.put((profile.slug, result, error))

        Thread(target=work, daemon=True).start()

    def poll(self):
        try:
            slug, result, error = self.results.get_nowait()
        except Empty:
            pass
        else:
            self.busy = False
            self.generate_button.configure(state="normal")
            if slug == self.profile().slug:
                self.reload_history()
                if result:
                    self.put(
                        self.output, json.dumps(result, ensure_ascii=False, indent=2)
                    )
                self.status.set(
                    error
                    or "Pauta recebida para revisão local; nenhuma produção foi iniciada."  # noqa: E501
                )
            else:
                self.status.set(
                    "Resultado salvo no histórico do canal de origem; perfil atual preservado."  # noqa: E501
                )
        self.frame.after(150, self.poll)
