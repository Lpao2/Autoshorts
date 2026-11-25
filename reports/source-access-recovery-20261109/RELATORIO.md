# Duas pendências de acesso a fontes — 09/11/2026

GUI: Mente Cúbica e Jornada Viva. OAuth de publicação estava CONNECTED; erro real
nas decisões78715/78805: coleta anônima recebeu pedido de autenticação do YouTube.
Servidor não tinha browser/cookie_file configurado nem arquivo de sessão de coleta.
Não foram apagadas decisões, publicações, métricas ou credenciais OAuth.

Usuário autorizou usar uma conta existente do AutoShorts. Verificada sessão
persistente google-d com navegador normal (sem flags para ocultar automação):
LOGGED_IN true, nenhum desafio apresentado. Exportados apenas cookies do domínio
YouTube para jar privado0600; valores nunca impressos nos relatórios/logs.
Transferência SSH e instalação atômica em /srv/autoshorts/run/youtube-source.cookies.txt.
Metadados/formatos dos dois vídeos antes bloqueados responderam com autenticação
normal:6VesSgJGsYc(1793s),q-2PrOKHD9o(2238s). Não foram resolvidos/desviados CAPTCHAs,
usados proxies ou técnicas de evasão. Desafio novo permanece bloqueante.

Arquivo runtime.env ganhou somente AUTOSHORTS_YOUTUBE_COOKIE_FILE, com backup
servidor0600. Coletor atual mantido em execução: outra fonte já TRANSCRIBING.
Ele não suporta reload e sua configuração de acesso é capturada na inicialização;
a sessão persistente será lida na próxima inicialização normal desse serviço.
Não foi reiniciado à força nem alterado wrapper administrativo de outro projeto.

Para os dois canais atuais, recuperação isolada reutiliza ingestion e StateStore,
leases normais por canal, apenas fontes já autorizadas, no máximo2tentativas e
sem fallback Gemini. Prepara arquivos locais/validação/checksum e os associa aos
canais para o coletor existente continuar. Não é outro gerador nem publicador.
Unidade transitória do usuário:autoshorts-source-recovery-20261109.service.
Código exato em recover.py, instalado no servidor em run/recover-source-access.py.
O primeiro ensaio de aguardar intervalo foi encerrado ainda sem produção; versão
final recupera apenas ingestão e não tenta reiniciar serviço ativo.

Alertas não foram ocultados por mudança de GUI: desaparecem pelo critério existente
quando fonte associada apresenta progresso real posterior à falha. Consultar
/srv/autoshorts/run/source-access-recovery/results.json e monitor atualizado.
Uma validação de metadados não é prova de download/produção completos; estado final
precisa ser conferido nesses resultados e na GUI. Fonte em preparação ainda pode
mostrar a última falha até o início da próxima etapa.

Motor3D principal: timer ativo e ciclo solicitado via systemctl start --no-block.
O ciclo é oneshot: ao terminar elegíveis do dia ele fica inactive/dead com timer
waiting, o que não significa desativação. Não reiniciadas chamadas Codex incertas
nem alterada a regra de postagem diária. Fonte de cortes usa outro serviço no servidor.

## Resultado final da recuperação de fontes
Concluído: Jornada Viva recebeu ZDriMDwHLPc e Mente Cúbica recebeu D-e86zjTYxg.
Ambos DOWNLOADED, associados por ID real do canal, com checksum de arquivo completo
validado. As tentativas iniciais do helper não foram produção; depois o fluxo foi
reduzido a selecionar candidatos NÃO processados do catálogo já autorizado, com
prioridade/idade/duração da política existente e ingestão padrão. Nenhum vídeo
READY anterior foi reassociado/duplicado, e nenhuma fonte nova foi sugerida por IA.

A consulta final da GUI é preservada em gui-final.json e resultados de ingestão
em results-final.json. A recuperação não gerou novos cortes nem publicou vídeos:
o coletor existente recebe os arquivos locais para continuar a produção normal.
As publicações anteriores e o OAuth foram preservados.

Limitação operacional explícita: o processo principal já em execução mantém sua
YouTubeAccess criada antes da nova configuração. A sessão persistente será carregada
na próxima reinicialização desse serviço; não reiniciei o processo durante sua
transcrição. Estes dois canais estão recuperados por arquivos locais, mas o uso
contínuo da nova sessão para outras coletas requer essa recarga administrativa
segura. O serviço não tem reload e não há autorização sudo sem senha específica
para reiniciá-lo nesta sessão SSH. Não foi usada parada forçada/sinal de falha.
