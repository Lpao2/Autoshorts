"""Cover checkpoint, portrait camera, and evidence for a rendered Short."""
import hashlib
import json
import re
import struct
from pathlib import Path

MARKER = "cover-delivery-v1.json"
QUESTION_VERSION = 4
WRITING_RULES = (
    "Título (title): escreva uma pergunta natural, curta e específica em português do Brasil. "
    "Nomeie o objeto e o efeito que o vídeo explica. A pergunta deve fazer sentido mesmo sem a imagem. "
    "Exemplos: 'Como o aspirador puxa a sujeira?' e 'Por que o cardan gira mesmo inclinado?'. "
    "Use até 65 caracteres quando possível, sem tags, caixa alta ou promessa extra. "
    "Capa (cover): a mesma pergunta em 3 a 8 palavras, com o objeto identificável e a dúvida clara. "
    "Termine com ?, sem hashtags, Markdown ou palavras-chave soltas. Confirme o título e a capa na revisão. "
)


def portrait_version(out):
    if out is None:
        return 0
    marker = Path(out) / MARKER
    if not marker.is_file():
        return 0
    data = json.loads(marker.read_text())
    if data not in ({"version": 1}, {"version": 2}, {"version": 3}, {"version": QUESTION_VERSION}):
        raise ValueError("Invalid cover delivery checkpoint")
    return data["version"]


def prepare(out):
    from .library_archive import write_json

    out = Path(out)
    version = portrait_version(out)
    if not version and not any(out.glob("writer-*.json")) and not (out / "plan-written.json").exists():
        write_json(out / MARKER, {"version": QUESTION_VERSION})
        return QUESTION_VERSION
    return version


def questions(plan, demonstration=None):
    """Resolve short copy from the approved script and its actual question."""
    def clean(value):
        value = re.sub(r"\s+#[^\s#]+", "", value)
        return " ".join(value.replace("*", "").split()).strip('"“” ')

    def keywords(value):
        return set(re.findall(r"[^\W\d_]{3,}", value.casefold())) - {
            "como", "quando", "sobre", "onde", "qual", "quais", "para", "pela", "pelo",
            "porque", "que", "uma", "sem", "por", "pra", "isso",
        }

    verified = (demonstration or {}).get("question")
    title = verified or clean(plan["title"]) or plan["title"]
    if not title.endswith("?"):
        punctuated = title.rstrip(".!") + "?"
        if len(punctuated) <= 100 and re.match(
            r"^(como|por qu[eê]|(?:o|pra|para) que|qual|quais|onde|quando|quanto|quem)\b", title, re.I
        ):
            title = punctuated
        else:
            opening, end, _ = plan["shots"][0]["text"].partition("?")
            candidate = clean(opening + end)
            if candidate.endswith("?") and len(candidate) <= 100 and ". " not in candidate:
                title = candidate
    cover = clean(plan["cover"])
    if not (
        cover.endswith("?") and 3 <= len(cover.split()) <= 8 and len(cover) <= 53
        and keywords(cover) & keywords(title)
    ):
        cover = title
    return {"title": title, "cover": cover}


def attach_question_cover(scene, value, demonstration, branding):
    """Allow comparisons only for admitted, matching visual states."""
    labels = {
        "shading": ({"text": "NO SOL", "style": "yes"}, {"text": "NA SOMBRA", "style": "no"}),
        "gears": ({"text": "PINHÃO MAIOR"}, {"text": "PINHÃO MENOR"}),
    }
    comparison = labels.get(demonstration["check"]) if demonstration and len(demonstration["states"]) == 2 else None
    config = {
        "headline": questions(value, demonstration)["cover"],
        "shots": [{k: shot[k] for k in ("id", "camera", "target", "action", "gesture")} for shot in value["shots"]],
        "comparison": comparison,
        "channel": {
            "name": branding["name"], "handle": branding["handle"], "logo": branding.get("logo"),
        },
    }
    source = Path(__file__).with_name("assets").joinpath("library-cover-v4.js").read_text()
    return scene + "\n;\n" + source.replace("__QUESTION_COVER_CONFIG__", json.dumps(config, ensure_ascii=True), 1)


def render_contract(episode):
    """Apply the approved cover to pending native jobs with a frozen scene."""
    episode = Path(episode)
    path = episode / "testes/library-build.json"
    if not path.is_file():
        return None
    build = json.loads(path.read_text())
    if build.get("adapter") != "native-library-v1":
        return None
    scene = episode / "cena.js"
    if scene.is_symlink() or hashlib.sha256(scene.read_bytes()).hexdigest() != build["scene_sha256"]:
        raise ValueError("Cover input differs from the approved scene")
    addon = None
    if build.get("cover_portrait_version") != QUESTION_VERSION:
        addon = attach_question_cover("", build["plan"], build.get("demonstration"), build["branding"])
    contract = {"version": QUESTION_VERSION, "addon": addon}
    if build.get("presentation_version", 0) >= 2:
        contract["spoken_cues"] = {"shots": build["plan"]["shots"], "fps": build["script"]["fps"]}
        if (build.get("demonstration") or {}).get("steps"):
            contract["spoken_cues"]["assembly"] = True
        if build.get("writing_version") == 5 and build.get("visual_focus_version"):
            contract["spoken_cues"]["proof_camera"] = True
    return contract


def inspect(path):
    """Require the PNG size the native renderer is supposed to hand off."""
    path = Path(path)
    if path.is_symlink() or not path.is_file() or not 64 <= path.stat().st_size <= 50_000_000:
        raise ValueError("Missing or invalid rendered cover")
    data = path.read_bytes()
    if data[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR" or data[-8:-4] != b"IEND":
        raise ValueError("Rendered cover is not a complete PNG")
    width, height = struct.unpack(">II", data[16:24])
    if (width, height) != (1080, 1920):
        raise ValueError("Rendered cover must be 1080 × 1920")
    return {"sha256": hashlib.sha256(data).hexdigest(), "width": width, "height": height}


def portrait_source(presentation, version=1):
    """Keep the established cover layout while separating its two cameras."""
    anchor = " oldCover.call(this);\n K.render();"
    if presentation.count(anchor) != 1:
        raise ValueError("Cover portrait hook changed")
    source = Path(__file__).with_name("assets").joinpath(f"library-cover-portrait-v{version}.js").read_text()
    crop = "portrait.getContext('2d').drawImage(source,(source.width-side)/2,source.height*.25,side,side,0,0,320,320);"
    if presentation.count(crop) != 1:
        raise ValueError("Cover crop hook changed")
    replacement = (
        "const cx=portraitCenter?(portraitCenter.x+1)*source.width/2:source.width/2;\n"
        " const cy=portraitCenter?(1-portraitCenter.y)*source.height/2:source.height*.25+side/2;\n"
        " portrait.getContext('2d').drawImage(source,cx-side/2,cy-side/2,side,side,0,0,320,320);"
    )
    if version in (2, 3):
        region = "facePixels" if version == 2 else "portraitRegion"
        capture = "portrait.getContext('2d').drawImage(source,left,top,square,square,0,0,320,320);"
        if version == 2:
            capture = (
                f"try {{ {capture} }}"
                "\n finally { for (const mesh of hiddenPortraitMeshes) mesh.visible=true; }"
            )
        replacement = (
            f"const square={region}?.side??side;"
            f"\n const left={region}?{region}.x-square/2:(source.width-square)/2;"
            f"\n const top={region}?{region}.y-square/2:source.height*.25;"
            f"\n {capture}"
        )
    return presentation.replace(anchor, " oldCover.call(this);\n" + source + "\n K.render();", 1).replace(
        crop, replacement, 1
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("episode", type=Path)
    print(json.dumps(render_contract(parser.parse_args().episode)))
