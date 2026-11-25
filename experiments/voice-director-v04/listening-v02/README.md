# Voice Director v0.5 — etapa 9

Feedback humano fornecido: Y venceu os dois testes da etapa 8; ambas ainda precisam melhorar. Não representa qualidade premium. Fonte concluída: listening-v01/run-02 (run-01 falhou com zero inferências).

Teste 1 Y = A: pergunta isolada raw-1 + resposta isolada raw-2, unidas pelo join_pcm existente. Alvo 710 ms, silêncio natural total de 910 ms, sem acréscimo. Teste 2 Y = B: ponto antes de “mas” minúsculo, raw-5. O segundo teste não contém agrícola e não foi sintetizado novamente.

A geração da resposta problemática usou exatamente `Um terraco agricola desacelera a agua e permite que parte dela se infiltre.`, seed 42, CPU/4 threads, referência engenharia-alex-sintetica-v1, checkpoint t3_pt_br.safetensors; exaggeration 0.56, temperature 0.8, cfg_weight 0.45, repetition_penalty 1.2, min_p 0.05, top_p 1.0, language_id pt. Os hashes originais constam de preflight.json.

As duas novas respostas preservam a grafia canônica `agrícola`. Essa correção ortográfica é necessária ao pedido e significa que a comparação com a referência antiga não isola o efeito da seed. Entre as duas novas respostas varia somente seed: 43 ou 44. Nenhuma outra palavra, pontuação, parâmetro, voz, referência ou checkpoint mudou. Não há grafia artificial ou instrução embutida. O código importa guard, measure e save do harness anterior e usa os mesmos load_chatterbox, model.generate e join_pcm; não executa o benchmark de cinco chamadas.

A pergunta vencedora é reutilizada byte a byte como entrada da junção em ambas; a fronteira segue a mesma regra de preservar bordas e preencher apenas silêncio faltante até 710 ms. Não há corte, aceleração ou normalização. Cada comparação contém pergunta e resposta; só a resposta recebe nova inferência. As métricas registram silêncio acústico, sem atribuir a ele comprovação linguística. Não existe controle direto da sílaba tônica neste ensaio.

Abra comparar.html sem consultar mapeamento.json. Julgue tonicidade em GRÍ, entonação da pergunta, pausa antes da resposta e naturalidade geral. Os controles são locais e não persistem automaticamente; imprima a avaliação para registrar. A pergunta é idêntica entre as amostras: notas de entonação servem para verificar preservação/contexto. Tonicidade: PENDENTE DE ESCUTA HUMANA. Não houve ASR, e ASR não basta para aprovação. Nenhuma promessa de melhora ou nova vencedora automática.

experiment.py recusa repetição quando resultado.json existe e não faz retentativas. Limite desta entrega: duas chamadas reais. Não o execute novamente. Recursos ausentes implicam teste preparado sem síntese. Flags offline e audit hook da etapa 8 bloqueiam rede/subprocessos e escritas Python externas; caches temporários novos ficam apenas em runtime/ desta pasta. Não houve instalação, download, configuração de produção, publicação ou agentes adicionais.

Verificação leve (sem inferência): `PYTHONDONTWRITEBYTECODE=1 python3 -B experiments/voice-director-v04/listening-v02/verify.py`. A saída testes.json é exclusiva; não sobrescrever. Verifica hashes, PCM, durações, contagem, textos, parâmetros, links e preservação dos nove WAVs anteriores. resultado.json contém os dados medidos e duração de geração, sem avaliação vocal automática.
