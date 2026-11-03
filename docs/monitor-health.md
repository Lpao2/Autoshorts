# Saúde do painel de métricas

O painel consulta o servidor em modo somente leitura a cada cinco minutos. A faixa de
alerta combina a saúde OAuth existente com a aba **Saúde do pipeline**.

São sinalizados:

- Binding OAuth revogado/inválido: renovar a autorização do canal correto.
- Publication READY_FOR_REVIEW ou APPROVED_FOR_PUBLISH, sem vídeo remoto e sem nenhum
  job, há pelo menos 30 minutos: revisar e agendar **a Publication existente**. Esse
  estoque pode satisfazer a meta do orquestrador sem ter publicação futura.
- Última tentativa efetiva de produção falhou por login/desafio de acesso à fonte:
  verificar a sessão de coleta ou selecionar fonte pública autorizada. O OAuth de upload
  não autentica o downloader.

O período de 30 minutos evita alertar durante a criação normal do job. Decisões de
BACKOFF/LIMITED/NONE não apagam uma falha anterior sem evidência de recuperação.
Uma produção posterior bem-sucedida, nova Publication/publicação ou fonte atribuída e
validada após o erro remove o alerta antigo. O painel não imprime o traceback bruto,
URLs de autenticação, cookies, tokens ou credenciais.

A verificação **não aprova, agenda nem publica automaticamente** e não é uma validação
remota de todos os tokens a cada atualização. Ações operacionais continuam no fluxo
oficial, com preflight, Channel ID, checksum e proteção contra duplicação.

## Recuperação de 03/11/2026

Publications já existentes revalidadas e agendadas, sem upload direto:

| Canal | Publication | Job | Horário Brasília |
|---|---:|---:|---|
| Ponto Cego | 168 | 331 | 03/11/2026 19:00 |
| Prato Limpo | 243 | 333 | 06/11/2026 05:30 |
| TeseDigital | 179 | 335 | 05/11/2026 19:00 |

A inclusão foi repetida como verificação de idempotência e retornou o mesmo job em cada
caso, com exatamente um job por Publication. Títulos, descrições, canais e privacy foram
preservados. O scheduler existente continua responsável por realizar os uploads.

Para os quatro canais com coleta bloqueada, consultas públicas de metadados passaram
sem login. A recuperação usa somente fontes já aprovadas, limite de duas tentativas de
ingestão por canal e lease do orquestrador; prepara fontes sem gerar outro worker de
renderização e sem contornar verificações. O histórico de decisões de falha é preservado.

Resultado final da preparação:

| Canal | Fonte atribuída | Estado confirmado |
|---|---|---|
| Busca Sagrada | WEMTO-k0iOA | DOWNLOADED |
| Outplay | rDytdbmjKj4 | DOWNLOADED |
| Cena Oculta | ovmyuJhjsRo | DOWNLOADED |
| Tela Crítica | GOIHMruyYLE | DOWNLOADED |

As quatro fontes passaram pela validação de ingestão e estão disponíveis para o worker
existente retomar transcrição/análise/render. Todos os leases temporários foram liberados.
Consulta final: nenhum alerta OAuth/pipeline; ambos os serviços ativos.
Suíte completa: 830 passed in 62.55s. Esses estados não significam que os quatro novos
Shorts já foram renderizados ou publicados: essa continuação pertence ao orquestrador.
