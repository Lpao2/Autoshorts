# Continuidade de câmera e próximo experimento vocal

## Câmera: implementado no fluxo das novas autorias

A API K.direcaoVisualV1 oferece planPose e transition: planejar endpoints por
volumes fixos na montagem e interpolar posição, orientação e FOV por progresso
absoluto. Smootherstep sem overshoot, SLERP de orientação, sem senoides e sem estado
do frame anterior. Trajetória ainda precisa de revisão espacial; não é um planejador
automático de caminho que evita obstáculos.

Nova política: frases podem compartilhar tomada. Aproximação/revelação quando
assunto e ambiente continuam; corte quando outra configuração, tempo, local ou
ponto de vista torna a explicação mais clara. Metadados CENA.cameraEditing.plans
registram shot, intent e reason por identificador de frase.

Achado: o revisor nativo exige câmera diferente em toda frase e movimento em cada
frase. A cópia de teste com tomadas contínuas recebeu 10 correções EXCLUSIVAMENTE
por “mesma câmera”/“câmera parada”. Não houve edição de motor/. A política AutoShorts
aceita só essas duas heurísticas, somente quando:
- direcaoVisual.editing=motivated e metadados de tomada têm justificativa;
- cenas e roteiro correspondem em ordem/quantidade, sem erro geral adicional;
- continuidade usa o mesmo identificador de tomada na frase anterior;
- há objetoMovel declarado e auditoria densa passou, com >=15 amostras/frase;
- demais erros de enquadramento/objetos/colisão continuam impedindo aprovação.

Relatório nativo permanece intacto; evidência separada registra cada aceitação.
Relatórios antigos não mascaram falha nova de infraestrutura. Render só usa
--sem-revisar para evitar repetir essas heurísticas depois de assert_review
com evidência fresca, hashes da cena/script/extensões/política e auditoria completa.
Nenhum erro desconhecido de câmera é aceito pela regra. Não se limita a trocar um
status no relatório para verde.

Cópia: videos/polias-camera-fluida-v1-teste na Máquina. Própria narração preservada.
Prévia: testes/looks/depth/camera-luz-22s.mp4, 10s, 1080×1920/30fps, janela 22–32s.
Aproximação inicia em contatos (~25,16s) e leva 2,2s. Corte deliberado ao preparar
configuração invertida em ~42,74s; não há corte por fronteira de frase.
165 amostras densas passaram; revisor nativo real executado sobre a mesma timeline,
e política de aceitação testada de ponta a ponta sem chamada de modelo/TTS.
76 testes pytest relacionados passaram; FFmpeg decodificou a prévia sem erros.
Imagens 26,2 e 28s examinadas para verificar trajetória e chegada ao detalhe.

## Voz: diagnóstico e estratégia

Instalação local chatterbox-tts 0.1.7, ChatterboxMultilingualTTS. O worker passa
texto, language_id=pt, exaggeration, temperature, cfg_weight e audio_prompt_path;
não há parâmetro separado de instrução livre de atuação. Texto/pontuação podem
influenciar a leitura, mas não equivalem a dirigir um ator por prompt de LLM.

Referência atual engenharia-alex-sintetica-v1.wav tem exatamente o mesmo SHA256
b3f29f19df3f0fa551ed01fb76e0c56e112e6378e83dc54d2724ff858517ee2e do arquivo
p12-kokoro-alex-sintetica.wav. Ela ajudou na dicção, mas a origem sintética é uma
hipótese relevante para a cadência artificial. Não foi provado que seja a única
causa. As últimas A/B/C variaram segmentação e expressividade, mas mantiveram essa
referência e o mesmo modelo. ASR completo não significa naturalidade aprovada.

Existe checkpoint oficial específico pt-BR:
https://huggingface.co/ResembleAI/Chatterbox-Multilingual-pt-br
É descrito pelo fornecedor como finetune da família V3. O loader local 0.1.7 não
expõe os parâmetros novos mostrados na documentação atual. Requer experimento
isolado com assets/loader compatíveis; não atualizar o worker em produção no escuro.
Não foi baixado/instalado nem demonstrado ganho neste computador ainda.

Ordem de comparação: mesma frase e parâmetros, mudando só referência autorizada;
depois comparar modelo atual versus especializado mantendo a referência. Escuta
humana para dicção, entonação, timbre e consistência; validação de conteúdo/cortes
separada. Preset aprovado e caches anteriores ficam preservados.

## Gravação própria para o teste

15–20 segundos em ambiente silencioso, celular/microfone parado e distância
estável. Gravar pergunta, resposta com energia e conclusão no estilo desejado,
sem música, filtros, clipping ou reverberação forte. Mandar o arquivo original
WAV/M4A/MP3 ou indicar seu caminho; preparação/recorte/conversão feitos localmente.
Não exige treinar um modelo do zero nem garante clonagem/expressão perfeitas.
O usuário perguntou como gravar; não foi enviada uma gravação própria até aqui.

## Referência ElevenLabs escolhida pelo usuário

Link: https://elevenlabs.io/voices/hzcQtaL2e6Qrqg03np6e
Consulta GET autenticada, sem geração: Lotus - Educational & Engaging, category
professional; rótulos male/young/confident/informative_educational/pt-BR.
Não foi baixado áudio nem feita clonagem, chamada TTS ou troca de motor.
Registro como referência de estilo enquanto verificamos autorização para eventual
uso como referência externa. Disponibilidade na biblioteca não deve ser interpretada
como autorização automática para clonagem em outro sistema. Conferir direitos com
o titular e termos aplicáveis. Uso direto no ElevenLabs segue acesso/plano da conta.

Fontes oficiais consultadas:
- https://github.com/resemble-ai/chatterbox (API e controles de síntese)
- https://elevenlabs.io/use-policy (autorização para clonagem)
- https://elevenlabs.io/terms-of-use (uso de outputs e modelos)
- https://elevenlabs.io/vla (compartilhamento dentro da biblioteca)

Copiar timbre para outro modelo não transfere a qualidade ou o mecanismo de atuação
do ElevenLabs. Tratar similaridade e naturalidade como critérios separados.
