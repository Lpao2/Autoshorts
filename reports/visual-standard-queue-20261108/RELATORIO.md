# Fila do padrão visual atual — 08/11/2026

O conversor de torque mostrado ao usuário era uma recuperação antiga: sem `continuous-v1`, sem snapshot de cenário selecionado e sem arquivos de biblioteca registrados. A tentativa Pelton em execução tinha as mesmas limitações. Corrigir um bloqueio de QA não atualizou a autoria visual dessas tentativas.

Mudanças implementadas:

- Produção recorrente passa `--require-current-visuals` ao criador.
- `visual_standard.py` confere câmera contínua, seleção de pacote customizado, vínculo entre seleção/roteiro/proveniência/código e integridade dos assets.
- Tentativas antigas pendentes ficam em `NEEDS_VISUAL_UPGRADE`, sem iniciar nova autoria paga nem contar como falha global do motor. Precisam de revisão visual em uma nova autoria para usar a biblioteca atual.
- A fila conclui primeiro as autorias atuais já salvas, antes de iniciar novas: Irrigação, Injetora, Colheita e Moagem.
- Entregas anteriores continuam imutáveis. O conversor já agendado não foi alterado ou removido.
- Monitor do chat distingue legado recuperado de padrão atual e registra o feedback humano.

Foi conferida ausência de chamada Codex em andamento na árvore do serviço antes da breve parada. A tentativa Pelton foi interrompida durante processamento local, mantendo narrações concluídas e backups do estado; não houve cancelamento de autoria paga. Serviço reiniciado e `campo-em-camadas` confirmado em `RUNNING/narration`, passando pelo contrato visual novo.

Verificação: **141 testes passaram em 2,38 s**, Ruff aprovado. Os quatro episódios prioritários passaram na checagem dos arquivos reais. Testes incluem bloqueio de câmera antiga, cenário genérico ou não vinculado, asset alterado, prioridade das autorias atuais e preservação dos entregues.

Evidências: `audit.json`, `priority.json` e backups do estado Pelton nesta pasta. Nenhuma cena nova precisou de chamada ao modelo para esta alteração; não foram modificados `motor/`, credenciais, configuração de canal ou serviços do servidor.
