"""Bind saved channel identity to native closing cards; no inference or downloads."""

import base64
import hashlib
import json
import re
from pathlib import Path

from autoshorts.channel_library import ChannelLibrary
from autoshorts.creative_channels import DEFAULT_PROFILES


def resolve(slug, profiles=DEFAULT_PROFILES):
    channel = ChannelLibrary(include_legacy=True).get(slug)
    data = json.loads(Path(profiles).read_text())
    if data.get("schema_version") != 1:
        raise ValueError("Unsupported saved branding registry")
    settings = data["channels"][channel.channel_id]
    handle = settings.get("handle")
    logo = settings.get("logo_data_url")
    if not isinstance(handle, str) or not re.fullmatch(
        r"@[A-Za-z0-9._-]{3,100}", handle
    ):
        raise ValueError("Saved channel handle absent or invalid")
    if not isinstance(logo, str) or not logo.startswith("data:image/png;base64,"):
        raise ValueError("Saved PNG channel photo required")
    image = base64.b64decode(logo.split(",", 1)[1], validate=True)
    if not image.startswith(b"\x89PNG\r\n\x1a\n") or len(image) > 3 * 1024 * 1024:
        raise ValueError("Invalid or oversized channel photo")
    return {
        "channel_id": channel.channel_id,
        "youtube_channel_id": channel.youtube_id,
        "name": channel.name,
        "slug": channel.slug,
        "handle": handle,
        "logo": logo,
        "logo_sha256": hashlib.sha256(image).hexdigest(),
    }


def summary(brand):
    return {k: v for k, v in brand.items() if k != "logo"}
