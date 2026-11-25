"""Benchmark manual offline, cinco chamadas no máximo, sem aprovação vocal automática."""
import argparse
import array
import hashlib
import html
import importlib
import json
import math
import os
from pathlib import Path
import random
import re
import sys
import time
import traceback
import wave

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parents[2]
CANON = ["O que interrompeu a enxurrada? Um terraco agricola desacelera a agua e permite que parte dela se infiltre.", "A engrenagem maior gira mais devagar, mas transmite mais torque."]
INPUTS = [CANON[0].split('? ')[0] + '?', CANON[0].split('? ')[1], CANON[0], CANON[1], "A engrenagem maior gira mais devagar. mas transmite mais torque."]
# Ponto seguido de minúscula preserva rigorosamente a sequência de palavras.

def words(s):
    return re.findall(r'[^\W_]+', s, re.UNICODE)

def integrity():
    pairs = [(CANON[0], ' '.join(INPUTS[:2])), (CANON[0], INPUTS[2]), (CANON[1], INPUTS[3]), (CANON[1], INPUTS[4])]
    rows = []
    for canonical, candidate in pairs:
        if words(canonical) != words(candidate):
            raise ValueError('Sequência de palavras alterada')
        rows.append(dict(canonical=canonical, input=candidate, canonical_sha256=hashlib.sha256(canonical.encode()).hexdigest(), words_exact=True, characters_exact=canonical == candidate))
    return rows

def save(path, data):
    with path.open('x', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write('\n')

def measure(path, threshold=-42):
    with wave.open(str(path)) as f:
        if f.getnchannels() != 1 or f.getsampwidth() != 2:
            raise ValueError('Exige PCM16 mono')
        sr = f.getframerate()
        samples = array.array('h', f.readframes(f.getnframes()))
    if sys.byteorder != 'little':
        samples.byteswap()
    step = max(1, round(sr * .005))
    limit = 32768 * 10 ** (threshold / 20)
    spans, start = [], None
    for lo in range(0, len(samples), step):
        silent = max(map(abs, samples[lo:lo+step]), default=0) <= limit
        if silent and start is None:
            start = lo
        if not silent and start is not None:
            spans.append((start, lo)); start = None
    if start is not None:
        spans.append((start, len(samples)))
    pauses = [dict(start_s=a/sr, end_s=b/sr, duration_ms=(b-a)*1000/sr, edge=a == 0 or b == len(samples)) for a,b in spans if (b-a)/sr >= .05]
    return dict(duration_s=len(samples)/sr, sample_rate=sr, threshold_dbfs=threshold, window_ms=5, minimum_pause_ms=50, pauses=pauses, sha256=hashlib.sha256(path.read_bytes()).hexdigest())

def guard(out):
    """Audit hook: rede/processos proibidos; gravações Python apenas nesta execução."""
    def inside(p):
        if isinstance(p, int): return True
        return Path(os.fsdecode(p)).resolve().is_relative_to(out)
    def audit(event, args):
        if event.startswith(('socket.connect', 'socket.bind', 'socket.getaddrinfo')) or event in ('subprocess.Popen', 'os.system', 'os.posix_spawn'):
            raise PermissionError('Benchmark proíbe rede e subprocessos: ' + event)
        if event == 'open':
            p, mode, flags = args
            if ((isinstance(mode, str) and any(c in mode for c in 'wax+')) or flags & (os.O_WRONLY | os.O_RDWR | os.O_CREAT)) and not inside(p):
                raise PermissionError('Gravação fora da execução: ' + str(p))
        if event in ('os.mkdir', 'os.remove', 'os.rmdir', 'os.rename', 'os.link', 'os.symlink'):
            for p in args[:2] if event in ('os.rename', 'os.link', 'os.symlink') else args[:1]:
                if not inside(p): raise PermissionError('Mutação externa: ' + str(p))
    sys.addaudithook(audit)

def run(out, synthesize):
    out = out.resolve()
    if not out.is_relative_to(ROOT) or out == ROOT:
        raise ValueError('Saída deve ser subpasta nova do harness')
    out.mkdir(exist_ok=False)
    save(out/'integridade.json', integrity())
    cfg = json.loads((REPO/'config/production/tts-ptbr-v03.json').read_text())
    reference = Path('/home/lpao/tts-lab/referencias')/(cfg['reference']+'.wav')
    weights = [Path(cfg['model_dir'])/n for n in ('ve.pt','t3_pt_br.safetensors','s3gen.pt','grapheme_mtl_merged_expanded_v1.json')]
    params = cfg['direction']['perfis']['explicacao']
    report = dict(status='not_generated', human_review='pendente', calls=0, seed=42, device='cpu', params=params, inputs=INPUTS, target_gap_ms=cfg['direction']['pausas_ms']['pergunta_exclamacao'], metrics={}, errors=[])
    mapping = {'teste1': {'X': 'B', 'Y': 'A'}, 'teste2': {'X': 'A', 'Y': 'B'}}
    save(out/'mapeamento.json', mapping)
    try:
        if not synthesize: raise RuntimeError('Síntese não solicitada')
        missing = [str(p) for p in weights+[reference] if not p.is_file()]
        if missing: raise FileNotFoundError('Recursos ausentes: '+repr(missing))
        report['resources_sha256'] = {str(p): hashlib.sha256(p.read_bytes()).hexdigest() for p in weights+[reference]}
        # Bibliotecas podem criar caches apenas sob a saída nova.
        for key in ('HF_HOME','XDG_CACHE_HOME','NUMBA_CACHE_DIR','MPLCONFIGDIR','TORCH_HOME','TMPDIR'):
            os.environ[key] = str(out/'runtime'/key)
            Path(os.environ[key]).mkdir(parents=True, exist_ok=False)
        os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1', CUDA_VISIBLE_DEVICES='', PYTHONDONTWRITEBYTECODE='1')
        sys.dont_write_bytecode = True
        guard(out)
        sys.path.insert(0, str(REPO/'src/autoshorts/vendor/tts_ptbr_v03'))
        lab = importlib.import_module('tts_lab')
        tts = importlib.import_module('tts_v03')
        import torch
        import numpy as np
        import soundfile as sf
        from types import SimpleNamespace
        torch.set_num_threads(4)
        model = lab.load_chatterbox(SimpleNamespace(engine='chatterbox-ptbr', model_dir=Path(cfg['model_dir']), device='cpu'))
        report['runtime_version'] = torch.__version__
        for i, text in enumerate(INPUTS):
            if report['calls'] >= 5: raise RuntimeError('Limite de chamadas')
            random.seed(42); np.random.seed(42); torch.manual_seed(42)
            report['calls'] += 1
            started = time.monotonic()
            with torch.inference_mode():
                audio = model.generate(text, language_id='pt', audio_prompt_path=str(reference), **params)
            path = out/f'raw-{i+1}.wav'
            sf.write(str(path), audio.detach().cpu().squeeze().numpy(), model.sr, subtype='PCM_16')
            m = measure(path)
            if m['duration_s'] < .35: raise ValueError('Áudio curto')
            report['metrics'][path.name] = dict(**m, generation_seconds=time.monotonic()-started)
            print('Gerado', path.name, flush=True)
        # A junção não é uma nova geração. Nunca reduz silêncio natural.
        tts.join_pcm([out/'raw-1.wav',out/'raw-2.wav'], [report['target_gap_ms']],out/'teste1-Y.wav', -42)
        for source, dest in [('raw-3.wav','teste1-X.wav'),('raw-4.wav','teste2-X.wav'),('raw-5.wav','teste2-Y.wav')]:
            with (out/dest).open('xb') as f: f.write((out/source).read_bytes())
        for p in out.glob('teste*.wav'): report['metrics'][p.name] = measure(p)
        raw = [tts._read_pcm_mono(out/f'raw-{i}.wav') for i in (1,2)]
        edges = [tts._silence_edges(data, sr, -42) for sr,data in raw]
        natural = (edges[0][1]+edges[1][0])*1000/raw[0][0]
        report['question_answer_boundary'] = dict(natural_edge_silence_ms=natural, inserted_ms=max(0,report['target_gap_ms']-natural), measured_total_ms=max(natural,report['target_gap_ms']))
        report['status'] = 'generated_pending_listening'
    except Exception as exc:
        report['status'] = 'failed'
        report['errors'].append(dict(type=type(exc).__name__, message=str(exc), traceback=traceback.format_exc()))
    save(out/'resultado.json', report)
    rows = []
    for i, canonical in enumerate(CANON, 1):
        cells = []
        for label in ('X','Y'):
            name = f'teste{i}-{label}.wav'
            cells.append(f'<td>{label}<br><audio controls preload="none" src="{name}"></audio></td>' if report['status']=='generated_pending_listening' else f'<td>{label}: indisponível; consulte resultado.json</td>')
        rows.append('<tr><td>'+html.escape(canonical)+'</td>'+''.join(cells)+'</tr>')
    with (out/'comparar.html').open('x',encoding='utf-8') as f:
        f.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Escuta cega X/Y</title><style>body{font:18px system-ui;max-width:1000px;margin:40px auto}td{padding:20px;border:1px solid #ccc}audio{width:280px}</style><h1>Escuta X/Y</h1><p>Avaliação humana pendente. Ouça sem consultar o mapeamento. Compare naturalidade, conclusão da pergunta, entrada da resposta e foco em “mais devagar” / “mais torque”. Volume e silêncio não comprovam ênfase. Registre preferência e justificativa; nenhuma variante está aprovada.</p><table>'+''.join(rows)+'</table><p>Pausas acústicas são estimativas sem alinhamento de palavras.</p></html>')
    print(json.dumps(dict(status=report['status'],calls=report['calls'],errors=[e['message'] for e in report['errors']]),ensure_ascii=False))
    return report

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output',type=Path,required=True)
    p.add_argument('--synthesize',action='store_true')
    a = p.parse_args()
    result = run(a.output,a.synthesize)
    raise SystemExit(0 if result['status'] == 'generated_pending_listening' else 2)
