# Setas legíveis — ajuste reforçado

A imagem enviada corresponde a vetores ópticos curtos; o primeiro ajuste estava limitado a cabeça <=45% e raio <=6,5% do comprimento, anulando o alvo em pixels. A política geral agora permite cabeça até95% do comprimento e raio até12%, com cabeça alongada até60% e alvos60px/16px em1920dealtura. Em close respeita limites de forma para não virar ponto/losango. Setas de altura óptica preservam origem, ponta, direção e razão de ampliação. Não é seguro simplesmente alongar a imagem óptica independentemente dos raios.

Cópia isolada: videos/teste-setas-optica-20261110; antes/testes de comparação preservados em testes/antes/. Três quadros antes/depois em15/35/55s produzidos sem erros; comparação35s aberta e examinada. Uma tentativa intermediária com largura irrestrita virou marcador achatado e foi descartada antes da entrega.

Fonte: assets/annotation-readability.js, visual_direction.py e tests/js/annotation_readability.cjs. Extensão instalada em canal/pecas; nenhum motor/ ou MP4 entregue modificado. Regra geral readable-v1 nas próximas renderizações. Guia reforça close estável quando a altura física do vetor é minúscula. TesteJS comprova reforço dos vetores curtos sem alterar seus pontos e sem acumular escala; testes de direção/materialização passaram. Nenhum modelo ou TTS chamado.
