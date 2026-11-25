"""Desktop dashboard querying live server data without changing runtime state."""

import argparse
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
    data = json.loads(result.stdout)
    queue = Path.home() / ".local/state/autoshorts/original-cycle"
    folders = sorted(p for p in queue.glob("????-??-??") if p.is_dir())
    latest = {}
    if folders:
        for path in folders[-1].glob("*.json"):
            try:
                row = json.loads(path.read_text())
                latest[row["channel_id"]] = row
            except (OSError, ValueError, KeyError):
                continue
    for channel in data.get("originals", []):
        journal = latest.get(channel["channel_id"], {})
        channel["worker_state"] = journal.get("state", "NOT_STARTED")
        channel["topic"] = journal.get("plan", {}).get("topic", "")
    data.get("originals", []).sort(
        key=lambda row: (
            0
            if row["worker_state"] == "PRODUCING"
            else 1
            if row["publications"]
            else 2
            if row["worker_state"] in {"FAILED", "NEEDS_RECONCILIATION"}
            else 3,
            row["channel"],
        )
    )
    data["worker_blocked"] = (queue / "circuit-open.json").exists()
    return data


class MotorProgress(tk.Canvas):
    """Milestone bar sized to the card; checkpoints do not imply equal durations."""

    def __init__(self, parent):
        super().__init__(parent, bg=PANEL, height=72, highlightthickness=0)
        self.value = {}
        self.status = "unknown"
        self.bind("<Configure>", lambda event: self.draw())

    def update_progress(self, value, status):
        self.value = value or {}
        self.status = status
        self.draw()

    def draw(self):
        from autoshorts.motor_status import MILESTONES

        self.delete("all")
        width = max(self.winfo_width(), 400)
        points = [40 + i * (width - 80) / (len(MILESTONES) - 1) for i in range(8)]
        done = set(self.value.get("completed", []))
        current = self.value.get("current")
        failed = self.value.get("failed") or self.status == "blocked"
        current_color = (
            "#fca5a5" if failed else ACCENT if self.status == "running" else "#fde68a"
        )
        for i in range(7):
            self.create_line(
                points[i],
                17,
                points[i + 1],
                17,
                fill="#86efac" if i in done else "#314056",
                width=4,
            )
        for i, (label, _) in enumerate(MILESTONES):
            color = (
                "#86efac" if i in done else current_color if i == current else "#64748b"
            )
            radius = 9 if i == current and i not in done else 7
            self.create_oval(
                points[i] - radius,
                17 - radius,
                points[i] + radius,
                17 + radius,
                fill=color,
                outline=PANEL,
                width=2,
            )
            self.create_text(
                points[i],
                17,
                text="✓" if i in done else str(i + 1),
                fill=BG,
                font=("DejaVu Sans", 7, "bold"),
            )
            self.create_text(
                points[i],
                39,
                text=label,
                fill=color,
                font=("DejaVu Sans", 9, "bold" if i == current else "normal"),
            )
        if len(done) == 8:
            caption = "Concluído · 8 de 8 etapas"
        elif current is None:
            caption = "Aguardando uma tentativa"
        else:
            prefix = (
                "Interrompido"
                if failed
                else "Etapa"
                if self.status == "running"
                else "Último ponto registrado"
            )
            caption = f"{prefix} · {current + 1} de 8: {MILESTONES[current][0]}"
        self.create_text(
            40, 62, anchor="w", text=caption, fill=MUTED, font=("DejaVu Sans", 9)
        )


class Monitor:
    def __init__(self, root, initial_tab=None):
        self.root = root
        self.results = Queue()
        self.busy = False
        self.video_ids = {}
        self.motor_results = Queue()
        self.motor_busy = False
        self.motor_videos = {}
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
        self.tabs = tabs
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
        self.originals = self.table(
            tabs,
            "Produção 3D",
            ("Canal", "Produção", "Tema / entrega", "Horário", "Publicação"),
            header=self.build_motor_card,
        )
        self.originals.column("Tema / entrega", width=500)
        if initial_tab == "3d":
            tabs.select(self.originals.tab_frame)
        from autoshorts.editorial_desktop import EditorialTab

        self.editorial_tab = EditorialTab(tabs)
        from autoshorts.shorts_insights_tab import ShortsInsightsTab

        self.shorts_insights_tab = ShortsInsightsTab(tabs)
        if initial_tab == "desempenho":
            tabs.select(self.shorts_insights_tab.frame)
        self.videos.bind("<Double-1>", self.open_video)
        ttk.Label(
            root,
            text="Métricas: consulta somente leitura a cada 5 minutos • "
            "Motor 3D local: atualização a cada 5 segundos • "
            "Este painel não ativa produção",
            padding=(24, 14),
            style="Muted.TLabel",
        ).pack(fill="x")
        self.refresh()
        self.poll()
        self.refresh_motor()
        root.after(300000, self.auto_refresh)

    def table(self, tabs, title, columns, *, header=None):
        frame = ttk.Frame(tabs, padding=(0, 10, 0, 0))
        tabs.add(frame, text=title)
        tab_frame = frame
        if header:
            canvas = tk.Canvas(frame, bg=BG, highlightthickness=0)
            page_scroll = ttk.Scrollbar(frame, orient="vertical", command=canvas.yview)
            canvas.configure(yscrollcommand=page_scroll.set)
            page_scroll.pack(side="right", fill="y")
            canvas.pack(side="left", fill="both", expand=True)
            content = ttk.Frame(canvas)
            window = canvas.create_window(0, 0, anchor="nw", window=content)
            content.bind(
                "<Configure>",
                lambda e: canvas.configure(scrollregion=canvas.bbox("all")),
            )
            canvas.bind(
                "<Configure>", lambda e: canvas.itemconfigure(window, width=e.width)
            )
            header(content)
            frame = ttk.Frame(content)
            frame.pack(fill="both", expand=True)

            def wheel(event):
                if tabs.select() == str(
                    tab_frame
                ) and event.widget.winfo_class() not in {"Treeview", "TScrollbar"}:
                    direction = (
                        -1
                        if getattr(event, "num", None) == 4
                        or getattr(event, "delta", 0) > 0
                        else 1
                    )
                    canvas.yview_scroll(direction, "units")

            for event in ("<MouseWheel>", "<Button-4>", "<Button-5>"):
                tab_frame.bind_all(event, wheel, add="+")
        tree = ttk.Treeview(
            frame, columns=columns, show="headings", height=8 if header else 10
        )
        tree.tab_frame = tab_frame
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

    def build_motor_card(self, parent):
        card = tk.Frame(
            parent,
            bg=PANEL,
            highlightbackground="#314056",
            highlightthickness=1,
            padx=16,
            pady=12,
        )
        card.pack(fill="x", pady=(0, 12))
        self.motor_title = tk.StringVar(value="Motor de produção 3D · consultando…")
        self.motor_heading = tk.Label(
            card,
            textvariable=self.motor_title,
            bg=PANEL,
            fg=ACCENT,
            font=("DejaVu Sans", 12, "bold"),
            anchor="w",
        )
        self.motor_heading.pack(fill="x")
        self.motor_progress = MotorProgress(card)
        self.motor_progress.pack(fill="x", pady=(6, 0))
        self.motor_lines = {}
        labels = []
        for key, text in (
            ("current", "Tentativa atual: consultando…"),
            ("last", "Última tentativa: —"),
            ("failure", "Último erro: —"),
        ):
            value = tk.StringVar(value=text)
            self.motor_lines[key] = value
            label = tk.Label(
                card,
                textvariable=value,
                bg=PANEL,
                fg="#fde68a" if key == "failure" else TEXT,
                anchor="w",
                justify="left",
                wraplength=1120,
            )
            label.pack(fill="x", pady=(6, 0))
            labels.append(label)
        tk.Label(
            card,
            text="Últimos vídeos concluídos · QA e arquivo conferidos · "
            "duplo clique para assistir",
            bg=PANEL,
            fg=MUTED,
            anchor="w",
            font=("DejaVu Sans", 9),
        ).pack(fill="x", pady=(10, 4))
        style = ttk.Style()
        style.configure("Motor.Treeview", rowheight=26)
        self.motor_recent = ttk.Treeview(
            card,
            columns=("channel", "title", "duration", "state"),
            show="headings",
            height=3,
            style="Motor.Treeview",
        )
        for column, title, width in (
            ("channel", "Canal", 160),
            ("title", "Vídeo", 560),
            ("duration", "Duração", 75),
            ("state", "Estado", 130),
        ):
            self.motor_recent.heading(column, text=title)
            self.motor_recent.column(
                column, width=width, minwidth=55, stretch=column == "title"
            )
        self.motor_recent.pack(fill="x")
        self.motor_recent.bind("<Double-1>", self.open_motor_video)
        self.motor_updated = tk.StringVar(
            value="Consulta local independente da conexão com o servidor."
        )
        tk.Label(
            card,
            textvariable=self.motor_updated,
            bg=PANEL,
            fg=MUTED,
            anchor="w",
            font=("DejaVu Sans", 9),
        ).pack(fill="x", pady=(5, 0))
        card.bind(
            "<Configure>",
            lambda e: [
                label.configure(wraplength=max(400, e.width - 36)) for label in labels
            ],
        )

    def refresh_motor(self):
        if not self.motor_busy:
            self.motor_busy = True

            def work():
                from autoshorts.motor_status import snapshot

                try:
                    self.motor_results.put((snapshot(), None))
                except Exception:
                    self.motor_results.put(
                        (
                            None,
                            "Falha na consulta local; dados anteriores mantidos.",
                        )
                    )

            Thread(target=work, daemon=True).start()
        self.root.after(5000, self.refresh_motor)

    def display_motor(self, data):
        status = data["status"]
        title, color = {
            "running": ("Motor 3D · produzindo no principal", "#86efac"),
            "waiting": ("Motor 3D · aguardando próxima rodada", ACCENT),
            "paused": ("Motor 3D · pausado", MUTED),
            "blocked": (
                "Motor 3D · bloqueado: " + str(data.get("circuit_reason")),
                "#fca5a5",
            ),
            "unknown": ("Motor 3D · estado do serviço indisponível", "#fde68a"),
        }[status]
        self.motor_title.set(title)
        self.motor_heading.configure(fg=color)
        self.motor_progress.update_progress(data.get("progress"), status)
        current = data.get("current")
        if current:
            age = ""
            if current.get("started_at"):
                minutes = max(
                    0, int((datetime.now().timestamp() - current["started_at"]) / 60)
                )
                age = f" · {minutes} min nesta tentativa"
            stage = (
                current["stage"]
                if status == "running"
                else "sem execução ativa confirmada"
            )
            self.motor_lines["current"].set(
                f"Agora: {current['channel']} · {stage}{age}\nTema: {current['topic']}"
            )
        else:
            self.motor_lines["current"].set(
                "Agora: finalizando a rodada."
                if status == "running"
                else "Agora: nenhuma tentativa em execução."
            )
        last = data.get("last_attempt")
        self.motor_lines["last"].set(
            f"Última tentativa: {last['channel']} · {last['outcome']}"
            if last
            else "Última tentativa: nenhuma registrada."
        )
        failure = data.get("last_failure")
        self.motor_lines["failure"].set(
            f"Último erro: {failure['channel']} · {failure['reason']}"
            if failure
            else "Último erro: nenhum registrado."
        )
        self.motor_recent.delete(*self.motor_recent.get_children())
        self.motor_videos = {}
        for row in data.get("recent", []):
            seconds = round(row.get("duration") or 0)
            item = self.motor_recent.insert(
                "",
                "end",
                values=(
                    row["channel"],
                    row["title"],
                    f"{seconds // 60}:{seconds % 60:02}",
                    row["state"].split("·")[-1].strip().capitalize(),
                ),
            )
            self.motor_videos[item] = row["video"]
        when = (
            datetime.fromisoformat(data["updated_at"])
            .astimezone(ZONE)
            .strftime("%H:%M:%S")
        )
        self.motor_updated.set(
            f"Atualizado às {when} · Brasília · "
            "consulta local a cada 5s · sem chamadas de IA"
        )

    def open_motor_video(self, event):
        path = self.motor_videos.get(self.motor_recent.identify_row(event.y))
        if path and Path(path).is_file():
            subprocess.Popen(
                ["xdg-open", path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
            )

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
            motor, motor_error = self.motor_results.get_nowait()
        except Empty:
            pass
        else:
            self.motor_busy = False
            if motor_error:
                self.motor_updated.set(motor_error)
            else:
                self.display_motor(motor)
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
        for tree in (
            self.videos,
            self.jobs,
            self.accounts,
            self.originals,
        ):
            tree.delete(*tree.get_children())
        accounts = data.get("accounts", [])
        for item in data.get("originals", []):
            pending = item.get("publications", [])
            status = {
                "NOT_STARTED": "Sem job iniciado",
                "BACKLOG": "A reavaliar",
                "FAILED": "Falha registrada",
                "PRODUCING": "Produzindo",
                "READY_FOR_REVIEW": "Em revisão",
                "SCHEDULED": "Agendado",
                "PUBLISHED": "Publicado",
                "NEEDS_RECONCILIATION": "Reconciliar",
            }.get(item["worker_state"], item["worker_state"])
            if pending and item["worker_state"] == "NOT_STARTED":
                status = "Em revisão"
            self.originals.insert(
                "",
                "end",
                values=(
                    item["channel"],
                    status,
                    " | ".join(f"#{p['id']} · {p['title']}" for p in pending)
                    or item.get("topic")
                    or "—",
                    ", ".join(item["times"]) or "—",
                    "Habilitada" if item.get("posting_enabled") else "Pausada",
                ),
            )
        problems = [a for a in accounts if a["needs_attention"]]
        health = data.get("health", [])
        affected = sorted(
            {a["channel"] for a in problems}
            | {h["channel"] for h in health if h.get("severity") != "info"}
        )
        if affected:
            self.account_health.set(
                f"ATENÇÃO · {len(affected)} canal(is) com pendências: "
                + ", ".join(affected)
                + ". Veja Saúde das contas; detalhes técnicos ficam no relatório."
            )
            self.account_banner.configure(bg="#42232b", fg="#fecaca")
        elif data.get("worker_blocked"):
            self.account_health.set(
                "Contas sem pendências de autorização · Motor 3D bloqueado pela "
                "proteção de falhas. Veja Produção 3D."
            )
            self.account_banner.configure(bg="#41351d", fg="#fde68a")
        else:
            self.account_health.set(
                "Sem pendências de autorização registradas nas contas ativas."
                if accounts
                else "Saúde das contas indisponível nesta consulta."
            )
            self.account_banner.configure(bg=PANEL, fg="#86efac" if accounts else MUTED)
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
            + (
                "\nMotor 3D bloqueado pela proteção; produção não está em execução."
                if data.get("worker_blocked")
                else ""
            )
        )

    def open_video(self, event):
        item = self.videos.identify_row(event.y)
        if item in self.video_ids:
            webbrowser.open("https://www.youtube.com/watch?v=" + self.video_ids[item])

    def auto_refresh(self):
        self.refresh()
        self.root.after(300000, self.auto_refresh)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--tab", choices=["3d", "desempenho"], default=None)
    args = parser.parse_args()
    try:
        root = tk.Tk()
        Monitor(root, initial_tab=args.tab)
        root.mainloop()
    except tk.TclError:
        messagebox.showerror("AutoShorts", "É necessário abrir em uma sessão gráfica.")


if __name__ == "__main__":
    main()
