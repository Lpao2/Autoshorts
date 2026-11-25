# Dois episódios locais para avaliação humana

Modelos: gpt-6.1-sol, esforço high; voz Chatterbox local definida no perfil.
1. Polias/correia: original-8344ce5de4bcf072f0146794.
2. Biela/manivela/pistão: a pasta determinística é registrada no log pistao.log.

Execução sequencial pelo serviço de usuário autoshorts-testes-lotes-20261107.
O serviço inibe suspensão enquanto produz. Não há --deliver, --agendar ou --publicar.
Não altera serviços do servidor nem episódios existentes. Mantém os quality gates.

Foram exercitados no WebGL e instalados apenas três pacotes novos: L01-I20,
L02-I17 e L02-I19. Os outros downloads novos continuam na biblioteca para validação.
O contexto inclui apenas os contratos pertinentes; não inclui todos os pacotes.

Estado: status.json; saída por episódio em polias.log e pistao.log.
Uma primeira inicialização falhou antes de chamar o modelo porque o PATH do serviço
não incluía ~/.local/bin/codex. Corrigido o PATH e preservada evidência dos estados
anteriores; nenhuma chamada faturada duplicada por essa falha.
