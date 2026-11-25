"""Shared framing/contact policy for modern custom environments and new authorings."""

from pathlib import Path

ASSET = Path(__file__).with_name("assets") / "scene-environment.js"
NAME = "autoshorts-scene-environment-v1.js"


def required(script):
    policy = script.get("espacoSeguro", {})
    return bool(
        policy.get("groundRequired")
        or policy.get("environmentRequired")
        or (
            policy.get("required")
            and script.get("ambienteAutoShorts", {}).get("scenario") == "custom"
            and script.get("direcaoVisual", {}).get("transitions") == "continuous-v1"
        )
    )


def install(machine):
    target = machine / "canal/pecas" / NAME
    target.parent.mkdir(parents=True, exist_ok=True)
    data = ASSET.read_bytes()
    if not target.exists() or target.read_bytes() != data:
        temp = target.with_suffix(".part")
        temp.write_bytes(data)
        temp.replace(target)
    return target


GUIDANCE = """
AMBIENTE E APOIO — obrigatório nas novas autorias, independente de canal/pacote:
O produtor ativa espacoSeguro.groundRequired e environmentRequired. Colisão zero
não comprova que o ator esteja sobre um piso. Use chão físico, contato e fundo
contextual. Não compor uma ilha pequena cercada pelo azul vazio do renderer.
A camada comum monta o apoio/continuidade automaticamente a partir do chão real,
CENA.objetosNarrativos e CENA.atoresNarrativos. Vale também para autorias atuais
retomadas com cenário custom e câmera continuous-v1, sem editar cada cena/pacote.
Declare participantes reais e legíveis; se o piso for ambíguo, use a API explícita.

Depois de criar cenário/atores e resolver beside, ANTES de K.lugar do ator:
const room=K.ambienteSeguroV1.create({scene:K.scene,source:ambiente.g,
 floor:ambiente.piso.g, // mesh/grupo REAL; omitir para busca medida dentro de source
 actors:{protagonista:ator},subjects:[mecanismo.g,modeloComplementar],
 mode:'workshop',padding:2,grid:true,colors:{wall:0x41555c}});
CENA.environmentLayout=room;
K.lugar(ator.g);
// Continuar declarando CENA.espaco com pares ator/máquinas e outros apoios.
// O render acrescenta os apoios do chão, sólidos de fundo e obstáculos da câmera
// de room automaticamente, sem apagar os contratos já declarados pela cena.

Não presumir ambiente.piso em todas as APIs: ler o pacote selecionado. floor pode
ser um Mesh real horizontal ou grupo que o contenha; o helper mede retângulos
BoxGeometry/PlaneGeometry próximos da altura dos pés, rejeitando níveis ambíguos.
O chão contínuo deriva das dimensões do ambiente e participantes, e cobre a região
inferior vista pela câmera final. frame é automático no render, determinístico,
sem mover a câmera. NÃO incluir room.group/piso/paredes no alvo do enquadramento:
enquadrar o mecanismo e o personagem; o ambiente deve preencher o restante.

FUNDO CONTEXTUAL V2: novas autorias ativam direcaoVisual.background contextual-v2.
mode outdoor recebe céu diurno geométrico com nuvens distantes discretas, sem
movimento aleatório, sem inflar o alvo da câmera. Para noite/astronomia, declarar
sky:'night' (estrelas) e contexto noturno na iluminação. sky:'day'/'none' permitem
controle explícito; não misturar estrelas com dia. Há room.backdrop com dispose.
Interior/oficina ganha parede alta e vigas superiores para evitar um céu azul
vazio acima de uma sala incompleta. Não colocar nuvens dentro da oficina. Usar
objetos secundários coerentes do pacote, detalhes arquitetônicos e profundidade.
Studio só quando o pacote já fecha o fundo ou isolamento neutro for intencional;
se houver céu exposto, especificar sky adequado, sem esconder lacuna do cenário.
Nunca incluir backdrop no frameBounds; ele não deve afastar a câmera nem competir
com o mecanismo ou legendas. Não adicionar personagens/cenários genéricos a esmo.
Escolher mode por contexto: workshop (oficina/fábrica, estante discreta), interior
(sala/laboratório, arquitetura), outdoor (terreno contínuo, sem paredes ou grade)
ou studio (piso sem arquitetura adicional quando o pacote já tem fundo completo).
Não colocar estante industrial em natureza/espaço. Usar 1–3 objetos secundários do
pacote que pertençam ao tema e deem profundidade, sem disputar a ação principal.
Preservar área da legenda; piso e fundo ocupam essa área com baixo contraste.

room.surface é apoio horizontal físico, room.supports registra os atores. Se usar
um piso já adequado sem deslocamento, ainda declarar o apoio real em supports.
O helper cria um Group pai quando um ator já registrado precisa corrigir apoio,
preservando sua pose local. Preferir resolver antes de K.lugar. Não ocultar
personagens nem inventar
área de apoio para passar. Objetos voando intencionalmente podem usar
CENA.espaco.airborne=[{object:ator.g,start:0,end:tempoFinal,
reason:'Explicação concreta da ação aérea prevista no roteiro.'}]; informar tempos
válidos da timeline. Não usar airborne para encobrir piso ausente em ator parado.
"""


def composition_options(script):
    """Keep explicit background choices without allowing generated identity changes."""
    requested = script.get("ambienteAutoShorts") or {}
    if not isinstance(requested, dict):
        raise ValueError("Invalid environment composition options")
    result = {}
    for key, choices in (
        ("compositionMode", {"interior", "workshop", "outdoor", "studio"}),
        ("sky", {"auto", "day", "night", "none"}),
    ):
        if key in requested:
            if not isinstance(requested[key], str) or requested[key] not in choices:
                raise ValueError("Invalid environment " + key)
            result[key] = requested[key]
    return result
