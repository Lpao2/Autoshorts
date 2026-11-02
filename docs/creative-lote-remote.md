# Helpers remotos do lote

`lote <slug> N --manter` mantém N entre 1 e 20. O CLI imprime cada brief, aplica
cena/movimento, executa o pipeline existente com `--only-images`, baixa o PNG e
registra arquivo/id em `~/autoshorts-review/<slug>/manifesto.txt`. --manter não abre
o visualizador. Uma falha de item não interrompe os seguintes; retorno 0 exige
todos os itens, manifesto e marcação de fila confirmados.

APPLY2, QUEUE_LER e QUEUE_MARCAR deixaram de ser strings de código Python.
Agora são módulos em `autoshorts.creative.remote`, chamados por SSH com `python -m`.
Somente argumentos são escapados para o shell; JSON via stdin transporta os textos.
Nenhum destes três helpers utiliza python -c, eval ou código interpolado.

- apply_brief: exige exatamente prompt_inicial e movimento, ambos textos não vazios;
  preserva todas as demais chaves. Usa o mesmo .edit.lock de prompt, backup byte a
  byte, arquivos 0600, fsync e os.replace.
- queue_read: usa o mesmo lock por slug do sorteador. Seleciona os N últimos
  PENDING, devolvendo índices em ordem crescente e os respectivos briefs.
- queue_mark: valida todos os índices antes de escrever; só aceita USED/FAILED,
  preserva campos e itens não passados, rejeita conflitos de estado e aceita IDs
  esperados para detectar reordenação. Escrita atômica sob lock. Uma transação
  interrompida do sorteador é concluída antes da leitura/marcação, para não desfazer
  alterações posteriormente ao recuperar fila/histórico.

Erros de aplicação, geração, download e marcação mostram etapa, código e até
1200 caracteres de stderr, com remoção dos textos conhecidos do lote e padrões
de credenciais. Os helpers não imprimem pedidos ou arquivos JSON em tracebacks.
Stderr da geração é capturado em arquivo temporário para evitar deadlock enquanto
o stdout é transmitido. Não existe retry automático de geração.

Downloads usam .part, exigem assinatura PNG, fazem rename só após sucesso e removem
parciais em falhas. Manifesto é privado e atualizado atomicamente, preservando
entradas anteriores. Falha de marcar USED/FAILED torna o retorno diferente de zero.
A fila mantém PENDING se a identidade do item mudou ou a marcação falhou.

Diagnóstico reproduzido em 29/10/2026: o APPLY2 antigo ainda chegava ao servidor
com quebra literal dentro de b'...', produzindo SyntaxError na linha 20. A chamada
direta retornou 1 (não 255). O config real não foi alterado no diagnóstico.

Testes novos usam textos e PNGs sintéticos. Não é necessário gerar mídia paga,
ler o conteúdo privado da biblioteca ou modificar venice.py/pipeline.py/library.py
para validar os helpers e o controle do lote.
