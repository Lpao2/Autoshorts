"""Offline semantic planning. Standard library only; no model or production imports."""
import argparse
import hashlib
import json
from pathlib import Path

VERSION = '0.4.0'
TRANSITIONS = ('continuidade', 'pergunta_resposta', 'descoberta', 'contraste',
               'conclusao', 'observacao_visual')
FUNCTIONS = ('pergunta', 'explicacao', 'descoberta', 'contraste', 'conclusao',
             'observacao_visual')
REVIEW = ('pendente', 'revisar', 'aprovado', 'rejeitado')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def keys(value, expected):
    require(type(value) is dict and set(value) == set(expected),
            'Campos ausentes ou desconhecidos: ' + str(expected))


def nonempty(value):
    return type(value) is str and bool(value.strip())


def digest(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def validate_policy(policy):
    keys(policy, TRANSITIONS)
    for limits in policy.values():
        require(type(limits) is list and len(limits) == 2 and
                all(type(x) is int for x in limits) and
                0 <= limits[0] <= limits[1] <= 3000, 'Faixa de pausa invalida')


def validate(plan, originals):
    """Compare against trusted external originals, not just a self-reported hash."""
    keys(plan, ('schema_version', 'pause_policy_ms', 'blocks'))
    require(plan['schema_version'] == VERSION, 'Versao incompativel')
    validate_policy(plan['pause_policy_ms'])
    require(type(plan['blocks']) is list and len(plan['blocks']) == len(originals)
            and len(originals) > 0, 'Quantidade de blocos invalida')
    ids = set()
    for i, (block, original) in enumerate(zip(plan['blocks'], originals)):
        keys(block, ('id', 'original_text', 'original_sha256', 'discourse_function',
                     'emphasis', 'next_transition', 'segmentation', 'human_review'))
        require(nonempty(block['id']) and block['id'] not in ids, 'ID invalido')
        ids.add(block['id'])
        require(nonempty(original) and block['original_text'] == original and
                block['original_sha256'] == digest(original),
                'Texto original alterado (comparacao exata UTF-8)')
        require(block['discourse_function'] in FUNCTIONS, 'Funcao invalida')
        emphasis = block['emphasis']
        keys(emphasis, ('text', 'start', 'end', 'rationale'))
        start, end = emphasis['start'], emphasis['end']
        require(type(start) is int and type(end) is int and
                0 <= start < end <= len(original) and
                original[start:end] == emphasis['text'] and
                nonempty(emphasis['text']) and nonempty(emphasis['rationale']),
                'Enfase deve ser trecho exato, com offsets Unicode')
        segment = block['segmentation']
        keys(segment, ('strategy', 'rationale', 'segments'))
        require(segment['strategy'] == 'preservar_bloco' and
                nonempty(segment['rationale']) and
                segment['segments'] == [original], 'Segmentacao alterou o bloco')
        transition = block['next_transition']
        if i == len(originals) - 1:
            require(transition is None, 'Ultimo bloco nao tem proxima fala')
        else:
            keys(transition, ('type', 'pause_rationale', 'candidate_range_ms',
                              'application', 'listening_status'))
            kind = transition['type']
            require(kind in TRANSITIONS, 'Transicao invalida')
            require(transition['candidate_range_ms'] == plan['pause_policy_ms'][kind]
                    and nonempty(transition['pause_rationale']) and
                    transition['application'] == 'nao_aplicada' and
                    transition['listening_status'] == 'pendente',
                    'Pausa deve ser hipotese configurada, nao audio aplicado')
        review = block['human_review']
        keys(review, ('status', 'reviewer', 'notes', 'audio_evaluation'))
        require(review['status'] in REVIEW and type(review['notes']) is str and
                (review['reviewer'] is None or nonempty(review['reviewer'])) and
                review['audio_evaluation'] == 'pendente', 'Revisao invalida')
        require(review['status'] == 'pendente' or
                (nonempty(review['reviewer']) and nonempty(review['notes'])),
                'Revisao exige responsavel e notas')
    return plan


def build(fixture, policy):
    """Semantic decisions are explicit curated annotations, not inferred truth."""
    validate_policy(policy)
    rows = fixture['blocks']
    blocks = []
    for i, row in enumerate(rows):
        original = row['text']
        focus = row['emphasis']
        require(original.count(focus) == 1 and bool(focus),
                'Fixture exige enfase unica e exata')
        start = original.index(focus)
        transition = None
        if i < len(rows) - 1:
            kind = row['transition']
            require(kind in TRANSITIONS, 'Transicao invalida')
            transition = dict(type=kind, pause_rationale=row['pause_rationale'],
                              candidate_range_ms=list(policy[kind]),
                              application='nao_aplicada', listening_status='pendente')
        else:
            require(row['transition'] is None, 'Transicao final deve ser nula')
        blocks.append(dict(
            id=row['id'], original_text=original, original_sha256=digest(original),
            discourse_function=row['function'],
            emphasis=dict(text=focus, start=start, end=start + len(focus),
                          rationale=row['emphasis_rationale']),
            next_transition=transition,
            segmentation=dict(strategy='preservar_bloco', segments=[original],
                              rationale='Preservar oracoes relacionadas, pontuacao e arco entonacional; revisar limites com audio.'),
            human_review=dict(status='pendente', reviewer=None, notes='',
                              audio_evaluation='pendente')))
    return validate(dict(schema_version=VERSION, pause_policy_ms=policy, blocks=blocks),
                    [row['text'] for row in rows])


def adapter_preview(plan, originals, model='chatterbox-ptbr-v03'):
    """Compatibility report only. This is deliberately not a synthesis payload."""
    validate(plan, originals)
    require(model == 'chatterbox-ptbr-v03', 'Modelo sem adaptador experimental')
    return dict(model=model, executable=False, word_emphasis_supported=False,
                spoken_texts=[b['original_text'] for b in plan['blocks']],
                captions=[b['original_text'] for b in plan['blocks']],
                applied_controls=[],
                unsupported_metadata=['emphasis', 'next_transition'],
                note='Nenhuma instrucao por palavra ou pausa enviada ao Chatterbox.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--policy', type=Path, help='JSON local com faixas por transicao')
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    fixture = json.loads((root / 'fixtures.json').read_text(encoding='utf-8'))
    policy = json.loads((args.policy or root / 'pause-policy.json').read_text(encoding='utf-8'))
    print(json.dumps(build(fixture, policy), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
