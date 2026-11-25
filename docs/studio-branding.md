# Branding completo no Studio

Comando local único, usando Brave/Playwright e os mesmos perfis de `verify-session`:

```bash
cd /home/lpao/Documents/ChatGPT/Autoshorts
./scripts/autoshorts-studio-branding --all --plan
./scripts/autoshorts-studio-branding --all --apply
```

Para retomar somente os pendentes, preservando os recibos COMPLETE cujo estado desejado não mudou:

```bash
./scripts/autoshorts-studio-branding --all --apply --pending
```

Esse modo confia na confirmação histórica; para auditar alterações externas posteriores use `--all --plan` sem `--pending`.

Para um canal autorizado:

```bash
./scripts/autoshorts-studio-branding --one UCtHbRd3N4O36l8AbQJ3Yc2g --plan
./scripts/autoshorts-studio-branding --one UCtHbRd3N4O36l8AbQJ3Yc2g --apply
```

`--plan` lê o Studio e gera a comparação, sem preencher, enviar imagens ou publicar. `--apply` realiza a operação pública solicitada. O wrapper antigo `tools/autoshorts_branding_uma_vez.py` agora aponta para o mesmo módulo e também exige seleção e modo explícitos. Variáveis experimentais TEXT_ONLY/IMAGES_ONLY/UPDATE_HANDLES/NOME_ANTIGO não são utilizadas.

## Dados e sequência

Allowlist fixa dos 18 IDs, conferida com `proximos-18.json`. Cada pasta é vinculada por `canal.json.youtube_id`, nunca por posição de nomes. Nome, descrição, handle e conta são confrontados com os perfis editoriais canônicos. PNGs, dimensões, tamanhos e SHA256 são validados antes de abrir as contas. Nomes preservam a capitalização editorial, incluindo acentos e preposições.

Uma execução abre cada conta necessária uma vez, verifica a sessão e os IDs disponíveis, e mantém o contexto para seus canais. Cada canal recebe uma aba limpa no mesmo contexto autenticado para isolar o estado do Studio. Não importa cookies, não apaga perfis e não usa SSH/SCP. O provisionador existente continua responsável por login/verify-session quando uma sessão expira. Não abrir simultaneamente outra automação com o mesmo perfil.

Por canal: selecionar no switcher pelo ID; conferir ID na URL Studio e na URL somente leitura do próprio formulário; descrição → identificador → nome → banner → logo; conferir os textos; publicar; aguardar 10 segundos; recarregar e verificar persistência. O recorte de imagens pode restaurar o handle salvo; por isso o rascunho textual é reconciliado uma vez após ambos os recortes, antes de publicar. O banner também é conferido antes da publicação e, se a edição tiver sido descartada, é restaurado uma vez. Após publicar, até três recargas conferem textos e imagens, com intervalos de 1/3/6 segundos, para tolerar a prévia antiga do CDN sem repetir uploads.

Descrição: `#description-textbox [contenteditable=true]` dentro da aba de perfil. Nome e handle: inputs nos respectivos componentes. Os seletores CSS Playwright atravessam shadow roots abertos. Imagens: input de arquivo dentro de `ytcp-banner-upload` e `ytcp-profile-image-upload`. Sem posição global de botão ou coordenadas. Confirmação de recorte restrita ao modal. Boas-vindas: somente componentes conhecidos de onboarding e botões reconhecidos.

Handle: usar o planejado no pacote. Se o atual já for o planejado ou uma alternativa `oficial`/`oficialN`, preservá-lo. Em indisponibilidade explícita, tentar `baseoficial1`, `baseoficial2` etc., até 20 alternativas e respeitando 30 caracteres. Outros erros, limite de alteração ou esgotamento restauram o identificador anterior e deixam pendência, sem impedir a tentativa dos demais campos. Não ciclar handles por mensagens genéricas.

## Persistência e retomada

Recibos locais em `~/.local/state/autoshorts/studio-branding-v2/`:

- `CHANNEL_ID.json`: último estado por canal.
- `CHANNEL_ID/TIMESTAMP.json`: histórico, sem apagar tentativas anteriores.
- `last-plan.json` e `last-apply.json`: resumo da execução.

Imagens: SHA256 do arquivo local e impressão digital da origem da prévia persistida, sem guardar a imagem inteira no recibo. O banner atual do Studio é rasterizado em SVG/data URL. Além das origens, compara os pixels da prévia com o PNG local a 256×144, com limites conservadores de erro para a recompressão do CDN (MSE ≤ 0,00025 e MAE ≤ 0,008, valores normalizados). Não compara screenshots. O teste compara o banner de referência com todos os outros 18 banners do pacote e os rejeita; a leitura real do Canos e Fluxos mediu MSE 0,00003768 e MAE 0,003294. Fábrica em Movimento mediu MSE 0,00016895 e MAE 0,006639; os limites consideram essa recompressão observada, sem aceitar os outros brandings testados. Reutiliza apenas evidência confirmada e correspondente. Imagem preexistente sem prova de correspondência é registrada como incerta; na aplicação pode receber o asset desejado. Imagens com publicação anterior incerta são reconciliadas antes de qualquer repetição, preservando o envio se ainda não for possível confirmar. Cache de renderização pode deixar a confirmação pendente, sem afirmar que a operação falhou.

`COMPLETE` exige textos persistidos, ausência de pendência no handle e ambas as imagens confirmadas. `PUBLISH_CLICKED_UNVERIFIED` e `PUBLISH_INTENT` são checkpoints, não sucesso. `PUBLISH_UNCONFIRMED` registra resultado remoto incerto. `PUBLISHED_WITH_PENDING` preserva o que foi confirmado e exige revisar o campo pendente. Erro antes de clicar bloqueia a publicação daquele canal. Outros canais continuam. Exit não zero sinaliza resultados pendentes ou erro: consultar os recibos.

A verificação nunca muda vídeos, agendamentos, políticas do AutoShorts, Grana Clara ou canais reserva. Este comando não aplica configurações editoriais internas nem substitui o importador/API de branding; trata a personalização pública local no Studio.

Navegação explícita aceita o aviso nativo beforeunload para descartar rascunhos já registrados. Falha de um canal fecha sua aba sem executar beforeunload, evitando bloquear os demais. Os relatórios de lote são atualizados após cada canal, e falhas de interface recebem captura de diagnóstico local.

Cada recorte concluído também gera checkpoint DRAFT_PREPARED com a imagem ainda UNCERTAIN. Uma interrupção entre os dois recortes mantém as provas necessárias para reconciliação, sem declarar publicação confirmada.

O adaptador compartilhado reconhece o texto português de Portugal "Adicionar ou gerir os seus canais". Após DOMContentLoaded, espera a montagem assíncrona dos links em leituras de 500 ms (até 10 verificações), antes de reiniciar a navegação. Isso preserva o comportamento de recuperação de timeouts reais e evita cancelar repetidamente uma página já carregada cujo seletor ainda estava montando.
