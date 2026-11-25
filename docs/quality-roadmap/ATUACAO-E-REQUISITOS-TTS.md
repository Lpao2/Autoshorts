# Atuação por intenção e requisitos dos dois pilotos de voz

## Voz — requisitos verificados, ainda sem instalação/benchmark

Auditoria em 2026-11-07: Ryzen 7 3700X, 32 GB RAM; cerca de 9 GiB disponíveis,
343 GB livres em disco. Python do sistema 3.12.3. Chatterbox atual 0.1.7 em
venv Python 3.11, torch 2.6.0, transformers 5.2.0, inferência CPU. A RX590 está no
render WebGL, não no TTS. Não assumir compatibilidade/aceleração ROCm nessa placa.

### Qwen3-TTS

- Ambiente independente, de preferência Python 3.12 como recomendado pelo projeto.
- O pyproject oficial auditado do qwen-tts 0.1.1 fixa transformers 4.57.3 e
  accelerate 1.12.0. Isso conflita com o transformers 5.2.0 do ambiente atual.
- Selecionar torch/torchaudio CPU compatíveis entre si, sem instalar FlashAttention
  ou copiar o exemplo CUDA. Validar import e uma inferência curta antes de adaptar.
- Baixar modelo e tokenizer necessários. Começar com 1.7B VoiceDesign para uma voz
  original por descrição. Os modelos 0.6B são alternativas de custo computacional,
  mas não equivalentes em capacidade: o 0.6B não tem VoiceDesign.
- CustomVoice 1.7B aceita instruções de estilo, porém os nove speakers publicados
  têm outros idiomas nativos. Português suportado não prova sotaque brasileiro.
- Para fixar uma identidade criada, avaliar VoiceDesign -> referência própria ->
  Base; Base faz clonagem e não anuncia o mesmo controle instrucional de estilo.
- Licença Apache-2.0. Sem tarifa de API quando a execução é local; custo de máquina.

Fontes oficiais consultadas:
https://github.com/QwenLM/Qwen3-TTS
https://raw.githubusercontent.com/QwenLM/Qwen3-TTS/main/pyproject.toml
https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign

### Chatterbox específico PT-BR

- Modelo oficial ResembleAI/Chatterbox-Multilingual-pt-br, licença MIT, finetune V3
  dedicado ao português brasileiro. Não basta alterar language_id para pt no atual.
- T3 t3_pt_br.safetensors, decoder S3Gen V3 e tokenizer expanded compatíveis. Só o
  T3 tem 2.143.990.296 bytes; há outros arquivos/companions necessários.
- Vocabulários anunciados: texto 2454 e fala 8194. Conferir loader com essas formas.
- O from_pretrained local 0.1.7 recebe apenas device; não oferece seleção deste repo.
  O from_local recebe ckpt_dir/device, o que não comprova compatibilidade de V3.
- Preparar outro ambiente e revisar o código de inferência usado pelo demo oficial;
  não substituir pesos nem atualizar dependências do serviço atual no lugar.
- A página tem um snippet genérico que carrega o Chatterbox padrão: copiá-lo sozinho
  não seleciona esse finetune. Usar os Loader Notes e assets específicos.

Fonte oficial: https://huggingface.co/ResembleAI/Chatterbox-Multilingual-pt-br

### Integração após escolher por escuta

Uma execução por vez, fora da disputa de RAM com a produção; medir pico de memória,
CPU e tempo real por segundo de áudio. Não encerrar workers em uso. Comparar o
mesmo trecho de 20–30s com pergunta, explicação e descoberta, sem atempo inicialmente.
Guardar WAV bruto e processado, modelo/revisão, parâmetros, seed e referência/hash.
Voz de referência é opcional para VoiceDesign; clonagem requer voz própria ou
expressamente autorizada. Não usar a Lotus apenas por estar publicamente audível.

Adaptar o supervisor já existente com timeout/restart/shutdown, cache separado por
motor/modelo/revisão/preset/referência, engine efetivo no manifesto e fallback
explícito. Seleção por canal só depois do A/B e medição de capacidade diária.
A voz aprovada atual permanece como controle. Não foi feito download de pesos nem
chamada paga nesta rodada. Nenhuma conclusão de qualidade ou velocidade dos novos
modelos foi obtida ainda.

## Atuação já implementada

Extensão de canal autoshorts-actor-direction-v1.js, K.atuacaoV1. Reutiliza .atuar,
.capacidades, .restaurarPose dos controladores existentes. Sem novo rig, dependência,
marcha, IK ou contato físico inventado. Protocolo de autoria só para novos episódios:
direcaoVisual.acting=beats. O gerador e o reparador recebem orientação compacta.

Exemplo, com ator/controlador e peça já montados:

```js
const acting = K.atuacaoV1.create({actor: mecanica, beats: [{
  id: 'mostrar_saida', start: instanteDaPalavra, duration: 2,
  action: 'apontar', intensity: .72, target: saida,
  targetMode: 'direction'
}]});
CENA.atoresNarrativos = {protagonista: mecanica};
CENA.actingTracks = {protagonista: acting};
// a cada frame, após reset/pose base:
acting.apply(tc);
```

O tempo é absoluto; beats não podem sobrepor e precisam durar .35..12s, com limite
padrão de intensidade .85. Ações desconhecidas/tempo inválido falham com o ID do beat.
Não chamar olharPara depois de atuar nesses perfis: olharPara restaura toda a pose.
K.blocos fornece inicio e ate, não dur; calcular ate-inicio nos fallbacks de palavra.

Apontar direcional usa a linha ombro -> alvo real e um alvo gestual próximo para
indicar algo fora do alcance de mão. Não é IK e não ajusta o dedo exatamente para
intersectar a peça; jamais usar para pegar/apertar/tocar. Manipulações e marcha
exigem adaptadores de contato/trajetória dos respectivos pacotes. Ainda não existe
compatibilidade automática de todo L02 com todos os personagens.

Auditor opt-in mede quaternions reais de ombros/cotovelos/punhos/torso, dentro do
quadro e ligados à cena, em 15 instantes por frase. Exige variação > .04rad nos
planos com personagemObrigatorio; closes/pausas sem essa exigência podem ficar em
repouso. Isso detecta imobilidade, não prova intenção narrativa nem qualidade.
A câmera usa envelope fixo que inclui os extremos dos gestos, evitando bounce.
Amostragem não garante ausência de colisão entre os quadros observados.

Piloto separado: videos/polias-atuacao-v1-teste na Máquina; reutiliza áudio existente.
Nenhum episódio anterior foi sobrescrito; nenhuma publicação/importação foi feita.

## Validação final

59 testes pytest relacionados aprovados. Auditoria WebGL: 165 instantes, zero falhas,
seek determinístico, seis planos com movimento corporal medido. Onze beats.
Revisão nativa sem falhas de personagem; dez heurísticas de câmera classificadas
pela política motivada já existente, sem ampliar sua aceitação. Prévia 0–10s em
1080×1920/30fps, AAC, gerada em 20,496s incluindo captura e FFmpeg. Sete imagens
sem falhas espaciais nas amostras; quadros de pergunta, indicação e explicação
examinados visualmente. Contexto de autoria 150.778 bytes, abaixo dos 200.000.

Prévia: /home/lpao/Desktop/maquina-preguica-3d/videos/polias-atuacao-v1-teste/testes/looks/depth/camera-luz-0s.mp4
