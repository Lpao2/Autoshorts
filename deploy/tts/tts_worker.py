"""Persistent model worker. Stdout is reserved for JSON protocol, logs go to stderr."""

import argparse
import contextlib
import importlib.metadata
import io
import json
import os
import random
import resource
import sys
import time
from pathlib import Path


def send(data):
    sys.stdout.write(json.dumps(data) + "\n")
    sys.stdout.flush()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", required=True, choices=["chatterbox", "kokoro"])
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--backend", choices=["legacy", "ptbr-v03"], default="legacy")
    args = parser.parse_args()
    # Stay offline: only use models already installed on this worker.
    os.environ.setdefault("HF_HUB_OFFLINE", "1")
    os.environ.setdefault("TQDM_DISABLE", "1")
    os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
    start = time.monotonic()
    with contextlib.redirect_stdout(sys.stderr):
        import numpy as np
        import soundfile as sf
        import torch

        torch.set_num_threads(args.threads)
        torch.set_num_interop_threads(1)
        if args.engine == "chatterbox":
            if args.backend == "ptbr-v03":
                sys.path.insert(0, "/home/lpao/Documents/ChatGPT/Autoshorts/src")
                from autoshorts import ptbr_v03

                model = ptbr_v03.load_model()
            else:
                from chatterbox.mtl_tts import ChatterboxMultilingualTTS

                model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
            # Restore initial conditioning when returning from a reference voice.
            default_conditionals = model.conds
            version = (
                ptbr_v03.settings()["version"]
                if args.backend == "ptbr-v03"
                else importlib.metadata.version("chatterbox-tts")
            )
        else:
            from kokoro import KPipeline

            model = KPipeline(lang_code="p", repo_id="hexgrad/Kokoro-82M", device="cpu")
            version = importlib.metadata.version("kokoro")
    send(
        dict(
            status="ready",
            engine=args.engine,
            pid=os.getpid(),
            model_version=version,
            load_seconds=time.monotonic() - start,
        )
    )
    for line in sys.stdin:
        request = json.loads(line)
        start = time.monotonic()
        cpu_start = time.process_time()
        try:
            if args.engine == "chatterbox" and args.backend == "ptbr-v03":
                with contextlib.redirect_stdout(sys.stderr), torch.inference_mode():
                    model.conds = default_conditionals
                    detail = ptbr_v03.synthesize(model, request, request["output"])
                send(
                    dict(
                        status="ok",
                        request_id=request["request_id"],
                        engine=args.engine,
                        generation_seconds=time.monotonic() - start,
                        cpu_seconds=time.process_time() - cpu_start,
                        max_rss_kb=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
                        model_version=detail["model_version"],
                        **{k: v for k, v in detail.items() if k != "model_version"},
                    )
                )
                continue
            if "seed" in request:
                random.seed(request["seed"])
                np.random.seed(request["seed"])
                torch.manual_seed(request["seed"])
            with contextlib.redirect_stdout(sys.stderr), torch.inference_mode():
                if args.engine == "chatterbox":
                    model.conds = default_conditionals
                    options = dict(
                        language_id="pt",
                        exaggeration=request["exaggeration"],
                        temperature=request["temperature"],
                        cfg_weight=request["cfg_weight"],
                    )
                    if request.get("reference"):
                        options["audio_prompt_path"] = request["reference"]
                    audio = (
                        model.generate(request["input"], **options)
                        .squeeze()
                        .detach()
                        .cpu()
                        .numpy()
                    )
                    sr = model.sr
                else:
                    voice = (
                        request["voice"] if request["voice"] != "default" else "pm_alex"
                    )
                    chunks = [
                        result.audio.detach().cpu().numpy()
                        for result in model(
                            request["input"], voice=voice, speed=request["speed"]
                        )
                        if result.audio is not None
                    ]
                    if not chunks:
                        raise ValueError("No Kokoro audio generated")
                    audio = np.concatenate(chunks)
                    sr = 24000
                if (
                    not np.isfinite(audio).all()
                    or len(audio) < sr * 0.1
                    or np.max(np.abs(audio)) < 0.0001
                ):
                    raise ValueError("Empty/non-finite audio")
                output = Path(request["output"])
                if args.engine == "chatterbox" and request["speed"] != 1:
                    import subprocess

                    buffer = io.BytesIO()
                    sf.write(buffer, audio, sr, format="WAV", subtype="PCM_16")
                    subprocess.run(
                        [
                            "ffmpeg",
                            "-nostdin",
                            "-v",
                            "error",
                            "-y",
                            "-i",
                            "pipe:0",
                            "-af",
                            f"atempo={request['speed']}",
                            str(output),
                        ],
                        input=buffer.getvalue(),
                        check=True,
                        timeout=30,
                    )
                else:
                    sf.write(output, audio, sr, format="WAV", subtype="PCM_16")
            send(
                dict(
                    status="ok",
                    request_id=request["request_id"],
                    generation_seconds=time.monotonic() - start,
                    cpu_seconds=time.process_time() - cpu_start,
                    max_rss_kb=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
                    audio_seconds=len(audio) / sr,
                    engine=args.engine,
                    model_version=version,
                )
            )
        except Exception as error:
            print(
                json.dumps(
                    dict(
                        event="model_failure",
                        error=type(error).__name__,
                        message=str(error),
                    )
                ),
                file=sys.stderr,
                flush=True,
            )
            send(
                dict(
                    status="error",
                    request_id=request["request_id"],
                    error=type(error).__name__,
                )
            )


if __name__ == "__main__":
    main()
