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
TEXT_MODEL = "mistral-small-3-2-24b-instruct"
VIDEO_MODEL = "minimax-h3-max-image-to-video"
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
    if config.get("resolution", "768P") != "768P":
        raise ValueError("Resolução de teste: 768P.")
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
        "768P" not in limits["resolutions"]
    ):
        raise ValueError("O catálogo não oferece mais a duração/resolução solicitada.")
    if image.get("offline") or video.get("offline") or text.get("offline"):
        raise ValueError("Um dos modelos está offline.")
    clip_quotes = [
        float(
            client.json(
                "/video/quote",
                {
                    "model": VIDEO_MODEL,
                    "duration": part,
                    "resolution": "768P",
                },
                auth=False,
            )["quote"]
        )
        for part in parts
    ]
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
        "resolution": "768P",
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
        response = self.client.json(
            "/chat/completions",
            {
                "model": self.config.get("text_model", TEXT_MODEL),
                "messages": text_messages(self.config),
                "max_tokens": 768,
                "temperature": 0.5,
                "response_format": {"type": "json_object"},
            },
        )
        prompts = json.loads(response["choices"][0]["message"]["content"])
        scene_key = "scene_prompt" if self.config.get("persona") else "image_prompt"
        for key in (scene_key, "motion_prompt"):
            if not isinstance(prompts.get(key), str) or not prompts[key].strip():
                raise ValueError("Resposta de texto inválida.")
        if self.config.get("persona"):
            card = self.config["persona"]
            scene = prompts["scene_prompt"]
            quality = self.config["diretrizes"]
            identity = card["identidade"]
            prompts = {
                "slug": card["slug"],
                "identidade": identity,
                "travas": card["travas"],
                "scene_prompt": scene,
                "qualidade": quality,
                "image_prompt": identity + ". " + scene + ". " + quality,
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

    def prompts(self, data):
        prompts = json.loads(data["steps"]["venice_rewrite"]["text"])
        if self.config.get("persona"):
            validate_prompts(self.config, prompts)
        return prompts

    def image(self, data, folder):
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
                "steps": 10,
                "variants": 1,
                "format": "png",
                "safe_mode": True,
                "return_binary": False,
            },
        )
        raw = base64.b64decode(response["images"][0], validate=True)
        if not raw.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError("A geração não retornou PNG.")
        write_private(folder / "image.png", raw)
        return {"files": ["image.png"], "usage": {"model": "chroma"}}

    def video(self, data, folder):
        return VideoWorkflow(self, data, folder).run()
