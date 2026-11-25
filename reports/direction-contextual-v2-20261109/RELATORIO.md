# Três correções gerais de direção — 09/11/2026

Feedback da Cronosfera original-d62d164e8ff1d19eddf723cc registrado como REJECTED
em human-review.json e histórico local de estabilidade. Não confundir QA técnico
com aprovação humana. Publicação central não alterada/cancelada nesta intervenção;
o usuário pediu ajustes para futuros vídeos. Vídeo e roteiro entregues preservados.

## Personagem: apresentação antes da ação
presentation-v1 retornava ao yaw autorado, mas esse yaw podia já estar errado em
relação à câmera. presentation-v2 nas novas autorias exige presentationTarget como
ponto fixo do público/câmera principal. Orienta +Z antes de medir o envelope, abre
com rosto visível e permite virar para apontar; retorna suavemente depois. Não
segue câmera por frame, não move apoio/escala, nem gira animais de rig desconhecido.
O controle aplica-se a humanoides que documentam apontar+explicar; facing preserve
mantém a responsabilidade explícita da cena. Indicação que exige giro não pode
começar antes de1s de apresentação. Auditoria confere frente/três quartos relativa
à câmera REAL nas primeiras amostras, sem reprovar costas intencionais ao apontar.

## Câmera: relação física, não tomada ornamental
Adicionado explainPose(camera,subjects,{view,...}) com front,oblique,profile e
vista elevada overhead (~74°). As poses são planejadas e reaproveitadas pelo trajeto
contínuo, sem reset por frase. Autor deve justificar o que o ângulo revela no
scene_plan e mostrar entrada/caminho/resultado; zenital não é imposto em todo tema.
Preservar outros ângulos quando contato/descida ficam escondidos por sobreposição.
Prévia da prensa mostra arco da barra por cima e mecanismo por ângulo complementar.
Não se afirma que presets decidam a melhor câmera sozinhos: a autoria escolhe pelo
fenômeno e a auditoria testa visibilidade/rota. Pausas com imagem similar só passam
com hold explícito, razão, continuidade e objetos efetivamente visíveis; alvos
móveis continuam exigindo movimento medido individualmente.

## Fundo: contexto em vez de gradiente vazio
background contextual-v2 nas novas autorias. Exterior diurno: domo e oito grupos
de nuvens 3D de baixa complexidade, determinísticos, com materiais/volumes reais.
Noite: sky night adiciona96estrelas como Points; dia/noite não são misturados.
Interior/workshop: parede mais alta e vigas de profundidade, com obstáculos de
câmera registrados; oficina pode usar estante discreta. Não colocar nuvens dentro
de uma sala. Studio reservado a isolamento intencional ou pacote já completo.
Controles create(...mode,sky,padding,colors); sky auto/day/night/none. Opções explícitas
compositionMode e sky são preservadas pelo materializador, mas package/ID nunca
são aceitos do modelo. Backdrop não participa do alvo da câmera nem muda escala
das partículas/atores. Materiais/geometrias descartáveis; sem assets externos,
sem novas dependências e sem alterações em motor/.

## Validação
-70testes passaram; Ruff e sintaxe dos JS aprovados.
- Contextos dos19canais ativos gerados localmente, máximo183472bytes<200000.
- Demo separada teste-direcao-contextual-v2-20261109: mesma cena/narração da prensa,
 com ator lateral e referência do público, vista elevada e oficina contextual.
 Imagens1/17/37s abertas e examinadas, ajustes visuais feitos. Trecho10s1080x1920,
 render21.225s; revisão efetiva aprovada, auditoria150quadros determinística.
- Demo separada teste-ceu-contextual-v2-20261109: cena de plantio existente, céu
 diurno ativado; imagem aberta, nuvens baixadas/volumes corrigidos para aparecer
 sem aspecto de discos planos. Estrelas verificadas estruturalmente nos testes;
 não houve revisão visual de uma cena noturna completa.
- Métricas de calls/triangles e tempos em results.json; nenhum modelo/premium TTS
 chamado. Áudio do vídeo anterior reaproveitado na prévia, sem nova síntese.

Integração: extensões instaladas em canal/pecas e flags no materializador. Novas
AUTORIAS recebem apresentação v2, direções e fundo; roteiros já gerados mantêm seus
controles anteriores, evitando reautoria/reparos pagos em massa. Não foi disparado
vídeo completo adicional nem modificado pipeline/publicação operacional. Timer
independente continua ativo, aguardando o próximo ciclo quando não há job em execução.
