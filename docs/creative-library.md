# Sorteador de briefs

Comando independente da geração de imagem/vídeo. Não altera o brief atual,
modelo selecionado, pipeline, scheduler, Publications ou serviços. Não chama IA.

No PC principal (encaminha por SSH) ou no servidor:

```sh
sortear --modelo 01-ruiva --qtd 8
sortear --modelo 01-ruiva --qtd 8 --json
sortear --modelo 01-ruiva --qtd 8 --dry-run --json
sortear --modelo 01-ruiva --qtd 8 --fila
```

`--modelo` é obrigatório e não muda a modelo ativa do comando video. Quantidade
válida: 1–1000. Instalação via pacote também oferece `autoshorts-sortear`;
execução direta: `python -m autoshorts.creative.library` com os mesmos argumentos.

Bibliotecas: `/srv/autoshorts/config/library/{cenarios,poses,enquadramentos,roupa,
intensidade,luz}.json`. Cada arquivo é um array não vazio de IDs únicos. Campos en
obrigatórios para os cinco eixos textuais; intensidade usa label. Cenários/poses
precisam de classes de superfície; poses precisam de movimento. IDs de assinatura
na ficha selecionada são validados ao inicializar; inexistentes interrompem tudo.

Cenário é sorteado uma única vez por brief. Poses incompatíveis são rejeitadas sem
mudar o cenário. Compatibilidade usa somente superfícies: cama/chao/assento/agua/
parede, ou coringa qualquer em qualquer lado; localidade ou movimento em comum
não tornam superfícies erradas compatíveis. Cada enquadramento usa somente `bloqueia` (superfícies do cenário) e
`poses_bloqueadas` (IDs de poses). Regras de vista/orientação são ignoradas.
O enquadramento elegível é fixado; a pose incompatível é reescolhida, nunca o
cenário. Poses deitadas/ajoelhadas exigem cama, chao ou assento explícito;
um coringa ou parede/água isolados não comprovam apoio. Assinaturas têm peso 2, demais IDs peso 1 (após aplicar
as restrições de histórico). No máximo 40 candidaturas por brief; se impossível,
registra motivo e pula esse item. Um eixo sem opções elegíveis falha sem tentativas
inúteis. A saída pode ter menos que qtd; nesse caso o comando retorna código 1.

Variedade: eixos com >=6 valores não repetem nenhum dos últimos 5 usos; eixos
menores não repetem o valor imediatamente anterior. Isso também vale dentro de
um lote. Para os pequenos, pré-filtrar o último valor equivale a reescolher sem
consumir tentativas. A intensidade participa da combinação exata junto de todos
os outros eixos; essa combinação nunca se repete em todo o histórico persistido.

Brief: enquadramento.en + cenário.en + roupa.en + pose.en + luz.en, com pontos.
Movimento vem literalmente de pose.movimento. Intensidade também vai ao fim do brief: `intensity: soft`,
`intensity: moderate` ou `intensity: intense` (I1/I2/I3). Não inclui identidade; o pipeline existente
continua responsável por injetá-la. Se a identidade inteira aparecer acidentalmente
no texto da biblioteca, a candidatura é recusada.

Uso/histórico: neste comando, um brief entregue com sucesso na saída normal ou
aceito na fila conta como uso/reserva. O histórico NÃO depende de gerar mídia.
`--dry-run` não consome histórico, não enfileira e não grava logs de skips; usa
apenas uma cópia do histórico para garantir variedade dentro da simulação.

Histórico: `library/historico/<slug>.json`; fila: `library/fila/<slug>.json`
(entries PENDING); falhas: `library/registros/<slug>.json`. A fila é uma lista de
briefs pendentes, sem consumidor automático e sem iniciar gerações. `--fila` imprime
só resumo (JSON se pedido), não os textos. Não foi integrado um consumidor ao
pipeline, por exigência de não o alterar nesta tarefa.

Lock por slug serializa sorteios reais. Escrita atômica e journal recuperável
mantêm fila/histórico consistentes após interrupção; dry-run considera reservas
pendentes mas não as grava. Arquivos de estado privados (0600). Skips nunca entram
no histórico de usados. Nenhuma mídia ou conteúdo privado é analisado pelos testes;
os testes funcionais usam biblioteca sintética. Smoke real só verifica metadados
e compatibilidade, sem imprimir os briefs privados nem consumir histórico.
