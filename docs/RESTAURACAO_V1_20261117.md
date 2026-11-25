# AutoShorts V1 — restauração em 17/11/2026

## Operação
- Serviço e timer locais reativados; um ciclo diário por canal, execução sequencial.
- Novas entregas: revisão humana local (`AUTOSHORTS_3D_AUTO_SCHEDULE=0`). A fila remota anterior permanece intacta.
- Agentes OpenRouter: diretor de pauta/recurso, roteirista e revisor; apenas modelo explicitamente gratuito e custo zero confirmado pelo cliente existente. Sem fallback pago e sem repetição automática de chamada incerta.
- Diretor escolhe pauta e modelo compatível juntos; decisão gravada em `asset-direction.json`. Modelo e arquivos ficam fixados por hashes no checkpoint. O compilador compartilhado monta o episódio; nenhum JS exclusivo escrito pelo agente.
- Chatterbox local com direção de voz V05 preservado. CPU na voz/codificação é esperado; WebGL exige GPU e recusa renderizador de software.
- RX 590 confirmada no navegador nativo. Compatibilidade dos 20 adaptadores existentes conferida, sem renderizar 20 amostras.
- Cinco testes pontuais (incluindo os contratos existentes de alvos/ações e normalização): seleção/persistência do recurso, interrupção sem repetir chamada, recusa de GPU por software.

## Acervo e limites reais
O ZIP original reúne 425 pacotes de origem. O catálogo de expansão contém 408 módulos/variantes; o catálogo de modelos executáveis contém 115 mecanismos para 13 canais; há também 23 cenários catalogados. São categorias sobrepostas, não números somáveis de objetos distintos. Os demais canais mantêm seus adaptadores nativos. Acervo completo preservado em `/home/lpao/Desktop/assets/AutoShorts-Biblioteca-Expandida-v1`.
A V1 oferece ao diretor os modelos compatíveis já integrados e seus alvos; cenários/efeitos/movimentos opcionais continuam limitados às combinações admitidas pelo laboratório. Não promete acesso executável irrestrito a todos os arquivos. Expandir o que está só arquivado ainda exige adaptadores, não apenas colocar um nome no prompt.

## Validação e próximos passos
Referência visual: `/home/lpao/Desktop/assets/golden video model.mp4` (C17F24C2). A equivalência visual ainda depende do usuário avaliar os primeiros vídeos. A compatibilidade técnica não prova a qualidade cinematográfica.
Não há comprovação de 20 vídeos prontos por dia. Medir vazão com a produção real; corrigir bloqueios observados, sem nova bateria de auditorias.
Primeiro: conferir legibilidade das peças, câmera, piso/fundo/horizonte, voz e identidade do canal. Depois: ajustar o compilador comum conforme QA e ampliar categorias úteis do catálogo. Agendamento das novas entregas permanece desligado durante esta revisão.

## Acompanhamento
Jornais: `~/.local/state/autoshorts/original-cycle/2026-11-17/`.
Vídeos: `/home/lpao/Desktop/maquina-preguica-3d/videos/original-*/`.
Serviço: `systemctl --user status autoshorts-original-3d.service`.
Log: `journalctl --user -u autoshorts-original-3d.service -n 20 --no-pager`.
Backups anteriores à restauração: `.autoshorts-backups/restauracao-20261117/`.

## Correção após o primeiro bloqueio
A primeira tentativa foi barrada por enquadramento do personagem; isso impedia o QA humano solicitado. O modo `human_review_preview` agora renderiza mesmo com avisos visuais e duração fora de 100–120 s, preservando o relatório original e os resultados negativos. Só se aplica com agendamento automático desligado; requisitos técnicos de mídia e GPU permanecem. Render usa a opção nativa `--mesmo-assim`, autorizada pelo usuário. A fila diária foi parada para priorizar a prévia do primeiro episódio, sem novas chamadas de IA nem síntese de voz. Serviço temporário: `autoshorts-preview-eureca.service`.

Após o QA do usuário: gancho V2 aplicado ao roteirista e revisor, sem chamada extra. Novos checkpoints usam hook_version=2; episódios já iniciados preservam suas instruções. Rotina diária reativada em modo de prévia, sem publicação automática.
