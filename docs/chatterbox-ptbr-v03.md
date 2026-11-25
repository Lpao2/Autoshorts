# Chatterbox PT-BR v0.3 e personagens cozy

Integração local de 09/11/2026. Timer de produção continua parado e desabilitado.
O piloto é local; não foi importado, agendado ou enviado ao YouTube.

## Arquitetura

O caminho de produção continua `creative_episode` → renderizador da Máquina →
`local-tts` → supervisor HTTP → worker persistente. O backend `ptbr-v03` usa o
ambiente já instalado em `~/tts-ptbr-lab-v021/venv-chatterbox-ptbr`, CPU, quatro
threads e um modelo por worker. O supervisor mantém seus locks, timeout efetivo,
cancelamento do grupo de processos e recuperação após falha.

`src/autoshorts/ptbr_v03.py` conecta o laboratório aprovado ao supervisor, sem
reescrever sua segmentação/perfis/junção. Os três módulos do laboratório foram
preservados em `vendor/tts_ptbr_v03`; a única alteração interna restringe a exceção
do S3Gen exatamente a `tokenizer._mel_filters` e `tokenizer.window`. Outros pesos
ausentes ou inesperados continuam causando erro. Nenhum peso foi modificado.
As importações do laboratório ficam isoladas para não confundir versões diferentes
de `tts_lab` quando outros experimentos estão no mesmo processo.

O motor antigo continua disponível com `--backend legacy` e seu ambiente original.
Fontes pequenas do supervisor/worker/controle estão versionáveis em `deploy/tts/`;
backups anteriores ficam em `~/tts-lab/backups/ptbr-v03-20261109/`.

## Configuração e direção vocal

Editar `config/production/tts-ptbr-v03.json`. O bloco `direction` contém os perfis
originais de curiosidade, explicação, descoberta, alerta e contraste, incluindo
overrides por `?` e `!`. Neutro é tratado como explicação, pois o laboratório
aprovado contém cinco perfis, não um sexto perfil independente.

Pausas-alvo: vírgula 60 ms, ponto 620 ms, pergunta/exclamação 710 ms, cenas 550 ms.
São alvos de silêncio total. O laboratório preserva o áudio e só preenche silêncio
faltante; não encurta pausas naturais que já ultrapassaram o alvo. No piloto,
os intervalos medidos entre cenas foram 650, 850, 740, 775 e 695 ms. Esses desvios
ficam explícitos para a escuta humana; não foram apresentados como 550 ms exatos.

O preloader Node `assets/ptbr-v03-render.cjs` reutiliza a preparação textual e o
cache nativos e compensa os 100 ms que o renderizador já acrescenta entre cenas.
Não altera `motor/`. Mantém as legendas originais e encaminha a intenção por frase
ao serviço. Frases com texto igual e intenções diferentes não são confundidas.

O produtor aplica o novo checkpoint às novas gerações Chatterbox. O preset
`engenharia-ptbr-direcao-v03` também está disponível em `canal/vozes.json`.
O preset anterior foi preservado. Perfil explicitamente Kokoro continua Kokoro;
fallback explícito local continua sendo registrado, sem premium automático.

Na primeira avaliação, velocidade e aceleração ficam em 1x para preservar os
intervalos medidos. Uma política futura de aceleração precisa considerar também
as pausas e o alinhamento; não foi usado atempo para esconder excesso de texto.

## Texto e sincronização

O tratamento de números, unidades, RPM e pronúncia de torque continua no
`motor/texto-voz.js` existente. Não há uma segunda expansão no worker.
ASR local valida o WAV final e `speech_alignment` mapeia tempos para o texto original.
O QA ganhou apenas duas equivalências conservadoras: porque/por que e
RPM/rotações por minuto. Mudanças de números, negações e conteúdo continuam retidas.

## Cache e retomada

Há cache de segmentos por texto preparado, pesos SHA256, referência SHA256,
parâmetros, seed e fontes da direção; junção e bordas são derivadas separadamente.
Arquivos são validados e publicados atomicamente. Segmentos concluídos sobrevivem
a uma falha posterior. Mudanças só de pausa reutilizam a síntese dos segmentos;
alteração de perfil regenera os segmentos que o utilizam. A camada de cache nativa
pode escrever novas entradas de frase quando muda o fingerprint global, sem nova
inferência dos segmentos. Os caches antigos não foram apagados.

## Comando manual para um NOVO vídeo

No diretório `/home/lpao/Documents/ChatGPT/Autoshorts`:

```bash
.venv/bin/python -m autoshorts.main criar \
  --canal engenharia-em-3d \
  --tema "Como uma transmissão por engrenagens troca velocidade por torque?" \
  --model gpt-6.1-sol \
  --reasoning-effort high \
  --codex-timeout 1800 \
  --revision ptbr-v03-manual-01 \
  --render
```

O comando usa Codex para nova autoria e TTS/render locais. Não foi executado nesta
entrega: o piloto foi construído localmente sem uma chamada adicional de autoria.
Não adicionar flags de entrega, agendamento ou publicação. Usar uma revisão nova
quando mudar o tema ou desejar outra autoria. Não chamar `motor/render.js`
diretamente para o novo backend: o produtor injeta o adaptador de pausas por processo.

## Rollback

- Narração: `enabled: false` em `config/production/tts-ptbr-v03.json` restaura o
  comportamento anterior nas novas gerações que usam o preset antigo preservado.
  Depois, `python3 ~/tts-lab/ttsctl.py restart --engine chatterbox --backend legacy`.
  Para um perfil explicitamente v0.3, selecionar também o narrador antigo ou o
  modelo explícito `chatterbox-multilingual` no preset em `canal/vozes.json`
  (não no campo avançado do perfil). Não reescrever episódios entregues.
- Personagens: `characters: legacy` em `config/production/visual-style.json`.
  As duas gerações continuam no registro; snapshots antigos não são redirecionados.
- Os scripts antigos do serviço estão no backup indicado acima, se for necessário
  restaurar também a implementação do supervisor. Nenhum checkpoint foi substituído.
- Não reativar o timer como parte do rollback ou da avaliação.

Ao finalizar esta tarefa, o serviço TTS de teste foi parado para liberar o modelo.
O comando normal de criação inicia o serviço necessário quando voltar a ser usado.
O publicador central não foi alterado e nenhuma nova entrega foi criada.

## Piloto e limitações

`/home/lpao/Desktop/maquina-preguica-3d/videos/piloto-ptbr-v03-cozy-20261109/video.mp4`
tem seis cenas, 27,95 s, H.264/AAC e 1080×1920/30fps. Inclui pergunta, explicação,
RPM, contraste, descoberta, música discreta e efeitos sintéticos desativados no mix.
Rotação visual é desacelerada para leitura; a relação entre engrenagens é 2:1.
Uma amostra WAV está em `testes/amostra-voz-ptbr-v03.wav` no mesmo episódio.

Todos os checks do QA de vídeo passaram, incluindo fala no mix, decodificação,
ausência de trechos pretos, integridade, clipping, texto e tempos das legendas.
Isso não comprova naturalidade perfeita: aguarda escuta humana.

Detalhes, métricas, lista dos animais e falhas da suíte ampla em
`reports/cozy-integration-20261109/`. Os 38 personagens passaram o smoke test
WebGL/determinismo, mas nem todos os gestos e contatos de cada espécie foram
homologados. As prévias fornecidas pelos pacotes eram VTK/EGL; os testes desta
integração foram feitos no navegador real da Máquina.
