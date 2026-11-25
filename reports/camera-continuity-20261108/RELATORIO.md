# Câmera contínua padronizada — 08/11/2026

Implementada para novas autorias no gerador comum dos 19 canais. Roteiros já
materializados e vídeo #425 preservados. Sem nova chamada Codex/Gemini ou nova voz
para a demonstração. Serviços existentes não foram reiniciados.

## Arquivos desta alteração

- `src/autoshorts/assets/camera-continuity.js` e `camera_continuity.py`: nova extensão
  opt-in em canal/pecas, conexão de poses por tempo absoluto e seleção de cortes.
- `creative_episode.py`: instalação e flag imposta no materializador comum.
- `visual_direction.py`, `creative_direction.py`: regras de autoria e reparos.
- `assets/visual-direction.js`: lifecycle usa cortes efetivamente aprovados.
- `assets/visual-audit.js`: medições nas fronteiras, sólidos declarados, montagem efetiva.
- `visual_repair.py`: instalação e invalidação da revisão por hash da extensão.
- `tests/test_camera_continuity.py`, `tests/js/camera_continuity.cjs`,
  `tests/test_creative_episode.py`: contratos, instalação, voz preservada, regressões.
- `docs/quality-roadmap/CAMERA-CONTINUA-PADRAO.md`, `checklist.json` e aprendizados
  e histórico da Máquina: documentação e preferência permanente.

Nenhuma alteração em motor/. Nenhuma mudança em scheduler, contas ou publicação.

## Resultados

- 78 testes passaram; Ruff e sintaxe JavaScript passaram.
- Exemplo legado: APROVADO, sete notas consultivas nativas existentes.
- Demonstração isolada: `videos/polias-transicoes-padrao-v1-teste/`.
- Três PNGs abertos e examinados: `testes/spatial-42.1.png`,
  `spatial-42.73725.png`, `spatial-43.4.png`.
- Prévia `testes/posicionamento.mp4`: 10s, 1080×1920/30fps; render 25,704s.
- Revisões nativa e densa passaram: 165 amostras, dez fronteiras contínuas,
  determinismo confirmado, zero falhas. Corte antigo em 42,73725s convertido.
- Teste negativo: salto de 2m no draw rejeitado; medição 1,9953m entre quadros
  adjacentes à fronteira, com `unjustified_camera_jump`.
- Contextos dos 19 canais auditados sem chamada de modelo: 144.016–173.380 bytes.
- Fonte/roteiro/MP4 do episódio aprovado #425 conferidos por SHA256, sem alterações.

## Limites

O padrão liga enquadramentos por 1,2s quando há espaço. Cortes estratégicos exigem
kind/category/reason explícitos; motivo editorial continua dependente do roteiro.
Amostragem de sólidos declarados não substitui planejamento de rota nem prova toda
oclusão. A câmera não anima sozinha a troca física das peças. Saltos internos à
frase precisam ser declarados ou escritos como trajetória contínua. Split-screen
não é suportado durante a transição. Voz Chatterbox permanece para o próximo fix.

Evidências resumidas em `evidence.json`, contextos em `channels.json`, checksums em
`original-checksums-before.json` e `original-checksums-after.json`.
