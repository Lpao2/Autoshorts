"""Curate the m2 sound set: Earshot (royalty-free licence) + Openverse CC0 picks.

Reads only the downloaded sources, writes processed OGG files to an output folder and
a manifest with provenance, licence and checksums."""
import hashlib, json, os, re, subprocess, sys, tempfile, zipfile
from pathlib import Path

SRC = Path.home() / "Downloads/autoshorts-sfx-fontes"
OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
EARSHOT = {
    "whoosh": ["Whooshes/Whoosh Thick 1", "Whooshes/Whoosh Thick 2", "Swish/Swoosh By Fast", "Swish/Swish Lo 2"],
    "falhou": ["Comedy/Slide Whistle Down A", "Comedy/Slide Whistle Down B"],
    "chiado": ["Electric/Neon Buzz Fizzle"],
    "chocalho": ["Industrl/Electric Motor Rattle"],
    "goteja": ["Liquids/Liquid Slosh A"],
    "racha": ["Glass/Glass Break Small A", "Glass/Glass Break Small C"],
    "desliga": ["Industrl/Mech Power Dn A", "Industrl/Mech Power Dn D"],
    "faisca": ["Electric/Power Zap", "Electric/Arc Short"],
    "liga": ["Industrl/Electric Motor On", "Industrl/Mech Power Up"],
    "encaixe": ["Switches/Breaker Switch 1", "Switches/Breaker Switch 2"],
    "vapor": ["Gases/Air Pneumatic A", "Gases/Air Short A"],
    "pecas": [],  # two metal impacts from Impacts/, chosen by name below
}
MAX = {"whoosh": 1.2, "falhou": 1.7, "chiado": 2.0, "chocalho": 1.8, "goteja": 2.5, "racha": 1.6, "desliga": 2.4,
       "faisca": 1.8, "liga": 2.6, "encaixe": 0.9, "virada": 2.2, "pecas": 2.0, "gelo": 1.6, "vapor": 2.0}
EARSHOT_LICENSE = ("The Designer's Choice Royalty Free SFX Library License (Earshot SFX Collection, G17 Audio / "
                   "Paul Urmson): worldwide, non-exclusive, perpetual, royalty-free use in videos and commercial "
                   "projects; no resale of the sounds and no claim of authorship.")

def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, check=True)

def peak(path):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "volumedetect", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    m = re.search(r"max_volume: (-?[\d.]+) dB", err)
    return float(m.group(1)) if m else None

def levels(path):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "volumedetect", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    p = re.search(r"max_volume: (-?[\d.]+) dB", err)
    m = re.search(r"mean_volume: (-?[\d.]+) dB", err)
    return (float(p.group(1)) if p else None), (float(m.group(1)) if m else None)

def process(source, cat, dest):
    with tempfile.TemporaryDirectory() as tmp:
        mid = os.path.join(tmp, "mid.wav")
        flt = (f"aformat=sample_rates=48000:channel_layouts=mono,silenceremove=start_periods=1:start_threshold=-50dB,"
               f"atrim=0:{MAX[cat]},afade=t=out:st={max(0, MAX[cat] - 0.12):.2f}:d=0.12")
        run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(source), "-af", flt, mid])
        p, m = levels(mid)
        # Same perceived level for every variation, without clipping the transients.
        gain = min(-20.0 - m, -1.0 - p) if p is not None and m is not None else 0.0
        run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", mid, "-af", f"volume={gain:.2f}dB",
             "-c:a", "libvorbis", "-q:a", "4", "-ar", "48000", "-ac", "1", str(dest)])
    dur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(dest)]).stdout)
    return dur

manifest, counters = [], {}
def add(cat, source, origin):
    counters[cat] = counters.get(cat, 0) + 1
    name = f"m2-{cat}-{counters[cat]}"
    dest = OUT / (name + ".ogg")
    dur = process(source, cat, dest)
    manifest.append({"nome": name, "categoria": cat, "duracao": round(dur, 3),
                     "sha256": hashlib.sha256(dest.read_bytes()).hexdigest(), **origin})
    print(name, round(dur, 2), origin.get("titulo"))

z = zipfile.ZipFile(SRC / "earshot/earshot-sfx.zip")
members = {n.rsplit(".", 1)[0]: n for n in z.namelist() if not n.endswith("/")}
impacts = sorted(k for k in members if k.startswith("Impacts/") and re.search(r"metal|clank|junk|crash", k, re.I))[:2]
EARSHOT["pecas"] = impacts
with tempfile.TemporaryDirectory() as tmp:
    for cat, keys in EARSHOT.items():
        for key in keys:
            if key not in members:
                print("missing in pack:", key); continue
            src = Path(tmp) / "src.aif"
            src.write_bytes(z.read(members[key]))  # read by member, never extract by archive path
            add(cat, src, {"fonte": "Earshot SFX Collection (itch.io, The Designer's Choice)", "titulo": key,
                           "licenca": EARSHOT_LICENSE, "url": "https://nicholasjudy567.itch.io/the-designers-choice-earshot"})
for row in json.loads((SRC / "openverse/escolhidos.json").read_text()):
    cat = "liga" if row["categoria"] == "motor" else row["categoria"]
    add(cat, Path(row["arquivo"]), {"fonte": "Openverse / " + row["source"], "titulo": row["title"], "autor": row["creator"],
                                    "licenca": "CC0 " + str(row["license_version"]), "url": row["foreign_landing_url"]})
(OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
print(len(manifest), "sons")
