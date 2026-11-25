# Perfis de produção 3D — concluído em 06/11/2026

Os 14 perfis restantes foram configurados. Os 19 canais migrados agora resolvem instruções editoriais canônicas, logo, @, direção visual e voz local corretamente; Engenharia em 3D permanece separado e preservado. A configuração central e a cópia local foram conferidas pelo mesmo resolvedor usado no comando criar.

## Perfis novos

| Canal | Cor de destaque | Contexto UTF-8 | Voz |
|---|---|---:|---|
| Voo por Dentro | `#103050` | 126,525 bytes | Chatterbox aprovado |
| Casa em Corte | `#703010` | 124,786 bytes | Chatterbox aprovado |
| Campo em Camadas | `#507010` | 124,967 bytes | Chatterbox aprovado |
| Fábrica Aberta | `#f07010` | 125,636 bytes | Chatterbox aprovado |
| Colheita 3D | `#305030` | 126,114 bytes | Chatterbox aprovado |
| Prato Limpo | `#f09010` | 130,106 bytes | Chatterbox aprovado |
| Do Fundo da Terra | `#907030` | 131,103 bytes | Chatterbox aprovado |
| Estrutura Viva | `#f0b030` | 126,663 bytes | Chatterbox aprovado |
| Canos e Fluxos | `#305070` | 131,762 bytes | Chatterbox aprovado |
| Cidade por Dentro | `#305050` | 130,367 bytes | Chatterbox aprovado |
| Cronosfera | `#705030` | 129,642 bytes | Chatterbox aprovado |
| Fábrica em Movimento | `#305070` | 132,322 bytes | Chatterbox aprovado |
| Biomecânica em Foco | `#103050` | 131,089 bytes | Chatterbox aprovado |
| Tropa Pixel | `#d09050` | 102,958 bytes | Chatterbox aprovado |

## Configuração aplicada

- Prompts integrais copiados do pacote editorial aprovado, com igualdade de conteúdo/SHA256 conferida; descrição, público, idioma pt-BR, revisão humana e identificação original-3d por UUID.
- Cada perfil 3D recebe seu próprio tema e descrição no contexto. Prompts, tons e instruções dos antigos temas de cortes não entram no pedido criativo. Os temas compartilhados permanecem intactos para os outros canais. Essa separação também protege os cinco perfis anteriormente integrados.
- Logos originais embutidas no registro local do worker; os hashes dos 19 logos conferem com os PNGs consolidados. As cores dos 14 novos foram extraídas deterministicamente das cores saturadas dos próprios logos, sem alterar nenhuma imagem. Cenários/personagem/câmeras são orientados pelo nicho e pela ficha visual do roteiro, usando o kit existente.
- Voz aprovada compartilhada: Chatterbox, referência engenharia-alex-sintetica-v1, exaggeration 0,95, temperature 0,65, cfg_weight 0,70, seed 42, sem fallback premium, aceleração máxima 1,05. Não foi criada outra voz.
- Categoria de novos vídeos configurada por perfil do worker: Education (27), com Gaming (20) para Tropa Pixel. As categorias/temas globais dos canais de cortes não foram modificados.
- 28 arquivos existentes (14 logos +14 banners) transferidos ao servidor com SHA256 e promoção atômica. Foram registrados como novas versões aprovadas pelo serviço de assets existente. Arquivos e versões anteriores foram preservados. Na cópia local foram registrados 18 assets; os seis kits ausentes nessa cópia continuam sem conteúdo inventado. A produção usa os kits centrais e o registro completo do worker.
- A cópia local recebeu os cinco perfis editoriais que já existiam no servidor, para manter o mesmo comportamento nos dois catálogos. Os cinco prompts centrais anteriores foram preservados.

## Proteção dos outros fluxos

Não foram ativadas geração recorrente ou publicação automática, nem alterados horários, orçamentos ou credenciais. Os 19 continuam pausados no scheduler e com produção automática desabilitada. Gemini/Codex do ciclo continuam desabilitados. Nenhum vídeo foi enviado ou publicado.

Foi adicionada uma exclusão explícita dos canais original-3d no produtor antigo de cortes, para evitar reposição com cortes quando a publicação for futuramente liberada. O dry-run real identificou 30 canais de cortes e zero canais 3D naquele produtor. Não houve reinício dos serviços: o processo já em execução continua protegido pelas pausas existentes; a nova exclusão vale nas novas instâncias/carregamentos. Orquestrador e scheduler permanecem ativos.

As comparações transacionais preservaram tabelas de jobs, publicações, pausas, vínculos e demais dados não selecionados. Configurações completas foram comparadas com os backups permitindo apenas os campos de perfil previstos. A aprovação de assets alterou exclusivamente o cadastro versionado de imagens dos planos selecionados, usando as APIs existentes. Nenhum motor da Máquina, identidade global do Engenharia ou episódio publicado foi sobrescrito.

## Validação real

- **137 testes aprovados em 8,88 segundos**, incluindo produção por canal, herança editorial, metadados, voz, rollback, assets versionados, idempotência e isolamento do produtor de cortes. Ruff aprovado.
- Os 19 perfis centrais e locais passaram pela resolução e montagem de contexto. Máximo: 132.322 bytes, abaixo de 200.000. Imagens são omitidas do texto enviado ao modelo, evitando gastar tokens com base64.
- Repetir a configuração retornou NO_CHANGES no servidor e localmente, sem mudar o worker. Repetir a etapa de assets fez zero transferências e criou zero versões novas.
- Hashes de quatro módulos local/servidor foram conferidos. Os 28 assets centrais aprovados foram conferidos contra seus arquivos reais e o pacote original.

## Prévia técnica

Foi renderizado um quadro Three.js do cartão final do Casa em Corte: logo aprovada e @casaemcorte aparecem corretamente. A cena do telescópio foi reutilizada apenas como bancada de teste; não é um novo episódio de construção. A prévia usa voz de teste, não refaz a síntese Chatterbox. Nenhuma chamada de geração ao Codex/Gemini foi feita.
Arquivo: /home/lpao/Desktop/maquina-preguica-3d/videos/teste-perfil-casa-em-corte-1793937325944285614/testes/previa-85.2s.jpg

Os perfis já estão prontos para novas produções pelo comando existente. Um episódio criativo completo nos canais novos ainda deve ser avaliado antes de liberar a recorrência; essa execução configurou e testou a integração, sem iniciar um vídeo comercial completo. Jobs antigos mantêm seu perfil congelado; usar nova revisão para aplicar a nova configuração a um tema já produzido.

## Arquivos e evidências

- src/autoshorts/production_profile_setup.py: aplicação protegida dos perfis e registro de assets.
- src/autoshorts/creative_channels.py: isolamento editorial e categoria por worker.
- src/autoshorts/orchestrator.py: reserva do fluxo original-3d.
- tools/setup_3d_production_profiles.py: planejamento/aplicação, padrão somente simulação.
- tools/sync_3d_profile_assets.py: sincronização de PNGs existentes, sem geração.
- tests/test_production_profile_setup.py, tests/test_creative_channels.py e tests/test_orchestrator.py: cobertura adicionada.
- records.json e targets.json: fontes e 14 UUIDs selecionados.
- verification.json e central-verification.json: conferência dos perfis e arquivos reais.
- result.json, asset-result.json e repeat/: aplicações, versões e repetição.
- tests-final.log: resultado dos testes.
- preview.json: localização da prévia e declaração de zero chamadas criativas.
- installation.json, asset-code-installation.json, resolver-final-installation.json e routing-verification.json: versões instaladas e backups.
- Backup da configuração/banco central: /srv/autoshorts/config/backups/production-profiles-1793936825308825772
- Backup da configuração/banco/worker local: /home/lpao/Documents/ChatGPT/autoshorts/reports/production-profiles-2026-11-06/local-backup-1793936825308825772

O comando criar não mudou: --canal seleciona o perfil por nome, slug, UUID ou ID YouTube. A preparação de perfis não exige repetir os uploads de branding do Studio.
