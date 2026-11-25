# Retomada e seleção de ambientes — 08/11/2026

Pedido: retomar produção e reduzir repetição da oficina. Motor reiniciado às
11h23 de São Paulo, pelo serviço existente; timer continua ativo. Publicador e
agendamentos existentes preservados. Vídeos #425 e #427 não foram alterados.

## Recuperação segura

Circuito aberto às 7h22 arquivado. As três recusas definitivas por cota (Casa em
Corte, Campo em Camadas, Fábrica Aberta) foram reinscritas após conferir eventos
turn.failed/usage limit, ausência de saída de modelo, recibo e etapas concluídas.
Marcador de chamada incerta foi removido somente nessas recusas comprovadas.
Logs, estados e contextos anteriores foram copiados para este relatório.
Demais falhas/incertezas permanecem protegidas e não ganham orçamento de reparo.

O ciclo iniciou a recuperação local de tarefas antigas: Lente Aberta permanece
bloqueada após esgotar os dois reparos; Motor Aberto retomou do áudio já iniciado.
Novas autorias aguardam sua vez na fila sequencial. Não foi solicitado rerender
ou republicação do vídeo de aviação. Uma autoria antiga mantém seu snapshot;
as regras novas são impostas na materialização das próximas autorias.

## Ambiente por assunto e canal

A instrução anterior anexava sempre oficina e óptica, induzindo a repetir bancada.
Agora `visual_packages.selection` escolhe um cenário real do kit pelo assunto,
com contexto do canal como fallback. Só a interface do pacote relevante entra
na autoria: oficina mecânica, bancada óptica ou eletrônica quando pertinentes e
instaladas. Para outros assuntos entram os contratos do cenário nativo adequado.
Exemplos: instalações -> casa; irrigação -> fazenda; alimento -> cozinha;
dinheiro -> escritório; estruturas -> construção; aviação -> estúdio com base
expositiva apropriada, sem painel de ferramentas como fundo universal.
A seleção é registrada em roteiro.json/ambienteAutoShorts e no contexto de autoria.
Novas autorias também recebem transitions=continuous-v1 obrigatoriamente.

## Testes

77 testes passaram; Ruff aprovado. Contextos reais dos 19 canais gerados offline,
máximo 170.378 bytes (<200.000), dez famílias de ambiente selecionadas nesta fila.
IDs confrontados com K.CENARIOS da versão real do motor: todos existem.
Nenhuma chamada de modelo foi feita para selecionar o cenário ou validar contexto.
A autoria de produção continua usando Sol 6.1 high pela rota já autorizada.

## Limites

Esta etapa corrige a seleção de contexto, não integra de uma vez toda a biblioteca
central de cenários. Só os contratos conhecidos/instalados são anunciados.
A escolha ainda precisa ser concretizada corretamente na cena pelo gerador e
conferida na revisão. Não houve nova avaliação visual dos cenários nativos nesta
retomada; a qualidade do resultado será avaliada nos próximos vídeos produzidos.
Aprofundar o catálogo de cenários de cada canal é o próximo ajuste de variedade.

Arquivos: src/autoshorts/visual_packages.py, creative_episode.py,
tests/test_visual_packages.py, tests/test_creative_episode.py e docs/visual-packages.md.
