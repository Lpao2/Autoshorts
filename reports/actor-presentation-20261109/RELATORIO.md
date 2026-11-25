# Orientação de apresentação do guia

Feedback: vídeo da patela aprovado no geral, mas personagem ficou de costas.
Confirmado no job original-05926163acba12b7e173ea90: ajuste automático de corpo
0 -> 2.880767rad para o gesto indica_patela era reaplicado durante todo o vídeo.
O modelo usa +Z como frente; não é erro no mesh/cabelo/rosto.

Futuras autorias recebem direcaoVisual.actorFacing=presentation-v1. Ajuste de
orientação automática para apontar agora só vale durante o gesto, com entrada e
retorno suaves de até0.8s. Fora da indicação volta à orientação base criada na cena.
É determinístico pelo tempo absoluto, sem seguir câmera por frame nem mudar apoio,
posição ou escala. facing:preserve continua sendo controle explícito da cena.
Guia deve ser composto inicialmente de frente/três quartos para câmera, ao lado do
objeto. Não se afirma que apontar de costas brevemente durante uma ação seja sempre
erro; o problema corrigido foi permanecer assim em explicações e pausas.

Compatibilidade: sem a nova flag o comportamento antigo continua. Não alterado o
episódio entregue. Demo separada teste-personagem-apresentacao-v1-20261109 com cena,
timeline e áudio existentes, quatro imagens e prévia10s. Imagens1/7/15/66s abertas e
examinadas: frente na abertura, indicação voltada ao alvo, close do mecanismo e
apresentação final. Retorno por tempo absoluto também verificado nos testes.
Render19.405s, sem erro JS. Revisão efetiva e auditoria densa aprovadas.
40 testes direcionados aprovados; Ruff passou. Sem novas chamadas de modelos/TTS.
A política entra em novas autorias; episódios com roteiro salvo mantêm a anterior.
