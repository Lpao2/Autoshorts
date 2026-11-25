"""AutoShorts C2: preflight visual plan for existing creative_episode generator.

No models, publishing, rendering or TTS. Package candidates are suggestions,
not proof of geometrical API compatibility. Never enable procedural fallback.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import tempfile
import unicodedata
from pathlib import Path

from autoshorts.visual_asset_planner import plan_episode

SCHEMA = 'autoshorts.visual-hook.v1'


def _norm(s):
    return unicodedata.normalize('NFKD', str(s)).encode('ascii','ignore').decode('ascii').lower()


def suggest_parts(topic):
    """Lexical suggestions only; do not infer absent real parts from semantics."""
    topic = str(topic)
    splits = re.split(r'[,;/]|\s+(?:com|sem|mais|e)\s+', topic, flags=re.I)
    parts = []
    seen = set()
    for raw in splits:
        part = re.sub(r'\s+', ' ', raw).strip(' .:-')
        if len(part) < 4 or len(part) > 90: continue
        # Remove only generic lead-in wording, without claiming physical compatibility.
        part = re.sub(r'^(?:como|porque|por que|o que e|entenda|conheca)\s+', '', part, flags=re.I)
        part = part.strip()
        if len(part) < 4: continue
        key = _norm(part)
        if key not in seen:
            seen.add(key); parts.append(part)
    return parts[:10]


def _atomic_json(path, obj):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=str(path.parent),
                                     prefix='.asset-plan-', suffix='.tmp', delete=False) as fp:
        tmp = Path(fp.name)
        try:
            json.dump(obj, fp, ensure_ascii=False, indent=2)
            fp.write('\n')
            fp.flush(); os.fsync(fp.fileno())
        except BaseException:
            tmp.unlink(missing_ok=True)
            raise
    os.replace(tmp, path)


def plan_and_save(machine, root, topic, profile, *, required_parts=None, registry=None):
    root = Path(root)
    parts = list(required_parts) if required_parts is not None else suggest_parts(topic)
    plan = plan_episode(Path(machine), topic, profile, required_parts=parts, registry=registry)
    plan['hook'] = {
        'schema': SCHEMA,
        'status': 'PREFLIGHT_CANDIDATES_REQUIRE_API_REVIEW',
        'required_parts_source': 'explicit' if required_parts is not None else 'lexical_topic_suggestions',
        'automatic_geometry_use': False,
        'automatic_procedural_fallback': False,
        'automatic_publication': False,
    }
    _atomic_json(root / 'testes/visual-asset-plan.json', plan)
    return plan


def prompt_guidance(plan):
    """Short and conservative; prompt must not claim that a part is ready to use."""
    env = plan['environment']
    lines = [
        '\n\n### PLANO DE RECURSOS VISUAIS C2 — CATALOGO EXISTENTE',
        'Plano de consulta: testes/visual-asset-plan.json. Nao e certificado de compatibilidade.',
        'PRIORIDADE: reutilize pacote com API comprovada; depois componha recursos compatíveis;'
        ' só use geometria nova quando documentar a lacuna e revisar a qualidade.',
        'Nao invente chamadas de namespaces de pacotes nem trate nome parecido como API de peça.',
        f"Ambiente candidato: {json.dumps(env.get('catalog_candidate'), ensure_ascii=False)}; "
        f"estado={env.get('status')}; exige compatibilidade visual/tematica.",
        'Apresentadores validados: ' + json.dumps(plan['presenter'].get('selected',[]), ensure_ascii=False),
        'Acoes existentes (confirmar contrato): ' + json.dumps(plan['shared_actions'].get('selected', [])[:8],ensure_ascii=False),
    ]
    for part in plan['parts'][:10]:
        candidates=[{'namespace':item.get('namespace'), 'id':item.get('assignment_id')}
                    for item in part['candidates'][:3]]
        lines.append(f"Peca sugerida '{part['part']}': {part['status']}; "
                     f"pacotes para avaliar: {json.dumps(candidates,ensure_ascii=False)}. "
                     'Nenhuma API interna validada automaticamente.')
    lines += [
        'Se a peça não estiver realmente exportada por um pacote, documente a lacuna no plano da cena.',
        'Os candidatos do catálogo NÃO autorizam alteração de bibliotecas, publicação ou substituição silenciosa.',
    ]
    return '\n'.join(lines) + '\n'


def prepare_and_append(prompt, *, machine, root, topic, profile, visual_selection=None):
    """Hook before authoring; not a renderer and not a no-Codex scene generator."""
    if not isinstance(prompt, str): raise TypeError('context must be text')
    plan = plan_and_save(machine, root, topic, profile)
    # The existing code owns visual-selection.json. Do not override it.
    if visual_selection is not None:
        expected = (visual_selection.get('environment') or {}).get('assignment_id')
        actual = (plan.get('environment',{}).get('catalog_candidate') or {}).get('assignment_id')
        if expected != actual:
            raise RuntimeError('Visual selection differs from preflight plan: review catalog before generation')
    return prompt + prompt_guidance(plan)


def main(argv=None):
    parser = argparse.ArgumentParser(description='C2 visual planning (without Codex, TTS, rendering, uploads)')
    parser.add_argument('--machine', type=Path, default=Path.home()/'Desktop/maquina-preguica-3d')
    parser.add_argument('--tema', required=True)
    parser.add_argument('--channel-id', required=True, help='ID real do perfil; nao inventar IDs')
    parser.add_argument('--channel-name', default='canal definido pelo usuario')
    parser.add_argument('--saida', type=Path, required=True, help='Pasta para o resultado, nao episodio existente')
    parser.add_argument('--peca', action='append', default=None, help='Pode informar varias vezes')
    args = parser.parse_args(argv)
    if args.saida.exists() and any(args.saida.iterdir()):
        parser.error('Pasta de saida deve estar vazia para evitar sobrescrita')
    plan = plan_and_save(args.machine, args.saida, args.tema,
                         {'name':args.channel_name, 'channel_id':args.channel_id},
                         required_parts=args.peca)
    print(json.dumps({'status':'C2_PREFLIGHT_OK',
                      'plan':str(args.saida/'testes/visual-asset-plan.json'),
                      'verified':plan['registry']['verified_entries'],
                      'candidates':[(p['part'],len(p['candidates'])) for p in plan['parts']],
                      'no_codex':True,'no_render':True}, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
