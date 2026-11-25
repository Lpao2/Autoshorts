#!/usr/bin/env python3
"""AutoShorts G lab: offline PCM mixer without an FFmpeg filter graph.

Only intercepts the vendor's final.wav mix step. Single-source FFmpeg conversions
are bounded; the actual mixing is done using Python's standard-library wave/array.
"""
import array
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave


def log(message):
    path = os.environ.get('AUTOSHORTS_LAB_FFMPEG_LOG')
    if path:
        with open(path, 'a', encoding='utf-8') as f:
            f.write(message + '\n')


def probe_duration(ffprobe, path):
    cp = subprocess.run([ffprobe, '-v', 'error', '-show_entries',
        'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', str(path)],
        capture_output=True, text=True, check=True, timeout=12)
    return float(cp.stdout.strip())


def decode(ffmpeg, src, dst, duration):
    cmd = [ffmpeg, '-nostdin', '-y', '-hide_banner', '-loglevel', 'error',
        '-i', str(src), '-vn', '-t', f'{duration:.5f}', '-ar', '48000', '-ac', '2',
        '-c:a', 'pcm_s16le', str(dst)]
    # The FFmpeg call handles ONE input only, and has no filters or looping.
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=35)
    if proc.returncode != 0:
        raise RuntimeError(f'Decodificação de {src.name} falhou: {proc.stderr[-750:]}')
    if not dst.is_file() or dst.stat().st_size < 1024:
        raise RuntimeError('Decodificação retornou WAV vazio: ' + src.name)


def check_pcm(reader):
    if (reader.getframerate(), reader.getnchannels(), reader.getsampwidth()) != (48000, 2, 2):
        raise RuntimeError('Formato PCM inesperado')


def mix_pcm(voice, effects, music, target, duration):
    frames_target = round(duration * 48000)
    music_pcm = array.array('h')
    with wave.open(str(music), 'rb') as mr:
        check_pcm(mr)
        music_pcm.frombytes(mr.readframes(mr.getnframes()))
    if len(music_pcm) < 2:
        raise RuntimeError('Trilha vazia')
    total_samples = frames_target * 2
    effects_used = music_used = 0
    with wave.open(str(voice), 'rb') as vr, wave.open(str(effects), 'rb') as er:
        check_pcm(vr); check_pcm(er)
        with wave.open(str(target), 'wb') as wr:
            wr.setnchannels(2)
            wr.setsampwidth(2)
            wr.setframerate(48000)
            done = 0
            while done < total_samples:
                want = min(32768, total_samples - done)
                va = array.array('h'); va.frombytes(vr.readframes(want // 2))
                ea = array.array('h'); ea.frombytes(er.readframes(want // 2))
                out = array.array('h')
                for i in range(want):
                    vi = va[i] if i < len(va) else 0
                    ei = ea[i] if i < len(ea) else 0
                    mi = music_pcm[(done + i) % len(music_pcm)]
                    t = (done + i) / (2 * 48000)
                    fade = min(1.0, t / 0.6, max(0.0, (duration - t) / 1.5))
                    # Gentle fixed beds preserve clarity. No dynamic sidechain
                    # (the filter that made the native mixer hang).
                    mixed = round(0.96 * vi + 0.12 * ei + 0.085 * fade * mi)
                    out.append(min(21600, max(-21600, mixed)))
                wr.writeframesraw(out.tobytes())
                effects_used += len(ea)
                music_used += want
                done += want
    return effects_used, music_used


def voice_only(voice, target, duration, ffmpeg):
    # Last-resort LAB audio: do not fail the entire 3D render because effects
    # or a vendor music file can't be decoded. Always retain the narrator.
    decode(ffmpeg, voice, target, duration)


def main():
    args = sys.argv[1:]
    target = Path(args[-1]) if args else Path('')
    real = os.environ['AUTOSHORTS_LAB_REAL_FFMPEG']
    if not (str(target).endswith('/final.wav') and '-filter_complex' in args):
        os.execv(real, [real, *args])
    inputs = [args[i + 1] for i, v in enumerate(args[:-1]) if v == '-i']
    if len(inputs) != 3:
        log('FALHA: final.wav esperava 3 entradas, recebeu ' + str(len(inputs)))
        return 55
    voice, effects, music = map(Path, inputs)
    ffprobe = os.environ['AUTOSHORTS_LAB_FFPROBE']
    ffmpeg = shutil.which('ffmpeg') or real
    try:
        duration = probe_duration(ffprobe, voice)
        if not (10 < duration < 180):
            raise RuntimeError(f'Duração da narração inválida: {duration}')
        with tempfile.TemporaryDirectory(prefix='autoshorts-pcm-v18f-') as t:
            td = Path(t)
            v = td / 'voice.wav'; e = td / 'effects.wav'; m = td / 'music.wav'
            log(f'PREPARAR PCM: narracao={duration:.3f}s; origem={voice}')
            decode(ffmpeg, voice, v, duration)
            try:
                decode(ffmpeg, effects, e, duration)
                decode(ffmpeg, music, m, duration)
                staged = td / 'mixed.wav'
                effects_used, _ = mix_pcm(v, e, m, staged, duration)
                if effects_used == 0:
                    log('AVISO: efeitos vazios; mixagem contém voz e trilha')
                mode = 'pcm_voz_efeitos_trilha'
            except Exception as exc:
                log('FALLBACK: faixas secundarias indisponiveis; voz somente: '
                    + repr(exc))
                staged = td / 'voice-only.wav'
                voice_only(voice, staged, duration, ffmpeg)
                mode = 'voz_somente'
            actual = probe_duration(ffprobe, staged)
            if abs(actual - duration) > 0.15 or staged.stat().st_size < 100000:
                raise RuntimeError('WAV final inválido após mixagem')
            # Atomic replacement on the vendor's temporary filesystem.
            new = target.parent / ('final.lab.' + str(os.getpid()) + '.wav')
            shutil.copy2(staged, new)
            os.replace(new, target)
            log(f'SUCESSO: modo={mode}; final.wav={actual:.3f}s; bytes={target.stat().st_size}')
            return 0
    except Exception as exc:
        log('FALHA PCM: ' + repr(exc))
        return 56

if __name__ == '__main__':
    sys.exit(main())
