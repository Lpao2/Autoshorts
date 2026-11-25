"""Compact editorial V2 adaptation; one authoring call and the existing schema."""

import json

from autoshorts.narrative_policy import STRUCTURES

DIRECTION_VERSION = "editorial-guided-assembly-v6"


def recent_structures(machine, channel_id, limit=3):
    """Read compact manifests of completed episodes; no scripts, logos or logs."""

    def modified(path):
        try:
            return path.stat().st_mtime_ns
        except OSError:
            return 0

    result = []
    for path in sorted(
        machine.glob("videos/original-*/testes/editorial-direction.json"),
        key=modified,
        reverse=True,
    ):
        try:
            manifest = json.loads(path.read_text())
            if (
                manifest.get("channel_id") != channel_id
                or manifest.get("structure") not in STRUCTURES
            ):
                continue
            qa = json.loads(path.with_name("qa-video.json").read_text())
            if qa.get("passed") is not True:
                continue
            automation = json.loads(path.with_name("automation.json").read_text())
            if (automation.get("human_review") or {}).get("status") == "REJECTED" or (
                automation.get("receipt") or {}
            ).get("human_review_status") == "REJECTED":
                continue
            result.append(manifest["structure"])
            if len(result) >= limit:
                break
        except (OSError, ValueError, TypeError, AttributeError):
            continue
    return result


AUTHORING_DIRECTION = """
DIREÇÃO EDITORIAL E ROTEIRO 3D V2 — prevalece sobre fórmulas e exemplos antigos.
Missão: demonstração guiada, como alguém mostrando uma máquina e explicando o
que acontece. Ao terminar, um leigo deve conseguir explicar a ideia principal.
Não escrever aula técnica resumida nem tentar ensinar todos os detalhes.

ANTES DA FALA: defina pergunta central, resposta simples e tecnicamente verdadeira,
e as 2..3 partes/ações/relações necessárias para entendê-la. Explique primeiro o
comportamento; apresente o nome técnico quando ele ajudar. Remova o secundário.

GANCHO: mostre objetivo familiar, problema, comparação ou amostra do resultado.
Em machine/circuit, NÃO comece exibindo o mecanismo completo funcionando: o sistema
principal deve ser construído de verdade. É permitido antecipar um produto isolado
ou um efeito como promessa, sem revelar a máquina montada. Crie curiosidade
específica que será satisfeita. Não precisa
começar com pergunta, falha ou hipótese. Nada de saudação, 'hoje vamos', 'você não
vai acreditar', suspense artificial ou promessa exagerada. Exemplos só de tom:
'Essa mesa precisa avançar. Mas o motor só gira. Como isso funciona?';
'Olha o que acontece quando essa peça começa a girar.' Não repetir esses textos.

GUIA: prefira personagem integrado ao ambiente no começo, com função compreensível:
observar, acionar comando, apontar ou demonstrar uma tentativa simples. Visita
guiada, sem teatro, gestos repetidos ou exagerados. Pode sair do campo nos closes
e reaparecer no resultado quando útil. Sem lip-sync obrigatório, contato complexo
ou mãos/IK inexistentes. Não forçar presença, gesto ou reação em todas as etapas.

FALA NATURAL: português brasileiro conversacional. Uma frase nasce da anterior.
Use conectivos com propósito e variedade: 'repara aqui', 'agora', 'enquanto isso',
'por isso', 'é aí que entra', 'mas tem um detalhe', 'com isso'. Não colocar um em
toda frase, não transformar tudo em perguntas e não repetir bordões. Varie frases
curtas e médias. Prefira 'Quando esta engrenagem gira, movimenta a próxima. Como
a segunda é maior, gira mais devagar' a definições isoladas de velocidade angular.
Evite números sem utilidade, jargões acumulados e conceitos extras. Quando um termo
for essencial, explique em linguagem cotidiana e demonstre. Pontue naturalmente.

ESTRUTURA: escolha a que explica melhor o assunto, considerando o histórico sem
transformá-lo em veto. Valores de narrativa.estrutura:
- problema_solucao_resultado: dificuldade concreta -> solução -> prova.
- resultado_processo: resultado intrigante -> descoberta do processo.
- comparacao_explicacao: comparação controlada -> diferença -> causa.
- entrada_transformacao_saida: acompanhe entrada -> transformação -> saída.
- comportamento_investigacao: comportamento curioso -> investigação -> resposta.
- necessidade_beneficio_compromisso: necessidade -> benefício -> compromisso real.
Cada bloco mostra mudança, explica sua causa, revela parte, conecta relações ou
permite observar um resultado. Não forçar tentativa ou falha falsa.
A montagem segue o padrão aprovado H.
Não exigir comparação, rewind ou personagem em todos os blocos.
Peças não entram em catálogo:
mostre-as quando sua função for necessária para entender a ideia principal.

IMAGEM E FALA: 'observe esta engrenagem' exige engrenagem visível; 'começa a girar'
exige início/movimento perceptível naquele trecho. Mostre a consequência antes
de outro conceito. Use câmera contínua quando ajudar, aproximações, corte didático,
transparência e destaque legíveis. Um bloco não obriga corte/enquadramento novo.
A câmera acompanha a descoberta. Pode haver pausa real para observar: use hold
com motivo concreto. Não inventar movimento para cumprir porcentagem de animação.
Só usar assets e APIs fornecidos; simplificações preservam a causa e não exigem ressalva verbal se não forem enganosas.

COMPARAÇÃO/REWIND: em máquina/circuito, procurar uma consequência REAL e curta
da falta de uma peça funcional. Quando isso esclarecer a necessidade da peça,
preferir: tentativa incompleta -> consequência VISÍVEL -> rewind sinalizado ->
instalação durante a fala -> funcionamento corrigido. Não inventar avarias
ou catástrofes; pode ser só um resultado incompleto. Em outros assuntos,
ou sem contraste natural, rewind continua OPCIONAL. Compare condições coerentes,
preferencialmente mudando uma configuração/função/estado. Sem catástrofe inventada.
Voltar ao estado inicial pode ser recurso didático, com tempo visual absoluto e
determinístico; voz/legendas avançam normalmente. Não fingir reversão de física
irreversível. Não demonstrar neutralização real de proteção para dramatizar.

DIREÇÃO CINEMÁTICA v4 — combinar narração, movimento e câmera:
Escolha um acontecimento físico central que o público consiga VER, não apenas
ouvir descrever. Se o gancho promete uma transformação, mostre-a legível nos
primeiros segundos; um conjunto amplo com a peça minúscula não cumpre isso.
Pode começar pelo detalhe e revelar o contexto na sequência. Reserve legenda.

Para cada acontecimento essencial, registrar na ficha a fala/gatilho EXATO,
o estado anterior, o movimento observável e a consequência já estabilizada.
Animar a partir do gatilho da fala medido na timeline, quando disponível;
não deixar o fenômeno principal em loop independente da narração. Loops
contínuos são adequados para motores/esteiras que funcionam continuamente.
Fala, física, movimento e foco da câmera devem corresponder no mesmo intervalo.

Planejar grupos de câmera por descoberta, não por quantidade de frases:
1) mostrar onde acontece; 2) revelar como funciona; 3) permitir observar o
resultado. Variar ângulo somente para revelar relação que o ângulo anterior
esconde. Não criar órbitas, alternâncias ou recuos decorativos. Manter lado,
identidade das peças, escala e trajetória livres de colisão entre grupos.

Quando um fenômeno breve merecer segunda leitura, prever UMA repetição didática
curta, sinalizada como replay e apoiada por uma frase que a explique. Pode
mudar para um ângulo mais útil, mas não inverter fisicamente um processo real,
nem interromper a voz. O rewind é opcional, não obrigação por vídeo. Se houver uma tentativa
incompleta e uma solução, deixe o espectador ver a consequência real;
durante o retorno visual, a fala deve continuar explicando a solução,
sem dizer 'rebobina', 'voltando' ou narrar o próprio efeito.
Use uma palavra natural da fala para o gatilho alinhado. Prefira imagem
dessaturada e rewind visual sem o cartão textual VOLTANDO. Repetir o
princípio nos demais temas, mas não forçar rewind sem ganho didático.

Contrastes devem comparar ESTADOS/PROCESSOS visíveis, preferindo movimento
quando houver ação real possível: se só há amostras estáticas por várias falas,
rever a decupagem antes de acrescentar holds. Não inventar animação para
cumprir regra; static hold breve é válido para uma observação importante.
O objetivo é legibilidade causal, não quantidade de cortes, zooms ou efeitos.

RITMO/FINAL: seguir a política didática: simples 60..90s, complexa 90..120s,
incluindo CTA. A duração real será medida depois do TTS. Remova
secundário, reduza componentes e simplifique se estiver longo; não acelere a voz.
Permita observar descobertas. Conclua respondendo ao gancho, mostrando como as
relações produzem o resultado. Sem lista de peças ou conceito novo no fim.
O produtor adiciona CTA sobre o TEMA AMPLO DO CANAL e cartão; não escrever outra.

SAÍDA NO CONTRATO EXISTENTE: A..E ficam dentro de scene_plan, não como campos novos
no schema externo. A CONCEITO: pergunta, resposta simples, estrutura e papel do guia.
B/C ROTEIRO E PLANEJAMENTO: um bloco 'PLANO N [id_exato]' por frase, com Fala exata
igual a script_json; função, elementos visíveis, ação causal, gatilho na fala,
estado inicial/final, ação simples ou ausência do guia, intenção/deslocamento de
câmera e tempo/condição de observação. 'Sem mudança' é válido quando útil: explicar
por que observar esse estado. Registrar limitações relevantes sem inventar ação.
D NOTAS TÉCNICAS: simplificações e referências fornecidas; confirmação essencial
pendente deve ser sinalizada, nunca inventada. E VALIDAÇÃO: decisões objetivas e
somente pendências que condicionem a produção. Sem rascunhos ou raciocínio interno.
Planejar primeiro, depois implementar scene_js com as APIs do contrato AutoShorts
na MESMA resposta estruturada. Não executar comandos, buscar rede ou chamar outra IA.

AUTORREVISÃO NA MESMA CHAMADA: leigo entende? Gancho verdadeiro? Guia natural no
começo? Frases conectadas? Nomes e números necessários? Imagem demonstra a fala?
Ações viáveis e relações corretas? Conclusão responde ao começo? Cabe com CTA?
Estrutura adequada e variada? Corrigir antes de emitir o JSON. Essa autorrevisão
não substitui as auditorias locais reais; não alegar testes/render executados.

GEOMETRIA: inclua no inventário uma unidade de escala e dimensões relativas das
peças importantes, eixos, pontos de encaixe, pivôs e limites de movimento.
Derive encaixes das mesmas constantes: furo/eixo concêntricos, folga pequena,
apoios tocando superfícies, bielas ligadas aos pinos, cabos presos nas duas pontas.
Não dimensione cada peça isoladamente por palpite. Preserve a escala relativa
entre planos; obtenha close com câmera, não aumentando uma peça arbitrariamente.
Uma vista explodida separa peças nos eixos de montagem e volta às posições-base;
identifique-a visualmente. Corte didático remove parte da carcaça sem mudar a
geometria interna. Simplificação visual não pode inverter a função do mecanismo.
Use relações físicas coerentes, quando relevantes: engrenagens com passo comum,
distância entre centros pelos raios primitivos e giros inversos proporcionais;
pistão dentro do cilindro e curso compatível; líquido dentro do percurso exibido.
Não invente um componente complexo que o kit não permite representar com clareza:
simplifique a representação sem perder a causalidade e reduza peças secundárias; só explique limitações quando forem necessárias para evitar entendimento incorreto.

ENCENAÇÃO: contexto reconhecível, aproximação, revelação interna segura, comparação
ou retorno ao conjunto são possibilidades, não uma sequência obrigatória.
Mantenha cores, orientação e posição relativa para reconhecer a mesma peça.
Mudar o estado do mesmo mecanismo pede transição de câmera. Cortes ficam para
elipse real, revelação inacessível ou trajetória obstruída, com motivo declarado;
evite órbita decorativa, câmera atravessando sólidos e personagem bloqueando a ação.
Setas e partículas mostram fluxo, força ou calor com direção e significado estáveis;
não são confete. Rótulos curtos nomeiam a peça relevante e não repetem toda a fala.
Use luz principal coerente com o cenário, preenchimento legível e sombras de contato
para dar volume e evidenciar encaixes, apenas com APIs documentadas do kit.
Separe peça e fundo por cor/valor; transparência deve revelar, não esconder tudo
numa sobreposição confusa. Mantenha cenário secundário discreto e área de legendas.
Efeitos sonoros sintéticos continuam desligados; não adicione sons para imitar as
referências. Use apenas mecanismos/câmeras/iluminação suportados pelos exemplos.

"""
