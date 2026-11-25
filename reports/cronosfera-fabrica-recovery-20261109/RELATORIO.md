# Recuperação Cronosfera e Fábrica em Movimento — 09/11/2026

## Cronosfera — original-d62d164e8ff1d19eddf723cc
A autoria procurava uma travessa horizontal intersectando estritamente o volume
do fuso. Essa hipótese não vale para o pacote. Duas correções pagas já salvas
ajustaram a procura, mas a segunda revelou outro bloqueio: as 15 lâmpadas do
pacote mp-oficina-impressao-v1 substituíam escala física [.07,.07,.05] por escalar
~.98 a cada atualização. A proteção de dimensões bloqueou corretamente o render.
Ao esgotar tentativas, repair_gate restaurou o cena.js original; portanto o erro
geométrico também voltava na tentativa seguinte.

Corrigida a animação do pacote: multiplicar escala-base, preservando proporções
físicas e determinismo. Correção incorporada a visual_catalog.prepare para futuras
instalações. Biblioteca original preservada; runtime e registro atualizados
atomicamente. Snapshot apenas deste job falho foi atualizado com novo SHA256 e
backup; nenhum episódio entregue foi reescrito. Segunda resposta já concluída foi
reaplicada e validada localmente, sem chamada adicional. Journal da segunda
correção agora VALIDATED após revisão real; uma lição foi promovida à memória.

## Fábrica em Movimento — original-0200a64a5df3d439444b0025
Não havia esgotado reparos: falhou antes, em authoring_validation. O modelo produziu
objetoMovel como lista de IDs reais, enquanto o contrato aceitava somente string.
Agora suporta string ou lista não vazia/sem duplicados e audita CADA alvo. Não se
seleciona somente o primeiro para passar: objeto ausente ou estático ainda bloqueia.
Resposta salva foi validada e materializada sem nova autoria ou cobrança de modelo.

## Conflito adicional com a câmera contínua
A revisão antiga considera 'mesma câmera' e 'imagem quase igual' erros automáticos.
Isso conflita com shot-anchors-v1. Agora dois grupos podem compartilhar composição
similar somente quando há transição suave explicitamente medida e aprovada. Imagem
similar requer evidência de transforms distintos de TODAS as peças declaradas.
Não libera corte, erro geométrico, objeto parado/ausente nem auditoria densa falha.
A correção evita forçar novamente o bouncing para satisfazer uma heurística antiga.

## Verificação real
- Cronosfera: revisão efetiva aprovada; 150 quadros densos, determinística, zero
  erros/falhas. Três imagens geradas; quadro de 28 s aberto e examinado.
- Fábrica: revisão efetiva aprovada; 180 quadros densos, determinística, zero
  erros/falhas. Três imagens geradas; quadro de 28 s aberto e examinado.
- 71 testes direcionados passaram; Ruff e sintaxe JS passaram.
- Teste executa o pacote real com guard ativo em tempos normais e fora de ordem:
  as 15 lâmpadas mantêm escala-base, inclusive a profundidade menor.
- Checkpoints de retomada reconhecem ambos como resumíveis. Cronosfera passa no
  contrato visual atual; Fábrica será materializada normalmente pelo produtor.
- Motor e timer ativos, sem interromper a tarefa atual ou disparar segunda execução.
- Zero chamadas adicionais a Codex/Gemini nesta recuperação; somente voz de teste
  local para revisão. A produção futura normal ainda terá TTS/render/QA/entrega.

Os dois episódios passaram a etapa visual, mas ainda NÃO são MP4 finais aprovados.
Retomada deve ocorrer pelo ciclo independente, reutilizando resposta e trabalho
concluído. Nenhum upload/publicação foi executado manualmente nesta intervenção.
Resultados verificáveis: results.json, resume-check.json, asset-patch.json e
relatórios em testes/ de cada episódio. Não confundir prévia com aprovação humana.
