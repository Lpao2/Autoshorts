# Cabeça, pisos e horizonte — 18/11/2026

Correções no compilador compartilhado, sem editar o executor nativo admitido nem os arquivos originais dos modelos:

- Cabeça: a troca instantânea de alvo entre 2,5 e 3,6 s foi substituída por uma curva suave em tempo absoluto. A pose também deixa de herdar o salto do gesto nativo no meio da tomada. Voltar ao mesmo instante produz a mesma orientação.
- Piso: a superfície original redundante é identificada pelos limites físicos medidos pelo motor e deixa de renderizar/projetar sombra, preservando a geometria de apoio. No interior, a continuação é recortada no espaço ocupado pelo piso real da cozinha; os materiais deixam de disputar a mesma profundidade. Materiais são clonados para não tornar outras peças invisíveis.
- Árvores: para os minerais, a composição gratuita escolheu arvore_frondosa, da biblioteca, com copa arredondada. O cenário de montanhas/vales e a geóloga anteriores foram preservados. Acácia fica reservada ao contexto em que fizer sentido.
- Horizonte: removidas as cristas 2D duplicadas do shader; a paisagem 3D permanece. A distância recebe neblina suave a partir de 90 unidades, sem mudar a iluminação ou a câmera do primeiro plano. A cor abaixo do horizonte acompanha a neblina, evitando a faixa azul entre terreno e céu.

Conferência limitada em duas cenas reais, cozinha e minerais: nenhum erro de shader; um piso original redundante identificado em cada uma; uma área de piso da cozinha recortada. Nas trocas de olhar, o maior passo medido foi aproximadamente 0,0108 rad a cada 0,01 s, sem salto, e a diferença ao revisitar o mesmo instante foi zero.

Comparações de 22 s, com roteiro e áudio em cache:
- original-bd3693cfe7aa48a5e5bf9094-smooth-floor-fix
- original-7ba2891af576e2a766e2b90b-visual-fix

Ambas abriram automaticamente. As versões completas anteriores foram preservadas. A rotina foi recarregada para o ciclo de 18/11, mantendo a publicação desligada e sem refazer pedidos antigos de IA incertos. Ferramenta genérica de remontagem: --keep-cast preserva elenco/cenário; só decisões antigas sem plano de composição solicitam a análise gratuita dessa composição.
