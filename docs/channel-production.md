# Configuração de produção por canal — etapa 1

`PublishingChannel.production_profile` é um contrato versão 1 persistido no JSON existente de automação. Configurações antigas recebem um perfil desativado; os motores e as políticas dos pipelines anteriores não são modificados.

Contém descrição, linha editorial, público, idioma, duração desejada, vídeos por semana, IDs das receitas disponíveis, política de revisão, narrador, motor local, preset, velocidade, referência vocal opcional, parâmetros avançados e fallback. Nome e vínculo YouTube continuam no cadastro existente. Horários, timezone e limite diário continuam em `posting_policy`, sem duplicação. A frequência semanal é intenção editorial, não aciona um novo agendador.

Os limites de gasto são em USD por vídeo (Gemini/roteiro) e por dia, além de limites de tokens de entrada/saída do roteirista. Zero significa nenhum gasto autorizado, nunca ilimitado. Esta etapa apenas valida e persiste os limites: os futuros clientes Gemini/Codex deverão aplicá-los antes de cada chamada. Não existe chamada paga nesta implementação.

## Operação local

Na raiz do projeto, inspecione:

```sh
.venv/bin/python -m autoshorts.channel_production --config config/automation.local.json --channel 80ccd65e-05e3-5b4d-b9af-52978a32d1d8
```

Para aplicar um perfil JSON, adicione `--apply config/production/engenharia-3d.json`. A edição usa o armazenamento atômico existente e altera somente o perfil do canal selecionado. IDs desconhecidos e campos inválidos são rejeitados. Referências vocais são caminhos absolutos no worker; devem ser autorizadas e verificadas ao integrar o consumidor.

O perfil inicial de Engenharia em 3D foi aplicado localmente: pt-BR, 65 segundos, uma produção semanal sugerida, receita engrenagens-14, Chatterbox G, revisão humana, sem fallback pago. Esses valores são editáveis. A configuração não declara que a qualidade vocal está definitivamente resolvida.

## Escopo e próximos consumidores

Configuração disponível por Python e CLI; formulário gráfico e consumo automático pelo planejador são próximos trabalhos. O worker atual mantém sua receita P0.3: ainda não lê esses campos dinamicamente. O planejador deverá validar receitas contra o catálogo do worker, conciliar frequência semanal com posting_policy e verificar orçamento, OAuth e política de revisão antes de habilitar automação.

Não houve deploy ou reinício de serviços no servidor, geração de vídeo, chamada Gemini/Codex, upload nem mudança de autorização de publicação.

Validação: 52 testes aprovados nos módulos de perfil, configuração, arquitetura de canal, despacho e entrega; Ruff aprovado.

## Atualização — orçamento e cadência, 04/11/2026

Por autorização do usuário, Engenharia em 3D usa gemini_per_video=null e daily_total=null: sem teto monetário local no planejador deste canal, inclusive sem bloqueio mensal herdado dos cortes. Zero continua significando bloqueado; null é autorização explícita de ausência desse teto, mantendo métricas, validações, uma tentativa por pedido e idempotência. Os orçamentos dos pipelines operacionais de cortes não foram alterados. Limites do roteirista Codex continuam independentes e não foram liberados nesta mudança.

Cadência preparada: sete vídeos por semana, no máximo um post por dia, janela provisória 19:00 America/Sao_Paulo. Posting e geração permanecem desativados até as melhorias e o próximo teste, conforme pedido.
