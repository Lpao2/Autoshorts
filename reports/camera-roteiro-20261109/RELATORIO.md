# Câmera vertical e roteiro causal — 09/11/2026

## Aplicado na camada compartilhada
- Elevação da câmera até 1,5% da profundidade do assunto visível e inclinação local para cima até 2,5 graus, após o zoom geral já existente.
- A intensidade diminui se o conteúdo antes enquadrado sair do retângulo de segurança. Close intencional não obriga mostrar o mecanismo inteiro.
- Posição/orientação autorais restauradas após cada draw, inclusive em exceção; não há deriva por número de frames ou novo bounce procedural. O zoom existente é preservado.
- Apenas produção modernizada continuous-v1/custom/steady; todos os canais ativos usam esse contrato. Não altera MP4s entregues.
- Controle por roteiro: direcaoVisual.portraitBias={pitchDegrees:2.5,liftRatio:0.015}; zeros desabilitam.
- Limites: proteção geométrica de enquadramento não garante composição artística ou ausência de oclusão em qualquer câmera; validação visual continua necessária.

## Nova orientação causal-scenes-v2
O prompt compartilhado de criar recebe: gancho concreto e promessa verificável; tarefa do personagem; construção funcional de poucas peças; teste sem/com uma peça mantendo entrada/condições; rewind didático de 0,6–1,2s quando útil; prova final e conclusão de 2–4s. Adaptável a temas sem máquinas. Rewind é somente estado visual determinístico do mecanismo, nunca reversão de áudio/legendas/timeline. Tudo no scene_plan/schema existentes; nenhuma chamada extra de avaliador ou modelo.

É orientação de autoria, não garantia de que todo roteiro gerado terá um rewind perfeito. Precisamos avaliar os próximos vídeos completos. Autorias já iniciadas/concluídas preservam o prompt anterior; os próximos subprocessos criar carregam a nova versão sem reiniciar uma chamada em andamento.

## Pesquisa e interpretação
- YouTube, conversa com Jenny Hoyos e Todd Sherman: abertura imediata e mini-histórias concisas. https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/
- Mayer, Research-based principles for the design of instructional messages (resumo publicado): sincronizar animação e fala e remover material irrelevante. https://www.benjamins.com/catalog/dd.1.1.02may
- O teste controlado com rewind é nossa aplicação editorial dessas ideias e do pedido do usuário, não uma receita cientificamente garantida nem promessa de retenção.

## Evidência
- 45 testes direcionados passaram; Ruff passou nos módulos Python alterados.
- Três imagens reais abertas/examinadas (1s, 18s, 46s), sem erros JavaScript ou alertas espaciais nessas amostras.
- Trecho silencioso de 10s renderizado em 19,51s; video.mp4 entregue preservado.
- Prévia: /home/lpao/Desktop/maquina-preguica-3d/videos/original-e5a239280b0786d7b57a52cf/testes/posicionamento.mp4
- Revisão nativa + auditoria densa/editorial do pipeline: APROVADA, sem reparos nem chamadas de IA. O revisor nativo isolado sugere movimentos por frase; o avaliador de continuidade vigente confirma os planos contínuos e observações intencionais.
