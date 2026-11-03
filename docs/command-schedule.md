# Agendamento local de comandos

A aba **Outras publicações** aparece no painel de métricas e na GUI completa.
Ela mantém uma fila independente: não usa Publications, jobs ou serviços do YouTube.
É destinada a conteúdo não explícito revisado pelo operador.

## Uso

1. Abra o app AutoShorts e selecione **Outras publicações**.
2. Informe o slug e um horário de Brasília (`AAAA-MM-DD HH:MM`).
3. Confirme a revisão do conteúdo/plano. **Ensaio** começa marcado.
4. Clique em **Agendar**. Isso apenas grava um slot local, sem gerar mídia.
5. Ative a fila explicitamente quando estiver pronto. Mantenha o app aberto.

O worker verifica slots a cada cinco segundos e chama o executável `postar` da raiz
do repositório, com o slug e, no ensaio, `--ensaio`. Não modifica `ciclo`, `produzir`,
`lote`, planos, fichas ou bibliotecas. O próprio executor decide suas etapas.
Nenhum comando é executado apenas por abrir a aba: a fila nova inicia pausada.
A escolha ativa/pausada é persistida; reabrir o app com a fila ativa retoma os slots.

O banco `~/.config/autoshorts/command-slots.db` (0600) registra horário, modo, estado,
tentativas, código e ação necessária. Não registra prompts, legendas, tokens ou mídia.
Dois slots com o mesmo slug e horário são idempotentes; uma segunda inclusão reutiliza
esse slot. Um lock separado serializa workers entre janelas/processos. O lock do perfil
é consultado antes de executar; o executor continua responsável por adquiri-lo durante
seu próprio uso do browser. O indicador Chromium SingletonLock também bloqueia o início.
Não abra manualmente outro navegador com o mesmo perfil durante uma publicação.

## Falhas

- **0:** ensaio concluído ou publicação concluída, conforme modo.
- **2:** configuração necessária; toda a fila é pausada.
- **3:** perfil ocupado; o mesmo slot é adiado cinco minutos, sem gerar outro slot.
- **4:** login manual necessário; próximos slots do mesmo modelo ficam bloqueados.
- **5 / 6 / 7 / outros:** revisão manual, sem retry automático. O código 6 também é
  conservador porque o executor atual pode retorná-lo depois do clique.
- Worker encerrado com slot RUNNING: revisão manual ao reabrir, sem replay.
- `pendente-revisao.json` presente: bloqueia antes de executar qualquer comando.

Para recuperar login, use `./abrir-navegador` no terminal quando não houver publicação
em andamento. Para resultado incerto, confira o perfil e use o mecanismo de reconciliação
já existente no executor, quando aplicável. Só depois use **Liberar após revisão**.
Esse botão encerra o slot como RESOLVED, sem reexecutá-lo; ele não confirma remotamente
que o conteúdo foi publicado. Não permite liberação enquanto o arquivo pendente existir.

**Pausar** impede novos inícios, mas não mata o comando em andamento. Não há timeout
forçado de geração. Fechar o app durante a execução pode deixar o executor ativo; o slot
será conservadoramente enviado a revisão no próximo início. Para operação contínua,
use um desktop com sessão gráfica; esta fila não é o serviço headless do servidor.

## Limites da integração

Não muda o contrato do executor existente nem verifica a fidelidade de suas confirmações
remotas. Sucesso é o código 0 retornado por ele. Ensaios são apenas registrados como
REHEARSED, nunca como publicação. Nenhuma configuração de cadência é criada automaticamente.
Nenhum slot foi criado/ativado e nenhuma publicação real foi feita na implementação.
