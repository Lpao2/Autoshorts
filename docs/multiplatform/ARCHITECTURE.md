# Arquitetura

Extensão opt-in em `src/autoshorts/multiplatform`, sem novo servidor de negócio,
microserviço, framework de GUI ou motor de renderização.

```text
GoogleIdentity/config existente → grupo administrativo
BrandPlan/PublishingChannel     → marca independente da plataforma
                                      │
READY + metadata existente → ContentAsset (mesmo path/SHA-256, um MP4)
                                      │
                             PublicationManager
                              /       |       \
                 YouTube legado   Instagram   TikTok/Kwai/Bilibili
                 fila existente   container   exportação assistida
```

`schema.py`: preview, backup e migração aditiva no mesmo SQLite.
`repository.py`: grupos, contas, rollout, transações, locks, tentativas e audit.
`models.py`: contratos/tipos de capacidades, resultados e erros.
`media.py`: FFprobe detalhado e validação por destino, sem recodificar.
`publishers.py`: registry e delegação YouTube/assistida.
`instagram.py`: Instagram Login, verificação do perfil, renovação e Reels.
`manager.py`: ownership, checksum, metadata congelada, execução e reconciliação.
`onboarding.py`: wizard, preparação de textos/assets, exports e lote fase 4.
`delivery.py`: origem local opcional, URL assinada e expiração, sem diretório público.
`gui.py`: aba Tkinter, thread de trabalho + queue + after; SQLite aberto no worker.
`cli.py`: mesmas operações e validações da GUI.

O produtor atual chama `observe_ready` apenas se a extensão estiver migrada.
Isso registra o mestre e observa o destino YouTube, sem criar nova publicação
real ou escolher outras redes. O scheduler pode executar jobs Instagram
explicitamente enfileirados somente com `AUTOSHORTS_MP_RUNNER_ENABLED=1`.

Cada execução é serial por conta. Erros de um destino não mudam os outros.
`PROCESSING` é persistido, não é sinônimo de sucesso. Um checkpoint de mutação
precede cada POST remoto; resposta ambígua bloqueia reenvio. A reconciliação
prioriza IDs remotos conhecidos. Recuperar workers exige confirmar que pararam.

Tokens da API e cookies Playwright continuam independentes. Grupo administrativo
não participa da autenticação das novas plataformas nem amplia quotas.
