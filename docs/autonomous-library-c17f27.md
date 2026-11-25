# C17F27 — Produção por biblioteca e agentes, 16/11/2026

Continuação da C17F26, sem repetir a auditoria do acervo. **Vídeo real concluído,
READY_FOR_HUMAN_REVIEW**, sem publicação. Entrega:
`/home/lpao/Desktop/arquivos_chatgpt/C17F27_Motor_Aberto_20261116/video.mp4`.
Duração: 101,616 s; 1080×1920; 30 FPS; 10 cenas; 259 palavras.

## Implementação entregue

- O cliente `ai_openrouter.py` do servidor foi incorporado ao código local sem
  alterações: SHA-256 `57dce79bd3545b5ba1b3d9a456209da258c3c6cabe579cc13cab344b5c272a95`.
  A chave permanece no servidor. A ponte SSH verifica o SHA do cliente remoto.
- `creative_art_catalog.library_candidates()` junta o inventário expandido ao
  registro compartilhado existente. Não cria outro cadastro de canais ou filas.
- `library_production.py`: seleção compacta, agentes de roteiro/direção/revisão,
  contratos JSON estritos, checkpoints persistentes, compilação e execução nativa.
  Respostas originais, uso e custo são preservados; falhas de transporte não são
  repetidas automaticamente. Uma correção estrutural e uma revisão técnica são
  as etapas limitadas previstas, não um loop ilimitado de chamadas.
- `recipe_compiler.compile_library_plan()` estende o compilador existente com
  um executor cinematográfico comum. Modelos escolhem texto, planos, gestos,
  estados e etiquetas; não fornecem JS, coordenadas, arquivos ou novas geometrias.
- O adaptador `transmission-differential-v1` reutiliza `K.MPTransmissaoV1`,
  bancada/ambiente/rodas nativos, e a personagem Cozy de manutenção já verificada.
  Incorpora o novo diferencial M02.018 e sua dependência M02.004 exclusivamente
  no episódio, a partir de fontes fixadas por hash. Não altera `canal/pecas`.
- O executor calcula planos e aproximações com `direcaoVisualV1`, transições
  contínuas, gestos e eventos por palavra. Abertura e encerramento usam personagem;
  o CTA pertence a Motor Aberto e não utiliza o logo de Engenharia.
- `library-timing.js` integra a diferença de velocidades ao longo da timeline,
  com rampas suaves, preservando fase nas mudanças reta/curva. A média dos ângulos
  das saídas continua igual à entrada do porta-satélites. A cena é função do tempo
  absoluto, inclusive ao voltar no tempo. Limites: cinemática ideal, sem simulação
  de torque, contato dentário, aderência ou dinâmica do veículo.
- O piso e o fundo são preenchidos pelo `ambienteSeguroV1` existente, com apoio
  medido, extensão de chão conforme os raios da câmera e fundo contextual de
  oficina. Não há céu dentro da oficina. A nova produção exercita esse caminho
  fechado; não declara corrigido e homologado o antigo piloto agrícola aberto.
- `local-production-guard.cjs` bloqueia fetch não local e modelos TTS diferentes
  do escolhido. Não há etapa de upload/publicação no comando desta rodada.
- `library_batch.py` executa testes Node dos pacotes em Bubblewrap, sem rede,
  sem pasta pessoal/credenciais e com entradas somente leitura. Resultados e
  logs persistentes permitem retomar por pacote, sem homologação manual unitária.

Backups dos módulos preexistentes alterados:
`.autoshorts-backups/c17f27/recipe_compiler.py` e `creative_art_catalog.py`.
Recompilações do episódio guardam fontes e manifestos anteriores em `versoes/`.
Os pilotos C17F24C2 e C17F25B e o motor instalado não foram editados.

## Agentes e custo observados

Catálogo gratuito consultado ao vivo pelo próprio cliente: 14 modelos com sufixo
`:free` e preços zero em todos os campos reconhecidos. Nemotron disponível;
DeepSeek não consta desse catálogo gratuito.

Primeiro roteiro/direção: NVIDIA Nemotron 3.5 Lightning. Resultado preservado e
reprovado por repetição, palavra inexistente em etiqueta e ações contraditórias.
A tentativa de revisão com Gemma recebeu HTTP 429 e não foi repetida. ERNIE 5.5
Flash realizou a revisão editorial e depois a revisão técnica, ambas registradas.

Foram concluídas quatro chamadas, todas com custo US$ 0 informado e confirmado.
Tokens informados: 60.743 no total, incluindo revisão e recuperação de fala. Uma requisição adicional
recebeu HTTP 429. Não houve fallback pago. Ver
`reports/c17f27-motor-aberto-agent/cost-summary.json`.

O experimento histórico `C17F22C_deepseek_model_chatgpt_anim.py` foi localizado:
usava DeepSeek via cliente Venice do servidor, não via OpenRouter. Essa rota não
foi executada nesta rodada, pois gratuidade não foi comprovada. O parâmetro
`--model` permanece configurável, mas aceita somente IDs gratuitos verificados
pelo cliente. Não declarar DeepSeek operacional ou usado neste vídeo.

O Chatterbox estava parado. Foi iniciado pelo `ttsctl.py` existente, sem alterar
modelo, referência ou configurações globais. A combinação preservada é:

- Modelo Chatterbox PT-BR v0.3;
- Voice Director **v0.5**, ativo;
- Referência `engenharia-alex-sintetica-v1`;
- Identidade/snapshot recalculados pela função `ptbr_v03.voice()` existente;
- Hash de identidade `e77fb51cd1af07d10f608c1e8dadaa251fe9c4dd3c1d24a2a1b798349af50dff`.

O erro histórico de identidade não reapareceu com o snapshot atual. Não se
removeu a verificação. Primeira amostra foi reconhecida integralmente pelo
Whisper small local, sem fornecer roteiro como prompt. O QA integral e a fala no MP4 mixado também foram aprovados, conforme os registros finais abaixo.

## Homologação em lote e conflitos relevantes

- B12 oficina automotiva: 14 testes Node aprovados com Three.js real.
- M02.018 diferencial: 14 testes Node aprovados com Three.js real.
- MP-Cozy C38: testes dependem de seis módulos externos via `A1_JS`..`A6_JS`;
  três núcleos iniciais não constam dos pacotes A04..A10 fornecidos. Bloqueado.
- M4-C74: teste exige caminho legado `../../M4-A01/...vertical-framing...`;
  pacote M4-A01 não está disponível nessa remessa. Bloqueado.

Os bloqueios de C38/C74 não impedem o piloto: ele usa o ator e a câmera nativos
já verificados. Nenhuma variante ambígua de instrumentos/comparação de escala foi
instalada. Logs em `reports/c17f27-batch/`; a subpasta `c38-v2` contém a detecção
mais recente dos testes em português (`testes/`). Não confundir teste funcional
com aprovação estética nem aprovação global do catálogo.

A dependência M02.004 requerida pelo diferencial foi resolvida pela cópia original
embutida no pacote e conferida pelo SHA declarado. Ordem explícita de carga no
compilador: engrenagens -> diferencial -> temporização comum -> executor comum.

## Testes do código e limites de autonomia

87 testes Python selecionados aprovados e dois testes Node de continuidade e
rewind aprovados. Ruff aprovado nos dois novos módulos e testes Python. O cliente
OpenRouter original mantém os dez autotestes próprios e seu formato original.
As regressões antigas do registro/catálogo/ambiente foram incluídas.

A primeira revisão visual na RX590 identificou oclusão, planos semelhantes e
falta de eventos tardios. Correções foram feitas no executor compartilhado e
não em um runtime artesanal para o episódio. Uma revisão intermediária passou;
outra enquadrou o personagem perto demais e foi ajustada. Consultar a revisão
nativa FINAL para o resultado de produção.

Este adaptador cobre a família de transmissão/diferencial. Ainda não é um
compilador universal de todos os 19 canais. A seleção e os agentes são extensíveis,
mas pedidos sem adaptador verificado falham explicitamente. O modo atual é
`exploration`, com revisão humana obrigatória e sem promoção global automática.
A consolidação local/remota abrange o cliente e sua ponte; não houve sincronização
destrutiva de branches nem deploy do pipeline no servidor.

## Comando de produção e retomada

A partir de `/home/lpao/Documents/ChatGPT/Autoshorts`:

```bash
.venv/bin/python -m autoshorts.library_production \
  --machine /home/lpao/Desktop/maquina-preguica-3d \
  --inventory reports/c17f26-library-audit-20261116-r4/inventory.json \
  --out reports/c17f27-motor-aberto-agent \
  --channel motor-aberto \
  --topic 'Como funciona o diferencial automotivo' \
  --duration 110 --mode exploration \
  --episode /home/lpao/Desktop/maquina-preguica-3d/videos/c17f27-motor-aberto-diferencial-speechfix1 \
  --detailed-lab reports/c17f26-differential-lab-20261116/M02_018_diferenciais \
  --render
```

Reutiliza planos revisados, síntese em cache e artefatos íntegros. O orquestrador
local executa reconhecimento de fala offline, alinhamento, revisão nativa,
render integral, FFprobe e decodificação. Retomada só aceita episódio idêntico;
fontes divergentes são preservadas e exigem inspeção.


## Resultado final verificado

- Fonte final: `videos/c17f27-motor-aberto-diferencial-speechfix1` na Máquina.
- MP4 H.264/AAC, duração do arquivo 101,615 s (timeline 101,615604 s), 1080×1920,
  30 FPS. 3.049 quadros, renderizados em 152 s; etapa render/mix/encode em 199,32 s.
  RX590 confirmada pelo renderer ANGLE/radeonsi, não SwiftShader.
- Reconhecimento individual das 10 falas aprovado; alinhamento por ASR aplicado
  às legendas e eventos. No MP4 final, cobertura global reconhecida de **98,1%**,
  com todas as frases presentes em suas janelas. ASR é evidência probabilística,
  não aprovação humana de pronúncia.
- Revisão visual nativa: APROVADO; sete avisos editoriais mantidos. O personagem
  fica intencionalmente fora da tela em closes técnicos; CTA curto sem evento
  extra na segunda metade; ausência de elementos de videogame é intencional.
- Decodificação integral aprovada; nenhum intervalo preto detectado. Volume
  médio −18,6 dB, pico −3,2 dB, sem clipping. 17/17 efeitos usados, nenhum faltante.
  Sem trilha musical neste piloto, conforme `mix-relatorio.json`.
- Quadros extraídos do MP4 em 3, 35, 55 e 100 s foram inspecionados visualmente,
  além da folha nativa. Piso/fundo contínuos, mecanismo visível nos closes,
  personagem e cartão de Motor Aberto presentes.
- Hash MP4: `7cdec3953643ab0ed618fdb28ff117701d0e3ec38a03ccbed5d7995a22a5483c`.
- Retomada real do comando retornou o mesmo arquivo/hash e os mesmos registros
  de etapas, sem nova IA, síntese ou render. Ver `c17f27-idempotent-replay.log`.
- Integridade dos pilotos e 306 peças nativas reconfirmada contra os hashes da
  C17F26, sem repetir o inventário: `reports/c17f27-preservation.json`.

### Recuperação de fala aplicada

A primeira narração já tinha 101,61 s. O QA reprovou a grafia de `semieixos` e
identificou `esterçar` reconhecido como `estressar`. Adicionou-se apenas a
equivalência ortográfica exata `semieixos`/`semi-eixos`/`semi eixos`, com índices
de origem preservados para alinhamento (equivalence v7). `Esterçar` passou a ser
termo crítico explícito: NÃO foi equiparado a `estressar` nem se baixou limiar.

O segundo reconhecedor também não confirmou o termo. Um agente reescreveu só
essa expressão como `girar o volante`, mantendo o resto da fala. Fonte anterior,
áudio e transcrições rejeitados permanecem no episódio v2. O novo episódio
reutilizou nove falas em cache e gerou apenas uma fala nova (36 s nessa etapa,
incluindo reuso interno de segmentos). A duração final continuou 101,616 s.

A política implementada admite uma paráfrase e um novo episódio, com validação
completa e fonte anterior preservada; se falhar novamente, interrompe. Não há
repetições infinitas de IA ou de síntese.

### Entrega e pendências

Pasta e ZIP em `~/Desktop/arquivos_chatgpt/C17F27_Motor_Aberto_20261116`.
Inclui MP4, capa, roteiro, plano, fonte compilada, timeline, narração, folhas,
validações, custos e manifesto com hashes. Entregas anteriores não foram movidas
nem apagadas. Nenhum upload/importador de publicação foi acionado.

Restam: aprovação humana deste piloto; integração de outros adaptadores; teste
visual de ambientes abertos; resolução dos núcleos faltantes de C38/C74; ampliar
lotes; disponibilização gratuita ou autorização explícita de uma rota DeepSeek;
consolidação/deploy remoto além do cliente; benchmark em vários canais. Este
resultado não comprova ainda 600 vídeos/mês nem custo elétrico por vídeo.
