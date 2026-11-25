# Rejeição humana e correção de escala — injeção/extrusão

## Decisão humana e publicação

O usuário reprovou `original-7bba3a45a695b1657d63096b` por partículas gigantes e forneceu imagem. A decisão prevalece sobre o QA automático que havia aprovado o arquivo.

- Publicação **434**, canal Fábrica Aberta / YouTube `UC6CGDaSCgky7hHlLtWdwINA`.
- Agendamento **441 cancelado**, antes de upload. Verificação final confirmou `remote_video_id=null` e `upload_started_at=null`.
- Como o modelo central não possui enum de publicação REJECTED, a publicação usa `FAILED_PERMANENT` com `error_category=human_review_rejected`; o job do scheduler usa `CANCELLED`. Evento `HUMAN_REJECTED` registra motivo, identidade e SHA256.
- Recibos e estado local usam `REJECTED_BY_HUMAN`, com decisão humana `REJECTED`. A retomada não pode reaprovar a entrega nem restaurá-la como agendada.
- MP4, roteiro, fonte do pacote original, narrações e evidência de QA anterior foram preservados. O SHA256 do MP4 reprovado permanece `895a5728a941c1f56a6af0cab17488b119bf32ac3b99799f18484cb5a852b95e`.
- A imagem foi preservada em `/home/lpao/Desktop/maquina-preguica-3d/videos/original-7bba3a45a695b1657d63096b/testes/feedback-humano/bolinhas-gigantes.png`.

## Causa comprovada

O erro está no pacote procedural C15-P3, `mp-injecao-e-extrusao-v1.js`, e ocorre mesmo instanciando o pacote diretamente, sem roteiro, Chatterbox ou câmera do episódio.

O helper `ball` criava uma esfera de raio unitário e aplicava dimensões pequenas em `mesh.scale`, por exemplo `[.055,.053,.055]`. Depois, `barril.atualizar()` executava `o.scale.setScalar(.74+.26*u)`, substituindo a dimensão física por um fator próximo de um. O diâmetro de aproximadamente 11 cm virava aproximadamente 1,5–2 m, cerca de 18 vezes maior. Havia a mesma perda de escala nas gotas de ejeção, indicadores e no eixo de animação das caixas das faixas de aquecimento.

## Correção para as próximas versões

`visual_catalog.prepare` aplica uma correção de compatibilidade restrita a esse arquivo, mantendo intacta a fonte baixada na biblioteca central:

1. Dimensões de caixas e esferas são gravadas na geometria, reutilizada por tipo/dimensão em um cache.
2. `mesh.scale` representa somente multiplicadores relativos de animação.
3. Cada primitiva dimensionada verifica seu tamanho antes de desenhar. Crescimento acima de 1,25 vez a dimensão declarada, ou tamanho não finito, bloqueia o render. O limite acomoda as animações intencionais do pacote, como os 16% de variação das faixas de aquecimento.
4. O registro visual recebe o SHA256 do runtime corrigido somente após os testes e a inspeção das prévias. O pacote ficou indisponível para seleção durante essa validação.

O runtime instalado foi atualizado para `efc081dab2e6ff5c6aed7154e5903af1cc87870749f3fd867141599bb4ddd4e0`. Os snapshots antigos não foram reescritos para fingir que o MP4 reprovado já usava essa correção. A orientação geral de autoria também reforça separar dimensão física de multiplicador de animação.

As dimensões originais continuam esquemáticas/didáticas; esta correção preserva as proporções declaradas pelo pacote, não transforma os marcadores em uma simulação industrial de grânulos reais.

## Validação real

- **144 testes relacionados passaram**, em 2,94 s; Ruff aprovado.
- O pacote original falha no novo teste de diâmetro. O pacote corrigido passa.
- **124 instantes**, incluindo ciclo completo e seeks fora de ordem, mantiveram estado determinístico.
- Máximos medidos: partículas do fluxo 0,1083 m de diâmetro; gotas 0,0798 m; indicadores 0,1112 m; espessura das faixas de aquecimento 0,1508 m.
- O teste aumenta uma partícula artificialmente e confirma que o guard do render rejeita o tamanho. Atualizar novamente o tempo restaura o estado válido.
- Cena separada `videos/injecao-escala-corrigida-v1`: revisão nativa e auditoria densa aprovadas, três imagens abertas/examinadas e trecho silencioso de 10 s produzido em **27,042 s** incluindo as prévias.
- O motor geral permaneceu ativo. Nenhuma nova autoria/modelo/TTS premium foi chamado para esta correção. Nenhum vídeo corrigido foi publicado ou reagendado.

Prévia: `/home/lpao/Desktop/maquina-preguica-3d/videos/injecao-escala-corrigida-v1/testes/posicionamento.mp4`.

Evidências e backups: `central-rejection.json`, `local-before/`, `registry-before.json`, `before-mp-injecao-e-extrusao-v1.js`, `prepared/` e `metrics.json` nesta pasta. Nenhum arquivo de `motor/` foi modificado.
