"""Editorial discovery metadata and provisional Brazil posting experiments.

Times are starting hypotheses, not audience-analytics findings. Keep one daily
post per channel; calibrate with per-channel retention and audience reports.
"""
import unicodedata

# slug: primary local time, alternate experiment, relevant niche hashtags
CHANNELS = {
    'grana-clara': ('12:15', '19:00', ['EducacaoFinanceira', 'TecnologiaFinanceira']),
    'eureca-rapida': ('18:30', '12:30', ['Curiosidades', 'CienciaNoCotidiano']),
    'lente-aberta': ('19:00', '12:30', ['Optica', 'Fisica']),
    'motor-aberto': ('19:15', '12:15', ['MecanicaAutomotiva', 'Carros']),
    'energia-em-giro': ('18:45', '12:15', ['Energia', 'EngenhariaEletrica']),
    'voo-por-dentro': ('19:30', '12:30', ['Aviacao', 'EngenhariaAeronautica']),
    'casa-em-corte': ('19:00', '12:00', ['InstalacoesResidenciais', 'ComoFunciona']),
    'campo-em-camadas': ('18:00', '12:00', ['Agronomia', 'Solo']),
    'fabrica-aberta': ('18:30', '12:00', ['Industria', 'ProcessosDeFabricacao']),
    'colheita-3d': ('18:15', '12:15', ['MaquinasAgricolas', 'Agricultura']),
    'prato-limpo': ('11:30', '18:30', ['CienciaDosAlimentos', 'Cozinha']),
    'do-fundo-da-terra': ('19:15', '12:30', ['Geologia', 'Mineracao']),
    'estrutura-viva': ('19:00', '12:15', ['EngenhariaCivil', 'Estruturas']),
    'canos-e-fluxos': ('18:45', '12:15', ['Hidraulica', 'MecanicaDosFluidos']),
    'cidade-por-dentro': ('19:30', '12:30', ['Infraestrutura', 'EngenhariaUrbana']),
    'cronosfera': ('20:00', '12:30', ['HistoriaDaTecnologia', 'Invencoes']),
    'fabrica-em-movimento': ('18:30', '12:00', ['AutomacaoIndustrial', 'Robotica']),
    'biomecanica-em-foco': ('18:00', '12:00', ['Biomecanica', 'MovimentoHumano']),
    'tropa-pixel': ('18:00', '13:00', ['Minecraft', 'Redstone']),
    'engenharia-em-3d': ('19:30', '12:30', ['Engenharia', 'Fisica']),
}

TOPICS = {
    'caneta': 'CanetaRetratil', 'diafragma': 'Diafragma', 'transformador': 'Transformadores',
    'gotej': 'Irrigacao', 'discos': 'ImplementosAgricolas', 'trem de pouso': 'TremDePouso',
    'registro': 'HidraulicaResidencial', 'diferencial': 'DiferencialAutomotivo',
    'polia': 'Polias', 'engrenag': 'Engrenagens', 'torneira': 'Torneiras',
}


def hashtags(slug, topic):
    text = unicodedata.normalize('NFKD', topic).encode('ascii', 'ignore').decode().lower()
    relevant = [tag for term, tag in TOPICS.items() if term in text]
    tags = relevant[:2] + CHANNELS[slug][2] + ['ComoFunciona']
    return ['#' + tag for tag in dict.fromkeys(tags)][:5]


def description(slug, title, handle):
    return (title + '\n\nEntenda a ideia principal com uma explicação visual em 3D. '
            'Modelo didático simplificado.\n' + handle + '\n\n'
            + ' '.join(hashtags(slug, title)))


_WRITING_BASE = (
    ' CLAREZA PARA LEIGOS: explique para alguém sem conhecimento prévio. '
    'Uma pergunta e uma descoberta por vídeo; diga nos primeiros segundos qual '
    'problema cotidiano será entendido. Use frases curtas, ordem direta e palavras '
    'comuns. Apresente no máximo três nomes de peças indispensáveis; explique cada '
    'termo técnico na primeira vez, sem uma lista de jargões. Mostre o que se move, '
    'o que isso provoca e por que importa. '
)

_WRITING_END = (
    'Não explique todo o sistema: corte '
    'detalhes secundários em vez de comprimir uma aula técnica. '
    'GANCHO: comece com uma consequência surpreendente ou incômodo reconhecível, '
    'sem saudação nem promessa vaga. Entregue a primeira resposta logo no começo. '
    'LIKE NO MEIO: entre 40% e 60% das palavras narradas, depois de uma descoberta, '
    'inclua exatamente um convite curto ao like com um trocadilho ligado ao tema '
    '(exemplo de tom: Se a ideia engrenou, deixa o like). Não copie o exemplo '
    'para outros assuntos, não faça chantagem e não interrompa a explicação com '
    'uma cena exclusiva para propaganda. Preserve o convite final para seguir. '
    'FECHAMENTO: responda claramente à pergunta inicial em linguagem simples, '
    'sem introduzir um conceito novo no final.'
)

WRITING_RULES = (
    _WRITING_BASE
    + 'Inclua uma comparação concreta e um exemplo cotidiano, deixando claro o limite da comparação; '
    'não invente uma encenação que a animação não executa. '
    + _WRITING_END
)

COMPACT_WRITING_RULES = (
    _WRITING_BASE
    + 'Use uma analogia curta somente se explicar algo que a demonstração ainda não deixou claro. '
    'Não inclua analogia e exemplo separados para atender a uma fórmula. '
    + _WRITING_END
    + ' FORMATO COMPACTO: cada cena precisa mostrar uma evidência ou avançar um passo da explicação. '
    'Mostre uma causa e um efeito. Elimine paráfrases, recapitulações parciais e exemplos extras. '
    'Inclua o trocadilho breve do like após a primeira descoberta, na mesma cena da máquina. '
    'Feche com uma frase que responda ao gancho e um convite curto para seguir.'
)
