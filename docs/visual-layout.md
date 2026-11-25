# Layout visual com correções locais e limitadas

A extensão `assets/layout-seguro.js` é instalada em
`canal/pecas/autoshorts-layout-seguro.js`, usando o carregamento já existente da
Máquina. Nenhum arquivo do motor é alterado. Só atua em episódios com
`roteiro.layoutSeguro.version=1`; os novos episódios autorais ativam isso.
Episódios já entregues permanecem imutáveis na retomada do comando.

## Prevenção

- Reserva a faixa da legenda (y1137–1343, com folga).
- Reposiciona rótulos, etiquetas, símbolos e contadores para evitar colisões.
- Respeita a pergunta da capa e o cartão de seguir quando estão visíveis.
- Não esconde elementos, não reduz fontes e não apaga erros para aprovar.
- Painéis explicativos 2D podem registrar `K.layoutSeguro.diagram(grupo)` para
  encarar a câmera; não se aplica automaticamente a peças físicas 3D.
- O contexto do gerador inclui essas regras e orientação de enquadramento.

## Recuperação

`visual_repair.review` executa a revisão real do motor, lê `cenas.json` e corrige
somente classes conhecidas. Planos com personagem colado/cabeça cortada recebem
enquadramento incluindo os personagens visíveis, preservando movimento, lado e
altura da câmera. O ajuste vale no plano inteiro, sem decidir zoom por histórico
de quadros. Há no máximo duas rodadas automáticas; se não resolver, bloqueia.

A revisão ocorre antes da narração e novamente com os tempos da voz real, antes
do render final. A aprovação exige o relatório APROVADO, não apenas exit code0.
Código, dados visuais e extensão são vinculados à evidência por SHA256; mudanças
exigem nova revisão. Textos, áudio, seeds e configurações de voz são preservados.

## Verificação adicional

O auditor carrega o mesmo HTML, motor, modelos e extensão no navegador de render.
Amostra15 pontos por cena, verifica textos, faixa de legendas, bordas e personagem
perto da câmera, e revisita um quadro após saltar no tempo para detectar dependência
de histórico. Isso não prova perfeição em todos os frames nem corrige qualquer erro
semântico/criativo. Problemas não cobertos continuam bloqueados para correção.

## Telescópio — resultado real

- Sete correções obrigatórias originais resolvidas.
- Primeira rodada: colisões de texto resolvidas; duas câmeras restantes corrigidas
  automaticamente na rodada seguinte.
- Revisão com Chatterbox em cache:17/17 WAVs reutilizados, hashes preservados.
- Auditoria:270 instantes em18 cenas, zero falhas, acesso fora de ordem determinístico.
- Folha inspecionada; painel circular ajustado para ficar de frente para a câmera.
- Permanecem avisos de conferência (closes sem personagem e duração de alguns planos);
  nenhum [corrigir] obrigatório foi ignorado.
- Evidências: `testes/visual-dense.json`, `visual-review-evidence.json`,
  `visual_review_final-repairs.json`, `folha.jpg` no episódio do telescópio.

O render final é retomado separadamente sem novas chamadas criativas e sem upload.

## Conclusão do render

O MP4 final do telescópio foi gerado e validado tecnicamente:1080x1920,
aproximadamente83,2s, com legenda, Chatterbox,65 efeitos e trilha. O gate final
identificou uma omissão anterior do preparador (música ausente); o padrão foi
corrigido e o áudio foi remixado dos stems, copiando o vídeo sem recodificação.
O hash do stream de vídeo permaneceu igual. O comando inclui essa recuperação
local antes de revalidar o MP4, e episódios novos já recebem a trilha padrão.
Todos os checks finais passaram; fala aprovada com a ressalva registrada na10.
O pacote `entrega/manifest.json` foi validado. Não houve envio ao servidor/upload.
O exemplo original também passou na revisão com a extensão inativa.
