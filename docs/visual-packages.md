> Atualização de 08/11/2026: catálogo personalizado conectado. Os 19 canais ativos
> têm cinco opções cada; pacote selecionado recebe manual completo e demo.
> Estado atual em `visual-library/CATALOGO-EM-PRODUCAO.md`.

# Pacotes visuais na autoria automática

Em 06/11/2026 o usuário aprovou o mostruário `oficina-pacote-v1-demo` e autorizou
seu uso nos vídeos. `creative_episode.context` agora consulta `visual_packages`
e inclui uma interface compacta do pacote local MPOficinaV1, quando instalado.
Nenhuma chamada adicional de modelo é feita para essa seleção.

O pacote já é carregado pelo renderizador da Máquina via `canal/pecas`. O contexto
agora ensina a instanciá-lo, registrar o objeto real de `mostra`, ocultar a
transmissão de demonstração em outros temas, adaptar a câmera e preservar a luz.
Não obriga todos os canais a usar oficina. Personagens são opcionais nos planos
técnicos, preservando a identidade do perfil e a voz aprovada.

- Interface adicionada: 2.423 bytes, sem anexar a implementação inteira.
- Contexto real sem perfil: 116.144 bytes (<200.000 bytes).
- Identidade SHA256 da implementação incluída no contexto salvo do episódio.
- 58 testes existentes/novos aprovados; Ruff aprovado.
- Autorias já iniciadas/concluídas preservam seus snapshots anteriores.
- Não é garantia de que o modelo selecionará corretamente todo recurso; conferir
  o próximo roteiro/scene_plan e as prévias antes de considerar a adaptação validada.
- Nenhum novo vídeo, render, upload, sessão de modelo ou serviço iniciado aqui.

Manual de dimensões/API/licença e limitações na Máquina:
`canal/pecas/MP-OFICINA-V1.md`. A seção de integração futura desse manual registra
o plano anterior à aprovação; esta nota registra a integração de contexto atual.

Os custos desta integração e da construção manual do pacote fazem parte do chat
atual: não há uma medição atribuível de tokens/cota por pacote. Render medido do
mostruário roda localmente; não confundir isso com consumo zero do chat.

## Seleção por contexto — 08/11/2026

A autoria agora chama guidance(machine, topic, profile): seleciona um ambiente real
do kit pelo assunto, com fallback da identidade editorial. Envia somente o contrato
especializado pertinente, quando instalado; não anexa oficina e óptica a todos os
vídeos. Materialização registra ambienteAutoShorts usando o mesmo tema original.
Exemplos: casa/instalações, fazenda/irrigação, cozinha/alimentos, escritório/dinheiro,
construção/estruturas; aviação usa estúdio expositivo, sem oficina genérica.
Os controles de câmera contínua continuam comuns a todos. Roteiros antigos mantêm
seus snapshots. A biblioteca central inteira ainda não foi conectada ao seletor;
contratos desconhecidos não são anunciados ao gerador. Relatório de retomada em
reports/resume-scenery-20261108/RELATORIO.md.
