"""AutoShorts C3: contrato de uso visual para produtores locais sem Codex.

Conservador: catalogo verificado != instancia criada; mencao ao namespace
na cena != prova de compatibilidade da peca. Nao renderiza nem autoriza fallback.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import tempfile
from pathlib import Path

from .visual_asset_hook import plan_and_save
from . import shared_visual_assets

SCHEMA = 'autoshorts.local-visual-gate.v1'
SCENE_REF = re.compile(r'\bK\.([A-Za-z_$][\w$]*)\b')


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def atomic_json(path: Path, obj: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=path.parent,
                                     prefix='.visual-c3-', suffix='.tmp', delete=False) as f:
        tmp = Path(f.name)
        try:
            json.dump(obj, f, indent=2, ensure_ascii=False)
            f.write('\n')
            f.flush()
            os.fsync(f.fileno())
        except BaseException:
            tmp.unlink(missing_ok=True)
            raise
    os.replace(tmp, path)


def audit_episode(machine, episode, topic, profile, *, parts, registry=None,
                  approval_file=None, output_root=None):
    """Cria plano e manifesto no episodio (ou em output_root isolado).

    READY depende de aprovação explícita ligada aos hashes de cena/registro.
    Uma aprovação nao converte automaticamente pacotes em API de peça.
    """
    machine, episode = Path(machine), Path(episode)
    if not isinstance(parts, (tuple, list)) or not parts:
        raise ValueError('Partes explícitas obrigatórias para produtor local')
    if len(parts) > 50 or any(not isinstance(p,str) or not p.strip() for p in parts):
        raise ValueError('Lista de partes invalida')
    root = Path(output_root) if output_root is not None else episode
    scene = episode / 'cena.js'
    if not scene.is_file() or scene.stat().st_size > 3_000_000:
        raise FileNotFoundError('Cena ausente ou grande demais: ' + str(scene))
    scene_bytes = scene.read_bytes()
    scene_text = scene_bytes.decode('utf-8')
    plan = plan_and_save(machine, root, topic, profile,
                         required_parts=parts, registry=registry)
    rows = shared_visual_assets.available(machine, registry=Path(registry) if registry else shared_visual_assets.REGISTRY)
    by_ns = {row.get('namespace'): row for row in rows if row.get('namespace')}
    references = sorted({'K.' + m for m in SCENE_REF.findall(scene_text)})
    verified_references = sorted(r for r in references if r in by_ns)
    plan_ns = {r.get('namespace') for p in plan['parts'] for r in p['candidates']}
    referenced_candidates = sorted(set(verified_references) & plan_ns)
    # Somente enumeração estática; não prova invocação, compatibilidade ou uso real.
    parts_status = []
    for p in plan['parts']:
        matched = sorted(c['namespace'] for c in p['candidates']
                         if c.get('namespace') in verified_references)
        parts_status.append({
            'part': p['part'], 'candidate_count': len(p['candidates']),
            'candidate_namespaces_referenced_in_scene': matched,
            'status': 'API_AND_VISUAL_REVIEW_REQUIRED' if matched else
                      'NO_CANDIDATE_REFERENCED_PROCEDURAL_OR_MANUAL_REVIEW_REQUIRED',
            'library_component_proven': False,
        })
    approval_path = Path(approval_file) if approval_file else episode / 'testes/visual-local-aprovacoes.json'
    approved = []
    approval_error = None
    if approval_path.is_file():
        try:
            a = json.loads(approval_path.read_text(encoding='utf-8'))
            if a.get('scene_sha256') != sha(scene_bytes):
                raise ValueError('Aprovação não corresponde ao hash desta cena')
            if a.get('registry_sha256') != plan['registry']['sha256']:
                raise ValueError('Aprovação não corresponde ao registro de assets atual')
            for row in parts_status:
                item = (a.get('parts') or {}).get(row['part'])
                if (not isinstance(item, dict) or item.get('approved') is not True
                        or item.get('decision') not in ('procedural_reviewed', 'library_api_reviewed')
                        or len(str(item.get('justification') or '').strip()) < 20
                        or len(str(item.get('visual_evidence') or '').strip()) < 6):
                    continue
                if item['decision'] == 'library_api_reviewed':
                    ns = item.get('namespace')
                    if ns not in row['candidate_namespaces_referenced_in_scene']:
                        continue
                    if len(str(item.get('api_evidence') or '').strip()) < 8:
                        continue
                approved.append(row['part'])
        except (ValueError, TypeError, OSError, json.JSONDecodeError) as exc:
            approval_error = str(exc)
    pending = [p['part'] for p in parts_status if p['part'] not in approved]
    result = {
        'schema': SCHEMA,
        'status': 'C3_READY_REVIEWED' if not pending else 'C3_REVIEW_REQUIRED',
        'topic': topic,
        'profile': plan['profile'],
        'episode_source': str(episode),
        'scene_sha256': sha(scene_bytes),
        'registry_sha256': plan['registry']['sha256'],
        'registry_verified_entries': plan['registry']['verified_entries'],
        'selected_presenter': plan['presenter']['selected'],
        'referenced_verified_namespaces': verified_references,
        'matched_candidate_references': referenced_candidates,
        'parts': parts_status,
        'approved_parts': approved,
        'pending_parts': pending,
        'approval_file': str(approval_path),
        'approval_error': approval_error,
        'limitations': [
            'Referencia estatica K.X nao garante uso efetivo nem API compativel',
            'Registro RUNTIME_PASS valida pacote, nao uma peca especifica',
            'Fallback procedural nunca aprovado automaticamente',
            'Nao instala modelos, nao escreve cena, nao usa Codex, nao publica',
        ],
    }
    atomic_json(root / 'testes/visual-local-c3.json', result)
    return result


def main(argv=None):
    p = argparse.ArgumentParser(description='C3 local: audita bibliotecas e exige aprovacao de usos visuais')
    p.add_argument('--machine', type=Path, default=Path.home()/'Desktop/maquina-preguica-3d')
    p.add_argument('--episodio', type=Path, required=True)
    p.add_argument('--tema', required=True)
    p.add_argument('--channel-id', required=True)
    p.add_argument('--channel-name', default='Canal local')
    p.add_argument('--peca', action='append', required=True)
    p.add_argument('--registry', type=Path, default=None)
    p.add_argument('--saida', type=Path, default=None,
                   help='Pasta para plano isolado, sem escrever no episodio')
    p.add_argument('--aprovacoes', type=Path, default=None)
    args = p.parse_args(argv)
    result = audit_episode(args.machine, args.episodio, args.tema,
        {'name':args.channel_name,'channel_id':args.channel_id}, parts=args.peca,
        registry=args.registry, output_root=args.saida, approval_file=args.aprovacoes)
    print(json.dumps({k:result[k] for k in ('status','episode_source',
         'registry_verified_entries','matched_candidate_references','pending_parts',
         'approval_error')}, ensure_ascii=False, indent=2))
    # Retorno 3 e' pendencia de revisao (nao erro tecnico).
    return 0 if result['status']=='C3_READY_REVIEWED' else 3

if __name__ == '__main__':
    raise SystemExit(main())
