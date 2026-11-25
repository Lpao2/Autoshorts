# Rotina da biblioteca — 16/11/2026

## Direção atual do usuário

Após a primeira tentativa de fala da Eureca, o usuário pediu encerrar o reparo
em andamento e priorizar vídeos reais e o teste da meta **20 vídeos/dia, um por canal**.
O reparo único terminou; a frase continuou reprovada e ficou retida. Não abrir
novas rodadas de reformulação nesta fase. O serviço define
`AUTOSHORTS_3D_SPEECH_REPAIR=0`; a capacidade opt-in permanece no código, desativada.
As validações continuam obrigatórias para agendar. Rejeições de conteúdo são
classificadas como `speech_qa`/`visual_review`/`video_qa`, para que o lote continue
nos outros canais sem tratá-las como falhas da infraestrutura.

O vigésimo canal é **Engenharia em 3D**, existente no catálogo central e com
vínculo conectado à Google A. Sua produção/postagem estavam desativadas.
Foram reativadas, preservando a receita anterior `engrenagens-14` e acrescentando
`original-3d`, com limite de um vídeo/dia e janela original de 19h de São Paulo.
Os 19 perfis migrados e seu CSV continuam intactos. O canal legado é incluído
opt-in a partir da configuração central, apenas quando sua produção está ativa.
Sua foto existente e o handle aprovado `@engenhariaem3d1` foram vinculados ao
mesmo registro local de marcas. A categoria Science & Technology foi preservada.

O runtime desse canal passou por validação incremental separada, sem repetir a
auditoria dos 19 anteriores: `reports/c17f28-engineering-probe/` e
`reports/c17f28-engineering-runtime/`. O chão físico da oficina pertence a
`model.cenario.grupo`, um grupo irmão do modelo, e foi vinculado explicitamente.
Existem agora **20 destinos conectados, habilitados e admitidos no runtime**.
Isso é configuração validada, não comprovação de 20 vídeos finais por dia.

Para a rodada nova, os rascunhos antigos do Engenharia permaneceram como
`READY_FOR_REVIEW`, com todos os arquivos intactos, e deixaram de bloquear a
geração atual. A fronteira da implantação fica em
`~/.local/state/autoshorts/original-cycle/library-rollout.json`.
Somente rascunhos ainda não aprovados e anteriores a essa fronteira são
desconsiderados. Entregas novas para revisão e quaisquer aprovações/agendamentos
continuam bloqueando duplicatas. O teste remoto confirmou Engenharia livre para
o lote e Grana Clara/Motor Aberto ainda protegidos por entregas já aprovadas.
O filtro é somente de leitura; não cancela, aprova, apaga ou publica os rascunhos.

## Primeira prévia nova para avaliação

Foi renderizado um vídeo completo de 103,645s da Eureca Rápida, sobre a lapiseira,
com o compilador compartilhado e agentes; nenhum código exclusivo de episódio
foi escrito. A revisão visual nativa aprovou as 12 cenas (4 avisos intencionais).
Arquivo entregue: `~/Desktop/arquivos_chatgpt/Lote_Biblioteca_20_Canais_20261116/Eureca_Rapida_PREVIA_REVISAO.mp4`.
SHA-256: `34ccd240b2d9445cac57aa33d86f8369fae1a6681e922dfc21e4f14695667246`.
1080×1920, 30fps e decodificação integral conferidos.

Esta é uma **prévia de revisão**, não uma aprovação para publicação. A conferência
de fala ainda reprova a abertura, e os gates de entrega continuam bloqueando-a.
`review-only-preview.json` registra `publication_allowed:false`. O lote seguiu
para Energia em Giro (retido pela fala, sem nova reformulação) e Voo por Dentro
(“Como o leme controla a guinada?”). Os testes finais da integração passaram:
81 testes, incluindo limitação de reformulações, retomada, destino, preservação
dos 19 perfis e inclusão opt-in do vigésimo.

Pedido autorizado: reativar geração, agendamento e postagem; um vídeo por canal por dia.
As APIs de IA continuam limitadas a modelos explicitamente gratuitos, sem fallback pago.

## Resultado entregue

O Motor Aberto usa a foto PNG já salva e o identificador `@motorabertooficial1`.
O vídeo corrigido está em
`~/Desktop/arquivos_chatgpt/C17F28_Motor_Aberto_Card_Corrigido_20261116/video.mp4`.
SHA-256: `46366c5440ec87232d5559c393c25c210984871c65b83a0c978d99d11c8ae0c6`.

O importador existente recebeu a entrega `original-8e022d8456bb65473c27ef80`:
publicação 602, job de agendamento 604, **17/11/2026 às 18h de São Paulo**.
O recibo confirma `SCHEDULED`; o upload fica a cargo do publicador existente no horário devido.
Repetir a embalagem devolve o mesmo recibo, sem nova publicação.

## Fluxo recorrente

`autoshorts-original-3d.timer` aciona o diário existente `original_cycle`, agora com
`--backend library`. A cadência de verificação é cinco minutos; o diário mantém
uma tentativa diária por canal, com chave estável e checagem de entregas pendentes.
O publicador remoto continua separado: `autoshorts-original-publisher.timer`.

O backend `library_operations` seleciona pauta e redige/revisa o plano por meio do
cliente OpenRouter já existente (`baidu/ernie-5.5-flash-preview:free`). O cliente
confere preços, identidade da resposta e custo zero. Checkpoints impedem repetir
uma chamada cujo resultado ficou incerto. Roteiros e manuais são dados; modelos não
fornecem código executável, credenciais, destinos ou comandos de publicação.

O compilador existente recebe JSON com câmeras, alvos e gestos admitidos. Um único
executor cinematográfico serve os 19 perfis; não há novo código por episódio.
O plano só pode referenciar objetos reais, a animação padrão `atualizar(t)` e gestos
comprovados do personagem. Atores são criados em altura zero; o ambiente resolve o
contato com o piso. No Talhão, o solo adotado é a camada superior medida.

O Chatterbox PT-BR v0.3, com Voice Director v0.5 e referência sintética aprovada,
produz a fala localmente. Antes de agendar, são obrigatórios: conferência ASR,
alinhamento, revisão visual nativa aprovada, duração 100–120s, 1080×1920/30fps,
decodificação completa, volume, quadros pretos, fala no arquivo codificado,
integridade de caches e correspondência de marca/destino.

O agendamento usa os IDs, contas, limites e janelas do catálogo central.
O limite permanece um vídeo por canal por dia. Canais com entrega pendente são
retidos; o processo não aprova nem descarta o acervo antigo para abrir espaço.

As janelas existentes de São Paulo foram preservadas, entre 12h e 20h10.
Elas são a configuração operacional atual; não houve inferência de um horário
ótimo com base em métricas de audiência que não foram fornecidas.

Síntese/renderização usam uma trava local comum, incluindo retomadas. Ao iniciar
com agendamento autorizado, a rotina também conclui entregas da biblioteca que
tenham passado por todas as validações e parado antes de receber o recibo.
Essa retomada usa o mesmo importador idempotente e não aprova episódios reprovados.
Se a execução nativa for interrompida, a retomada exige o plano já revisado e a
cena congelada íntegra. Ela reutiliza esse checkpoint e os caches, sem uma nova
chamada de roteiro. Episódios com status `FAILED` continuam retidos.

## Ativação observada

Em 16/11 às 19h28, o timer local estava habilitado e ativo e o serviço carregava
o backend da biblioteca. O primeiro vídeo novo, da Eureca Rápida, estava em síntese
real no Chatterbox: “Como a lapiseira segura o grafite com três garras?”. O Energia
em Giro tinha o plano revisado: “Como o jato de água gira a turbina Pelton?”.
Isso comprova início de produção; não significa 19 vídeos finais concluídos.

Duas falhas iniciais de identificadores com hífen foram corrigidas por normalização
de IDs opacos, preservando texto, alvos e respostas originais. Ambos os planos
passaram por revisão técnica. Os diários e o circuito inicial foram arquivados
antes da retomada; a proteção de três falhas consecutivas continua funcionando.
Uma falha de transporte na revisão da Lente Aberta permanece retida, sem repetir
a chamada incerta ou usar provedor pago. Grana Clara e Motor Aberto tinham uma
entrega pendente cada e foram retidos pela checagem de duplicatas.

A primeira execução de recuperação começou antes da instalação da trava comum.
Uma guarda temporária (`reports/c17f28-recovery-hardware-guard.json`) mantém a
exclusão até a saída desse produtor. O serviço então verifica a entrega validada
e continua o diário; não há segundo agendador ou nova fila.

## Evidências e operação

- `reports/c17f28-native-probes-v3/profiles.json`: fábricas, alvos, gestos e determinismo.
- `reports/c17f28-runtime-checks-v3/results.json`: 19/19 PASS no executor comum;
  nenhuma amostra de piso fora da cobertura.
- `reports/c17f28-runtime-checks-v3/admission.json`: hashes do executor, catálogo e resultados.
  Alterações nesses arquivos interrompem a admissão até nova validação em lote.
- `~/.local/state/autoshorts/original-cycle/AAAA-MM-DD/`: diário e checkpoints dos agentes.
- `~/Desktop/maquina-preguica-3d/videos/original-*/testes/automation.json`:
  resultado por episódio; `library-publishing-receipt.json` comprova agendamento.

```bash
systemctl --user status autoshorts-original-3d.timer autoshorts-original-3d.service
journalctl --user -u autoshorts-original-3d.service -f
# Interromper a geração:
systemctl --user stop autoshorts-original-3d.timer autoshorts-original-3d.service
# Publicador remoto tem controle separado; parar geração não desfaz agendamentos.
ssh servidor systemctl --user status autoshorts-original-publisher.timer
```

O serviço local foi alterado por drop-in `autoshorts-original-3d.service.d/library.conf`.
As unidades anteriores estão em `.autoshorts-backups/c17f28/systemd/`.
Antes da primeira entrega, o banco remoto foi copiado com a API de backup SQLite
para `/srv/autoshorts/config/backups/c17f28-before-library-activation.db` (modo 600).
Nenhum reset, merge destrutivo ou push foi realizado sobre o checkout com alterações prévias.
