# Quadro de estado do motor — 09/11/2026

Implementado em motor_status.py e monitor.py, reutilizando a GUI Tkinter existente.
A aba Produção 3D contém retângulo próprio com motor/tentativa/último resultado/
último erro e três vídeos recentes. Atualização local assíncrona de 5s, sem SSH ou
modelos. A GUI mantém métricas remotas no ciclo anterior de 5 minutos. Rolagem da
aba permite alcançar todos os dados em janelas menores.

Leitura: systemctl show, circuito, estado do coordenador (incluindo histórico de
retomadas), automation, QA, metadados e checksums dos candidatos. Não há leitura de
contextos, credenciais, roteiros com logos nem logs inteiros. RUNNING órfão de um
episódio não substitui o estado do coordenador. O serviço oneshot em activating/
start com PID é reconhecido como execução. Pausa, espera, bloqueio e estado
indisponível são distintos. Erro numérico com QA já revalidado informa retomada
pendente. Erros de apoio mostram a maior divergência observada.

Validação: 15 testes direcionados aprovados sob Xvfb, incluindo GUI real com SSH
indisponível, checksums invalidados após alteração, histórico de falha preservado
após sucesso e circuito com prioridade. Ruff passou. Interface real renderizada e
examinada em 1280x820 e 960x650. Dados reais do principal e servidor conferidos.

A janela atualizada foi aberta na aba Produção 3D. Janelas anteriores foram
preservadas para evitar perder edições. Nenhum serviço de produção foi reiniciado.

Capturas: producao-3d-1280.png e producao-3d-960.png.
Estado local de entrega não promete sincronização instantânea com publicação
remota; o calendário central mantém essa responsabilidade.

## Barra de etapas
Adicionada abaixo do título do motor, com oito marcos calculados dos checkpoints
reais. A etapa atual é destacada, as concluídas ficam verdes e falhas ficam
vermelhas. Revalidação que remove checkpoints reduz o avanço corretamente, sem
cronômetro artificial. Não é uma estimativa de duração. Atualiza no mesmo ciclo
local de 5 segundos. 16 testes passaram sob Xvfb; Ruff passou. Captura real
producao-3d-progresso.png examinada; janela atualizada aberta em Produção 3D.
