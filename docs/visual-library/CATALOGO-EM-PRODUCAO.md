# Catálogo de recursos em produção

Estado em 08/11/2026: 185 pacotes reais instalados/registrados. 19 canais ativos
com cinco cenários cada; 38 personagens; 50 ações. Três pacotes de Engenharia
P3–P5 ainda sem arquivos. Registro único: ~/.config/autoshorts/visual-assets.json.

O criar/worker existente faz a seleção por UUID do canal e tema. Envia somente o
contrato completo e exemplo do cenário escolhido, ator e ações pertinentes.
Snapshot por episódio: testes/visual-selection.json. Origem/hashes no roteiro.
Mudanças de recursos invalidam a revisão. Escolhas já usadas por uma autoria
iniciada não são trocadas silenciosamente. Não há nova chamada de modelo para seleção.

Manter as cenas independentes do exemplo: aplicar tempo absoluto, câmera contínua,
ator apoiado e adaptações documentadas de escala. Controles de câmera exclusivos
usam K.cameraIsoladaV1; contato com mãos depende de adaptador real de cada rig.

Reprodução (no diretório AutoShorts; não chama modelos/TTS):

```bash
.venv/bin/python -m autoshorts.visual_catalog audit --report reports/novo-catalogo
node tools/test_visual_catalog.cjs "$PWD/reports/novo-catalogo"
.venv/bin/python -m autoshorts.visual_catalog install --report reports/novo-catalogo
```

A instalação publica apenas RUNTIME_PASS, verifica hashes e recusa sobrescrever
arquivos ativos diferentes. Auditorias novas incluem as correções de pose oculta
e o adaptador de câmera; originais da biblioteca permanecem preservados.
O teste técnico não substitui avaliação estética. Ações de mão não compatíveis
ficam fora da escolha automática. Relatório verificável:
reports/visual-catalog-20261108/RELATORIO.md.
