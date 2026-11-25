# Aplicação de branding — 05/11/2026

CLI: `autoshorts-publish branding-rollout`. Reutiliza biblioteca canônica,
validação consolidada, BrandAsset/BrandKit/StateStore e backend oficial existentes.
Não gera imagens nem chama modelos. Seletor aceita somente os 19 IDs reais da
biblioteca. Execução exige `--confirm-branding`; sem flag, apenas prévia.
`--prepare-folder` cria a entrega manual e a seleção dos 18, sem aplicar.
`--verify-studio` consulta as mudanças manuais e reconcilia o recibo.

Piloto real: Grana Clara, `UCnPVVz0pFpN0qSJc7mSrr5Q`, Google D.
Job: `branding-b58db9565d1c5a8e221eec93`.
Recibo central e backups: `/srv/autoshorts/data/branding-rollouts/branding-b58db9565d1c5a8e221eec93/`.
Resultado final: COMPLETE. Banner e descrição via API, logo via Studio autenticado;
nenhum vídeo publicado. Handle atual preservado.

O serviço de branding ganhou opt-in explícito `allow_paused_branding` para alterar
apenas branding de canais pausados. Isso não habilita publicação. A nova operação
combina banner e descrição, preservando outros campos; não aplica watermark.
Corrigida a verificação que confundia a existência de um banner antigo com sucesso
do novo. A implementação trata também insert que ativa o banner imediatamente.

Journal registra o início do upload antes do pedido e a URL assim que recebida.
Interrupção com URL conhecida retoma sem reupload; resultado incerto sem URL para
para reconciliação. Configuração, base SQLite, assets antigos e imagens remotas
anteriores são copiados antes da escrita. SHA256 e ID autenticado são conferidos.
Metadados de publicações, jobs e pausas são comparados antes/depois. Os demais
registros de canais permanecem iguais. Nenhum serviço foi reiniciado.

Novas versões dos PNGs ficam no BrandPlan existente; o histórico não é apagado.
O prompt editorial é copiado integralmente da fonte JSON para a produção interna,
que permanece disabled/human review. Um override local do worker instala a logo
original e o handle real no cartão do canal, sem alterar o perfil do Engenharia.
A ligação de produção recorrente/roteamento dos novos canais exige validação
separada antes de habilitar qualquer produção; não foi ativada neste rollout.

75 testes passaram, incluindo assets realmente novos, alvo OAuth incorreto,
retentativa idempotente, upload incerto e proteção dos canais pausados. O piloto
real foi verificado pela API e pelo aviso de alterações salvas no Studio. Os 18
restantes foram somente pré-visualizados e seus IDs/hashes conferidos.

Pasta e comandos para o usuário:
`branding/maquina-preguica-3d/entrega-manual-19/LEIA-ME.md`.
