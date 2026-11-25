# Validação e alinhamento de fala pt-BR

A versão2 da equivalência trata contrações escritas/faladas: pra/para,
pro/para o, pros/para os, pras/para as, num/em um, numa/em uma,
pelo/por o e suas formas plurais/femininas. Não aplica sinônimos nem similaridade
fonética arbitrária. A normalização não altera o WAV nem o texto da legenda.
Mantém a equivalência já existente de números inteiros escritos por extenso
até99. Isso não é um analisador completo de grandezas, decimais ou fórmulas.

`creative_speech.fidelity` separa diferenças textuais, números (incluindo ordem),
negações, contrastes de sentido, termos técnicos e cauda sonora. O inventário
`mostra` e palavras destacadas do roteiro complementam os termos protegidos.
O limite8% restante não substitui essas proteções. A checagem é probabilística:
uma divergência técnica requer confirmação e não prova sozinha dicção incorreta.

`speech_qa` preserva transcrições em cache por SHA256 e texto esperado, mesmo
quando a regra anterior reprovou o resultado. Reavalia regras e waveform sem
sintetizar nem transcrever novamente quando há evidência válida. O reconhecedor
medium só carrega se faltar resultado em cache. Sua aprovação parcial atualiza
a lista de falhas antes de qualquer nova síntese. Orçamento de tentativas não
é reiniciado por uma mudança das regras.

O motor da Máquina permanece inalterado. `speech_alignment` gera o arquivo
`testes/qa-alinhamento.json` para o contrato existente `voz.alinhamento`.
Esse arquivo preserva `asr_words` e agrupa/divide tempos para contrações e números.
Por exemplo, 'pro' cobre os dois intervalos de 'para o'. Tempos divididos dentro
de uma palavra reconhecida são estimativas; não são confiança ASR perfeita.
A preparação fonética existente continua separada da legenda. O alinhamento
recusa aprovação ausente, SHA256 diferente ou texto divergente.

Os fluxos autoral e worker usam essa ponte. O helper instalado de validação é
uma entrada pequena para o módulo compartilhado, com backup da versão anterior.
Não altera vozes aprovadas, limites de aceleração, caches nem episódios publicados.

## Evidência real: telescópio

Reavaliados17 WAVs já existentes, em pasta isolada. Hashes dos17 arquivos
permaneceram iguais. Após confirmação local,16/17 frases passam; apenas a10
continua retida por 'buscadora/buscador' e 'aponte/ponte'. O resultado foi
transferido para os relatórios do episódio após conferir SHA256 e texto.
Não houve síntese, chamada criativa ou render novo nessa validação.

O intervalo da legenda 'pro' foi testado no mapper real do motor, a1.05x:
antes utilizava apenas2.38–2.44s; agora utiliza2.24–2.44s, dividido por1.05.
Evidências em `videos/original-3065e8951275fc60cbc01d86/testes/audio-fix-v2/`.
A frase10 e os problemas visuais anteriores permanecem pendentes; o vídeo
não foi aprovado, renderizado novamente nem enviado.

## Política balanced e ressalvas

O comando aceita diferenças pequenas após as tentativas, com evidência do segundo
reconhecedor e SHA256 estável. A política só admite até duas diferenças locais,
contexto restante suficientemente próximo, artigos e variantes delimitadas.
Termos técnicos exigem variante explicitamente conhecida (por exemplo,
buscadora/buscador); não há aceitação fonética irrestrita de termos.
Cada ressalva fica vinculada a áudio/texto/transcrição exatos. Alterações anulam
a aprovação. `strict` mantém o bloqueio; `balanced` é o padrão do comando.

O áudio do telescópio foi reavaliado com os arquivos existentes:17/17 aceitos,
frase10 aprovada com ressalva. A ressalva é preservada no relatório de áudio,
no alinhamento e no resultado técnico do vídeo. Não significa fala perfeita.
Nenhuma nova síntese ou chamada criativa foi necessária. O estado geral permanece
bloqueado pela revisão visual, agora corretamente conferida pelo comando.
