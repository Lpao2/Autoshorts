# Flechas e falhas recorrentes — 10/11/2026

## Flechas
Novo padrão direcaoVisual.annotations=readable-v1, aplicado por materialize a futuras autorias. ArrowHelper recebe haste cilíndrica real (linhas WebGL de 1px eram pouco visíveis), cabeça ampliada e espessura proporcional à tela, limitada pelo comprimento da seta. Origem, direção e ponta mantidas; comprimento físico e proporções dos vetores não alterados. K.seta usa espessura 1,6×. Rótulos/contraste incluídos no direcionamento. Geometria customizada arbitrária não é detectada como seta automaticamente: nas novas autorias orientar o uso dos helpers padronizados. Opt-out explícito userData.mpArrowReadability=false para geometria que não seja anotação.

Extensão em canal/pecas, sem alterar motor/. Atualização determinística, sem escala acumulativa ou acompanhamento que reposicione a câmera. Versões antigas sem a flag preservadas.

Comparação real: cópias isoladas de Estrutura Viva, testes/spatial-8.png, spatial-30.png, spatial-55.png em videos/teste-flechas-antes-20261110 e teste-flechas-depois-20261110. Seis PNGs produzidos sem erros; comparações em30/55s abertas e examinadas. Em30s os vetores auxiliares não aparecem; em55s o vetor azul ganhou haste e cabeça visíveis. Preview antes5,569s/depois4,356s (não benchmark controlado). Nenhum vídeo entregue sobrescrito.

## Colheita
Causa real: pauta corte de base/despontador de cana, pacote MPColheitadeiraV1 de grãos. O modelo retornou bloqueio explícito, mas o validador reportou genericamente falta da cena gancho.
Correção: planejador recebe inventário de recursos locais aprovados com namespace, pacote e trechos de escopo/limites, antes de escolher tema. Conferidos19 canais,5pacotes/canal, contexto~5mil caracteres. Pautas já persistidas reutilizam o contexto anterior para não repetir chamadas cobradas. Não fabricar máquina incompatível nem liberar stub bloqueado. Mensagem específica VISUAL_RESOURCE_UNAVAILABLE na validação. Suporte implantado no servidor com backup em /srv/autoshorts/run/backups/planner-capabilities-20261110; nenhum serviço reiniciado.
A pauta de cana antiga continua inválida; não foi reexecutada nem convertida silenciosamente em outro tema. Inventário reduz o risco, não prova viabilidade de todo código gerado. O ciclo principal já em execução conserva suas funções carregadas; novo inventário entra na próxima invocação do coordenador.

## Do Fundo da Terra
Frase5: esperado “Mas conter ferro não basta”; ASR “Mas com ter ferro não basta”. Áudio8,2s, início/fim e tailcheck aprovados; diferença de fronteira de palavra, não perda de conteúdo. Três tentativas locais se esgotaram por essa falsa divergência.
Normalização PT-BR v6 aceita somente essa equivalência exata, preservando índices fonte/alinhamento. Números, negações e mudanças de conteúdo continuam distintos. Revalidação do relatório real com WAV existente: todas as frases passaram. Relatórios anteriores copiados para esta pasta. Nenhum áudio regenerado, nenhum modelo/serviço pago chamado para o conserto. Episódio continua sujeito às demais etapas do pipeline; não afirmar MP4 concluído.

## Testes
Regressões de criação/materialização, ciclo idempotente, inventário, validação PT-BR e câmera passaram. Também passaram36 testes de alinhamento/confirmação/reservas/candidatos/tail. Teste JS comprova seta sem crescimento acumulado, ponto/direção/ponta invariantes e atualização de comprimento autoral. Ruff e sintaxe JS passaram. Motor mantido ativo durante a intervenção.
