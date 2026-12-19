"""Trilha composta para cada episódio a partir da própria linha do tempo.

A música segue a estrutura que o vídeo já tem (timeline.json):
- gancho:   curiosa e leve, sem bateria, crescendo até o primeiro corte;
- falha_N:  groove tenso em tom menor; no `congela` a música freia como fita
            parando e fica muda até o conserto;
- conserto: volta em tom maior com impacto e batida forte no `m2-encaixe`;
- virada:   crescendo (chimbal em semicolcheias, riser) e um respiro antes do fecho;
- fecho:    a parte mais cheia, com brilho;
- cta:      acorde final suave.
Cada seção começa a contar compassos no próprio início, então o tempo forte
cai exatamente no corte. Andamento e tom variam por canal (semente do slug).

Síntese própria em numpy (sem amostras de terceiros), 48 kHz estéreo.
"""
import hashlib
import json
import wave
from pathlib import Path

import numpy as np

SR = 48000
VERSION = 1

# acordes em semitons a partir da tônica (C=0); notas da tríade/tétrade
CHORDS = {
    "gancho": [(9, (0, 3, 7, 14)), (5, (0, 4, 7, 11)), (0, (0, 4, 7, 14)), (7, (0, 5, 7, 10))],   # Am9 Fmaj7 Cadd9 Gsus
    "falha": [(9, (0, 3, 7)), (5, (0, 4, 7)), (2, (0, 3, 7)), (4, (0, 4, 7))],                  # Am F Dm E
    "conserto": [(0, (0, 4, 7)), (7, (0, 4, 7)), (9, (0, 3, 7)), (5, (0, 4, 7))],               # C G Am F
    "virada": [(2, (0, 3, 7)), (4, (0, 4, 7)), (5, (0, 4, 7)), (7, (0, 4, 7, 10))],             # Dm E F G7
    "fecho": [(0, (0, 4, 7, 11)), (5, (0, 4, 7, 9)), (9, (0, 3, 7, 10)), (7, (0, 4, 7))],       # Cmaj7 F6 Am7 G
    "cta": [(0, (0, 4, 7, 14)), (5, (0, 4, 7)), (0, (0, 4, 7, 11))],
}
PENTA = (0, 2, 4, 7, 9, 12, 14, 16)


def kind_of(plano):
    for prefix in ("falha", "conserto"):
        if plano.startswith(prefix):
            return prefix
    return plano if plano in CHORDS else "conserto"


def seed_for(slug):
    return int(hashlib.sha256(("trilha-v1:" + slug).encode()).hexdigest()[:12], 16)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


class Score:
    def __init__(self, total, slug):
        rng = np.random.default_rng(seed_for(slug))
        self.rng = rng
        self.bpm = float(rng.choice([96, 100, 104, 108, 112]))
        self.key = int(rng.choice([-3, -2, 0, 2, 3, 5]))
        self.beat = 60.0 / self.bpm
        self.n = int((total + 1.0) * SR)
        self.buses = {name: np.zeros((self.n, 2), np.float32) for name in ("music", "drums")}
        self.log = []

    # ---------------------------------------------------------- utilidades --
    def put(self, bus, t, sig, pan=0.0, gain=1.0):
        i = int(round(t * SR))
        if i >= self.n or i + len(sig) <= 0:
            return
        if i < 0:
            sig, i = sig[-i:], 0
        sig = sig[: self.n - i] * gain
        left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.buses[bus][i:i + len(sig), 0] += sig * left
        self.buses[bus][i:i + len(sig), 1] += sig * right

    @staticmethod
    def env(n, attack, decay):
        t = np.arange(n) / SR
        a = np.minimum(1.0, t / max(attack, 1e-4))
        return (a * np.exp(-t / max(decay, 1e-4))).astype(np.float32)

    @staticmethod
    def tone(freq, dur, harmonics=((1, 1.0),), phase=0.0):
        t = np.arange(int(dur * SR)) / SR
        out = np.zeros_like(t)
        for h, amp in harmonics:
            if freq * h < SR / 2.2:
                out += amp * np.sin(2 * np.pi * freq * h * t + phase * h)
        return out.astype(np.float32)

    def noise(self, dur):
        return self.rng.standard_normal(int(dur * SR)).astype(np.float32)

    @staticmethod
    def smooth(x, k):
        if k <= 1:
            return x
        kernel = np.ones(k, np.float32) / k
        return np.convolve(x, kernel, mode="same").astype(np.float32)

    # --------------------------------------------------------- instrumentos --
    def kick(self, t, vol=1.0):
        n = int(0.32 * SR)
        tt = np.arange(n) / SR
        freq = 45 + 85 * np.exp(-tt / 0.035)
        sig = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-tt / 0.16)
        click = self.noise(0.006) * 0.25
        sig[: len(click)] += click
        self.put("drums", t, sig.astype(np.float32), 0, 0.9 * vol)

    def hat(self, t, vol=1.0, open_=False):
        dur = 0.18 if open_ else 0.045
        n = self.noise(dur)
        hp = np.diff(np.diff(n, prepend=0), prepend=0)  # agudos
        self.put("drums", t, hp * self.env(len(hp), 0.001, dur / 3), 0.25, 0.10 * vol)

    def clap(self, t, vol=1.0):
        n = self.noise(0.22)
        band = np.diff(self.smooth(n, 6), prepend=0) * 3
        e = self.env(len(n), 0.002, 0.07)
        body = self.tone(190, 0.22) * self.env(len(n), 0.001, 0.04)
        self.put("drums", t, band * e + 0.4 * body, -0.1, 0.32 * vol)

    def bass(self, t, midi, dur, vol=1.0):
        sig = self.tone(hz(midi), dur, ((1, 1.0), (2, 0.25), (3, 0.08)))
        sig = np.tanh(1.6 * sig) * self.env(len(sig), 0.008, dur * 0.7)
        self.put("music", t, sig, 0, 0.34 * vol)

    def pluck(self, t, midi, vol=1.0, pan=0.0, decay=0.28, bright=1.0):
        h = ((1, 1.0), (2, 0.35 * bright), (3, 0.18 * bright), (5, 0.06 * bright))
        sig = self.tone(hz(midi), decay * 3, h) * self.env(int(decay * 3 * SR), 0.004, decay)
        self.put("music", t, sig, pan, 0.11 * vol)

    def bell(self, t, midi, vol=1.0, pan=0.0):
        sig = self.tone(hz(midi), 1.6, ((1, 1.0), (2.76, 0.35), (5.4, 0.12))) * self.env(int(1.6 * SR), 0.002, 0.45)
        self.put("music", t, sig, pan, 0.10 * vol)

    def pad(self, t, notes, dur, vol=1.0, bright=1.0):
        if dur <= 0.05:
            return
        n = int(dur * SR)
        e = np.minimum(1.0, np.arange(n) / (0.35 * SR)) * np.minimum(1.0, (n - np.arange(n)) / (0.3 * SR))
        for i, midi in enumerate(notes):
            for detune, pan in ((-0.07, -0.5), (0.07, 0.5)):
                h = ((1, 1.0), (2, 0.3 * bright), (3, 0.12 * bright))
                sig = self.tone(hz(midi + detune), dur, h, phase=i) * e
                self.put("music", t, sig.astype(np.float32), pan, 0.035 * vol)

    def riser(self, start, end, vol=1.0):
        dur = end - start
        if dur <= 0.2:
            return
        n = self.noise(dur)
        prog = np.linspace(0, 1, len(n)) ** 2
        bright = np.diff(n, prepend=0)
        sig = (n * (1 - prog) * 0.3 + bright * prog) * prog
        tt = np.arange(len(n)) / SR
        sweep = np.sin(2 * np.pi * np.cumsum(220 + 880 * (tt / dur) ** 2) / SR) * prog * 0.25
        self.put("music", start, (sig * 0.5 + sweep).astype(np.float32), 0, 0.22 * vol)

    def impact(self, t, vol=1.0):
        n = int(1.2 * SR)
        tt = np.arange(n) / SR
        boom = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-tt / 0.08)) / SR) * np.exp(-tt / 0.5)
        crash = self.noise(1.2) * np.exp(-tt / 0.35)
        crash = np.diff(crash, prepend=0)
        self.put("drums", t, (0.9 * boom + 0.35 * crash).astype(np.float32), 0, 0.55 * vol)

    def reverse_swell(self, end, dur=0.9, vol=1.0):
        n = self.noise(dur)
        sig = np.diff(n, prepend=0) * np.linspace(0, 1, len(n)) ** 3
        self.put("drums", end - dur, sig.astype(np.float32), 0, 0.18 * vol)

    # ------------------------------------------------------------- seções --
    def chord_at(self, kind, bar):
        root, shape = CHORDS[kind][bar % len(CHORDS[kind])]
        return root + self.key, shape

    def section(self, kind, start, end, *, downbeat=None):
        """Fill [start, end) with the section's groove; bars count from `downbeat`."""
        downbeat = start if downbeat is None else downbeat
        bar_len = 4 * self.beat
        bar = 0
        while downbeat + bar * bar_len < end:
            t0 = downbeat + bar * bar_len
            root, shape = self.chord_at(kind, bar)
            notes = [48 + root + s for s in shape]
            bar_end = min(t0 + bar_len, end)
            last_bar = t0 + bar_len >= end
            if kind == "gancho":
                self.pad(t0, notes, bar_end - t0, 0.8, bright=0.6)
                for k in range(8):
                    tb = t0 + k * self.beat / 2
                    if tb < end:
                        self.pluck(tb, notes[k % len(notes)] + 12, 0.55 + 0.05 * bar, (k % 2) - 0.5, 0.22, 0.7)
            elif kind == "falha":
                self.pad(t0, [n - 12 for n in notes], bar_end - t0, 0.9, bright=0.4)
                for k in range(8):
                    tb = t0 + k * self.beat / 2
                    if tb >= end:
                        break
                    self.bass(tb, 36 + root, self.beat / 2 * 0.9, 0.8 if k % 2 else 1.0)
                    if k % 2:
                        self.hat(tb, 0.8)
                for k in (0, 2):
                    if t0 + k * self.beat < end:
                        self.kick(t0 + k * self.beat, 0.75)
                for k, step in enumerate((0, 3, 6)):
                    tb = t0 + step * self.beat / 2
                    if tb < end:
                        self.pluck(tb, notes[k % len(notes)] + 12, 0.5, 0.4 - 0.4 * k, 0.18, 0.5)
            elif kind in ("conserto", "fecho"):
                full = 1.25 if kind == "fecho" else 1.0
                self.pad(t0, notes, bar_end - t0, 0.8 * full, bright=1.0)
                for k in range(4):
                    tb = t0 + k * self.beat
                    if tb >= end:
                        break
                    self.kick(tb, 0.85 * full)
                    self.bass(tb, 36 + root + (7 if k == 2 else 0), self.beat * 0.85, full)
                    if k in (1, 3):
                        self.clap(tb, full)
                    self.hat(tb + self.beat / 2, full)
                    self.pluck(tb + self.beat / 2, notes[(k + 1) % len(notes)] + 12, 0.6 * full, 0.3 * (-1) ** k, 0.2, 1.0)
                melody = self.rng.choice(len(PENTA), 4)
                for k, idx in enumerate(melody):
                    tb = t0 + (0.5 + k * 1.0) * self.beat
                    if tb < end and self.rng.random() < (0.8 if kind == "fecho" else 0.55):
                        self.bell(tb, 72 + self.key + PENTA[idx], 0.7 * full, 0.35)
            elif kind == "virada":
                self.pad(t0, notes, bar_end - t0, 0.9, bright=0.8)
                steps = 16 if last_bar else 8
                for k in range(steps):
                    tb = t0 + k * bar_len / steps
                    if tb >= end:
                        break
                    self.hat(tb, 0.6 + 0.4 * k / steps)
                    if k % (steps // 4) == 0:
                        self.kick(tb, 0.8)
                        self.bass(tb, 36 + root, self.beat * 0.8)
                    if last_bar and k >= steps // 2:
                        self.clap(tb, 0.35 + 0.5 * k / steps)
            elif kind == "cta":
                self.pad(t0, notes, bar_end - t0, 0.9, bright=0.7)
                self.bell(t0, 72 + root, 0.8)
            bar += 1

    def tape_stop(self, t, length=0.45):
        """Música freia como fita parando em `t` e fica muda depois."""
        i0, i1 = int((t - length) * SR), int(t * SR)
        if i0 <= 0 or i1 > self.n:
            return
        for name, bus in self.buses.items():
            seg = bus[i0:i1].copy()
            rate = np.linspace(1.0, 0.0, len(seg)) ** 1.3
            pos = np.cumsum(rate)
            pos = pos[pos < len(seg) - 1]
            out = np.zeros_like(seg)
            for ch in range(2):
                out[: len(pos), ch] = np.interp(pos, np.arange(len(seg)), seg[:, ch])
            out *= np.linspace(1, 0, len(out))[:, None]
            bus[i0:i1] = out
            bus[i1:] = 0  # o resto é preenchido depois pelas seções seguintes

    def silence(self, start, end, fade=0.03):
        """Respiro de verdade: corta também o decaimento das notas anteriores."""
        i0, i1 = int(start * SR), min(int(end * SR), self.n)
        f = min(int(fade * SR), i0)
        for bus in self.buses.values():
            bus[i0 - f:i0] *= np.linspace(1, 0, f)[:, None]
            bus[i0:i1] = 0

    def render(self):
        mix = self.buses["music"] + self.buses["drums"]
        rms = np.sqrt(np.mean(mix[mix != 0] ** 2)) if np.any(mix) else 1.0
        mix *= 10 ** (-20 / 20) / max(rms, 1e-6)  # ~-20 dBFS RMS na parte tocada
        peak = np.max(np.abs(mix))
        if peak > 0.95:
            mix *= 0.95 / peak
        return mix


def plan(timeline):
    """Sections with their music actions, from the episode timeline."""
    frases = timeline["frases"]
    sons = timeline.get("sons", [])
    out = []
    for i, f in enumerate(frases):
        start = f["inicio"] if i else 0.0
        end = frases[i + 1]["inicio"] if i + 1 < len(frases) else timeline["total"]
        kind = kind_of(f.get("plano", ""))
        inside = [s for s in sons if start <= s["em"] < end]
        section = {"plano": f.get("plano"), "kind": kind, "start": start, "end": end}
        if kind == "falha":
            freeze = next((s["em"] for s in inside if s["nome"] in ("congela", "m2-falhou")), None)
            section["freeze"] = freeze
        if kind == "conserto":
            snap = next((s["em"] for s in inside if s["nome"] == "m2-encaixe"), None)
            section["downbeat"] = snap if snap and snap - start < 3.0 else start + 0.6
        if kind == "fecho":
            section["sparkles"] = [s["em"] for s in inside if s["nome"] == "brilho"]
        out.append(section)
    return out


def compose(timeline, slug):
    total = float(timeline["total"])
    score = Score(total, slug)
    sections = plan(timeline)
    for i, s in enumerate(sections):
        nxt = sections[i + 1] if i + 1 < len(sections) else None
        kind = s["kind"]
        if kind == "falha" and s.get("freeze"):
            score.section("falha", s["start"], s["freeze"] + 0.05)
            score.tape_stop(s["freeze"])
        elif kind == "conserto":
            score.reverse_swell(s["downbeat"], min(0.9, s["downbeat"] - s["start"] + 0.3))
            score.impact(s["downbeat"])
            score.section("conserto", s["downbeat"], s["end"], downbeat=s["downbeat"])
        elif kind == "virada":
            stop = s["end"] - 0.35  # respiro antes do fecho
            score.section("virada", s["start"], stop)
            score.riser(max(s["start"], stop - 3.0), stop, 1.2)
            score.silence(stop, s["end"])
        elif kind == "fecho":
            score.impact(s["start"], 1.1)
            score.section("fecho", s["start"], s["end"])
            for t in s.get("sparkles", []):
                score.bell(t, 84 + score.key, 0.9)
        else:
            score.section(kind, s["start"], s["end"])
        if kind == "gancho" and nxt:
            score.riser(max(0.0, nxt["start"] - 2.2), nxt["start"], 0.9)
        score.log.append({k: (round(v, 3) if isinstance(v, float) else v) for k, v in s.items()})
    audio = score.render()
    # fade final
    tail = int(1.5 * SR)
    end = int(total * SR)
    audio[max(0, end - tail):end] *= np.linspace(1, 0, min(tail, end))[:, None]
    audio[end:] = 0
    meta = {"version": VERSION, "slug": slug, "bpm": score.bpm, "key_offset": score.key, "sections": score.log}
    return audio[:end], meta


def write_wav(path, audio):
    pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def compose_episode(episode, slug, out_wav):
    timeline = json.loads((Path(episode) / "timeline.json").read_text())
    audio, meta = compose(timeline, slug)
    write_wav(out_wav, audio)
    return meta
