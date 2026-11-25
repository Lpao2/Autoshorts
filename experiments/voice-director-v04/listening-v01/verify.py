"""Verificação somente de artefatos; não carrega o modelo nem sintetiza."""
import hashlib
import json
from pathlib import Path
import wave

root = Path(__file__).resolve().parent
run = root/'run-02'
r = json.loads((run/'resultado.json').read_text())
assert r['status'] == 'generated_pending_listening'
assert r['calls'] == 5 and not r['errors']
assert len(list(run.glob('raw-*.wav'))) == 5
assert len(list(run.glob('teste*.wav'))) == 4
for name, metric in r['metrics'].items():
    p = run/name
    assert hashlib.sha256(p.read_bytes()).hexdigest() == metric['sha256']
    with wave.open(str(p)) as f:
        assert f.getnchannels() == 1 and f.getsampwidth() == 2
        assert abs(f.getnframes()/f.getframerate()-metric['duration_s']) < 1e-8
assert all(x['words_exact'] for x in json.loads((run/'integridade.json').read_text()))
page = (run/'comparar.html').read_text()
assert 'href="mapeamento.json"' not in page and 'raw-' not in page
assert '"X": "A"' not in page and '"X": "B"' not in page
for i in (1,2):
    for label in ('X','Y'):
        assert f'teste{i}-{label}.wav' in page
mapping = json.loads((run/'mapeamento.json').read_text())
assert all(set(pair.values()) == {'A','B'} for pair in mapping.values())
result = dict(status='artifact_checks_passed', human_review='pendente', checks=['five_calls','four_comparative_wavs','pcm16_mono','sha256','measured_durations','input_integrity','blind_html_links','separate_mapping'], note='Não comprova integridade da fala, naturalidade, ênfase ou qualidade premium.')
with (root/'verificacao.json').open('x',encoding='utf-8') as f:
    json.dump(result,f,ensure_ascii=False,indent=2)
print(json.dumps(result,ensure_ascii=False))
