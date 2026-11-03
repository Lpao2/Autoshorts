import re
"""Official Venice REST client. Paid requests are never automatically retried."""

import base64
import json
import os
import subprocess
from decimal import Decimal
from pathlib import Path

import requests

from autoshorts.creative.identities import validate_prompts
from autoshorts.creative.video_workflow import VideoWorkflow, duration_plan

API = "https://api.venice.ai/api/v1"
TEXT_MODEL = "deepseek-v4-1-flash-uncensored"
VIDEO_MODEL = "wan-3-0-image-to-video"
SYSTEM = (
    "Produce visual generation prompts from the supplied brief. "
    "Return ONLY a JSON object with image_prompt and motion_prompt strings. "
    "Image prompt: describe one coherent scene, composition, lighting and style. "
    "Motion prompt: a coherent 15-second action and camera movement, preserving "
    "the scene and subject identity. Follow the supplied guidelines. "
    "Do not add unrelated characters, speech, subtitles or narration."
)


def load_key():
    key = os.environ.get("VENICE_API_KEY", "").strip()
    if not key:
        path = Path(
            os.environ.get(
                "AUTOSHORTS_VENICE_KEY_FILE",
                "/srv/autoshorts/config/venice-creative.key",
            )
        )
        if path.is_file():
            if path.stat().st_mode & 0o077:
                raise ValueError("Credencial Venice precisa de permissão 0600.")
            key = path.read_text().strip()
    if not key:
        try:
            key = subprocess.run(
                [
                    "secret-tool",
                    "lookup",
                    "application",
                    "autoshorts",
                    "service",
                    "venice-codex",
                ],
                capture_output=True,
                text=True,
                timeout=10,
                check=True,
            ).stdout.strip()
        except (OSError, subprocess.SubprocessError):
            pass
    if not key:
        raise ValueError(
            "Credencial Venice ausente; configure VENICE_API_KEY "
            "ou AUTOSHORTS_VENICE_KEY_FILE."
        )
    return key


class VeniceHTTPError(RuntimeError):
    def __init__(self, status_code):
        self.status_code = status_code
        super().__init__(f"Venice HTTP {status_code}.")


class VeniceClient:
    def __init__(self, key=None):
        self.key = key

    def request(self, endpoint, payload=None, *, auth=True):
        headers = {"Accept": "application/json"}
        if auth:
            headers["Authorization"] = "Bearer " + (self.key or load_key())
        try:
            response = requests.request(
                "GET" if payload is None else "POST",
                API + endpoint,
                json=payload,
                headers=headers,
                timeout=(15, 300),
                allow_redirects=False,
            )
        except requests.RequestException:
            raise RuntimeError(
                "Conexão Venice interrompida; não reenviar geração."
            ) from None
        if not 200 <= response.status_code < 300:
            # Do not log provider error bodies, tokens, signed URLs or user prompts.
            raise VeniceHTTPError(response.status_code)
        return response

    def json(self, endpoint, payload=None, *, auth=True):
        return self.request(endpoint, payload, auth=auth).json()


def validate_config(config):
    for field in ("prompt_inicial", "diretrizes"):
        if not isinstance(config.get(field), str) or not config[field].strip():
            raise ValueError(f"Preencha {field} no arquivo de configuração.")
    if config.get("aspect_ratio", "3:4") not in ("3:4", "9:16"):
        raise ValueError("aspect_ratio: use 3:4 ou 9:16.")
    duration_plan(config)
    if config.get("image_model", "chroma") != "chroma":
        raise ValueError("Modelo de imagem de teste: chroma.")
    if config.get("video_model", VIDEO_MODEL) != VIDEO_MODEL:
        raise ValueError("Modelo de vídeo não homologado nesta configuração.")
    if config.get("resolution", "720p") not in ("720p", "1080p", "768P"):
        raise ValueError("Resolução: use 720p, 1080p ou 768P.")
    if not isinstance(config.get("audio", True), bool):
        raise ValueError("audio deve ser true ou false.")
    if config.get("text_model", TEXT_MODEL) != TEXT_MODEL:
        raise ValueError("Modelo de texto de teste não homologado.")
    if len(json.dumps(config).encode()) > 12000:
        raise ValueError("Brief muito longo para este teste.")
    return config


def text_messages(config):
    fields = {
        k: config.get(k, "") for k in ("prompt_inicial", "diretrizes", "movimento")
    }
    duration, parts = duration_plan(config)
    fields["duration"] = duration
    fields["clip_duration"] = parts[0]
    system = SYSTEM.replace("15-second", parts[0].replace("s", "-second"))
    if config.get("persona"):
        card = config["persona"]
        fields["identidade_protegida"] = card["identidade"]
        fields["travas"] = card["travas"]
        system = (
            "Return ONLY JSON with scene_prompt and motion_prompt strings in English. "
            "Refine the scene and action only. identidade_protegida is immutable "
            "reference data: never rewrite, translate, restate or contradict it. "
            "Do not describe permanent physical characteristics in your output; "
            "the application prepends the original identity verbatim. "
            "Respect travas. Scene may describe clothing, setting, pose and light. "
            "Motion describes a coherent 15-second action without changing identity."
        )
    system = system.replace("15-second", parts[0].replace("s", "-second"))
    return [
        {"role": "system", "content": system},
        {"role": "user", "content": json.dumps(fields, ensure_ascii=False)},
    ]


def preflight(client, config):
    validate_config(config)
    catalogs = {}
    for kind in ("text", "image", "video"):
        catalogs[kind] = {
            m["id"]: m for m in client.json("/models?type=" + kind, auth=False)["data"]
        }
    text = catalogs["text"][config.get("text_model", TEXT_MODEL)]["model_spec"]
    image = catalogs["image"]["chroma"]["model_spec"]
    video = catalogs["video"][VIDEO_MODEL]["model_spec"]
    limits = video["constraints"]
    duration, parts = duration_plan(config)
    if any(part not in limits["durations"] for part in parts) or (
        config.get("resolution", "720p") not in limits["resolutions"]
    ):
        raise ValueError("O catálogo não oferece mais a duração/resolução solicitada.")
    if image.get("offline") or video.get("offline") or text.get("offline"):
        raise ValueError("Um dos modelos está offline.")
    clip_quotes = []
    for part in parts:
        response = client.json(
            "/video/quote",
            {"model": VIDEO_MODEL, "duration": part,
             "resolution": config.get("resolution", "720p")},
            auth=False,
        )["quote"]
        price = response[part] if isinstance(response, dict) else response
        clip_quotes.append(float(price))
    quote = sum(Decimal(str(price)) for price in clip_quotes)
    image_cost = Decimal(str(image["pricing"]["generation"]["usd"]))
    # Conservative text token allowance based on UTF-8 bytes plus output cap.
    text_input = len(json.dumps(text_messages(config)).encode())
    pricing = text["pricing"]
    text_cap = (
        text_input * Decimal(str(pricing["input"]["usd"]))
        + 768 * Decimal(str(pricing["output"]["usd"]))
    ) / Decimal(1_000_000)
    maximum = quote + image_cost + text_cap
    return {
        "image_usd": float(image_cost),
        "video_usd": float(quote),
        "text_estimate_upper_usd": float(text_cap),
        "estimated_total_usd": float(maximum),
        "duration": duration,
        "clip_quotes_usd": clip_quotes,
        "image_credits": 1,
        "video_credits": int(duration[:-1]) * 13,
        "estimated_media_credits": 1 + int(duration[:-1]) * 13,
        "resolution": config.get("resolution", "720p"),
        "audio_generated": True,
    }


def write_private(path, content):
    temporary = path.with_suffix(path.suffix + ".part")
    with temporary.open("wb") as stream:
        stream.write(content)
        stream.flush()
        os.fsync(stream.fileno())
    temporary.chmod(0o600)
    temporary.replace(path)


class VeniceAdapters:
    def __init__(self, client, config, save, poll_seconds=10, max_polls=90):
        self.client, self.config, self.save = client, config, save
        self.poll_seconds, self.max_polls = poll_seconds, max_polls

    def mapping(self):
        return {
            "venice_rewrite": self.rewrite,
            "venice_images": self.image,
            "venice_video": self.video,
        }

    def rewrite(self, data, folder):
        ultimo = None
        for tentativa in range(3):
            try:
                response = self.client.json(
                    "/chat/completions",
                    {
                        "model": self.config.get("text_model", TEXT_MODEL),
                        "messages": text_messages(self.config),
                        "max_tokens": 4096,
                        "temperature": 0.5,
                        "response_format": {"type": "json_object"},
                    },
                )
                mensagem = response["choices"][0]["message"]
                content = (mensagem.get("content") or "").strip()
                if not content:
                    # Modelo de raciocinio pode devolver tudo em reasoning_content.
                    achado = re.search(
                        r"\{.*\}", mensagem.get("reasoning_content") or "", re.S
                    )
                    content = achado.group(0).strip() if achado else ""
                if not content:
                    raise ValueError(
                        "resposta vazia: " + json.dumps(response)[:400]
                    )
                if content.startswith("```"):
                    content = content.split("```")[1]
                    content = content[4:] if content.lower().startswith("json") else content
                prompts = json.loads(content.strip())
                scene_key = "scene_prompt" if self.config.get("persona") else "image_prompt"
                for key in (scene_key, "motion_prompt"):
                    if not isinstance(prompts.get(key), str) or not prompts[key].strip():
                        raise ValueError("Resposta de texto inválida.")
                if self.config.get("persona"):
                    card = self.config["persona"]
                    scene = prompts["scene_prompt"]
                    quality = self.config["diretrizes"]
                    identity = card["identidade"]
                    scene = " ".join(scene.replace(identity, "").replace(quality, "").replace("..", ".").split()).strip(" .,;")
                    prompts = {
                        "slug": card["slug"],
                        "identidade": identity,
                        "travas": card["travas"],
                        "scene_prompt": scene,
                        "qualidade": quality,
                        "image_prompt": limpar(
                            identity + ". " + scene + anatomia(scene) + ". " + quality
                        ),
                        "motion_prompt": identity
                        + ". Preserve these fixed traits: "
                        + "; ".join(card["travas"])
                        + ". "
                        + prompts["motion_prompt"],
                        "identity_review": "REQUIRES_VISUAL_REVIEW",
                    }
                    validate_prompts(self.config, prompts)
                write_private(
                    folder / "prompts.json",
                    json.dumps(prompts, ensure_ascii=False, indent=2).encode(),
                )
                return {
                    "text": json.dumps(prompts, ensure_ascii=False),
                    "files": ["prompts.json"],
                    "usage": response.get("usage"),
                }
            except (ValueError, KeyError, IndexError) as exc:
                ultimo = exc
                __import__("time").sleep(1 + tentativa)
        raise ValueError(f"Rewrite falhou apos 3 tentativas: {ultimo}")

    def prompts(self, data):
        prompts = json.loads(data["steps"]["venice_rewrite"]["text"])
        if self.config.get("persona"):
            validate_prompts(self.config, prompts)
        return prompts

    def image(self, data, folder):
        if self.config.get("base"):
            return self.base_edit(data, folder)
        prompt = self.prompts(data)["image_prompt"]
        if len(prompt) > 7500:
            raise ValueError("Prompt final excede o limite do Chroma.")
        width, height = (
            (768, 1024)
            if self.config.get("aspect_ratio", "3:4") == "3:4"
            else (576, 1024)
        )
        response = self.client.json(
            "/image/generate",
            {
                "model": "chroma",
                "prompt": prompt,
                "width": width,
                "height": height,
                "steps": 30,
                "variants": 1,
                "format": "png",
                "safe_mode": self.config.get("safe_mode", False),
                **({"seed": self.config["persona"]["seed"]} if self.config.get("persona") else {}),
                **(
                    {"negative_prompt": negativos(self.prompts(data)["image_prompt"])}
                    if negativos(self.prompts(data)["image_prompt"])
                    else {}
                ),
                "hide_watermark": True,
                "return_binary": False,
            },
        )
        raw = response if isinstance(response, bytes) else base64.b64decode(response["images"][0], validate=True)
        if not raw.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError("A geração não retornou PNG.")
        write_private(folder / "image.png", raw)
        if negativos(self.prompts(data)["image_prompt"]):
            corte = folder / "corte.png"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-i", str(folder / "image.png"),
                    "-vf", "crop=iw:ih*0.76:0:ih*0.24",
                    str(corte),
                ],
                check=True,
            )
            corte.replace(folder / "image.png")
        return {"files": ["image.png"], "usage": {"model": "chroma"}}


    def base_edit(self, data, folder):
        card = self.config["persona"]
        arquivo = card["bases"][self.config["base"]]["arquivo"]
        with open(arquivo, "rb") as fh:
            imagem = base64.b64encode(fh.read()).decode()
        extras = [
            base64.b64encode(open(card["bases"][nome]["arquivo"], "rb").read()).decode()
            for nome in ("frente", "costas", "genital")
            if nome != self.config["base"]
        ]
        response = self.client.json(
            "/image/multi-edit",
            {
                "modelId": "qwen-edit-uncensored",
                "images": [imagem, *extras],
                "prompt": self.prompts(data)["image_prompt"]
                + ". keep the exact same camera distance, crop and framing as the first image",
                "output_format": "png",
                "resolution": "2K",
                "safe_mode": self.config.get("safe_mode", False),
            },
        )
        raw = response if isinstance(response, bytes) else base64.b64decode(response["images"][0], validate=True)
        if not raw.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError("A edição não retornou PNG.")
        write_private(folder / "image.png", raw)
        return {"files": ["image.png"], "usage": {"model": "qwen-edit-uncensored"}}

    def video(self, data, folder):
        return VideoWorkflow(self, data, folder).run()


NUDEZ = ("fully nude", "nude but for", "panties pulled to the side", "nothing but jewelry")

def anatomia(scene):
    """Garante vocabulario genital quando ha nudez, sem duplicar."""
    low = scene.lower()
    if not any(k in low for k in NUDEZ):
        return ""
    if "vulva" in low or "labia" in low:
        return ""
    return (
        " pubic area fully exposed with no clothing over it, vulva and inner labia"
        " clearly visible, neat short trimmed strip."
    )


def limpar(text):
    """Remove metadados e pontuacao duplicada antes de enviar ao modelo."""
    text = re.sub(r"\s*intensity:\s*(soft|moderate|intense)", "", text)
    text = re.sub(r"\.{2,}", ".", text)
    return re.sub(r"\s{2,}", " ", text).strip()


def negativos(scene):
    """Bloqueia rosto quando o enquadramento pede cabeca fora."""
    low = scene.lower()
    if "out of frame" in low or "no face" in low or "head out" in low:
        return "face, eyes, nose, mouth, lips, chin, head"
    return None
