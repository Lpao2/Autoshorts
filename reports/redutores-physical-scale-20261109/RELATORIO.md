# Redutores — escala física e prevenção de primitivas gigantes

Causa: as esferas ciano eram LEDs do painel de fundo de C15-P4, não as esferas funcionais de 9 mm da porca do fuso. O helper criava SphereGeometry(1), dimensionava por mesh.scale e depois atualizar() usava setScalar(.83..1.02), substituindo centímetros por metros. A posição elevada vinha do painel, em y≈3,71 m. A correção anterior estava limitada ao pacote C15-P3 da injetora.

Correção de pacote: preservadas escalas-base de LEDs, gráficos, indicadores, gotas e óleo; a animação agora multiplica cada dimensão original. API, namespace e identidade C15-P4 preservados. A biblioteca original não foi alterada; o preparado e o runtime foram atualizados com backups e SHA256, e o registro central aponta os hashes novos. O preparador de biblioteca reproduz a mesma correção e remove o conflito de runtime de forma verificável. Snapshots de episódios antigos e MP4s entregues não foram reescritos.

Prevenção geral: extensão autoshorts-physical-dimensions-v1 captura dimensões pequenas em primitivas unitárias criadas por K.malha (set/setScalar/fromArray/copy), e rejeita crescimento incompatível antes do draw. Crescimento físico intencional exige limite e motivo explícitos; não é permitido usá-lo para mascarar erro de unidades. Escala global do pacote continua válida. Geometria já dimensionada nos vértices é reconhecida e preservada, inclusive o reparo anterior da injetora. Hash da proteção integra evidência de revisão e fingerprint de retomada.

Limite: esta trava cobre primitivas unitárias do kit com escala física inicial pequena. Malhas criadas diretamente fora do kit ou sem dimensão inicial identificável ainda dependem dos demais contratos e da revisão visual. Não houve revalidação completa dos 200 pacotes.

Evidência: 124 instantes reais no navegador por versão, incluindo seek fora de ordem, determinísticos. LED máximo antes 2,039997 m, depois 0,132600 m (15,38 vezes menor). A regressão de crescimento foi injetada e rejeitada pelo guard. 32 testes direcionados passaram e Ruff passou. Revisão nativa+densa/editorial passou na cópia demonstrativa. Três imagens (1, 20 e 60s) abertas e examinadas. Trecho de 10s renderizado em 20,36s usando a narração já existente, sem chamadas a Codex/Gemini/TTS. Motor permaneceu ativo.

Prévia: /home/lpao/Desktop/maquina-preguica-3d/videos/teste-redutores-escala-v2-20261109/testes/posicionamento.mp4

O vídeo entregue original-ae902d7f2af598312b5fb2ca foi preservado; nenhuma publicação/agendamento foi alterado nesta correção para versões futuras.
