# Didática concreta e trajetórias por demonstração — 09/11/2026

O pilar original-edf614d947bf3b866aec3d75 já tinha direção editorial V2. O problema
não era falta de aplicar V2: a narração acumulava termos sem explicá-los.
V3 pede uma ideia central, âncora observável/familiar, causa em linguagem comum,
ponte para a máquina, termo técnico somente depois/junto da explicação e conclusão.
Não obriga analogia, catástrofe ou rewind. Não muda voz ou parâmetros TTS.

Novo contrato didatica version 1 registra âncora, ponte e termos essenciais como
citações da fala. Validação local confere presença real, âncora nos dois primeiros
blocos e proximidade da primeira explicação ao termo. Isso verifica consistência,
não garante por si só correção científica ou compreensão humana. Novas chamadas
são identificadas no estado e exigem o contrato. Autorias antigas em retomada
continuam compatíveis e não são reclassificadas como V3.

Duração alvo TOTAL, incluindo CTA: simples 60–90 s; complexa 90–120 s. Orçamento
orientativo 115–170 /170–235 palavras antes da CTA; teto operacional complexo 255.
QA registra duração medida e avisa fora do alvo, sem acelerar a voz ou bloquear
um vídeo tecnicamente válido apenas por poucos segundos. O perfil central legado
não foi alterado; a receita original3d explicita esta precedência no prompt.
Sem chamada extra de modelo para selecionar complexidade ou validar metadados.

Causa do bouncing: o cena.js reiniciava de→ate em cada frase, alternando direções;
a camada antiga só suavizava 1,2 s ao redor das fronteiras. Novo cameraPath
shot-anchors-v1 agrupa frases consecutivas pelo shot e calcula dois anchors por
demonstração, interpolados pelo tempo absoluto. Movimentos locais de frase não
reiniciam o enquadramento. Transições suaves de até 2,4 s entre grupos; cortes
estratégicos continuam permitidos. Extensão instalada atomicamente em canal/pecas,
sem alterações em motor/. Episódios anteriores sem cameraPath mantêm comportamento.

Validação real em cópia separada teste-camera-trajetoria-v3-20261109:
- Mesma cena e timeline do pilar, sem reescrever sua narração.
- Cinco imagens, duas examinadas diretamente (31 s e 60 s).
- Prévia 10 s 1080 x 1920, áudio reaproveitado, render 20,864 s, sem erros JS.
- Revisão efetiva aprovada; auditoria densa 135 quadros, determinística, sem erros.
- 1.030 amostras a 15 Hz: três grupos, zero reversões de posição no interior das
 trajetórias. Transições entre focos são excluídas dessa métrica e não representam
 reinícios por frase. Relatório bruto: testes/camera-shot-audit.json.
- Testes de regressão cobrem cortes, seek, legado, cauda, explicações fictícias,
 duração medida e orçamento maior somente para complexidade explícita.
- 76 testes direcionados aprovados; Ruff aprovado.
- Contextos dos 19 canais montados localmente: máximo 177867 bytes <200000.

O motor independente permaneceu ativo, sem reinício de chamadas em andamento.
Próximas autorias recebem V3; tarefas com roteiro já salvo podem concluir no
formato anterior. Não houve chamada adicional a Codex/Gemini/TTS, novo upload,
republicação ou sobrescrita do episódio original como parte desta alteração.
A qualidade didática precisa de avaliação humana nos próximos vídeos completos.
