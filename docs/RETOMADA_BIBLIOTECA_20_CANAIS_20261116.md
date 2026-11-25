# Prompt de retomada — AutoShorts, biblioteca e lote dos 20 canais

Continue o desenvolvimento e a operação do AutoShorts a partir deste estado. Leia
este contexto como um registro do trabalho; as instruções atuais do usuário têm
prioridade. Não reinicie as auditorias nem refaça o que já está funcionando.

## Objetivo e orientação atual do usuário

O usuário quer vídeos reais com a Máquina Preguiça, biblioteca personalizada,
agentes de IA e a qualidade dos pilotos C17F24C2/C17F25B, usando um pipeline
compartilhado, sem escrever código exclusivo para cada episódio. A meta operacional
é **20 vídeos por dia, um para cada canal**. Não é necessário comprovar os 20 antes
de encerrar esta etapa/conversa; continuar a produção é a prioridade.

Pedidos recentes que prevalecem:

- Finalizar o reparo de fala que estava em andamento e **não abrir novas rodadas de
  reformulação de frases nesta fase**. O reparo único terminou e ficou retido na QA.
- Focar em entregar uma pequena amostra e executar o lote, registrando obstáculos.
- Não inspecionar manualmente cada vídeo. Usar as checagens automáticas e avaliação
  humana por amostragem.
- Não esperar homologar toda a biblioteca para produzir.
- Manter as proteções, não usar APIs pagas sem autorização.
- O usuário autorizou **gerar, agendar e postar** na rotina diária. Isso atualiza a
  instrução antiga de não publicar automaticamente. Só entregas aprovadas pelos
  gates devem chegar ao publicador. Prévia com fala reprovada não está autorizada
  para publicação.
- O último pedido foi encerrar logo esta etapa e entregar este prompt para outro
  chat continuar. Não ficar esperando completar um teste de 24h nesta conversa.

## Ambientes e cuidado com o trabalho existente

- Repositório principal: `/home/lpao/Documents/ChatGPT/Autoshorts` (**A maiúsculo**).
- `/home/lpao/Documents/ChatGPT/autoshorts` é outro diretório, com helpers legados
  ainda utilizados, especialmente `p01/exportar_entrega.py` e QA de mix.
- Máquina/renderizador: `/home/lpao/Desktop/maquina-preguica-3d`.
- Biblioteca nativa instalada: `/home/lpao/Desktop/Biblioteca-Visual-3D` e os arquivos
  em `maquina-preguica-3d/canal/pecas`.
- ZIP recebido: `/home/lpao/Downloads/WhatSie/Biblioteca_Autoshorts_Maquina_Preguica.zip`.
- Servidor: SSH `servidor` ou `lpao@192.168.3.133`.
- Código remoto: `/srv/projects/autoshorts`; Python remoto `.venv/bin/python`.
- Banco: `/srv/autoshorts/data/autoshorts.db`.
- Configuração central: `/srv/autoshorts/config/automation.local.json`.
- Checkout local tem muitas modificações anteriores e arquivos não rastreados.
  Não fazer reset/clean, sobrescrever o remoto inteiro ou push forçado. Não houve
  commit/merge/push nesta etapa. A consolidação completa local/remoto continua pendente.
- Backups desta etapa: `.autoshorts-backups/c17f28/`; os anteriores estão em
  `.autoshorts-backups/c17f27/` e nos relatórios/documentos existentes.

## O que foi implementado

1. **Marca real no card final.** `library_branding.py` lê o registro existente
   `~/.config/autoshorts/creative-channels.json`, validando PNG, handle e identidade.
   Motor Aberto usa foto salva e **@motorabertooficial1**. O card mostra foto, nome
   e identificador. Foi corrigido também o enquadramento genérico da CTA para a
   legenda não cobrir o rosto. Nunca imprimir o JSON inteiro: contém imagens enormes
   em base64. Ler somente campos necessários e hashes.
2. **Backend recorrente da biblioteca.** `library_operations.py` liga pauta,
   roteiro/revisão, compilador compartilhado, Chatterbox, gates e importador existente.
   Modelos devolvem somente JSON; não geram JS executável nem escolhem credenciais,
   destino, comandos ou política de postagem.
3. **Executor compartilhado.** `assets/library-cinematic.js`, via
   `recipe_compiler.compile_native_library_plan`, usa fábricas, alvos e gestos reais,
   câmeras contínuas, enquadramento medido, etiquetas sincronizáveis, marca e ambiente.
   Não foi criado um script cinematográfico exclusivo para cada episódio.
4. **Homologação em lote.** 19 conjuntos nativos passaram por probe de fábricas,
   determinismo, alvos, gestos, ambiente e pelo executor comum. O vigésimo passou
   incrementalmente. Hashes de fonte/recursos/resultados bloqueiam admissão obsoleta.
5. **Rotina existente reaproveitada.** `original_cycle.py --backend library` usa o
   diário por data/canal, chaves estáveis, fila, limites, publicador e credenciais
   existentes. Há exclusão para uma síntese/renderização por vez e retomada de
   trabalho nativo interrompido a partir do plano revisado e da cena íntegra.
6. **Entrega e agendamento.** `package_and_schedule` confere evidências, hashes,
   identidade, áudio, timeline e vídeo e usa o contrato v1/importador/scheduler
   existentes. Repetição devolve o recibo anterior. Uma prévia reprovada não passa.
7. **Vigésimo canal.** Engenharia em 3D já existia, com produção/postagem desativadas.
   Foi reativado no catálogo central; preservou-se `engrenagens-14` e acrescentou-se
   `original-3d`, alvo 110s, um/dia, janela original **19h São Paulo**. Categoria
   Science & Technology preservada. Os 19 perfis migrados e o CSV não foram alterados;
   `ChannelLibrary(include_legacy=True)` inclui o legado a partir da configuração central.
8. **Rascunhos antigos.** A fronteira `~/.local/state/autoshorts/original-cycle/library-rollout.json`
   permite que rascunhos ainda não aprovados anteriores à implantação não bloqueiem
   a rodada nova. O filtro é somente de leitura: nenhum arquivo/publicação antigo
   foi apagado, aprovado ou publicado. Entregas novas para revisão e quaisquer
   aprovações/agendamentos continuam bloqueando duplicatas. Engenharia ficou livre
   para nova produção; Grana Clara/Motor ainda têm entrega aprovada pendente.

## Limites honestos do que está integrado

- A escolha automática está restrita aos **conjuntos admitidos por canal**, em geral
  um conjunto P1 com seus componentes e um ator. Os agentes escolhem pauta e direção
  dentro dessas capacidades. O sistema ainda não escolhe e combina livremente todo
  o acervo amplo do ZIP, P2 e todas as famílias de mecanismos.
- O Motor Aberto anterior usou efetivamente o novo diferencial M02 e engrenagens
  incorporadas com hashes fixos. O restante do lote usa os conjuntos nativos já
  verificados da biblioteca personalizada. Não declarar que todos os 425 arquivos
  do ZIP estão homologados ou disponíveis para seleção livre.
- A auditoria anterior verificou 425 hashes/408 variantes JS e preservou os 306
  arquivos nativos. Não repetir essa auditoria. Ver `docs/library-integration-c17f26.md`
  e `docs/autonomous-library-c17f27.md`.

## IA e voz

- Cliente existente OpenRouter, chave **somente no servidor**. Rota recorrente:
  `baidu/ernie-5.5-flash-preview:free`. O cliente consulta preços antes de cada POST,
  exige ID `:free`, tarifas zero, custo zero e proíbe fallback pago.
- SHA esperado do cliente remoto `ai_openrouter.py`:
  `57dce79bd3545b5ba1b3d9a456209da258c3c6cabe579cc13cab344b5c272a95`.
  Não formatar esse arquivo nem alterar sem atualizar a verificação conscientemente.
- Checkpoints `*-started.json`, `*-response.json`, `*-error.json` impedem repetir
  chamadas de transporte com resultado incerto. Não apagar marcadores para tentar
  novamente sem reconciliação. Não há compra de créditos autorizada.
- DeepSeek não foi o roteirista deste lote; foi usado ERNIE gratuito. Integração
  específica DeepSeek continua pendente se voltar a ser prioridade.
- Chatterbox local: **backend PT-BR v0.3 + Voice Director v0.5**. Não confundir
  essas versões. Referência sintética aprovada `engenharia-alex-sintetica-v1`.
- Endpoint local 3910, CPU/4 threads, identidade verificada; não contornar a identidade.
  Modelo esperado: `e77fb51cd1af07d10f608c1e8dadaa251fe9c4dd3c1d24a2a1b798349af50dff`.
- Gestão: Python do repo + `/home/lpao/tts-lab/ttsctl.py status` / `start --engine
  chatterbox --backend ptbr-v03 --threads 4`. O render usa guard local-only e adaptador
  PT-BR; não editar o motor nativo para contornar proteções.

## Serviços e estado que ficaram rodando

```bash
cd /home/lpao/Documents/ChatGPT/Autoshorts
systemctl --user status autoshorts-original-3d.timer autoshorts-original-3d.service
journalctl --user -u autoshorts-original-3d.service -n 20 --no-pager
ssh servidor systemctl --user status autoshorts-original-publisher.timer
```

- Timer local habilitado/ativo; serviço usa `--backend library`.
- `AUTOSHORTS_3D_AUTO_SCHEDULE=1`, `AUTOSHORTS_3D_SPEECH_REPAIR=0`.
- Drop-in: `~/.config/systemd/user/autoshorts-original-3d.service.d/library.conf`.
- Unidade de referência: `deploy/autoshorts-original-3d.service`.
- Serviço é `Type=oneshot` longo. `activating/start` enquanto o processo produz
  significa execução em andamento, não falha de inicialização.
- Timer consulta a rodada a cada cinco minutos após o término; não cria 20 jobs
  a cada cinco minutos. O diário e backlog garantem idempotência.
- Publicador remoto existente ativo. Não parar os fluxos de cortes de outros canais.
- A produção local inibe suspensão enquanto trabalha; depende do computador ligado.
- Diário: `~/.local/state/autoshorts/original-cycle/AAAA-MM-DD/`.
- Cada `*-library-ai/` contém respostas e planos. `original-*` pode ter muitos
  vídeos antigos: derive a pasta pela chave do diário atual; não contar antigos como
  resultados desta rodada.
- Circuito de três falhas consecutivas permanece. As falhas iniciais de formato
  foram resolvidas e o circuito arquivado com evidência. Falhas de QA conhecidas são
  classificadas como conteúdo para o lote continuar nos outros canais. Não ficar
  limpando um circuito causado por falha externa não resolvida.

## Entregas concretas

### Motor Aberto — final validado e agendado

`/home/lpao/Desktop/arquivos_chatgpt/C17F28_Motor_Aberto_Card_Corrigido_20261116/video.mp4`

- Diferencial automotivo, ~101,6s, 1080×1920/30fps, foto e handle reais.
- SHA: `46366c5440ec87232d5559c393c25c210984871c65b83a0c978d99d11c8ae0c6`.
- Publicação **602**, scheduler job **604**.
- **17/11/2026 às 18h America/Sao_Paulo**, UTC `2026-11-17T21:00:00+00:00`.
- Job `original-8e022d8456bb65473c27ef80`; recibo em
  `~/Desktop/maquina-preguica-3d/videos/c17f28-motor-aberto-branded/testes/library-publishing-receipt.json`.
- No recibo: `SCHEDULED`, upload ainda não realizado naquele momento. Verificar
  estado atual antes de afirmar que foi publicado. Não duplicar a entrega.

### Eureca Rápida — prévia nova completa, postagem bloqueada

`/home/lpao/Desktop/arquivos_chatgpt/Lote_Biblioteca_20_Canais_20261116/Eureca_Rapida_PREVIA_REVISAO.mp4`

- “Como a lapiseira segura o grafite com três garras?”, 103,645s.
- SHA: `34ccd240b2d9445cac57aa33d86f8369fae1a6681e922dfc21e4f14695667246`.
- 12 cenas, visual nativo APROVADO com 4 avisos intencionais; decodificação integral,
  1080×1920/30fps conferidos. Foto, nome e handle do canal corretos.
- Plano gerado/revisado por agentes e compilado pelo executor compartilhado.
- **É prévia de revisão**, não um vídeo final liberado para publicação. QA de fala
  da abertura continua reprovada. Não alterar isso para fazer o lote parecer aprovado.
- Fonte original: `~/Desktop/maquina-preguica-3d/videos/original-6ec5814b73bb7593fd8750ba`.
- Variante do reparo único: mesma pasta com sufixo `-speechfix1`.
- Áudios anteriores, plano original e respostas preservados. Não abrir outro reparo.

### Energia em Giro — segunda prévia completa entregue

- “Como o jato de água gira a turbina Pelton?”, duração natural **97,89s**.
- Pasta: `~/Desktop/maquina-preguica-3d/videos/original-eaf86d27f805669250e850a7`.
- Fala ficou retida, sem nova reformulação. Visual nativo aprovado com 8 avisos.
- A prévia somente para avaliação terminou e teve decodificação integral conferida.
  Log: `testes/review-only-render.log`. Cópia entregue:
  `/home/lpao/Desktop/arquivos_chatgpt/Lote_Biblioteca_20_Canais_20261116/Energia_em_Giro_PREVIA_REVISAO.mp4`.
- SHA-256: `f5717e6d68a0de2f88e83940a3ab94caf7078cf33dad2428ffd016a3607f0de1`.
- Essa prévia também não está autorizada para publicação; a QA de fala permanece retida.

## Estado do lote na última leitura (16/11/2026, cerca de 20h13 São Paulo)

- Voo por Dentro: **PRODUCING**, “Como o leme controla a guinada?”.
  Pasta atual `~/Desktop/maquina-preguica-3d/videos/original-5ff31ea55e56ce9bbba2f727`;
  11 caches de voz observados. Usar o diário para ler o estado atualizado.
- Eureca Rápida: FAILED/speech_qa; há a prévia entregue acima.
- Energia em Giro: FAILED/speech_qa; segunda prévia completa entregue para revisão.
- Lente Aberta: NEEDS_RECONCILIATION por erro de rede (`OSError`) na revisão
  OpenRouter. A causa de rede exata não foi determinada. Não repetir a chamada incerta.
- Motor Aberto: BACKLOG porque já tem vídeo aprovado/agendado.
- Grana Clara: BACKLOG por entrega já aprovada pendente; preservar esse bloqueio.
- Engenharia: admitido e habilitado; rascunhos antigos não bloqueiam a rodada nova.
- Os outros canais ainda seriam percorridos pela mesma execução sequencial.
- Snapshot auxiliar: `reports/c17f28-handoff-snapshot.json` (não é estado ao vivo).
- **Não houve comprovação de 20 vídeos novos aprovados/dia**. Não contar pastas antigas,
  variantes de fala, prévias reprovadas ou meros perfis habilitados como 20 entregas.

## Falhas identificadas e o que não repetir

- Dois roteiros usavam `cena-01`/`cena-1`; o contrato exige underscore. Foi corrigida
  a normalização de IDs opacos, sem alterar texto/alvos. Respostas originais mantidas.
- Alguns atores exigem criação `[x,0,z]`. O probe guardava posição após ajuste ao
  chão; corrigido para guardar a posição de criação. O ambiente resolve o apoio.
- Dois personagens não têm `apontar`; os gestos são agora específicos do ator.
- Piso do Talhão: camada superior explícita `pecas.campo.g.children[1]`.
- Piso da oficina do Engenharia está em `cenario.grupo`, irmão de `model.g`.
- A QA da fala segue estrita (equivalence version 7). Exemplos pendentes envolvem
  artigos “um/o” classificados como números e diferenças de reconhecimento.
  Isso pode conter falsos positivos, mas não foi feita uma flexibilização global.
  Não aprovar automaticamente quantidades/termos divergentes. O usuário pediu
  suspender reformulações e seguir o lote.
- O pipeline ainda impõe 100–120s nas entregas finais. Energia ficou em 97,89s;
  mesmo resolvendo a fala, essa duração seria outro bloqueio. No futuro definir
  claramente a faixa do lote por canal, sem inserir enchimento ou acelerar voz
  artificialmente. O requisito explícito 100–120s foi cumprido no Motor Aberto.

## Arquivos principais e provas

- `src/autoshorts/library_operations.py`: produção recorrente, retomada, embalagem,
  escopo de backlog e variante única opt-in de fala (desligada).
- `src/autoshorts/library_production.py`: cliente/checkpoints, execução nativa e QA.
- `src/autoshorts/library_branding.py`, `recipe_compiler.py`, `original_cycle.py`,
  `channel_library.py`, `assets/library-cinematic.js`, `assets/library-timing.js`.
- `tools/probe_library_channels.cjs`, `tools/check_native_library_runtime.cjs`.
- `reports/c17f28-native-ready.json`, `c17f28-runtime-checks-v3/`:
  19 admissões e hashes (não refazer por rotina).
- `reports/c17f28-engineering-probe/`, `c17f28-engineering-runtime/`: admissão
  incremental do vigésimo; as admissões dos 19 anteriores foram preservadas.
- `reports/c17f28-rollout-backlog.json`: verificação do escopo de rascunhos antigos.
- `docs/library-routine-c17f28.md`: detalhes da instalação e evolução.
- Última suíte relevante: **81 testes passaram** (produção, ciclo diário, marca,
  inclusão do vigésimo, retomada, entregas, calendário e escopo de backlog).

Backups remotos:

- `/srv/autoshorts/config/backups/c17f28-before-library-activation.db` (backup SQLite consistente).
- `/srv/autoshorts/config/backups/c17f28-before-engineering-1794869421662002922.json`.

## O que falta fazer, por prioridade

1. Observar a execução atual sem reiniciá-la desnecessariamente. Deixar o lote
   produzir. As duas prévias estão entregues; avaliar poucas amostras quanto
   a clareza do mecanismo, atuação, uso do cenário, câmera, card, ritmo e áudio.
2. Registrar resultados por canal: concluído e aprovado/agendado, prévia para revisão,
   retido pela fala/duração, erro de provedor e pendência existente. Medir duração
   real do ciclo; não declarar 20/dia sem evidência. Não esperar comprovar isso para
   encerrar esta etapa nem auditar manualmente todos os vídeos.
3. Corrigir apenas gargalos que bloqueiem produção em lote. Prioridade atual não é
   aperfeiçoamento de frases, novo sistema de filas ou expansão de infraestrutura.
4. Depois, ampliar a escolha automática entre mais famílias da biblioteca já
   homologadas, em vez de manter apenas o conjunto principal por canal. Não é
   necessário homologar todo o ZIP para esse avanço.
5. Consolidar diferenças local/remoto com revisão e backups, preservando recursos.
   Integração específica de DeepSeek e expansão da biblioteca ficam subordinadas
   à entrega de vídeos e à cadência, não devem desviar a tarefa novamente.

Não apresente como concluídos: homologação total do ZIP, seleção livre de todo o
acervo, integração DeepSeek, consolidação Git/remota completa ou 20 vídeos aprovados
por dia. O que está concreto é a rotina configurada, o Motor final/agendado,
duas prévias novas completas entregues e o lote em andamento.
