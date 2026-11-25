# Etapa 10 — benchmark longo de narração

| Versão | Duração total | Fala estimada | Silêncio acústico excluído | Critério temporal |
|---|---:|---:|---:|---|
| A | 48,56 s | 34,01 s | 14,55 s | Atendido |
| B | 46,76 s | 33,67 s | 13,09 s | Atendido |

Abra `comparar.html` para escuta X/Y; consulte `mapeamento.json` somente depois de avaliar. Nenhuma vencedora foi escolhida. Ambas são válidas quanto aos limites temporais; completude verbal e qualidade continuam pendentes de escuta humana.

Consultadas as etapas 8 (`listening-v01/run-02`) e 9 (`listening-v02`). A adapta as duas estratégias Y preferidas: pergunta separada da resposta e fronteira explícita antes do contraste. O canônico já tem ponto antes de “Mas”; não se reproduziu a minúscula do teste antigo, pois isso alteraria o texto. B mantém o contexto visual/causal junto da pergunta e usa cinco blocos contextuais, com transições semânticas da política do Voice Director. A usa seis blocos. Os planos preservam exatamente todas as palavras, pontuação e acentos, inclusive “agrícola”.

Mesmo Chatterbox PT-BR local, checkpoint t3_pt_br.safetensors, referência engenharia-alex-sintetica-v1, seed 42 reiniciada em cada chamada, CPU/4 threads e Torch 2.6.0+cpu. Parâmetros comuns: exaggeration 0.56, temperature 0.8, cfg_weight 0.45, repetition_penalty 1.2, min_p 0.05, top_p 1.0. Hashes e textos literais estão em resultado.json e plano.json. Execução única: **11 chamadas TTS reais (6 A + 5 B), duas amostras completas**, sem retentativas. Trechos intermediários são partes dessas duas amostras, não candidatas adicionais. experiment.py recusa nova execução pelo marcador exclusivo.

Junção pelo join_pcm existente, preservando cada trecho PCM integral, sem cortes, fades, normalização, repetição ou alteração de velocidade. Alvos A: 180/710/160/300/440 ms; B: 620/130/270/480 ms. As bordas naturais excederam todos os alvos: **zero silêncio artificial inserido em ambas**. Logo, o preenchimento semântico não atuou nesta rodada: não é possível atribuir diferenças a pausas acrescentadas. A diferença efetiva é a segmentação e sua influência na síntese/contexto.

Fala estimada por janelas de 5 ms com pico acima de -42 dBFS, excluindo todas as janelas silenciosas, inclusive menores que 50 ms. É uma estimativa conservadora de atividade acústica: pode excluir fonemas fracos e incluir respiração. Não é VAD linguístico nem alinhamento verbal. Os 14,55/13,09 s excluídos incluem lacunas curtas dentro de palavras; não equivalem somente a pausas entre frases. Sem ASR, não se confirma automaticamente ausência de omissões, repetições geradas pelo modelo ou tonicidade correta em GRÍ. Não houve escuta humana nesta execução.

Verificação leve concluída: `PYTHONDONTWRITEBYTECODE=1 python3 -B experiments/voice-director-v04/listening-v03/verify.py` (não repetir: testes.json é exclusivo). Conferidos 11 registros de chamadas, dois WAVs finais, texto exato, seed/parâmetros comuns, hashes, PCM16 mono 24 kHz, duração, fala acima de 30 s, links locais e presença byte a byte de todos os trechos na ordem da montagem. Hashes de todos os WAVs anteriores permaneceram iguais. Nenhum clipping nas amostras finais. Resultado em testes.json.

Nenhum bloqueio técnico. Rede/subprocessos bloqueados pelo audit hook herdado; recursos offline e temporários novos isolados em runtime/. Sem APIs, downloads, instalações, vídeos ou mudanças em produção, vendor, configurações, caches existentes ou áudios anteriores. Somente esta pasta nova foi escrita. Arquivos runtime são novos, não caches anteriores modificados.
