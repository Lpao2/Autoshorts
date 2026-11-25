# Entrega de produção 3D — contrato v1

O worker produz e valida; o AutoShorts recebe os arquivos e usa `YouTubePublicationService.create_for_review`. Não há scheduler novo, aprovação automática nem upload no importador.

O manifesto `manifest.json` usa `schema_version: 1`, `pipeline: maquina-preguica-3d`, `status: validated`, identificadores de job/canal/YouTube/tema/worker, tentativa e datas UTC com timezone. `output_files` mapeia seis papéis: `video`, `cover`, `metadata`, `timeline`, `quality` e `speech_quality`. `checksums` contém SHA-256 por papel. Os arquivos devem ficar na mesma pasta, com nomes simples, sem caminhos absolutos, subpastas ou symlinks. `metadata` e `quality_result` também são incluídos no manifesto e devem coincidir com os respectivos arquivos.

O esquema está em `production-manifest-v1.schema.json`. A validação sem dependências extras está em `autoshorts.worker_delivery`.

## Estados e responsabilidades

- Worker: produz → valida → entrega `validated`, ou falha e não exporta.
- Importador: verifica hashes e evidências, confirma que o ID do YouTube corresponde ao binding local do canal, copia o pacote para a pasta `worker-deliveries` junto ao banco do coordenador e testa streams/duração com o FFprobe existente.
- AutoShorts: cria `READY_FOR_REVIEW`, usando a política de marca e associação OAuth já existentes. A GUI mostra o item na lista de publicações.
- Aprovação, agendamento e upload seguem os comandos e regras existentes do AutoShorts. Não são chamados pela importação.

Nesta primeira versão os metadados precisam ser privados, sem `publish_at`. O CLI exige um banco já existente e na versão atual; não inicializa/migra um banco novo de forma implícita. O primeiro teste usa o banco local do AutoShorts, sem sincronizar ou alterar o servidor autotech.

## Idempotência e recuperação

O `job_id` é estável, fornecido pelo coordenador. Depois de uma entrega validada ser aceita, seu conteúdo é imutável: reutilizar o mesmo ID com outro manifesto resulta em erro. A cópia é feita numa pasta temporária, validada outra vez e renomeada atomicamente, sob lock no coordenador.

A publicação reutiliza a chave existente do AutoShorts, derivada de canal + checksum do vídeo. Isso também evita duplicação quando o mesmo MP4 chega com outro ID de job. Uma interrupção depois do commit no banco e antes da escrita do `receipt.json` é recuperada repetindo a importação; o registro existente é reutilizado. O recibo informa `publication_id`, estado, diretório recebido e `upload_performed: false`. Se o vídeo já tiver sido publicado anteriormente, seu estado e ID remoto são preservados, sem novo upload.

## Execução local

No worker, após narração, revisão, renderização e verificações:

```bash
python3 exportar_entrega.py /caminho/do/episodio \
  --job-id job-estavel-v1 --channel-id ID-INTERNO-AUTOSHORTS \
  --youtube-channel-id UC-ID --topic-id tema
```

No AutoShorts, apontando para o coordenador correto:

```bash
.venv/bin/python -m autoshorts.worker_delivery /caminho/entrega/manifest.json \
  --config config/automation.local.json --state-db data/autoshorts.db
```

A capa e os relatórios são preservados no pacote recebido e referenciados pelo recibo. Esta versão não adiciona thumbnail ao fluxo de upload do YouTube e não muda a GUI; reutiliza sua fila de revisão existente. Transporte SSH/Tailscale e despacho remoto ficam para a etapa seguinte, com auditoria do autotech.
