# Etapa 4 — roteiro até produção e revisão

## Estrutura instalada

`script_delivery.py` transforma um roteiro READY_FOR_PRODUCTION em job imutável. O ID deriva de canal+script_id; mudar o conteúdo não cria silenciosamente outro ID. A fila central rejeita especificações divergentes para o mesmo ID.

O contrato de produção v1 aceita agora `parameters.script`, opcional para manter os jobs anteriores compatíveis. O pacote só contém texto/metadados/configuração de voz e IDs de cenas registrados. Canal, destino YouTube, receita, versão, ordem das 14 cenas, preservação do texto falado e tamanho são validados. Nada de JavaScript ou comandos vindos do roteiro.

`script_handoff.py` adapta a receita existente: substitui somente dados JSON de texto e gatilho nas chamadas do template Three.js; mantém geometria, câmera, etiquetas e animações já registradas. Atualiza roteiro, capa e metadados. Preserva legendas originais, com adaptação fonética controlada para a narração. O marcador worker_adapter_ready=false em pacotes antigos é informativo; o suporte efetivo agora é validado no worker.

O worker prepara a pasta em um diretório temporário e só promove uma cópia completa. Falha de adaptação não deixa um episódio parcialmente preparado que possa ser retomado com texto antigo. Pacotes novos não herdam a narração do piloto. Faz verificação sintática de cena, inicia TTS local, gera falas, mede/alinha áudio, executa QA, renderiza, valida e empacota. Aceleração automática limitada a 1,05; duração real segue o áudio, sem cortar fala para impor duração alvo.

Amostra “G” do perfil local foi vinculada explicitamente ao narrador cadastrado `engenharia-tecnica-pronuncia`, com voz base default. Não é uma referência vocal chamada G. Mapeamento fica em narrator_aliases da configuração do worker. Referências adicionais exigem autorização explícita em reference_aliases; fallback automático continua limitado ao Kokoro, somente quando configurado.

O manifesto de produção inclui script_id e SHA256 do pacote de entrada, além do plan_id como topic_id. O dispatcher confere esse vínculo antes de importar o vídeo na revisão.

## Entrega automática local → servidor

Configuração privada `/home/lpao/.config/autoshorts/coordinator.json`, com host SSH e comando central registrados; nenhuma porta nova.

Novos comandos em `python -m autoshorts.script_delivery`:

- `build --script-id ID --output ARQUIVO`: prepara o job, sem produzir.
- `enqueue --script-id ID`: enfileira quando roteiro e dispatcher usam a mesma base.
- `send --script-id ID --coordinator CONFIG`: entrega diretamente por stdin via SSH ao servidor.
- `reconcile --script-id ID --coordinator CONFIG`: atualiza o estado/publicação local a partir do central.
- `send-ready --coordinator CONFIG`: procura até dois roteiros prontos e entrega/acompanha; ignora entregas terminais.

Argumentos comuns: `--state-db CAMINHO` e, opcionalmente, `--worker principal`. A tabela local editorial_script_deliveries guarda estado e publicação recebidos. Reenvio após desconexão usa o mesmo job; nenhuma nova renderização por mera repetição do comando.

Serviços de usuário no principal:

- `autoshorts-script-delivery.service`: oneshot, limite de 55s, sem chamada a modelos ou upload.
- `autoshorts-script-delivery.timer`: habilitado, verifica aproximadamente a cada minuto; não se sobrepõe à própria execução.

O timer não seleciona temas nem gera roteiros. Encaminha apenas os que já estiverem em READY_FOR_PRODUCTION. Roteiros em PREPARED/RUNNING/NEEDS_RECONCILIATION ficam de fora. Política de orçamento zero do roteirista não foi alterada.

## Testes e operação

109 testes aprovados, incluindo contrato, campos maliciosos, destino, ordem de cenas, referência não autorizada, exportação, idempotência, envio SSH simulado, recibos, varredura automática, retomada e preparação atômica. Ruff aprovado.

Produção real iniciada pelo servidor para o roteiro p05-engrenagens-001, tema p04-gemini-real-001, job mp3d-script-a3b67d07d364ca047aedf220. Reenvio pelo novo comando send reconheceu o job RUNNING, sem segunda execução. Resultados finais em `/home/lpao/Documents/ChatGPT/autoshorts/p06/RELATORIO.md` e evidências em p06/evidence.

Código do adaptador e dispatcher instalado no servidor com backup em `/srv/autoshorts/data/backups/p06-script-adapter/`. Somente o dispatcher 3D foi reiniciado, antes da produção, com a fila ociosa. A posterior atualização do comando de entrada por stdin foi instalada sem reiniciar a produção ativa. Serviços de cortes preservados.

## Limites da estrutura base

A receita ainda é o par de engrenagens com a sequência fixa de 14 cenas; não cria geometrias novas. O roteiro usado neste teste veio da composição/importação no chat anterior; a chamada automática real ao roteirista ainda precisa da política de consumo. Planejador editorial não é um daemon central nesta etapa. OAuth central segue desconectado e não há autorização de publicação automática.

Legendas fazem parte da renderização sincronizada com a narração real; o AutoShorts recebe o MP4 já legendado. Não é necessário adicionar outra transcrição/queima de legendas após importar. Novos formatos podem usar outro adaptador no futuro, preservando este contrato.

## Resultado final

Publicação central #353 em READY_FOR_REVIEW, privada, sem upload. Vídeo 76,937s; narração fria 8min24s, render 3min51s, total com correção/retomada 18min03s. Primeira QA parou por doze/12 e vinte e quatro/24; normalização numérica corrigida, 14 áudios reutilizados na retomada. Uma renderização. Relatório final em p06/RELATORIO.md no workspace de integração.
