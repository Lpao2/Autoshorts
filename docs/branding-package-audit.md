# Auditoria e simulação do pacote de branding 3D

Implementado em 05/11/2026. Nenhuma aplicação real faz parte destes comandos.

## Arquitetura reutilizada

`publishing_cli.py` ganhou `branding-package-validate` e `branding-package-dry-run`.
O desvio ocorre antes de abrir `StateStore`: não cria banco local, migra schema,
registra BrandKit, aprova assets, muda publicação ou ativa scheduler.
`branding_package.py` valida o pacote e prepara planos usando o validador PNG/FFmpeg
existente de `brand_assets.py`, a matriz `youtube_branding.CAPABILITIES` e o
construtor conservador de payload já usado pelo serviço de branding.

A coleta remota usa o backend existente `GoogleYouTubeBrandingBackend.get_channel`
e `GoogleYouTubeOAuthBackend.load`, além de `FilesystemCredentialStore.read`.
Não chama `verify_binding` ou `load_verified_credentials`, porque esses fluxos
normais persistem refreshes e modificam bindings. Um refresh OAuth necessário
ocorre somente em memória. Não há serialização nem escrita de credenciais.
A base central é aberta com SQLite `mode=ro`; os pedidos ao YouTube são leituras.
O probe é executado por SSH existente, sem instalar serviço ou abrir endpoint.

A fonte dos 30 originais é o registro congelado da desativação anterior:
`/home/lpao/Documents/ChatGPT/autoshorts/reports/canais-2026-11-05/pause-selection.json`.
Ele já contém UUID do AutoShorts e ID real YouTube. Os nomes do consolidado só
localizam candidatos nesse registro; a confirmação exige seleção histórica,
configuração atual, binding e resultado de `channels.list(mine=true)` do próprio
token. A saída `resolved-mapping.json` é indexável por IDs, não por nomes.
O pacote original e seu CSV não são reescritos.

## Execução

Validação local, sem OAuth ou acesso ao servidor:

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/autoshorts-publish \
  branding-package-validate \
  --package /home/lpao/Documents/ChatGPT/Autoshorts/branding/maquina-preguica-3d/canais-consolidados \
  --output /tmp/autoshorts-branding-validacao-01
```

Nova auditoria autenticada, somente leitura, e simulação completa:

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/autoshorts-publish \
  branding-package-dry-run \
  --package /home/lpao/Documents/ChatGPT/Autoshorts/branding/maquina-preguica-3d/canais-consolidados \
  --selection /home/lpao/Documents/ChatGPT/autoshorts/reports/canais-2026-11-05/pause-selection.json \
  --refresh-remote \
  --output /tmp/autoshorts-branding-auditoria-01
```

Cada saída precisa de uma pasta nova: auditorias anteriores nunca são sobrescritas.
O código de saída é 2 para conflito técnico e 0 para simulação concluída, mesmo
havendo os três mapeamentos explicitamente pendentes. Todas as linhas mantêm
`execution_authorized=false`; pendência não se transforma em aprovação.
`--channel` aceita somente ID YouTube real de uma das 19 correspondências e seleciona
uma prévia. Rejeita nomes, UUIDs internos e os 11 canais reserva.

## Revisar a simulação já gerada

```bash
cat /home/lpao/Documents/ChatGPT/autoshorts/reports/branding-3d-2026-11-05/auditoria/relatorio.md

/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m json.tool \
  /home/lpao/Documents/ChatGPT/autoshorts/reports/branding-3d-2026-11-05/auditoria/resolved-mapping.json
```

A prévia visual fica em `auditoria/preview.html`. Ela referencia os PNGs existentes,
sem gerar imagens, baixar thumbnails ou incluir botões de aplicação.
O relatório JSON contém operações remotas previstas, template conservador de API,
prévia das configurações internas e suas pendências. Templates não são enviados.

Simular novamente apenas o piloto, sem nova consulta remota:

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/autoshorts-publish \
  branding-package-dry-run \
  --package /home/lpao/Documents/ChatGPT/Autoshorts/branding/maquina-preguica-3d/canais-consolidados \
  --selection /home/lpao/Documents/ChatGPT/autoshorts/reports/canais-2026-11-05/pause-selection.json \
  --snapshot /home/lpao/Documents/ChatGPT/autoshorts/reports/branding-3d-2026-11-05/auditoria/central-snapshot.json \
  --channel UCnPVVz0pFpN0qSJc7mSrr5Q \
  --output /tmp/autoshorts-branding-piloto-01
```

Um snapshot offline comprova o que foi consultado naquele horário. Antes de qualquer
aplicação futura, deve ser refeita a auditoria com `--refresh-remote` e obtida nova
autorização explícita. Não existe `--apply` nestes comandos.

## Resultado real desta execução

- 30 credenciais confirmadas no próprio canal esperado, incluindo as 11 reservas.
- 19 correspondências distintas: 16 confirmadas por ID e 3 propostas pendentes.
- As 19 credenciais têm escopo de gerenciamento; nenhum reconsentimento foi feito.
- 38 PNGs íntegros, com hashes iguais ao consolidado; decodificação real por FFmpeg.
- Logos 1024×1024; banners 2560×1440. Maior logo: 1.817.873 bytes; maior banner:
  2.492.836 bytes. Limites conservadores: 15.000.000 e 6.000.000 bytes.
- Nenhum ID duplicado ou conflito de novo nome no catálogo consultado de 61 canais
  vinculados. Isso não verifica disponibilidade global de handles.
- Diferenças de grafia preservadas: Raio-X/Raio X do Combate; Tela Crítica/Tela Critica;
  OffTheFeed/Off The Feed. O primeiro é candidato à migração; os outros dois são reserva.
- Assets ausentes nos dois locais de produção verificados:
  `/srv/autoshorts/data/branding/maquina-preguica-3d/canais-consolidados` e
  `/srv/projects/autoshorts/branding/maquina-preguica-3d/canais-consolidados`.
  Sincronização será necessária antes da aplicação por API no servidor; não foi feita.
- Configuração, arquivos de credenciais e metadados operacionais dos 30 originais
  permaneceram iguais entre o início e o fim da coleta.
- A simulação completa e o piloto offline foram executados realmente. Não houve
  chamada de alteração, upload de imagem/vídeo, geração de imagem ou publicação.

Os arquivos de evidência incluem validação, snapshot autenticado, mapeamento resolvido,
plano, prévia HTML e checksums. Backups contêm configuração atual, metadados remotos,
bindings sem segredos, BrandKits, histórico de publicações/jobs e políticas editoriais/
janelas/timezones/limites. Tokens e segredos não são copiados para os relatórios.
O backup complementar das políticas tem horário próprio, indicado no JSON.

## O que pode ser automatizado oficialmente

| Operação | Caminho | Situação nesta execução |
|---|---|---|
| Nome principal | YouTube Studio supervisionado | API impede mudar `brandingSettings.channel.title`; localizações não substituem o nome principal |
| Foto de perfil | YouTube Studio supervisionado | Não há upload de foto exposto neste fluxo da Data API |
| Banner | `channelBanners.insert` e depois `channels.update` | API documentada; aplicação futura deve ser validada no piloto |
| Descrição | `channels.update` em `brandingSettings.channel.description` | Suportada; novo texto ainda não foi fornecido/aprovado |
| Handle | YouTube Studio supervisionado | Não há escrita de handle neste fluxo; disponibilidade pendente |
| Editorial do AutoShorts | Configuração, ThemeProfile, ChannelProduction e BrandKit existentes | Apenas prévia; políticas/pausas/UUID/OAuth permanecem preservados |

Fontes oficiais conferidas em 05/11/2026:
[channels.update](https://developers.google.com/youtube/data/reference/rest/v3/channels/update),
[channelBanners.insert](https://developers.google.com/youtube/data/reference/rest/v3/channelBanners/insert),
[recurso channels](https://developers.google.com/youtube/data/reference/rest/v3/channels),
[branding no Studio e limites de arquivo](https://support.google.com/youtube/answer/10456525?hl=pt-BR).
O banner precisa respeitar também a área segura e o corte por dispositivo; dimensões
corretas não substituem a revisão humana. A documentação ainda descreve o fluxo de
banner em duas chamadas, embora campos antigos de imagem constem como depreciados
no recurso: o piloto deverá confirmar o resultado antes de ampliar o lote.

## Aplicar primeiro em um canal — somente após autorização posterior

Recomendação: **Grana Clara**, ID **UCnPVVz0pFpN0qSJc7mSrr5Q**, UUID
`61a07986-cb2e-591b-b328-3cab1a5139cc`, conta Google D. O nome permanece igual,
o mapeamento não depende do lote 3, e permite testar logo/banner sem renomear.

1. Revisar a prévia, selecionar esse ID e autorizar expressamente as operações.
2. Refazer GET autenticado, verificar SHA256 e preparar backup fresco dos metadados
   e dos assets antigos necessários à recuperação. Os metadados estão preparados;
   o backup binário dos assets antigos deve ser confirmado antes de escrever no YouTube.
3. Sincronizar somente os dois PNGs autorizados em staging no servidor, verificar
   hashes e promover atomicamente. Não alterar as pastas originais nem os 11 reservas.
4. Registrar nova versão dos assets/BrandKit pelo fluxo existente. O `BrandKit` atual
   ainda representa a identidade antiga; chamar `branding-apply` agora seria incorreto.
5. Aplicar somente banner pela operação existente `apply_banner_only` após registrar
   a nova versão. Descrição exige texto aprovado; país, watermark, público infantil,
   políticas, horários e status de pausa ficam preservados.
6. No Studio já autenticado, conferir o ID da conta antes de carregar o logo. Usuário
   resolve login/MFA/desafios. Conferir crop e confirmar somente as mudanças autorizadas.
   Para canais cujo nome muda, nome/handle entram nessa etapa supervisionada.
7. Consultar o mesmo ID novamente e registrar o antes/depois. Manter produção e
   publicação pausadas até uma autorização distinta para o ciclo de vídeos.

Para a posterior automação 3D, é necessário trocar o contexto editorial antigo de
cortes por um perfil/tema 3D aprovado, preservando o mesmo UUID e o vínculo OAuth.
`creative_channels` lê ThemeProfile, BrandKit e produção; só trocar nome/imagens
manteria prompts do nicho antigo. O scheduler resolve janelas pelo tema, então essa
transição deve conservar as regras herdadas e overrides existentes. A logo/cor/direção
visual também precisam chegar ao perfil do worker da Máquina, que não herda a foto
remota do YouTube automaticamente. Nada disso foi aplicado nesta etapa.

Os três pares abaixo continuam bloqueados para aplicação por decisão do usuário:
PromptLab → Casa em Corte; TeseDigital → Campo em Camadas;
Rabisco Divertido → Fábrica Aberta. Nenhum deles será piloto nesta fase.
