# Contratos e avaliador — 08/11/2026

Correções instaladas no caminho comum de criação e nas extensões canal/pecas.
Não houve alteração de motor/. A voz atual Chatterbox foi preservada.

## Contrato de reparos

Schema JSON passou a declarar minItems=1/maxItems=8, os mesmos limites do
aplicador, e o prompt informa esse limite mais o orçamento conjunto de 16000
caracteres old/new. O aplicador continua rejeitando sobreposição, correspondência
ambígua, sintaxe inválida, rede e mudanças em episódios entregues. Não foram
reabertas tentativas antigas incertas nem apagados os journals de uso.

## Contrato de gestos

Target direcional continua exclusivo da indicação apontar. Para curiosidade,
observar, descoberta, explicar e localizar_defeito, um direction indevido é
normalizado para alvo real de olhar e registrado em adjustments e no relatório
denso. Isso preserva o alvo e o gesto, sem inventar IK/contato. Ações de manipulação
(remover_cobertura/testar_controle) continuam rejeitando direction. Capacidades,
intensidade, duração, ordem absoluta e sobreposições continuam verificadas.
Novos autores recebem exemplos explícitos das duas formas de alvo.

## Avaliador medido

- A auditoria densa passa a rodar mesmo quando o revisor nativo relata pausas de
  personagem ou mistura erros editoriais com outros tipos; isso não aprova erros.
- Atuação obrigatória precisa ter presença real e variação de articulações medida.
- Planos técnicos sem atuação obrigatória podem manter o personagem em repouso.
- Cartão final só recebe essa classificação quando for o último cartao vazio da
  timeline, posterior às frases do roteiro, com duração positiva até 5s. Outro
  plano extra continua recusado.
- Câmeras contínuas precisam conservar shot/intent/reason e evidência visual atual.
- Uma pausa comparativa sem objetoMovel exige hold:true, intent manter/continuar,
  motivo concreto e todos os objetos de mostra visíveis em pelo menos sete
  instantes centrais. Ausência/ocultação/erro de geometria não é liberado por hold.
- Erros desconhecidos, globais, relatórios incompletos, evidência antiga, colisões
  e falhas do auditor seguem bloqueados. Relatórios nativos são preservados.
- O render só recebe --sem-revisar após assert_review conferir a revisão completa
  e os hashes atuais. A flag evita repetir heurísticas antigas incompatíveis,
  mantendo as validações completas já realizadas e QA final de vídeo/áudio.

## Validação

76 testes relacionados aprovados; Ruff passou. A prévia de polias aprovada pelo
usuário passou novamente (165 instantes). A impressão térmica passou em 195
instantes sem outra chamada ao Codex. Foram normalizados quatro gestos de olhar.
O plano uma_linha recebeu uma declaração editorial hold explícita; geometria,
movimento, narração e posições foram preservados, com fonte anterior guardada em
testes/before-hold-contract.js no episódio.
A cena de fibra óptica continuou bloqueada por 600 ocorrências amostradas de
colisão: a mudança não transforma reprovação geométrica em aprovação editorial.

O produtor ficou temporariamente suspenso sem matar a chamada em andamento;
a suspensão foi removida e o timer foi reativado após os testes. Um serviço de
recuperação isolado retomou o episódio de impressão térmica com o mesmo ID,
roteiro, revisão e destino, sem chamar novamente a autoria. Ainda está sendo
acompanhado até áudio/render/QA/entrega; ver resultado final abaixo quando pronto.

## Arquivos principais

- src/autoshorts/scene_codex_repair.py
- src/autoshorts/assets/actor-direction.js
- src/autoshorts/actor_direction.py
- src/autoshorts/assets/visual-audit.js
- src/autoshorts/camera_editing.py
- src/autoshorts/visual_repair.py
- src/autoshorts/visual_direction.py
- tests/test_camera_editing.py, tests/test_scene_codex_repair.py,
  tests/js/actor_direction.cjs

É validação por amostragem e contratos declarados: não é prova contínua de ausência
de colisão entre quadros nem julgamento automático de verdade física/naturalidade.

## Resultado completo confirmado

Episódio original-70aca390ae3abe2a1813ebe3: SCHEDULED. Título "Como a maquininha
imprime sem tinta?", canal Grana Clara, publicação #425, scheduler #432, janela
08/11/2026 às 12:00 America/Sao_Paulo. Ainda não publicado no instante da entrega.

MP4 H.264/AAC, 1080x1920, 60fps, 63,332s, 34.841.416 bytes. RX590 confirmada pelo
renderer. Doze frases Chatterbox aprovadas; duas precisaram ser regeneradas e as
outras dez foram reaproveitadas. QA final de fala, mix, integridade, timeline,
decode completo, ausência de quadros pretos e clipping passaram. Três quadros do
MP4 final (2s/25s/60s) foram extraídos e examinados, além da folha de cenas.

SHA256 local e remoto conferidos:
e3b0ceea31be173653ddb6535e4808cca7cce0776f6ee89ad88ed4639c8615e2.

Consumo confirmado do episódio: 237.655 tokens em três chamadas anteriormente
registradas. A recuperação destas etapas não chamou novamente o Codex.
A produção-metricas legada ainda traz model_calls=1; para consumo real, usar os
registros por chamada e tools/auditar_tokens_3d.py. A telemetria legada não foi
reescrita silenciosamente nesta correção.

A recuperação coincidiu com outra narração e o worker respondeu 429 busy. Isso
foi corrigido no orquestrador: mutex de TTS compartilhado entre os comandos locais
com espera limitada a 900s; somente a resposta JSON explícita de Chatterbox/Kokoro
busy/retryable recebe até três retentativas (15/30/45s), preservando logs e cache.
Outros 429, quota de Codex, autenticação e erros desconhecidos não são repetidos.
Um checkpoint de narração com esse busy explícito pode ser retomado pelo ciclo,
reutilizando autoria; chamadas autorais incertas continuam sem repetição cega.

Total final: 80 testes relacionados passaram (1,25s), Ruff aprovado. Produtor e
timer ativos, sem cgroup suspenso. Nenhum arquivo motor/ foi alterado. A configuração
comum atende as novas produções dos canais ativos; cenas com colisões reais ainda
exigem correção e não foram aprovadas artificialmente.

Arquivo final:
/home/lpao/Desktop/maquina-preguica-3d/videos/original-70aca390ae3abe2a1813ebe3/video.mp4
