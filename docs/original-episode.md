# Episódios autorais — fluxo opt-in

A geração criativa usa Codex CLI autenticado por ChatGPT. Consome o limite da
conta; não existe fallback silencioso para API. Áudio, revisão, ASR, render e
empacotamento são locais. Nenhum agendamento recorrente é ativado.

```sh
autoshorts criar --canal engenharia-em-3d \
  --tema 'Como funciona um disjuntor termomagnético?' \
  --model gpt-6.1-sol --upload-private
```

Sem `--render`, gera e revisa as cenas. `--prepare-only` apenas salva o contexto.
`--render` produz e valida o vídeo; `--deliver` acrescenta importação central;
`--upload-private` acrescenta upload privado, nunca publicação pública.

O destino deriva de canal, tema e `--revision`, com bloqueio exclusivo por job.
Repetir o comando retoma etapas concluídas. Uma chamada de modelo iniciada e sem
resultado conciliado não é repetida automaticamente. Para uma nova produção
intencional, informar uma revisão diferente. Não apagar o journal para tentar de
novo. O consumo real fica em `testes/model-usage.json`.

A voz é imposta pelo registro aprovado `.95/.65/.70`, seed42, aceleração até1.05.
O modelo fornece roteiro, ficha visual e código específicos, não altera o motor.
O código é verificado e passa pela revisão visual existente. A comparação de ASR
é probabilística: pode rejeitar uma fala correta e não prova fidelidade absoluta.
As correções locais atingem somente frases reprovadas; duas rodadas por seed e uma última com expressividade/temperatura moderadas.
Um segundo reconhecedor medium local confirma divergências sem receber o texto esperado como prompt. Cache e versões anteriores são preservados. Falhas persistentes bloqueiam o fluxo.

A entrega usa SSH existente, staging privado, SHA256, promoção atômica e o
importador central. Upload incerto não é repetido automaticamente. Estado central
`PUBLISHED` no serviço existente significa upload concluído: a privacidade do
vídeo continua `private`. Não confundir com autorização para publicação pública.

## Limitações desta primeira implementação

- Um canal, um computador e um modelo explicitamente selecionado.
- Revisão automática do motor mede critérios técnicos; não substitui avaliação
  semântica de engenharia nem garante estética equivalente às referências.
- Código gerado passa por filtros estáticos, que **não são sandbox de segurança**.
  A produção com código arbitrário precisa de isolamento adicional antes de ser
  oferecida a temas/fontes não confiáveis ou múltiplos usuários.
- Sem ciclo automático de correção de código por modelo nesta versão.
- A fila SSH de receitas existentes é preservada; este comando autoral local
  integra a entrega central, sem ainda aceitar despacho autoral pelo servidor.

## Comparação com Sol em Extra High

O comando aceita `--reasoning-effort low|medium|high|xhigh|max` e
`--codex-timeout 10..3600` (segundos). Modelo e esforço ficam registrados no
journal e no uso da chamada; mudar o esforço de um job exige outra revisão.
O padrão continua `low`. Para um teste novo, local, sem upload:

```sh
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main criar \
  --canal engenharia-em-3d \
  --tema 'Como funciona um disjuntor termomagnético?' \
  --model gpt-6.1-sol --reasoning-effort xhigh --codex-timeout 1800 \
  --revision sol-xhigh-01 --render
```

O esforço controla a geração de roteiro e código; Chatterbox continua responsável
pela fala, e os gates de qualidade continuam ativos. Testes do adaptador verificam
que `xhigh` chega ao `codex exec`; a preparação desse job foi validada sem chamada
real ao modelo. Nenhuma nova produção foi iniciada durante a entrega do comando.

## Ressalvas e publicação explícita

O padrão do comando agora é `--speech-policy balanced`. Após esgotar as rodadas
de reparo e tentar o segundo reconhecedor, diferenças pequenas e delimitadas
podem ser aceitas como `APPROVED_WITH_RESERVATIONS`. O registro contém hashes do
WAV, do texto e da transcrição, tentativas e evidência. Números, negações,
contrastes de sentido, omissões de conteúdo, termos técnicos não autorizados e
caudas sonoras continuam bloqueando. Para exigir aprovação estrita, use
`--speech-policy strict` (inclusive ignorando ressalvas já registradas).

`--publicar` / `--publish` habilita entrega e **upload público imediato** pelo
publisher existente, após os gates de qualidade. Não há ativação de recorrência.
É mutuamente exclusivo com `--upload-private`. Sem ambos, não ocorre upload.
O manifesto recebido continua privado; somente a publicação criada para esse
job recebe a revisão para público, com intenção durável antes do upload.

```sh
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main criar \
  --canal engenharia-em-3d \
  --tema 'Como usar um telescópio para observar estrelas?' \
  --model gpt-6.1-sol --reasoning-effort xhigh --codex-timeout 1800 \
  --revision sol-xhigh-telescopio-01 --speech-policy balanced --publicar
```

Esse comando retoma a mesma produção e não repete a geração criativa concluída.
No telescópio atual, o áudio está aceito com uma ressalva, mas a revisão visual
continua pedindo sete correções: o comando bloqueia ali até que sejam resolvidas.
A revisão visual precisa escrever `RESULTADO: APROVADO`; exit code0 não basta.
Mudança posterior de `cena.js` também exige rever a cena.

O recibo central é salvo antes da mudança de privacidade/upload e depois de
receber o ID remoto. Uma reconexão não reimporta metadados privados por cima da
publicação pública, nem reenvia um upload de resultado incerto. Após o upload,
consulta `videos.list` para conferir canal e privacidade reais. Se o YouTube
mantiver privado ou a consulta falhar, preserva o ID e bloqueia a confirmação;
não repete o upload. Referência: https://developers.google.com/youtube/data/reference/rest/v3/videos/list

A publicação pública foi validada com SQLite e uploader/verificador simulados;
não foi realizado upload real durante essa implementação.

## Recuperação visual automática

O fluxo agora instala uma extensão opcional do canal para reservar legendas e
separar textos/símbolos. A revisão pode reenquadrar planos com personagem colado,
com até duas rodadas locais. Uma auditoria de15 instantes por cena também é
obrigatória. Após o áudio aprovado, a revisão é repetida com os tempos reais antes
do render final. Detalhes: [visual-layout.md](visual-layout.md).

No telescópio, as sete correções obrigatórias foram resolvidas, com270 instantes
verificados e nenhuma síntese ou geração criativa nova. O comando já pode retomar
a etapa de render. Os relatórios antigos e a versão anterior estão preservados.

## Publicação real — 05/11/2026

A pedido explícito do usuário após assistir ao vídeo, o comando foi retomado
com `--publicar`. Entrega com SHA256 verificado, Publication367, canal
Engenharia em3D (`UCBQp-H6k8qxvtQOwMIWizYg`). YouTube confirmou visibilidade
pública e Channel ID correto. URL: https://www.youtube.com/watch?v=jbpT9602f44
Nenhuma geração de roteiro, síntese ou render foi repetida nesta entrega.
Recibos local e central preservados com ID remoto e intenção de publicação.
