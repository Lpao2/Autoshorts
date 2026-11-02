# Venice: cena → imagem → vídeo

Pipeline isolado do YouTube: texto Venice refina a cena, Chroma gera uma imagem,
MiniMax H3 Max anima e os arquivos finais ficam no servidor. Nenhuma alteração no
orquestrador, Publications, scheduler ou uploads. Não usa Playwright nem Gemini.

## Comandos no PC principal

```sh
modelo list
modelo ver 01-ruiva
modelo 01-ruiva
modelo novo 14-nova-modelo
prompt                            # abre o brief remoto no nano
prompt "Nova cena"                # altera só a cena
prompt --colar                    # texto multilinha, finalizar com Ctrl+D
prompt --campo diretrizes "Estilo e qualidade"
prompt --campo movimento "Ação e câmera"
prompt --campo aspecto "9:16"
prompt --campo duration "30s"     # aceita exclusivamente 5s / 10s / 15s / 30s
video --planejar                  # catálogo, autenticação e cotação, sem gerar
video                            # executa sem teto obrigatório por vídeo
video 2.00                       # teto opcional para o plano inteiro, em USD
```

O limite diário da chave Venice permanece independente em US$10 por dia UTC,
renovado às 21h de Brasília. Nada nesta implementação altera esse limite.
Um teto opcional compara texto + imagem + todos os clipes, sem limitar cada clipe
separadamente. Não é um limite global de faturamento. Os preços são consultados
novamente a cada execução. Em 28/10/2026, a cotação de vídeo é US$0,31 por 5s,
US$0,94 por 15s e US$1,88 por dois clipes de 15s; acrescente imagem e texto.

## Duração e montagem

`duration` aceita somente `5s`, `10s`, `15s`, `30s`; inválidos falham antes de chamadas
pagas e antes de criar job. Ausência do campo preserva o padrão legado de 15s.
Uma cotação para 5s/10s/15s; duas cotações de 15s somadas para 30s. Nunca envia 30s ao
provedor. Texto de movimento recebe a duração correta por clipe.

30s: gerar imagem uma vez → A de 15s → extrair frame com
`ffmpeg -sseof -0.1 -i A.mp4 -frames:v 1 -q:v 2 frame.jpg` → B de 15s a partir
desse frame → concatenar com `-f concat -c copy`. Em vídeos de FPS muito baixo,
se não houver frame nos últimos 100ms, extrai o último frame do segundo final.
A continuação inclui instrução de preservar cena, sujeito e movimento. Vídeos com
streams incompatíveis são interrompidos; não faz reencode silencioso.

ffprobe valida: 5s = 4–6s; 10s = 9–11s; 15s = 14–16s; 30s = 29–31s. O resultado final é
`video-original.mp4`; `audio:false` gera também `video.mp4` sem áudio (remove
localmente, sem reduzir custo). Mantém áudio por padrão; o MiniMax não permite
desativar áudio na geração. Continuidade perceptual de imagem e áudio depende do
modelo; concatenação válida e frame de referência não garantem emenda invisível.

## Fichas e identidade

13 fichas iniciais criadas vazias em `/srv/autoshorts/config/models/<slug>.json`.
`modelo <slug>` grava a seleção em `/srv/autoshorts/config/creative-model-state.json`;
terminais do mesmo usuário compartilham esse estado. `ativo:true` habilita a ficha,
não a seleciona. Ficha sem identidade, sem nome ou sem idade adulta bloqueia geração.

Editar uma ficha: `ssh -t servidor 'nano /srv/autoshorts/config/models/01-ruiva.json'`.
Preencha identidade física permanente em inglês e travas; roupas ficam na cena.
Trocar a modelo preserva a cena. Aspecto da ficha é o padrão; `aspecto` da cena pode
substituí-lo por 3:4 ou 9:16. Chroma usa 768×1024 ou 576×1024 respectivamente.

O código monta `identidade original + '. ' + cena refinada + '. ' + qualidade`.
A identidade não é reescrita pelo LLM e é validada antes de imagem/vídeo. O movimento
recebe identidade e travas. `prompts.json` separa identidade, cena, qualidade,
image_prompt e motion_prompt. Fichas e manifest guardam snapshots; editar uma ficha
não modifica jobs antigos. Verificações são estruturais; traços e tatuagens requerem
revisão visual (`REQUIRES_VISUAL_REVIEW`), não há garantia visual apenas por texto.

## Estado, retomada e arquivos

Saída nova: `/srv/autoshorts/data/creative/<slug>/<job-id>/`.
Hash inclui ficha, cena e parâmetros, inclusive duração. Mesmo plano reutiliza;
mudar duração ou identidade cria outro job. Jobs antigos permanecem intactos.
Manifest de job (schema 4, independente do SQLite) registra duration, estado,
queue_id, streams e checksum por clipe A/B. CLI guarda estado antes de enviar uma
fila e imediatamente depois de receber queue_id. Não repete geração paga em loop.

Se B falhar, A concluído é preservado e validado por checksum. Em nova execução:
queue_id conhecido → consultar/baixar o mesmo B; rejeição HTTP inequívoca de admissão
(por exemplo 402) → permite novo envio de B, só quando o usuário executar novamente;
resposta ambígua sem queue_id → NEEDS_HUMAN, nunca reenvia automaticamente.
Casos equivalentes de A seguem a mesma proteção. Não duplica imagem base.

Após validar e persistir o MP4 final, remove clipes A/B, frame, lista de concatenação
e temporários. Durante falha, preserva intermediários necessários para retomada.
Se houver interrupção entre limpeza e fim do job, a montagem final persistida permite
retomar sem regenerar clipes. Locks órfãos exigem inspeção manual do processo.
Não apaga a mídia remota via API.

Ao concluir VIDEO_READY, `video` baixa o arquivo para
`~/Videos/venice-review/<slug>/<job-id>/`, confere SHA-256 e abre o player padrão.
Cópia local já válida é reutilizada. Falha não abre vídeo antigo.

## Configuração, execução direta e credenciais

Brief: `/srv/autoshorts/config/creative.test.json`. Campos privados nunca devem
ser versionados. Exemplo local: `config/creative.example.json`; cópia privada
`config/creative.local.json` é ignorada. prompt altera só o campo pedido, com backup
0600, por stdin SSH; `--colar` evita colocar o texto no histórico do shell.

```sh
cd /srv/projects/autoshorts
.venv/bin/python -m autoshorts.creative \
  --config /srv/autoshorts/config/creative.test.json \
  --output /srv/autoshorts/data/creative --run
```

Opcional: `--confirm-cost 2.00` ou alias `--confirm-plan 2.00`. Sem --run, apenas
planeja/cota. Credencial: VENICE_API_KEY ou AUTOSHORTS_VENICE_KEY_FILE;
padrão `/srv/autoshorts/config/venice-creative.key` (0600). No desktop aceita libsecret
existente. Não colocar credenciais em argumentos, prompts, logs ou manifests.

Modelos atuais: mistral-small-3-2-24b-instruct / chroma /
minimax-h3-max-image-to-video, 768P. Servidor precisa de ffprobe; 30s e remoção
de áudio também precisam de ffmpeg. Nenhum serviço automático novo foi ativado.
Testes usam provedores mockados e mídia sintética; não acessam conteúdo privado.

Documentação oficial:
https://docs.venice.ai/api-reference/endpoint/video/queue
https://docs.venice.ai/api-reference/endpoint/video/retrieve
https://docs.venice.ai/api-reference/endpoint/video/quote
