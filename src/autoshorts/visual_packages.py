"""Small, explicit authoring interfaces for locally installed visual packages."""

import hashlib
import re
import unicodedata


def _workshop_guidance(machine):
    source = machine / "canal/pecas/mp-oficina-v1.js"
    if not source.is_file():
        return ""
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    return f"""
PACOTE VISUAL APROVADO PELO USUÁRIO: MPOficinaV1, SHA256 {digest}.
O renderer carrega a extensão local automaticamente; não escreva import nem loader.
Para bancada/oficina técnica, prefira esta base aprovada ao cenário genérico.
Não imponha oficina a natureza, cozinha, campo, construção ou temas incompatíveis.
Preserve cores/identidade do perfil; use o pacote só quando combinar com a cena.
O pacote já chama K.cenario('oficina'): NÃO crie um segundo cenário nesse caso.

Interface disponível (não inventar métodos):
let oficina;
// Dentro de CENA.montar:
oficina = K.MPOficinaV1.criar({{
  cores: {{ azul: 0x244c5a, plastico: 0xd68d38 }},
  luzPrincipal: 3.8, preenchimento: 1.6, recorte: 1.5
}});
// A transmissão por polias é SOMENTE demonstração. Ocultar quando não for o tema:
oficina.mecanismo.g.visible = false;
// Objeto próprio do tema: adicionar à oficina.g e posicionar com base em
// oficina.bancada.apoio = [0,1.218,0] (coordenadas locais, metros).
// Não somar a altura da bancada duas vezes nem mudar a escala entre planos.
// Câmeras disponíveis: conjunto, bancada, detalhe. detalhe é close da polia
// direita original: NÃO usar esse preset para qualquer objeto sem ajustar alvo.
// Para o objeto próprio, preferir K.filmar(objeto, movimento, B.p, op).
// Dentro de cada quadro, ANTES de câmera e animação próprias:
oficina.atualizar(tc);
// Para a composição original da oficina, pode usar:
oficina.camera('bancada', tc);

Não chamar K.ceu depois de oficina.atualizar: ele sobrescreve a iluminação.
Não reconstruir o pacote em cada quadro. Objetos retornam {{g,...}}, usar .g.
Não usar dispose como transição de cena. Unidade metro; posição [0,0,0], escala 1.
Registre objetos próprios em K.nomear e em mostra; não nomeie o ambiente inteiro
como mecanismo. O personagem pode ficar fora nos closes técnicos: não inserir poses
ou ações improvisadas apenas para cumprir os exemplos antigos. Se aparecer,
precisa de contato/plano/escala corretos e não pode bloquear o objeto.
Etiquetas de título podem usar .em({{tela:[540,300]}}, tempo), mantendo as legendas
em y=1137..1343. Sem novos efeitos sonoros. O pacote não altera a voz aprovada.
Registre no scene_plan o pacote, versão, motivo da seleção, objeto principal e
adaptação de câmera. Estes controles têm prioridade sobre cenários dos exemplos.
"""


def _legacy_guidance(machine):
    text = _workshop_guidance(machine)
    source = machine / "canal/pecas/mp-optica-v1.js"
    if not source.is_file():
        return text
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    return (
        text
        + f"""
PACOTE ÓPTICO COM VISUAL APROVADO: K.MPOpticaV1 (SHA256 {digest}).
Em temas de lentes e formação de imagem, prefira a bancada óptica existente à
oficina mecânica. Não instanciar MPOficinaV1.criar nem K.cenario junto com ela:
MPOpticaV1 já cria o ambiente, bancada, trilho, objeto, lente e anteparo.
Interface real disponível:
// No montar, uma única vez:
optica = K.MPOpticaV1.criar({{tipo:'convergente',focalAbs:.30,p:.90,
 lenteX:0,eixoY:1.45,alturaObjeto:.16,ambiente:true,animacao:false}});
// Em cada quadro, antes de escolher a câmera:
optica.atualizar(tc, {{p: distanciaObjeto}});
optica.aplicarIluminacao();
optica.camera('bancada', tc); // conjunto | bancada | detalhe
// Peças (controladores com .g): optica.pecas.mesa, fonte, objeto, lente,
// anteparo, focos. K.nomear('lente',optica.pecas.lente.g), etc.
// Medidas: optica.fisica() retorna f,p,q,magnificacao,real.
Não reconstruir o pacote a cada quadro. Não aplicar outra luz/céu após o pacote.
Usar personagem no gancho, ação e desfecho; closes podem omiti-lo.
Câmera pode usar K.filmar nas peças .g se precisar
de um ângulo que mostre a superfície do anteparo voltada à lente (lado -X).
O tipo, foco e altura são construtivos; não mudá-los em atualizar/configurar.
Limites: p=.76..1.03 m, lenteX=-.16...16 m, eixoY=1.35..1.55 m,
focalAbs=.22...34 m; manter p>2f. Usar alturaObjeto=.16 m: o raio paralelo
precisa atravessar a abertura da lente de raio .207 m. Não inventar métodos.
Modelo de lente fina/paraxial, raios são guias didáticos; explicar simplificação.
Padrão f=.30,p=.90 => q=.45 m, imagem real invertida com metade da altura.
Se aproximar objeto (p=.78), q=.4875 e ampliação=-.625: imagem fica mais longe
e maior. A animação deve coincidir com a fala; não mover o objeto antes de narrar
a mudança. Não chamar isso de simulação óptica validada nem inventar números.
Distribua a explicação em planos distintos: problema visual, objeto, lente,
encontro de raios, anteparo, comparação e resposta. Mostrar o que a frase diz;
preservar legibilidade dos raios, rótulos em tela e faixa das legendas.
Não copiar roteiro de demonstração ou falar de 'pacote', 'teste' ou 'render'.
"""
    )


# Locations are real built-in K.cenario IDs, not imagined package namespaces.
CHANNEL_SCENARIOS = {
    "grana-clara": "escritorio",
    "eureca-rapida": "estudio",
    "lente-aberta": "estudio",
    "motor-aberto": "oficina",
    "energia-em-giro": "natureza",
    "voo-por-dentro": "estudio",
    "casa-em-corte": "casa",
    "campo-em-camadas": "fazenda",
    "fabrica-aberta": "estudio",
    "colheita-3d": "fazenda",
    "prato-limpo": "cozinha",
    "do-fundo-da-terra": "natureza",
    "estrutura-viva": "construcao",
    "canos-e-fluxos": "casa",
    "cidade-por-dentro": "cidade",
    "cronosfera": "estudio",
    "fabrica-em-movimento": "estudio",
    "biomecanica-em-foco": "consultorio",
    "tropa-pixel": "estudio",
    "engenharia-em-3d": "estudio",
}


def _normal(text):
    return (
        unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    )


def selection(machine, topic, profile=None):
    """Choose by subject before channel; never promote an uninstalled package."""
    subject = _normal(topic)
    channel = re.sub(
        r"[^a-z0-9]+", "-", _normal((profile or {}).get("name", ""))
    ).strip("-")
    rules = [
        (r"\b(lentes?|refracao|anteparo|optica|telescopio)\b", "estudio", "optica"),
        (
            r"\b(transistor|capacitor|resistor|led|circuito eletronico|osciloscopio)\b",
            "estudio",
            "eletronica",
        ),
        (r"\b(satelite|orbita|planeta|estrela|foguete)\b", "espaco", None),
        (r"\b(submarino|oceano|coral|tubarao|peixe)\b", "fundo_do_mar", None),
        (
            r"\b(gotejamento|irrigacao|plantio|colheita|sementes?|solo|trator|colheitadeira)\b",
            "fazenda",
            None,
        ),
        (
            r"\b(caixa.d.agua|torneira|chuveiro|sifao|esgoto|telhado|encanamento)\b",
            "casa",
            None,
        ),
        (
            r"\b(alimento|cozimento|panela|fogao|geladeira|nutriente|digestao)\b",
            "cozinha",
            None,
        ),
        (
            r"\b(aileron|ailerons|aerodinamica|aviao|asas|helice|turbina de aviao)\b",
            "estudio",
            None,
        ),
        (
            r"\b(maquininha|cedula|moeda|caixa eletronico|comprovante|"
            r"impressao termica|cofre)\b",
            "escritorio",
            None,
        ),
        (
            r"\b(concreto|fundacao|trelica|viga|pilar|alvenaria|ponte)\b",
            "construcao",
            None,
        ),
        (r"\b(semaforo|transito|elevador|metro|iluminacao publica)\b", "cidade", None),
        (
            r"\b(vento|eolica|solar|hidreletrica|pelton|turbina hidraulica)\b",
            "natureza",
            None,
        ),
        (
            r"\b(engrenagem|engrenagens|polias?|correia|cambio|embreagem|"
            r"motor|conversor de torque|freio)\b",
            "oficina",
            "oficina",
        ),
    ]
    scenario, package, reason = (
        CHANNEL_SCENARIOS.get(channel, "estudio"),
        None,
        "channel_context",
    )
    for pattern, place, candidate in rules:
        if re.search(pattern, subject):
            scenario, package, reason = place, candidate, "subject_context"
            break
    if scenario == "oficina" and package is None:
        package = "oficina"
    if package:
        files = [machine / "canal/pecas" / ("mp-" + package + "-v1.js")]
        if package == "eletronica":
            files.append(machine / "canal/pecas/mp-oficina-v1.js")
        if not all(p.is_file() for p in files):
            package = None
    return {"version": 1, "scenario": scenario, "package": package, "reason": reason}


def guidance(machine, topic=None, profile=None, *, selected=None):
    if topic is None:
        return _legacy_guidance(machine)
    if selected:
        from autoshorts.visual_catalog import guidance as custom_guidance

        return custom_guidance(selected)
    chosen = selection(machine, topic, profile)
    scenario, package = chosen["scenario"], chosen["package"]
    text = f"""
AMBIENTE SELECIONADO PARA ESTE EPISÓDIO v1: {scenario}.
Pacote: {package or "kit nativo"}.
A seleção segue o assunto e o canal. Registre motivo e uso do espaço no scene_plan.
Esta seleção prevalece sobre oficinas/bancadas presentes em exemplos técnicos.
Não transformar todo tema em demonstração sobre a mesma mesa: mostre o objeto no
contexto de uso, com escala e apoio plausíveis. Troca de objeto e cor não é variedade
de cenário. Mantenha um só ambiente físico coerente neste episódio e câmera contínua.
Não inventar um namespace de cenário nem importar todos os pacotes da biblioteca.
Só APIs locais documentadas abaixo. Não modificar cenário durante o render.
"""
    if package == "oficina":
        return text + _workshop_guidance(machine)
    if package == "optica":
        # Reuse the verified optical contract without advertising the workshop.
        return text + _legacy_guidance(machine)[len(_workshop_guidance(machine)) :]
    if package == "eletronica":
        digest = hashlib.sha256(
            (machine / "canal/pecas/mp-eletronica-v1.js").read_bytes()
        ).hexdigest()
        return (
            text
            + f"""
Pacote local K.MPEletronicaV1, SHA256 {digest}.
No montar: lab=K.MPEletronicaV1.criar({{cores:{{azul:0x345868,plastico:0xefab45}},
 luzPrincipal:3.4,preenchimento:1.6,recorte:1.1}});
Cria K.cenario('estudio',{{pedestal:false}}) internamente; não criar outro cenário.
lab.bancada.apoio=[0,1.218,0], metros, frente +Z. Adicionar objeto próprio a lab.g;
lab.circuito.g.visible=false quando o circuito ilustrativo não for o assunto.
Em cada quadro lab.atualizar(tc), depois enquadrar o objeto próprio com os controles
comuns de câmera. lab.camera('detalhe',tc) só serve ao LED/resistor de demonstração.
Retornos são controladores .g; K.nomear deve registrar as peças reais de mostra.
Fonte/placa/sinal são ilustrações, sem simulação elétrica. Não atribuir medições reais.
Não chamar MPOficinaV1.criar junto: compartilhar materiais não é criar outra oficina.
"""
        )
    return (
        text
        + f"""
Use a API nativa: const ambiente=K.cenario('{scenario}'); // uma vez no montar
Ela monta chão, fundo, iluminação e objetos secundários. NÃO chamar MPOficinaV1.criar.
ambiente.centro: ponto livre de demonstração; ambiente.personagem: apoio do ator;
ambiente.vista={{pos,alvo}}: vista geral; ambiente.grupo: cenário; ambiente.objetos:
peças existentes. Objetos próprios ficam em K.scene, posicionados a partir do centro,
com suportes corretos. Não presumir que o centro seja uma bancada ou somar 1,218m.
O kit atualiza céu/luz automaticamente. Não copiar oficina.atualizar nem adicionar
outro céu/cenário. Câmeras próprias usam os controles comuns e envelopes fixos.
No estúdio, definir uma base expositiva apropriada ao assunto, sem painel de
ferramentas ou bancada de oficina como substituto universal de laboratório/hangar.
Em fazenda/casa/cidade, explorar o ambiente na explicação; não colocar uma oficina
no meio dele. Cenário secundário não deve ocultar mecanismo/ator nem legendas.
"""
    )
