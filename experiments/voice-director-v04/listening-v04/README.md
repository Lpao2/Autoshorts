# Etapa 11 — refinamento discreto de pausas

Abra `comparar.html`. Ordem X/Y aleatória, fixa e documentada em `mapeamento.json`; a página não revela papéis, durações ou nomes. Áudio incorporado, sem dependências de rede. **Avaliação humana pendente; refinada não aprovada.**

A vencedora da Etapa 10 é **Y = A.wav**, conforme mapeamento real. `referencia.wav` é cópia binária integral dessa vencedora, SHA-256 `4618604b436e5e6c3dda352c660d15449558cbb7ed458176754ad38f4aaa0db5`. Chatterbox PT-BR, checkpoint t3_pt_br.safetensors, referência engenharia-alex-sintetica-v1, seed 42; parâmetros e plano de seis blocos registrados em resultado.json. Nenhum timbre, velocidade, pronúncia ou parâmetro foi regenerado.

| Arquivo | Total | Fala estimada |
|---|---:|---:|
| referencia.wav | 48.560 s | 34.010 s |
| refinada.wav | 48.775 s | 34.010 s |

| Fronteira | Original | Refinada | Acréscimo |
|---|---:|---:|---:|
| desaparecer. / Ele ajuda | 410 ms | 530 ms | 120 ms |
| No fim, / o segredo | 245 ms | 340 ms | 95 ms |

Pausas medidas antes da edição: pico por janelas de 5 ms a -42 dBFS. Fala efetiva é estimativa acústica conservadora, igual à metodologia da Etapa 10; não equivale a reconhecimento linguístico. As duas amostras superam 30 s estimados, com roteiro completo: pergunta, explicação e conclusão.

Somente duas inserções de zeros, sem remover/substituir qualquer amostra original, sem fades, normalização ou time-stretch. O ASR local offline confirmou as palavras adjacentes com probabilidade >0,98; a fronteira exata foi escolhida em zeros consecutivos, no miolo do silêncio real, com RMS local abaixo de -50 dBFS. Todos os fonemas, finais e respirações originais permanecem no PCM. Verificação estrutural de descontinuidades não substitui escuta humana.

Por prudência, períodos com >=450 ms e conectivos com >=350 ms são considerados já longos neste benchmark. São critérios locais, não alterações em configs. Pausas de 475, 545 e 675 ms e todas as junções entre blocos (690–1490 ms) preservadas. Pergunta/resposta mantém 1490 ms. Não se acrescentaram pausas nas demais vírgulas.

**Inferências TTS: 0.** Uma passagem ASR usando faster-whisper-small já instalado/em cache, CPU int8 e rede bloqueada. ASR não é síntese. Não houve instalação ou download. O ASR tem divergências fora dos pontos editados, registradas em resultado.json; não houve tentativa de corrigir a vencedora aprovada. Texto do roteiro e texto comum de legendas idênticos e com hash; nenhuma legenda preexistente foi editada. A garantia de preservação relativa à vencedora vem da identidade de todos os frames, não do ASR.

`analise-original.json`: palavras e pausas antes de editar. `resultado.json`: configuração herdada, métricas, pausas, hashes e limitações. `preservacao-inicial.json`: hashes de todos os arquivos anteriores deste experimento. `validacao.json`: validações leves independentes, incluindo reconstrução exata do PCM e preservação de arquivos antigos.

Scripts novos e exclusivos: `analisar.py` (não repetir; ASR único), `refinar.py` (não repetir; recusa sobrescrita) e `verificar.py` (validação leve, sem TTS). Somente esta pasta foi criada. Nenhum arquivo de produção, motor, vendor, configuração, cache anterior ou histórico git foi modificado.
