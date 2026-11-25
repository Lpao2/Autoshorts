# Falhas consecutivas de narração — 09/11/2026

## Causas
Cronosfera (original-d62d164e8ff1d19eddf723cc), frase5: diferença de artigo
“fornece a energia”/“fornece energia”, pequena demais para justificar descartar uma
versão boa, mas acima do limiar percentual em frase curta. A sequência de sementes
mantinha a última tentativa mesmo quando uma anterior era melhor.
Fábrica em Movimento (original-0200a64a5df3d439444b0025), frase8: diferentes seeds
continuavam confundindo haste/palheta/ejeção. “Injeção” no lugar de “ejeção” altera
sentido; não foi incluído como equivalência nem aprovado por tolerância.

## Correções gerais
- Aproximação menor pode ser aprovada com ressalva após uma tentativa e evidência
  de reconhecimento independente, sem gastar necessariamente as três sementes.
- Recuperação da melhor tentativa anterior: bytes SHA256, texto esperado, segunda
  ASR, critérios atuais e histórico. Mesma seleção não repete indefinidamente.
  Muda apenas parâmetros de voz da frase; usa cache normal para reconstruir tempos.
- Números, negações, contrastes críticos, cauda incompleta continuam bloqueantes.
- Ejeção/injeção são termos críticos distintos explicitamente protegidos.
- Orientação de autoria reforça palavras comuns e explicação, evitando agrupar
  vocabulário raro desnecessário em uma frase.

## Recuperação real
Cronosfera foi retomada pelo motor e concluída/agendada #471 antes da intervenção
manual nos áudios. QA APPROVED_WITH_RESERVATIONS, diferença mínima registrada.
O vídeo entregue não foi alterado depois disso; ver cronosfera-status.json.

Na Fábrica a única frase problemática foi simplificada, preservando o mecanismo:
“Na chegada, o ar comprimido move uma haste. Ela aciona uma pequena placa, que
empurra a peça para a calha lateral.” A pequena placa corresponde à palheta já
modelada; a relação ar->haste->placa->peça e o evento de sincronização “move” foram
preservados. Legendas/roteiro.md atualizados junto; não se substituiu fala mantendo
uma legenda divergente. Glossário didático dispensável ajustado e revalidado.
Backups antes da alteração na pasta do job deste relatório. Journal de três seeds
preservado, com a reformulação específica registrada; orçamento não foi zerado.

Apenas a frase8 gerou WAV novo; outras11 permaneceram SHA256 idênticas. Todos os
checksums WAV conferem. QA conteúdo/cauda aprovados; pequena diferença fonética
“comprimido/complimido” ainda aparece na ASR, dentro do limiar existente, sem
confusão de operação. Não se afirma voz perfeita ou audição humana aprovada.

74 testes direcionados aprovados; Ruff passou. Nenhuma chamada adicional a
Codex/Gemini/ElevenLabs. Chatterbox e Whisper locais usados no teste real.
Timer pausado brevemente enquanto produtor estava inativo, reativado em finally.
Motor retomou automaticamente. Render/mix/QA final/entrega da Fábrica continuam
pelo ciclo normal; QA de fala aprovado não equivale a vídeo completo entregue.
