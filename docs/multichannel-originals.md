# Vídeos originais por canal — 05/11/2026

O comando `criar` agora usa o catálogo central do AutoShorts. Aceita nome, slug,
UUID ou ID YouTube. Os apelidos de um canal geram a mesma identidade de job; canais
diferentes têm jobs, pastas e entregas separados. Engenharia conserva o identificador
legado, incluindo o episódio publicado #367.

## Uso no principal

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main canais

/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main criar \
  --canal engenharia-em-3d \
  --tema "Como funciona uma ponte suspensa?" \
  --model gpt-6.1-sol --reasoning-effort high --codex-timeout 1800 \
  --revision ponte-01 --agendar
```

`--agendar` implica renderizar e entregar, passa pelas validações, aprova o resultado
e cria um job no scheduler central. Usa as janelas, timezone, pausas e limites existentes;
não faz upload dentro desse comando. O serviço de scheduler já existente realiza o
upload quando o job vence. Isso autoriza a publicação daquele vídeo no horário da fila.
O recibo salva ID do scheduler e horário em UTC, acompanhado do timezone local.

Alternativas mutuamente exclusivas:

- `--publicar`: publica imediatamente após validação, sem aguardar a janela.
- `--upload-private`: upload privado imediato.
- `--deliver`: entrega somente para revisão, sem aprovar/publicar.
- `--render`: produz localmente, sem transferir.
- `--prepare-only`: inspeciona o contexto e destino, sem chamar o modelo ou sintetizar.

Usar `--canal fato-rapido`, por exemplo, seleciona a conta Google C; Engenharia e
Código Social usam a Google A. As credenciais ficam no servidor. A seleção não depende
de trocar a conta aberta no navegador. Credencial ausente, revogada ou vinculada a
outro destino interrompe a seleção antes da chamada criativa. Revogações posteriores
continuam sendo verificadas pelo publicador antes de aprovar/enviar.

## Perfil e estilo

O pacote de contexto criativo aceita até 200.000 bytes em UTF-8 (200 KB).
Esse teto interno é medido em bytes, não em tokens.

O contexto criativo recebe tema do canal, instruções editoriais, tom, público,
duração alvo, marca aprovada e direção visual. Os arquivos globais `canal/canal.md`
e `canal/identidade.md` não são usados como identidade de outros canais. Exemplos de
código servem para APIs, não para copiar marca/tema. Continuam vigentes os limites
atuais da geração original: 6..18 cenas e 100..230 palavras.

A materialização impõe voz local, música, cor, cartão final, idioma e categoria do
canal escolhido. A voz aprovada do Engenharia é o padrão compartilhado quando não
há narrador próprio. O perfil central de produção pode escolher outro narrador ou
motor. As vozes precisam existir em `canal/vozes.json`; referências são aliases em
`~/tts-lab/referencias`. Kokoro usa `pm_alex`, `pm_santa` ou `pf_dora`. Nenhum fallback
premium é permitido.

Ajustes específicos do worker ficam em `~/.config/autoshorts/creative-channels.json`,
ou no arquivo indicado por `--channel-profiles`. Veja `examples/creative-channels.json`.
O mapa é indexado por UUID central, não por apelido. Permite narrador, parâmetros
avançados, velocidade máxima, música local, cor, estilo, direção visual, handle e
logo PNG/JPEG embutido. Destino YouTube e conta não podem ser alterados por esse mapa.
Por padrão o handle vem da marca aprovada e a cor do perfil visual central.

O perfil é congelado em `testes/channel-profile.json` na primeira preparação;
retomadas reutilizam esse arquivo. Mudanças de perfil precisam de nova `--revision`.
O logo global da Máquina só é herdado pelo Engenharia; outros canais usam seu logo
explicitamente configurado ou sua inicial. A extensão é opt-in e não modifica o motor.
Imagens embutidas não são enviadas no contexto textual do modelo.

Para um novo canal de Construção em 3D: cadastrar/vincular o canal no AutoShorts,
conectar OAuth, aprovar sua marca e configurar perfil editorial/horários. Depois disso,
o mesmo comando o encontra automaticamente; não exige uma cópia da Máquina nem uma
nova condição no código. Esse trabalho não criou uma conta YouTube nova.

## Integração e recuperação

Entrega mantém manifesto v1, checksums SHA256 e promoção atômica. A publicação é
idempotente por canal/checksum e o job por canal/tema/revisão. Repetir uma entrega
agendada consulta o job existente. Uma falha ao salvar recibo depois de enfileirar
é recuperada pelo vínculo de publicação na base, sem criar outro job. Vídeos com
intenção de upload imediato não são convertidos silenciosamente em agendamento;
entregas agendadas também não são enviadas imediatamente por uma repetição com
`--publicar`. Upload incerto continua exigindo reconciliação, sem repetição cega.

O Engenharia não possuía tema de catálogo/perfil de mercado do scheduler. Foram
adicionados somente seus registros: categoria 28, `America/Sao_Paulo`, janela diária
19:00–19:30, limite global existente de um job por canal/dia. Os horários dos demais
canais e a desativação do tema de cortes do Engenharia foram preservados. Há backup
SQLite consistente anterior em `/srv/autoshorts/config/backups/multichannel-scheduler-*.db`.

Nenhum serviço operacional foi reiniciado. No servidor foram instalados somente o
resolvedor `creative_channels.py` e a extensão de `creative_publishing.py`, com backup
da versão anterior. O ciclo recorrente de escolha de tema/produção não foi ativado.
`--agendar` integra a saída ao scheduler de publicação, não agenda novas produções diárias.

## Evidência real

- Catálogo consultado via SSH: 62 registros, 61 com ID YouTube, quatro contas Google.
- OAuth verificado em chamadas reais: Engenharia/Google A, Código Social/Google A,
  Fato Rápido/Google C; todos CONNECTED e IDs de canal correspondentes.
- Planejamento central real, sem enfileirar: Engenharia resolve a janela diária 19h;
  Fato Rápido e Código Social mantêm suas próprias janelas.
- Dois contextos reais preparados, Engenharia e Fato Rápido, sem chamada criativa.
  Os 61 canais vinculados também passaram pela montagem de contexto (máximo 102.728
  bytes, abaixo do teto de 110 KB); o piloto legado sem vínculo foi bloqueado.
- Prévia Three.js real com perfil Fato Rápido e voz de teste, usando RX 590. Cartão
  final mostra nome/inicial vermelha desse canal, sem o logo do Engenharia. O código
  de cena foi reutilizado do telescópio exclusivamente para testar a troca de identidade.
- 89 testes aprovados (16,14s), com SQLite real e uploader simulado cobrem seleção/isolamento,
  motores locais, apelidos, perfil imutável, marca, scheduler/timezone, falha de recibo,
  repetição sem duplicação e compatibilidade do fluxo anterior.
- #367 permanece PUBLISHED, ID `jbpT9602f44`. Não houve novo upload/publicação.

Arquivos de prévia: `videos/original-3543da2752614ea77980b032/testes/previa-8.0s.jpg`
e `previa-84.0s.jpg` na Máquina. Preparação Engenharia:
`videos/original-9666f49c40d1b7812b66ac26/testes/`.

Limite de validação: não foi feita uma nova produção criativa completa nem upload
em um segundo canal nesta mudança. O roteamento/OAuth foram conferidos realmente;
o fluxo de agendamento e publicação foi exercitado isoladamente em testes, sem
inserir um vídeo de teste na fila operacional que pudesse ser publicado sozinho.
