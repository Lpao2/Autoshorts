"""Desktop dashboard querying live server data without changing runtime state."""

import json
import subprocess
import sys
import tkinter as tk
import webbrowser
from datetime import datetime
from pathlib import Path
from queue import Empty, Queue
from threading import Thread
from tkinter import messagebox, ttk
from zoneinfo import ZoneInfo

BG = "#0b1220"
PANEL = "#111827"
FIELD = "#182235"
TEXT = "#e5e7eb"
MUTED = "#aab7c8"
ACCENT = "#60a5fa"


def apply_theme(root):
    root.configure(background=BG)
    root.option_add("*Font", "{DejaVu Sans} 10")
    style = ttk.Style(root)
    style.theme_use("clam")
    style.configure(".", background=BG, foreground=TEXT)
    style.configure("TFrame", background=BG)
    style.configure("Card.TFrame", background=PANEL)
    style.configure("TLabel", background=BG, foreground=TEXT)
    style.configure("Muted.TLabel", foreground=MUTED)
    style.configure("Card.TLabel", background=PANEL, foreground=MUTED)
    style.configure(
        "Value.TLabel",
        background=PANEL,
        foreground=TEXT,
        font=("DejaVu Sans", 24, "bold"),
    )
    style.configure(
        "TButton", background=FIELD, foreground=TEXT, borderwidth=0, padding=(16, 10)
    )
    style.map(
        "TButton", background=[("active", "#22304a")], foreground=[("disabled", MUTED)]
    )
    style.configure("Primary.TButton", background="#2563eb", foreground="white")
    style.map(
        "Primary.TButton", background=[("active", "#3b82f6"), ("disabled", FIELD)]
    )
    style.configure("TNotebook", background=BG, borderwidth=0)
    style.configure(
        "TNotebook.Tab", background=PANEL, foreground=MUTED, padding=(20, 12)
    )
    style.map(
        "TNotebook.Tab",
        background=[("selected", FIELD)],
        foreground=[("selected", ACCENT)],
    )
    style.configure(
        "Treeview",
        background=PANEL,
        fieldbackground=PANEL,
        foreground=TEXT,
        rowheight=42,
        borderwidth=0,
        font=("DejaVu Sans", 10),
    )
    style.configure(
        "Treeview.Heading",
        background=FIELD,
        foreground=MUTED,
        padding=(10, 12),
        relief="flat",
        font=("DejaVu Sans", 9, "bold"),
    )
    style.map(
        "Treeview",
        background=[("selected", "#234775")],
        foreground=[("selected", "#ffffff")],
    )
    style.map("Treeview.Heading", background=[("active", "#22304a")])
    style.configure(
        "Vertical.TScrollbar",
        background=FIELD,
        troughcolor=PANEL,
        borderwidth=0,
        arrowcolor=MUTED,
    )
    style.configure(
        "Horizontal.TScrollbar",
        background=FIELD,
        troughcolor=PANEL,
        borderwidth=0,
        arrowcolor=MUTED,
    )


def number(value):
    return "—" if value is None else f"{int(value):,}".replace(",", ".")


ZONE = ZoneInfo("America/Sao_Paulo")


def local_time(value):
    if not value:
        return "—"
    return (
        datetime.fromisoformat(value.replace("Z", "+00:00"))
        .astimezone(
            ZONE,
        )
        .strftime("%d/%m %H:%M")
    )


def fetch_snapshot():
    result = subprocess.run(
        [
            "ssh",
            "-o",
            "BatchMode=yes",
            "-o",
            "ConnectTimeout=15",
            "-o",
            "ServerAliveInterval=15",
            "-o",
            "ServerAliveCountMax=2",
            "servidor",
            "cd /srv/projects/autoshorts && .venv/bin/python -",
        ],
        input=Path(__file__).with_name("monitor_remote.py").read_text(),
        capture_output=True,
        text=True,
        timeout=120,
    )
    if result.returncode:
        # Only SSH diagnostics are surfaced; never remote tracebacks/credentials.
        if "https://login.tailscale.com/" in result.stderr:
            url = next(
                word
                for word in result.stderr.split()
                if word.startswith("https://login.tailscale.com/")
            )
            raise RuntimeError(f"Autorize o acesso Tailscale e atualize: {url}")
        raise RuntimeError("Não foi possível consultar o servidor via SSH.")
    return json.loads(result.stdout)


class Monitor:
    def __init__(self, root):
        self.root = root
        self.results = Queue()
        self.busy = False
        self.video_ids = {}
        root.title("AutoShorts — Métricas e calendário")
        root.geometry("1280x820")
        root.minsize(960, 650)
        apply_theme(root)
        bar = ttk.Frame(root, padding=(24, 24, 24, 12))
        bar.pack(fill="x")
        brand = ttk.Frame(bar)
        brand.pack(side="left")
        ttk.Label(brand, text="AutoShorts", font=("DejaVu Sans", 24, "bold")).pack(
            anchor="w"
        )
        ttk.Label(brand, text="VISÃO GERAL  /  YOUTUBE", style="Muted.TLabel").pack(
            anchor="w", pady=(5, 0)
        )
        self.refresh_button = ttk.Button(
            bar, text="Atualizar agora", style="Primary.TButton", command=self.refresh
        )
        self.refresh_button.pack(side="right")
        ttk.Button(
            bar,
            text="Ferramenta completa  ↗",
            command=lambda: subprocess.Popen(
                [sys.executable, "-m", "autoshorts.gui"],
            ),
        ).pack(side="right", padx=10)
        cards = ttk.Frame(root, padding=(24, 10))
        cards.pack(fill="x")
        self.card_values = {}
        for index, (key, label) in enumerate(
            (
                ("views", "VISUALIZAÇÕES"),
                ("likes", "CURTIDAS"),
                ("videos", "VÍDEOS NO PAINEL"),
                ("jobs", "POSTS · PRÓXIMAS 48H"),
            )
        ):
            cards.columnconfigure(index, weight=1, uniform="card")
            card = ttk.Frame(cards, style="Card.TFrame", padding=18)
            card.grid(
                row=0,
                column=index,
                sticky="nsew",
                padx=(0 if index == 0 else 6, 0 if index == 3 else 6),
            )
            ttk.Label(
                card, text=label, style="Card.TLabel", font=("DejaVu Sans", 9)
            ).pack(anchor="w")
            value = tk.StringVar(value="—")
            self.card_values[key] = value
            ttk.Label(card, textvariable=value, style="Value.TLabel").pack(
                anchor="w", pady=(10, 0)
            )
        self.status = tk.StringVar(value="Conectando ao servidor…")
        ttk.Label(
            root,
            textvariable=self.status,
            padding=(24, 12),
            style="Muted.TLabel",
            wraplength=1160,
        ).pack(fill="x")
        self.account_health = tk.StringVar(value="Contas: aguardando consulta…")
        self.account_banner = tk.Label(
            root,
            textvariable=self.account_health,
            anchor="w",
            justify="left",
            bg=PANEL,
            fg=MUTED,
            padx=18,
            pady=10,
            wraplength=1100,
            font=("DejaVu Sans", 10, "bold"),
        )
        self.account_banner.pack(fill="x", padx=24, pady=(0, 4))
        tabs = ttk.Notebook(root)
        tabs.pack(fill="both", expand=True, padx=24, pady=10)
        self.videos = self.table(
            tabs,
            "Últimos 30 vídeos públicos",
            (
                "Canal",
                "Título",
                "Views",
                "Likes",
                "Comentários",
                "Publicado (Brasília)",
                "Visibilidade",
            ),
        )
        self.jobs = self.table(
            tabs,
            "Próximas 48 horas",
            ("Horário (Brasília)", "Canal", "Título", "Visibilidade", "Estado", "Job"),
        )
        self.accounts = self.table(
            tabs,
            "Saúde das contas",
            (
                "Canal",
                "Google Identity",
                "Conexão",
                "Última validação",
                "Ação necessária",
            ),
        )
        self.accounts.column("Ação necessária", width=460)
        self.accounts.tag_configure("alert", background="#42232b", foreground="#fecaca")
        self.pipeline_health = self.table(
            tabs,
            "Saúde do pipeline",
            ("Canal", "Problema", "Detalhe", "Ação necessária", "Detectado"),
        )
        self.pipeline_health.column("Detalhe", width=420)
        self.pipeline_health.column("Ação necessária", width=480)
        self.pipeline_health.tag_configure(
            "alert", background="#42232b", foreground="#fecaca"
        )
        self.videos.bind("<Double-1>", self.open_video)
        ttk.Label(
            root,
            text="Consulta somente leitura • Atualização automática a cada "
            "5 minutos • Clique duas vezes em um vídeo para abrir no YouTube",
            padding=(24, 14),
            style="Muted.TLabel",
        ).pack(fill="x")
        self.refresh()
        self.poll()
        root.after(300000, self.auto_refresh)

    def table(self, tabs, title, columns):
        frame = ttk.Frame(tabs, padding=(0, 10, 0, 0))
        tabs.add(frame, text=title)
        tree = ttk.Treeview(frame, columns=columns, show="headings")
        for col in columns:
            tree.heading(col, text=col)
            tree.column(
                col,
                width=360 if col == "Título" else 130,
                minwidth=65,
                anchor="center"
                if col in ("Views", "Likes", "Comentários", "Estado", "Job")
                else "w",
            )
        tree.tag_configure("even", background=PANEL)
        tree.tag_configure("odd", background="#141f31")
        scroll = ttk.Scrollbar(frame, orient="vertical", command=tree.yview)
        tree.configure(yscrollcommand=scroll.set)
        scroll.pack(side="right", fill="y")
        horizontal = ttk.Scrollbar(frame, orient="horizontal", command=tree.xview)
        tree.configure(xscrollcommand=horizontal.set)
        horizontal.pack(side="bottom", fill="x")
        tree.pack(fill="both", expand=True)
        return tree

    def refresh(self):
        if self.busy:
            return
        self.busy = True
        self.refresh_button.configure(state="disabled")
        self.status.set("Atualizando métricas e calendário no servidor…")

        def work():
            try:
                self.results.put((fetch_snapshot(), None))
            except Exception as exc:
                self.results.put((None, str(exc)))

        Thread(target=work, daemon=True).start()

    def poll(self):
        try:
            data, error = self.results.get_nowait()
        except Empty:
            pass
        else:
            self.busy = False
            self.refresh_button.configure(state="normal")
            if error:
                self.status.set(
                    f"Falha na atualização — dados anteriores mantidos. {error}"
                )
            else:
                self.display(data)
        self.root.after(200, self.poll)

    def display(self, data):
        for tree in (self.videos, self.jobs, self.accounts, self.pipeline_health):
            tree.delete(*tree.get_children())
        accounts = data.get("accounts", [])
        problems = [a for a in accounts if a["needs_attention"]]
        health = data.get("health", [])
        affected = sorted(
            {a["channel"] for a in problems} | {h["channel"] for h in health}
        )
        if affected:
            self.account_health.set(
                f"ATENÇÃO · {len(affected)} canal(is) com pendências: "
                + ", ".join(affected)
                + ". Veja Saúde das contas / Saúde do pipeline."
            )
            self.account_banner.configure(bg="#42232b", fg="#fecaca")
        else:
            self.account_health.set(
                "Sem bloqueios de autorização ou produção registrados."
                if accounts
                else "Saúde das contas indisponível nesta consulta."
            )
            self.account_banner.configure(bg=PANEL, fg="#86efac" if accounts else MUTED)
        for item in health:
            self.pipeline_health.insert(
                "",
                "end",
                values=(
                    item["channel"],
                    {
                        "UNSCHEDULED_PUBLICATION": "Vídeo sem agendamento",
                        "SOURCE_ACCESS_BLOCKED": "Fonte bloqueada",
                    }.get(item["kind"], item["kind"]),
                    item["detail"],
                    item["action"],
                    local_time(item["observed"]),
                ),
                tags=("alert",),
            )
        for a in accounts:
            self.accounts.insert(
                "",
                "end",
                values=(
                    a["channel"],
                    a["identity"],
                    {
                        "CONNECTED": "Conectada",
                        "REVOKED": "Reautorizar",
                        "INVALID": "Inválida",
                    }.get(a["status"], a["status"]),
                    local_time(a["verified"]),
                    a["action"],
                ),
                tags=("alert",) if a["needs_attention"] else (),
            )
        self.video_ids.clear()
        for index, video in enumerate(data["videos"]):
            item = self.videos.insert(
                "",
                "end",
                values=(
                    video["channel"],
                    video["title"],
                    *[number(video[k]) for k in ("views", "likes", "comments")],
                    local_time(video["published"]),
                    {
                        "public": "Público",
                        "private": "Privado",
                        "unlisted": "Não listado",
                    }.get(video["status"], video["status"]),
                ),
            )
            self.videos.item(item, tags=("odd" if index % 2 else "even",))
            self.video_ids[item] = video["id"]
        for index, job in enumerate(data["jobs"]):
            self.jobs.insert(
                "",
                "end",
                values=(
                    local_time(job["scheduled"]),
                    job["channel"],
                    job["title"],
                    {
                        "public": "Público",
                        "private": "Privado",
                        "unlisted": "Não listado",
                    }.get(job["privacy"], job["privacy"]),
                    {
                        "SCHEDULED": "Agendado",
                        "QUEUED": "Na fila",
                        "RUNNING": "Publicando",
                    }.get(job["state"], job["state"]),
                    job["id"],
                ),
                tags=("odd" if index % 2 else "even",),
            )
        for key in ("views", "likes"):
            available = [v[key] for v in data["videos"] if v[key] is not None]
            total = sum(int(v) for v in available) if available else None
            self.card_values[key].set(number(total))
        self.card_values["videos"].set(str(len(data["videos"])))
        self.card_values["jobs"].set(str(len(data["jobs"])))
        services = data.get("services", "")
        active = services.count("ActiveState=active")
        health = "Serviços ativos" if active == 2 else "Verificar serviços"
        completed = data["counts"].get("COMPLETED", 0)
        self.status.set(
            f"{health}  •  Atualizado em {local_time(data['updated'])}  •  "
            f"{completed} jobs concluídos no total  •  Horário de Brasília"
            + (f"\n{data['warning']}" if data.get("warning") else "")
        )

    def open_video(self, event):
        item = self.videos.identify_row(event.y)
        if item in self.video_ids:
            webbrowser.open("https://www.youtube.com/watch?v=" + self.video_ids[item])

    def auto_refresh(self):
        self.refresh()
        self.root.after(300000, self.auto_refresh)


def main():
    try:
        root = tk.Tk()
        Monitor(root)
        root.mainloop()
    except tk.TclError:
        messagebox.showerror("AutoShorts", "É necessário abrir em uma sessão gráfica.")


if __name__ == "__main__":
    main()
