"""On-demand measurements in the desktop monitor."""

import tkinter as tk
import webbrowser
from datetime import datetime
from queue import Empty, Queue
from threading import Thread
from tkinter import filedialog, ttk
from zipfile import BadZipFile

from autoshorts import shorts_insights as insights


PERIOD_LABELS = {
    "Janela não informada": "unspecified",
    "Desde a publicação": "since_publication",
    "Primeiros 7 dias": "first_7_days",
}
METRIC_LABELS = dict(
    stayed_pct="Ficaram",
    average_seconds="Duração média",
    average_pct="Percentual médio",
    engaged_views="Visualizações engajadas",
)


def duration(value):
    if value is None:
        return "—"
    minutes, seconds = divmod(round(value), 60)
    return f"{minutes}:{seconds:02}"


def metric(name, value):
    if value is None:
        return "—"
    if name == "average_seconds":
        return duration(value)
    if name == "engaged_views":
        return f"{value:,}".replace(",", ".")
    return f"{value:.1f}%".replace(".", ",")


class ShortsInsightsTab:
    def __init__(self, notebook):
        self.frame = ttk.Frame(notebook, padding=10)
        notebook.add(self.frame, text="Desempenho dos Shorts")
        self.results = Queue()
        self.rows = {}
        self.current = None
        controls = ttk.Frame(self.frame)
        controls.pack(fill="x")
        self.update_button = ttk.Button(
            controls, text="Atualizar catálogo", command=self.update
        )
        self.update_button.pack(side="left")
        self.import_button = ttk.Button(
            controls, text="Importar do Studio", command=self.import_data
        )
        self.import_button.pack(side="left", padx=(6, 12))
        self.period = ttk.Combobox(
            controls, values=list(PERIOD_LABELS), state="readonly", width=22
        )
        self.period.set(next(iter(PERIOD_LABELS)))
        self.period.pack(side="left", padx=(0, 8))
        ttk.Label(controls, text="Dados até").pack(side="left", padx=(0, 6))
        self.through = ttk.Entry(controls, width=12)
        self.through.insert(0, datetime.now(insights.BRAZIL).date().isoformat())
        self.through.pack(side="left")
        self.status = tk.StringVar(
            value="Importe uma tabela do Studio ou selecione o Short para adicionar sua curva."
        )
        ttk.Label(
            self.frame, textvariable=self.status, style="Muted.TLabel", padding=(0, 5)
        ).pack(fill="x")

        table = ttk.Frame(self.frame)
        table.pack(fill="both", expand=True)
        columns = (
            "Canal",
            "Vídeo",
            "Duração",
            "Ficaram",
            "Média",
            "% médio",
            "Engajadas",
            "Retenção",
        )
        self.tree = ttk.Treeview(table, columns=columns, show="headings", height=4)
        widths = (112, 260, 65, 68, 65, 73, 84, 158)
        for col, width in zip(columns, widths, strict=True):
            self.tree.heading(col, text=col)
            self.tree.column(
                col, width=width, minwidth=min(width, 65), stretch=col == "Vídeo"
            )
        scrollbar = ttk.Scrollbar(table, command=self.tree.yview)
        scrollbar.pack(side="right", fill="y")
        self.tree.configure(yscrollcommand=scrollbar.set)
        self.tree.pack(fill="both", expand=True)
        self.tree.bind("<<TreeviewSelect>>", self.selection_changed)

        detail = ttk.Frame(self.frame)
        detail.pack(fill="x", pady=(8, 0))
        self.chart = tk.Canvas(
            detail, height=117, width=250, bg="#111827", highlightthickness=0
        )
        self.chart.pack(side="left", fill="both", padx=(0, 12))
        self.chart.bind("<Configure>", self.draw_chart)
        panel = ttk.Frame(detail)
        panel.pack(side="left", fill="both", expand=True)
        self.description = tk.StringVar(
            value="Selecione um vídeo para comparar o gancho e ver as quedas."
        )
        label = ttk.Label(
            panel, textvariable=self.description, justify="left", wraplength=640
        )
        label.pack(anchor="w", fill="x")
        panel.bind(
            "<Configure>",
            lambda event: label.configure(wraplength=max(240, event.width - 6)),
        )
        options = ttk.Frame(panel)
        options.pack(anchor="w", pady=(3, 0))
        self.studio = ttk.Button(
            options, text="Abrir no Studio", command=self.open_studio, state="disabled"
        )
        self.studio.pack(side="left")
        self.watch = ttk.Button(
            options,
            text="Ver trecho da queda",
            command=self.open_drop,
            state="disabled",
        )
        self.watch.pack(side="left", padx=6)
        self.drop_choice = ttk.Combobox(options, width=24, state="disabled")
        self.drop_choice.pack(side="left")
        self.display(insights.load_optional(insights.STATE / "report.json", {}))

    def import_data(self):
        path = filedialog.askopenfilename(
            parent=self.frame, filetypes=[("Dados do Studio", "*.csv *.zip *.json")]
        )
        if path:
            self.update(path)

    def update(self, path=None):
        selected = self.tree.selection()
        video_id = selected[0] if selected else None
        through = self.through.get().strip() or None
        period = PERIOD_LABELS[self.period.get()]
        for button in (self.update_button, self.import_button):
            button.configure(state="disabled")
        self.status.set("Conferindo catálogo e medições…")

        def work():
            try:
                self.results.put(
                    (
                        insights.refresh(
                            path,
                            through=through,
                            period=period,
                            selected_video=video_id,
                        ),
                        None,
                    )
                )
            except (
                OSError,
                ValueError,
                RuntimeError,
                KeyError,
                TypeError,
                BadZipFile,
            ) as error:
                self.results.put((None, str(error)))

        Thread(target=work, daemon=True).start()
        self.frame.after(150, self.poll)

    def poll(self):
        try:
            report, error = self.results.get_nowait()
        except Empty:
            self.frame.after(150, self.poll)
            return
        for button in (self.update_button, self.import_button):
            button.configure(state="normal")
        if error:
            self.status.set(error)
        else:
            self.display(report)

    def display(self, report):
        if not report:
            return
        previous = self.tree.selection()
        self.tree.delete(*self.tree.get_children())
        rows = sorted(
            report.get("videos", []),
            key=lambda row: (not bool(row["measurement"]), not bool(row["retention"])),
        )
        self.rows = {row["video_id"]: row for row in rows}
        for video_id, row in self.rows.items():
            metrics = (row["measurement"] or {}).get("metrics", {})
            self.tree.insert(
                "",
                "end",
                iid=video_id,
                values=(
                    row["channel"],
                    row["title"],
                    duration(row["duration"]),
                    *(metric(key, metrics.get(key)) for key in METRIC_LABELS),
                    row["status"],
                ),
            )
        if self.rows:
            self.tree.selection_set(
                previous[0]
                if previous and previous[0] in self.rows
                else next(iter(self.rows))
            )
            self.selection_changed()
        count = sum(row["measurement"] is not None for row in rows)
        unmatched = len(report.get("unmatched", []))
        self.status.set(
            f"{count} de {len(rows)} vídeos com métricas do Studio."
            + (f" {unmatched} ID(s) sem entrega vinculada." if unmatched else "")
        )

    def selection_changed(self, event=None):
        selected = self.tree.selection()
        self.current = self.rows.get(selected[0]) if selected else None
        self.draw_chart()
        if not self.current:
            self.studio.configure(state="disabled")
            self.watch.configure(state="disabled")
            return
        row = self.current
        self.studio.configure(state="normal")
        self.watch.configure(state="normal" if row["drops"] else "disabled")
        choices = [
            f"{duration(drop['from'])} · {drop['phase']}" for drop in row["drops"]
        ]
        self.drop_choice.configure(
            values=choices, state="readonly" if choices else "disabled"
        )
        self.drop_choice.set(choices[0] if choices else "")
        metrics = (row["measurement"] or {}).get("metrics", {})
        messages = []
        if row["measurement"]:
            messages.append(
                f"Studio até {row['measurement']['through']}. {row['channel']}."
            )
        if baseline := row["comparison"].get("stayed_pct"):
            stayed = metric("stayed_pct", baseline["median"])
            messages.append(
                f"Mediana do gancho em {baseline['videos']} Shorts comparáveis de {stayed}."
            )
            if metrics.get("stayed_pct", baseline["median"]) + 5 < baseline["median"]:
                messages.append(
                    "Gancho abaixo da mediana. Vale rever a pauta e o primeiro plano."
                )
        else:
            messages.append(
                "A comparação usa vídeos do mesmo canal, duração próxima e janela equivalente."
            )
        comparison = " · ".join(
            f"{METRIC_LABELS[key]} {metric(key, baseline['median'])} (n={baseline['videos']})"
            for key, baseline in row["comparison"].items()
            if key != "stayed_pct"
        )
        if comparison:
            messages.append(comparison)
        if curve := row["retention"]:
            description = (
                "Curva aproximada do gráfico"
                if curve["source"] == "studio_chart_estimate"
                else "Curva"
            )
            messages.append(f"{description} até {curve['through']}.")
        for drop in row["drops"]:
            change = f"{drop['drop_pp']:.0f} p.p."
            detail = f"{duration(drop['from'])}–{duration(drop['to'])} · {drop['phase']} · queda de {change}"
            shot = " / ".join(s for s in (drop.get("camera"), drop.get("target")) if s)
            messages.append(detail + (f" · {shot}" if shot else ""))
            if speech := drop.get("speech"):
                messages.append(f"“{speech}”")
        if not row["retention"]:
            messages.append(row["status"] + ".")
        if metrics.get("engaged_views") is not None and metrics["engaged_views"] < 100:
            messages.append(
                "Amostra pequena. Use a queda como pista para revisar o trecho."
            )
        self.description.set("\n".join(messages))

    def draw_chart(self, event=None):
        canvas = self.chart
        canvas.delete("all")
        w, h = max(canvas.winfo_width(), 110), max(canvas.winfo_height(), 80)
        curve = self.current and self.current["retention"]
        if not curve:
            canvas.create_text(w / 2, h / 2, text="Retenção a importar", fill="#aab7c8")
            return
        values = curve["points"]
        top = max(1, *(ratio for _, ratio in values))
        for ratio in (0, 0.5, 1):
            y = h - 16 - ratio / top * (h - 30)
            canvas.create_line(34, y, w - 10, y, fill="#384659")
            canvas.create_text(
                30,
                y,
                text=f"{int(ratio * 100)}%",
                anchor="e",
                fill="#aab7c8",
                font=("DejaVu Sans", 7),
            )
        for drop in self.current["drops"]:
            start = 34 + drop["from"] / self.current["duration"] * (w - 44)
            end = 34 + drop["to"] / self.current["duration"] * (w - 44)
            canvas.create_rectangle(start, 14, end, h - 16, fill="#50374b", outline="")
        line = [
            coord
            for at, ratio in values
            for coord in (34 + at * (w - 44), h - 16 - ratio / top * (h - 30))
        ]
        if len(line) >= 4:
            canvas.create_line(*line, fill="#7fc7fc", width=2)

    def open_studio(self):
        if self.current:
            webbrowser.open(
                f"https://studio.youtube.com/video/{self.current['video_id']}/analytics/hub_engagement"
            )

    def open_drop(self):
        if self.current and self.current["drops"]:
            start = int(
                self.current["drops"][max(0, self.drop_choice.current())]["from"]
            )
            webbrowser.open(
                f"https://www.youtube.com/watch?v={self.current['video_id']}&t={start}s"
            )
