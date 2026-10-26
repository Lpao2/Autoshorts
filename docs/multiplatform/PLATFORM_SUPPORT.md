# Suporte por plataforma — verificado em 2026-10-26

| Plataforma | Implementado | Teste | Dependência / limite |
|---|---|---|---|
| YouTube | Adaptador para publicador, OAuth e scheduler existentes; reconciliação de ID | Regressão com fake; fluxo legado real precede esta tarefa | Nenhum novo upload real nesta implementação |
| Instagram | Instagram Login; verificação/refresh; container REELS, polling, media_publish, ID/permalink | HTTP mock | Conta profissional, app Meta, permissões, versão da API e HTTPS público |
| TikTok | Registro, branding, onboarding, validação, export e confirmação manual | Mock/local | Direct Post indisponível para este utilitário privado; upload inbox/OAuth não ativados |
| Kwai | Gestão e exportação manual | Mock/local | Não confirmada API aplicável ao Kwai BR/internacional |
| Bilibili | Gestão e exportação manual | Mock/local | .com e .tv não são equivalentes; autenticação/publicação API não confirmadas |

`SUPPORTED_WITH_RESTRICTIONS` descreve capacidade oficial condicionada, não
aprovação concedida a este aplicativo. `UNVERIFIED` nunca habilita POST real.
Atualização de avatar/bio nas novas redes é MANUAL_ONLY; não há endpoints privados
nem automação de cadastro/CAPTCHA. Nenhuma promessa de monetização.

## Instagram

Escolhido Instagram API with Instagram Login, com
`instagram_business_basic` e `instagram_business_content_publish`. Não mistura
Facebook Login (`pages_*`, `instagram_basic`, `instagram_content_publish`).
O app precisa do nível de acesso/revisão aplicável à conta; não há Facebook Page
obrigatória neste fluxo. Implementação por URL HTTPS: resumable upload não foi
ativado sem validação completa da versão/fluxo escolhido.

Perfil conservador de compatibilidade: MP4/MOV, H.264/HEVC, AAC 48 kHz <=128 kbps,
23–60 FPS, largura <=1920, 3–900 segundos, até 1 GB e vídeo <=25 Mbps. O mestre
atual pode usar AAC 192 kbps: nesse caso o destino Instagram é BLOQUEADO, sem
alterar o arquivo nem prejudicar YouTube. Adaptação futura é uma ação separada.

As páginas Meta Developers retornaram 429/inacessível; a coleção oficial Meta
no Postman confirmou escopos e ciclo de publicação, mas parte dos exemplos usa
Facebook Login. Não considere a compatibilidade da app validada até o smoke real
com versão explicitamente escolhida (`AUTOSHORTS_META_API_VERSION`).

Fontes: [Instagram Platform](https://developers.facebook.com/docs/instagram-platform/),
[Instagram Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/),
[coleção oficial Meta](https://www.postman.com/meta/instagram/),
[Reels / especificações](https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api?entity=request-23987686-1ff01566-3509-48bd-a0f4-8571a91ccfdf).

## TikTok

Direct Post exige elegibilidade/auditoria e consentimento do criador; as diretrizes
excluem utilitários privados para contas próprias/equipe. Apps não auditadas têm
restrições de privacidade. Não serão contornadas. O modo assistido é a opção deste
projeto. Oficialmente existem `video.publish` e `video.upload`, Query Creator Info
e consulta de status, mas isso não significa que este app tenha acesso.
Branding/marca-d'água precisa de revisão explícita; não é removido silenciosamente.

Fontes: [diretrizes](https://developers.tiktok.com/docs/en/content-sharing-guidelines),
[upload inbox](https://developers.tiktok.com/docs/en/content-posting-api-reference-upload-video),
[status](https://developers.tiktok.com/docs/en/content-posting-api-reference-get-video-status).

## Kwai e Bilibili

[Kuaishou](https://open.kuaishou.com/) e [Bilibili Open](https://open.bilibili.com/)
apresentam portais chineses dinâmicos; não foi possível confirmar documentação
aplicável ao Kwai Brasil ou bilibili.tv. O gerenciador não inventa autenticação,
regras de receita ou suporte de upload. Para bilibili.tv, use o uploader da
conta internacional e registre sua URL; o link padrão .com é identificado como
serviço chinês e não deve ser usado como equivalente.

YouTube permanece na [API oficial](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert).
