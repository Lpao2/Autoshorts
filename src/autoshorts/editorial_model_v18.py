"""Modelo editorial transversal v18 para AutoShorts.

Módulo independente e sem efeitos colaterais. Não ativa a produção automática.
É pensado para ser importado futuramente pelos geradores de roteiros.
"""
from __future__ import annotations

MODEL_VERSION = 'narrativa-proposito-v18'

CORE = {
    'principio': 'O espectador precisa reconhecer por que a descoberta importa antes da explicação técnica.',
    'sequencia': [
        {'etapa': 'ancora_familiar', 'objetivo': 'Dar contexto reconhecível: objeto, problema, uso ou consequência concreta.', 'obrigatoria': True},
        {'etapa': 'anomalia_observavel', 'objetivo': 'Mostrar algo real que contraria expectativa ou suscita uma dúvida específica.', 'obrigatoria': True},
        {'etapa': 'promessa_de_descoberta', 'objetivo': 'Definir qual resposta ou capacidade o espectador ganhará.', 'obrigatoria': True},
        {'etapa': 'investigacao_causal', 'objetivo': 'Revelar 2 a 4 passos necessários para explicar o mecanismo sem virar catálogo.', 'obrigatoria': True},
        {'etapa': 'prova_visual', 'objetivo': 'Mostrar o fenômeno com mudança clara, sincronizado com a narração.', 'obrigatoria': True},
        {'etapa': 'recompensa_contextual', 'objetivo': 'Responder à pergunta e retornar à âncora inicial.', 'obrigatoria': True},
        {'etapa': 'contraste_ou_replay', 'objetivo': 'Opcional: reforçar causa/efeito por comparação pertinente ou replay curto.', 'obrigatoria': False},
    ],
    'prioridades': [
        'motivo claro para continuar assistindo',
        'curiosidade específica sem promessas falsas',
        'uma descoberta visível em vez de uma lista de partes',
        'frases naturalmente encadeadas',
        'câmeras que revelam algo novo, não cortes por obrigação',
        'resposta que paga a curiosidade da abertura',
    ],
    'formatos_de_proposito': [
        'uso_cotidiano', 'problema_real', 'transformacao_surpreendente',
        'consequencia_relevante', 'decisao_pratica', 'quebra_de_intuicao',
    ],
    'anti_padroes': [
        'começar com vocabulário técnico sem conexão humana',
        'perguntar por que algo acontece sem explicar por que vale descobrir',
        'prometer um perigo, benefício ou surpresa que o vídeo não prova',
        'introduzir o contraste antes de criar interesse no fenômeno principal',
        'obrigar todos os episódios a terem macarrão, rewind, personagem ou falha',
        'trocar plano sem nova informação visível',
        'terminar com uma definição sem conectar a experiência inicial',
    ],
}

AUTHORING_PROMPT = """
MODELO NARRATIVO TRANSVERSAL v18 — PRIORIDADE EDITORIAL
Antes de escrever o roteiro, responda de forma privada para planejar:
(1) Qual objeto, uso, problema ou efeito a pessoa reconhece?
(2) Qual transformação, dúvida ou contradição real pode ser mostrada imediatamente?
(3) O que a pessoa vai entender, prever ou reconhecer ao final? Por que isso vale seu tempo?
(4) Quais 2–4 relações causais bastam para explicar, em ordem?
(5) Qual demonstração visual comprova a explicação?
(6) Como a última fala devolve a descoberta à âncora do início?

Emita a narrativa natural, e não as respostas a essas perguntas em formato de lista.
Gancho = âncora humana concreta + fato observável/surpresa + promessa verificável.
A âncora NÃO precisa ser um produto cotidiano: para eletrônica, pode ser uma falha
familiar, uma previsão útil ou a consequência de uma decisão; para ciência, uma
intuição que falha; para história, uma mudança com consequência humana real.
Mostre a transformação prometida cedo (preferencialmente nos primeiros segundos).
Deixe o nome técnico entrar somente quando ajuda. Trate a câmera como instrumento
de descoberta, mantendo continuidade espacial e sincronização com a narração.
Preserve o fluxo que funciona: investigação causal, prova, explicação e retorno.
Contraste, replay, personagem, CTA e segunda hipótese são opcionais e justificados.
Evite suspense artificial, exageros, medo fabricado e final sem recompensa.
Se o assunto não oferece um propósito honesto, reformule o ângulo antes de escrever.
""".strip()


def validate_outline(outline: dict) -> list[str]:
    """Valida o PLANO, não a qualidade final ou a veracidade (requer revisão humana)."""
    required = ('canal', 'tema', 'tipo_proposito', 'ancora', 'anomalia',
                'promessa', 'cadeia_causal', 'prova_visual', 'recompensa')
    issues = [f'Campo obrigatório ausente ou vazio: {k}'
              for k in required if not outline.get(k)]
    if outline.get('tipo_proposito') not in CORE['formatos_de_proposito']:
        issues.append('tipo_proposito fora das categorias conhecidas')
    steps = outline.get('cadeia_causal')
    if not isinstance(steps, list) or not 2 <= len(steps) <= 4 or any(not isinstance(x, str) or not x.strip() for x in steps):
        issues.append('cadeia_causal deve ter de 2 a 4 passos textuais não vazios')
    return issues


def build_prompt(channel_context: str, topic: str) -> str:
    """Injeta a regra universal, sem amarrar a narrativa a um canal específico."""
    if not channel_context.strip() or not topic.strip():
        raise ValueError('Canal e tema são obrigatórios')
    return f'{AUTHORING_PROMPT}\n\nCANAL: {channel_context.strip()}\nTEMA: {topic.strip()}'
