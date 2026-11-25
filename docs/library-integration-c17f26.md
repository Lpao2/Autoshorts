# C17F26 — Retomada e integração da biblioteca, 16/11/2026

## Estado e limites desta rodada

Auditoria real concluída, importação de candidatos para staging implementada,
seleção determinística inicial implementada, ensaio funcional e WebGL de um
mecanismo executado. Integração de produção e piloto autônomo ainda pendentes.
Nenhum recurso novo foi promovido para produção. Nenhuma API de IA foi chamada,
nenhum vídeo foi publicado, nenhum serviço remoto foi alterado, nenhum push/deploy
foi realizado. Os diretórios de ensaio ficam em `reports/`, fora da Máquina.

A solicitação de retomada é o texto fornecido pelo usuário em 16/11/2026.
Os READMEs/instaladores do acervo foram tratados como documentação e código a
inspecionar, sem executar automaticamente suas instruções. O auditor C17F26
original não foi localizado nas pastas consultadas; implementou-se equivalente
incremental em `src/autoshorts/library_archive.py`.

## Ambiente observado

- Repositório de desenvolvimento efetivo: `/home/lpao/Documents/ChatGPT/Autoshorts`
  (A maiúsculo). O workspace `/home/lpao/Documents/ChatGPT/autoshorts` contém
  relatórios históricos de integração, e não é o mesmo repositório.
- Branch local: `codex/chatterbox-ptbr-v03-cozy`; HEAD `7c33e94`.
  Há muitas alterações e módulos ainda não versionados, preservados nesta rodada.
- Servidor `autotech`, acessado somente para leitura por SSH: FX-6300,
  GTX 1050 Ti, 7.923 MiB de memória reportados pelo sistema (aproximadamente 8 GB,
  divergente dos 16 GB históricos). Não se investigou a causa dessa diferença.
- `/srv/projects/autoshorts`: branch `codex/resume-audit`, HEAD `8900636`.
  Existem alterações locais remotas; não sincronizar cegamente.
- O servidor tem `ai_openrouter.py`, ausente no checkout local; os módulos locais
  `visual_catalog`, `shared_visual_assets`, `creative_art_catalog`,
  `creative_episode` e `voice_director_v05` não existem nesse checkout remoto.
  Comparação por SHA-256 em `environment.json`. Não se conclui disso que não
  existam cópias desses módulos em outros diretórios de execução do servidor.
- Serviços de sistema AutoShorts ativos: orchestrator e scheduler; timers backup
  e retention ativos. Não foram modificados. Serviços de usuário e instalações
  operacionais alternativas ainda precisam de inventário complementar.
- Máquina instalada: `/home/lpao/Desktop/maquina-preguica-3d`, versão 2.3.0,
  Three.js 0.160.0, 306 arquivos JS em `canal/pecas`.
- `shared_visual_assets.available(machine)` retorna 249 registros com
  `RUNTIME_PASS` e hashes atuais íntegros. Isso não significa 249 aprovações
  artísticas humanas. O seletor preserva essa distinção.
- Porta local 3910: conexão recusada. A lista de listeners TCP do servidor
  consultada também não mostrava 3910. A causa e o conflito de snapshot de voz
  ainda não foram diagnosticados; nenhuma referência vocal foi modificada.
- DeepSeek/Nemotron: disponibilidade e preços atuais não verificados nesta
  rodada, pois nenhuma chamada foi realizada. Não presumir gratuidade histórica.

## Acervo e comparação

Fonte: `/home/lpao/Downloads/WhatSie/Biblioteca_Autoshorts_Maquina_Preguica.zip`.
Resultado definitivo desta rodada:
`reports/c17f26-library-audit-20261116-r4/inventory.json` e `inventory.tsv`.
As pastas anteriores r1/r2/r3 são tentativas intermediárias, não usar como estado
final (a primeira pasta não tem sufixo r1).

- 425 entradas do índice: todos os SHA-256 conferem.
- 406 nomes JS em `canal/pecas`; 408 variantes por nome + hash.
- 408/408 verificações `node --check` aprovadas; código não executado nessa etapa.
- 0 variantes idênticas por nome+hash à instalação; 4 variantes com nome já
  instalado e hash diferente; 404 variantes com nomes novos (402 nomes distintos).
- Nomes divergentes da instalação: `mp-mina-subterranea-v1.js`,
  `mp-mina-ceu-aberto-v1.js`, `mp-estufa-agricola-v1.js`, `mp-casa-modular-v1.js`.
- Conflitos de versões no acervo: `mp-m02-instrumentos-v1.js` e
  `autoshorts-scale-comparison-v1.js`, duas variantes cada. Não se escolheu uma
  versão automaticamente. Hashes e proveniência estão no inventário.
- A detecção lexical identificou conflitos de namespace em 10 variantes.
  Esse resultado inclui instalação + acervo; consultar `namespace_conflicts`
  antes de selecionar. Não equivale a uma análise AST completa de funções,
  aliases ou namespaces calculados dinamicamente.
- 182 variantes possuem associação com pelo menos um manifesto reconhecido.
  Há 113 verificações de hash de entrypoint aprovadas; 297 associações sem hash
  reconhecido ou sem formato suportado. As contagens são associações, não módulos.
  Nenhuma divergência de hash foi encontrada entre os entrypoints reconhecidos.
- Dependências declaradas, leituras de símbolos e grafo conservador registrados.
  Não foram detectados ciclos nesse grafo lexical; dependências opcionais,
  versões, aliases e símbolos internos do kit ainda exigem validação real.
  A ordem sugerida NÃO é um loader autorizado para produção.

Não chamar 404 nomes novos de 404 capacidades novas: sobreposição semântica com
componentes nativos existe e ainda precisa de revisão. Exemplo concreto: já há
`K.MPTransmissaoV1` para Motor Aberto, selecionado a partir do registro existente.

As consolidações foram inspecionadas recursivamente e deduplicadas por hash.
M01-C06 continua um candidato de laboratório para parte do acervo; MP-Cozy RC6
continua parcial. Os arquivos históricos Autotube não foram executados, importados
nem usados para substituir código atual; seus conteúdos podem incluir cookies.

## Implementação e segurança

`python -m autoshorts.library_archive` possui os subcomandos:

- `audit`: confere índice, inspeciona ZIPs aninhados, inventaria JS/manifests,
  compara hashes do host, verifica sintaxe, identifica conflitos e gera objetos
  separados por hash. Rejeita caminhos inseguros/duplicados e impõe limites de
  expansão/profundidade. Não executa JS nem instaladores.
- `select`: recebe canal, tema e modo. Pesquisa determinística por termos de
  arquivos, proveniência e metadados. Consulta o registro existente através de
  `shared_visual_assets.available`, sem criar canais/filas alternativos.
  Retorna candidatos compactos, hashes, namespaces, dependências e claims de
  manifesto; não envia centenas de JS para um modelo. A seleção é consultiva,
  `executable=false`. O modo produção não inclui novos candidatos do ZIP.
- `stage`: requer IDs fixados por hash e destino novo fora do motor e da auditoria;
  não sobrescreve arquivos existentes. Repetição idêntica verifica os hashes e
  retorna o mesmo recibo. Bloqueia seleção com colisões entre os próprios itens.
  Copia somente candidatos explícitos, sem executar nem resolver dependências
  implicitamente. O recibo marca dependências não validadas e ordem não aprovada.

Staging real: `reports/c17f26-selected-staging-20261116/`, oficina automotiva e
novo diferencial. NÃO constitui um conjunto executável completo: a dependência
M02.004 das engrenagens foi encontrada como fixture em `dependencias/` do pacote
de diferencial e não foi promovida a módulo principal silenciosamente.

Rollback consiste em retirar somente o diretório isolado gerado. Nenhum backup
de arquivos de produção foi necessário, pois eles não foram escritos. Arquivo
original e hashes foram preservados. Verificação final confirmou os mesmos
hashes dos 306 JS da Máquina. Para futura promoção, ainda implementar transação,
backup por arquivo, recibo de instalação e rollback verificado no host.

## Testes e evidência audiovisual

39 testes Python aprovados, incluindo 8 novos testes do auditor e regressões de
registro compartilhado, catálogo, padrão visual e ambiente. Ruff aprovado para
os dois arquivos Python novos.

Pacote `M02_018_diferenciais` extraído exclusivamente em laboratório. Revisados
os dois módulos executados e os testes JS. Nenhum instalador foi executado.
14 testes originais de cinemática/runtime aprovados com Three.js real r160,
executados em Bubblewrap: rede isolada, HOME temporário, sem credenciais e sem
acesso a diretórios pessoais. Apenas `/usr`, binário Node, pacote revisado e
Three.js foram expostos como somente leitura. Log em
`reports/c17f26-differential-lab-20261116/functional.log`.

`tools/capture_candidate_demo.cjs` executa o visor local revisado em Chromium
isolado por Bubblewrap e captura quatro estados: montado, corte, transparência
e explodido. WebGL2 funcionou, sem erros JS registrados. Renderização SwiftShader
por software: NÃO é benchmark nem evidência de uso da RX 590.

Folha: `reports/c17f26-differential-lab-20261116/webgl/contact-sheet.png`.
Inspeção visual: peças reconhecíveis e corte/explosão funcionam; enquadramento
muito justo nas laterais em estados montados e transparência pouco evidente
nessa vista. Candidato permanece sem aprovação visual de produção. Não há cenário,
personagem, narração ou branding nesse visor. Não chamar essas capturas de piloto
completo. Nenhum MP4 novo foi produzido nesta rodada.

## Referências preservadas e contrato reutilizável

Pilotos locais reais, com roteiros, cenas, timelines e MP4 de teste:

- `videos/c17f24c2-cozy-eDfBV5`: 108,451545 s, transmissão por polias.
- `videos/c17f25b-campo-xm2yEZ`: 116,447626 s, irrigação.

Hashes dos arquivos e localização dos MP4 em `environment.json`. Não se alterou
nenhum desses episódios. O vídeo de polias não expõe `drive.estado()`; preservar
`drive.aplicar(t, {somenteEstado:true})` no consumidor aprovado.

O contrato a generalizar conserva: 60–150 s medidos pela timeline, 1080×1920,
30 FPS preferenciais, personagem na abertura/encerramento, câmera progressiva,
transições contínuas, eventos por palavra com referência inequívoca, CTA legível
por canal e cenário completo sem interferir no enquadramento do mecanismo.
Não fixar número de cenas nem replicar o episódio de polias em outros temas.

Reaproveitar `visual_standard.py`, `creative_art_catalog.py`,
`scene_environment.py` e `assets/scene-environment.js`: já existem validação do
bundle, hashes de contratos e políticas de piso/fundo/céu. Não foi necessário
criar outro sistema de enquadramento nesta rodada. A política de ambiente foi
inspecionada e seus testes passaram; melhoria efetiva do piloto aberto e nova
comparação visual ainda pendentes.

## Continuação concreta

1. Comparar `K.MPTransmissaoV1` instalado e novo M02.018 para reusar a capacidade
   existente; não escolher o novo apenas pelo nome. Revisar manuais e âncoras.
2. Resolver contratos e versão da dependência M02.004, A07/A08/A10 da oficina;
   adicionar resolução por hash/versão e ensaio de carregamento conjunto.
3. Expandir detector para AST e formatos de manifests ainda não reconhecidos;
   validar colisões de funções e nomes calculados antes de instalar em produção.
4. Executar lote representativo dos quatro grupos com harness isolado, incluindo
   rigs Cozy e câmeras, e promover só após validação funcional/visual registrada.
5. Conectar a seleção compacta a `creative_art_catalog` e ao compilador existente
   com adaptadores reutilizáveis. Atualmente a CLI consulta o registro real, mas
   o pipeline automático ainda não consome o inventário expandido.
6. Gerar Motor Aberto em 100–120 s com personagem, oficina, mecanismo e CTA,
   usando o contrato dos pilotos e voz de teste se necessário. Não publicar.
7. Diagnosticar serviço/snapshot Chatterbox e materializar o cliente OpenRouter
   remoto para revisão local; verificar modelo/preço antes de qualquer chamada.

A integração completa solicitada permanece em andamento; esta rodada entrega a
base auditada e a primeira evidência real de um módulo novo, sem declarar
homologação geral nem geração autônoma concluída.

## Comandos reproduzíveis

A partir de `/home/lpao/Documents/ChatGPT/Autoshorts`, com destino novo para a
auditoria (nunca reutilizar uma pasta de rodada anterior):

```bash
.venv/bin/python -m autoshorts.library_archive audit \
  /home/lpao/Downloads/WhatSie/Biblioteca_Autoshorts_Maquina_Preguica.zip \
  --motor /home/lpao/Desktop/maquina-preguica-3d \
  --out reports/c17f26-nova-rodada

.venv/bin/python -m autoshorts.library_archive select \
  reports/c17f26-library-audit-20261116-r4/inventory.json \
  --channel motor-aberto --topic 'diferencial carro oficina automotiva' \
  --mode exploration

.venv/bin/python -m autoshorts.library_archive stage \
  reports/c17f26-library-audit-20261116-r4/inventory.json \
  --out reports/c17f26-staging-reproducao \
  --id mp-m02-diferenciais-v1.js@bb9d46bf50496a5117baf1e7b1833f19323cc73e92f64c9514f6a0af5a8c1453

.venv/bin/python -m pytest -q tests/test_library_archive.py \
  tests/test_shared_visual_assets.py tests/test_visual_catalog.py \
  tests/test_visual_standard.py tests/test_scene_environment.py

.venv/bin/ruff check src/autoshorts/library_archive.py tests/test_library_archive.py

node tools/capture_candidate_demo.cjs \
  reports/c17f26-differential-lab-20261116/M02_018_diferenciais \
  reports/c17f26-differential-lab-20261116/webgl
```

Para repetir os 14 testes do laboratório com os mesmos mounts restritos:

```bash
.venv/bin/python - <<'PY'
import json, subprocess
from pathlib import Path
p = Path('reports/c17f26-differential-lab-20261116/functional-result.json')
r = subprocess.run(json.loads(p.read_text())['command'], timeout=120)
raise SystemExit(r.returncode)
PY
```

O visor espera o layout original do pacote e um ponto de montagem vazio
`node_modules/three` dentro do laboratório; a rodada entregue já o contém.
Não usar esse harness para apontar para uma pasta com credenciais.
