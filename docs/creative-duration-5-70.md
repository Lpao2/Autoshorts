# Duração 5–70s e lote com base variável

Aceita segundos inteiros de 5 a 70 em `prompt --campo duration "8s"` e no argumento
`--duration 8s` do controlador remoto. O argumento altera somente a cópia em memória
usada no job; não grava duration no config real. O apply continua escrevendo
exatamente prompt_inicial e movimento, com backup e troca atômica.

No lote, --duracao é uma base: 10s, 15s, 30s ou 60s (padrão 10s).
10/15/30 recebem random.randint(-4,4); 60 recebe random.randint(-10,10).
O resultado é limitado a 5–70 e sorteado uma vez por item antes de gerar.
Estimativa usa segundos sorteados × US$0,062 + US$0,01 por imagem, sem o fator
0,31 extra que havia no cálculo anterior. A cotação oficial remota continua sendo
mostrada pelo pipeline. Manifesto inclui base, duration sorteada e duração medida.

O modelo atual tem limite de 15s, confirmado no catálogo oficial, portanto
segmentos de 20s são inválidos. duration_plan divide em segmentos balanceados de
5–15s: 16→8+8, 31→11+10+10, 60→15+15+15+15, 70→14+14+14+14+14.
Cada segmento começa no último frame do anterior. A concatenação é sem reencode,
com validação de streams e duração. Estados/queue_ids por segmento A–E permitem
retomar C sem reenviar A/B. Pedidos ambíguos sem queue_id continuam bloqueados.
Após a montagem persistida e validada, intermediários são removidos.

Não houve edição de venice.py, pipeline.py ou library.py: venice já delegava a
validação/cotação a duration_plan; a ampliação fica em durations.py e
video_workflow.py. O controlador __main__.py recebe --duration e preserva o modo
--only-images, incluindo a compatibilidade com o pipeline local mais antigo.

O lote não expande {pano}, não corta espaços, não traduz nem reescreve o brief ou
o movimento. Imagens usam --only-images/IMAGE_READY; vídeos usam VIDEO_READY.
PNG permanece em ~/autoshorts-review/<slug>/ e vídeo em
~/Videos/venice-review/<slug>/<job>/. Manifesto fica na pasta de revisão.

QC técnico de vídeo é avaliado após o download. Reprovação preserva MP4 e entrada
no manifesto, marca FAILED e retorna código 3; outros itens continuam. Falhas de
aplicação/geração/download seguem não-zero e stderr truncado, sem brief em erros.

## Medições reais em 30/10/2026 (qtd 1 por teste)

Cena sintética de um barco/lago, sem usar modelos, fichas ou pools privados.
Uma imagem base Chroma e dois pedidos únicos MiniMax 768P:

- Pedido 8s: ffprobe format.duration = 8.000000.
- Pedido 11s: ffprobe format.duration = 11.552000; stream de vídeo = 11.541667.

Portanto não são múltiplos de cinco; segundos arbitrários afetam o resultado.
Não há promessa de precisão exata: 11s retornou ~0,552s a mais. Os resultados
originais não foram cortados, reencodificados ou ocultados. Validação continua
permitindo ±1s; concatenações que ultrapassem essa margem são recusadas, sem
regenerar segmentos automaticamente. Manifest registra solicitado e medido.

Arquivos de prova no servidor:
/srv/autoshorts/data/creative/duration-acceptance-20261030/probe-8s.mp4
/srv/autoshorts/data/creative/duration-acceptance-20261030/probe-11s.mp4

Cotações antes do teste: 8s US$0,50; 11s US$0,69; imagem US$0,01.
A chave mantém US$10/dia. Não foram feitos testes longos pagos de 60/70s;
encadeamento longo foi testado com provedor mockado e FFmpeg real/mídia sintética.
