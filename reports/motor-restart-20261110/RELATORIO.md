# Retomada do motor — 10/11/2026

Causa global: biblioteca movida de Desktop/Biblioteca-Visual-3D para
Desktop/assets/Biblioteca-Visual-3D; contratos/hashes apontavam ao local antigo.
Restaurado caminho via symlink, sem alterar assets nem hashes: 248 pacotes
verificados novamente. Inventários Energia em Giro e Fábrica em Movimento válidos.

original_cycle.py agora recupera bloqueio comprovadamente local de inventário
antes de planejar; não repete chamada incerta nem produção/importação entregue.
Uma tentativa NEEDS_VISUAL_UPGRADE só volta se os hashes coincidirem e a retomada
for segura e limitada. 28 testes passaram, Ruff passou.

Serviço iniciado; timer ativo e habilitado, checagem a cada cinco minutos.
Rodada executada com código novo, sem circuit-open. Canais com entregas já
agendadas continuam preservados, sem duplicação nem aumento de frequência.

Bloqueios de conteúdo ainda existentes: Cronosfera (adaptador não identifica colar
público; esgotadas correções) e Biomecânica (ulna reconhecida como unha).
Diagnóstico local Cronosfera confirmou também animação de luz do pacote trocando
escala .075 por ~1, barrada pelo guard. Candidato local de adaptador arquivado e
revertido por não passar revisão; não foi aprovado nem publicado. Limites de
validação e retentativas preservados. O timer aguarda os próximos itens elegíveis.
