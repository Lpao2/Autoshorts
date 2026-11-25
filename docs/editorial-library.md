# Biblioteca editorial local e pautas 3D

Implementação de 05/11/2026, no repositório existente, branch `codex/resume-audit`.
O prompt recebido termina no item 6 da Etapa 3 (gerar ou receber propostas de temas).
Esse é o escopo implementado: biblioteca, seleção local, solicitação estruturada,
Gemini/importação e histórico. Não inicia a produção de vídeo nem modifica o YouTube.

## Fonte canônica

`branding/maquina-preguica-3d/preparacao-local/perfis-editoriais-propostos.json`.
Os 19 textos de `perfil_editorial.instrucao_roteiro` foram preservados integralmente.
Não há cópia dos prompts dentro de Python, reescrita, interpretação obrigatória de
15 seções, nem seleção automática de um arquivo `.backup-*`.

`ChannelLibrary` oferece `list()`, `get(slug)`, `select(slug)` e `active()`.
Cada registro é imutável; `record` devolve uma cópia independente dos dados.
São validados quantidade, slugs, nomes, IDs e UUIDs únicos, instrução não vazia e
campos essenciais. O CSV adjacente `mapeamento-com-ids.csv`, quando presente, confirma
os IDs/UUIDs/contas OAuth. A biblioteca só oferece os 19 canais; não inclui reservas.

A fonte padrão é resolvida a partir do módulo instalado em modo editável, sem usar
`cwd`. Para outra instalação, configurar `AUTOSHORTS_3D_PROFILES` com caminho absoluto
ou usar `--profiles`. Um wheel sem a pasta de branding externa precisa receber esse
caminho: os prompts não foram duplicados no pacote para contornar essa situação.
A mudança de um arquivo fonte requer reabrir o aplicativo para carregar a nova versão.

## Aplicativo Tkinter existente

O monitor ganhou a aba **Pautas 3D · local**, sem substituir as abas existentes.
Ela permite:

- Selecionar um dos 19 nomes atuais e conferir nome original, ID e conta associada.
- Ler o prompt completo em uma área somente leitura.
- Informar preferências livres e preparar a solicitação sem rede.
- Exportar a solicitação JSON e um modelo para importação.
- Importar propostas identificadas pelo slug e pelo ID YouTube.
- Gerar uma pauta com Gemini mediante clique explícito.
- Consultar somente o histórico do canal selecionado.

A geração roda em thread e a interface é atualizada pela fila no thread Tk.
Se o canal mudar durante uma chamada, o resultado permanece no histórico de origem
e não substitui a tela/prompt do outro canal. Preferências e resultado visível são
limpos na troca. Uma seleção salva inválida exige escolher um canal novamente.
Selecionar um perfil local não habilita o canal no servidor.

Abrir/reabrir o monitor carrega a nova aba:

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.monitor
```

As janelas que já estavam abertas precisam ser reabertas para carregar o código novo.
Não foram encerradas janelas existentes nem reiniciados serviços do servidor.

## CLI

```bash
# Lista os 19 registros sem consultar o servidor.
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main editorial-local listar

# Seleção ativa é somente local; não muda OAuth, branding ou enabled remoto.
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main editorial-local selecionar --canal motor-aberto

# Exportação offline; use um arquivo novo para preservar solicitações anteriores.
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main editorial-local preparar \
  --canal motor-aberto --preferencias "Introdução visual ao virabrequim" \
  --saida /tmp/pauta-motor-aberto-01.json

# Uma chamada Gemini, com histórico e idempotência pelo ID explícito.
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main editorial-local gerar \
  --canal motor-aberto --preferencias "Introdução visual ao virabrequim" \
  --id local-motor-aberto-01

/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main editorial-local historico --canal motor-aberto
```

`--profiles` e `--state-root` são opções anteriores à ação. Exemplo isolado:

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main editorial-local \
  --state-root /tmp/autoshorts-editorial-demo \
  preparar --canal biomecanica-em-foco
```

O modelo padrão segue `AUTOSHORTS_GEMINI_TOPIC_MODEL`, depois
`AUTOSHORTS_GEMINI_MODEL`, depois o padrão já usado pelo planejador.
`gerar --model ...` aceita um modelo com preço cadastrado no módulo de custos.
A geração lê `GEMINI_API_KEY` do ambiente/`.env` existente; não copia nem imprime
segredos. Os comandos offline não precisam de chave nem importam o SDK Gemini.

## Reuso do planejador e segurança de contexto

`topic_planner.plan` recebeu dois argumentos opcionais: `context_factory` e
`system_instruction`. Os chamadores existentes continuam usando o contexto e as
regras anteriores. Permanecem os limites de contexto, orçamento/uso, reserva antes
da chamada, uma tentativa SDK, registro de falha incerta e checagem de duplicatas.

O adaptador local fornece o perfil integral selecionado, sua impressão SHA256,
IDs, preferências, schema e histórico. Apenas histórico antigo é removido se
necessário para caber em 45 KB; o prompt editorial nunca é truncado.
Os 19 contextos reais couberam, com máximo de 31.173 bytes sem histórico.

Os estados locais são `AWAITING_LOCAL_REVIEW`, `REJECTED_DUPLICATE`,
`NO_VIABLE_TOPIC` e `NEEDS_RECONCILIATION`, além do estado transitório do planejador.
A receita `original-3d` identifica uma proposta autoral neste contexto; não registra
uma receita no dispatcher nem ativa o script runner.

Por padrão a base fica em `~/.local/state/autoshorts/editorial3d/topics.db`, usando
a tabela de histórico existente `editorial_topic_plans`. A seleção fica em
`active-channel.json`. `XDG_STATE_HOME` é respeitado. Nenhuma tabela operacional do
servidor é alterada. Uma base alternativa pode ser informada em `--state-root`.
O histórico local considera as publicações, se a base possuir essa tabela, e as
pautas já registradas; não sincroniza automaticamente o histórico central.

Repetir o mesmo `--id` com o mesmo canal/perfil/modelo/preferências reutiliza o
registro. Trocar algum desses dados com o mesmo ID gera erro. Falhas incertas não
são repetidas automaticamente. Nova ação manual com outro ID é uma nova solicitação.

## Receber propostas offline

Usar o `import_template` incluído na solicitação exportada. Formato mínimo:

```json
{
  "channel_slug": "motor-aberto",
  "youtube_id": "UCtHbRd3N4O36l8AbQJ3Yc2g",
  "proposals": [
    {"topic": "Como o virabrequim transforma o movimento do pistão?"}
  ]
}
```

`title`, `angle` e `reason` podem ser informados. O template exportado também inclui
`profile_sha256`; quando presente, divergência impede a importação. O envelope deve
pertencer ao canal selecionado. Um lote inválido é revertido integralmente;
reimportar o mesmo lote não duplica registros. Tópicos parecidos no mesmo canal
ficam marcados como duplicados. Os históricos dos outros canais permanecem separados.

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/python -m autoshorts.main editorial-local importar \
  --canal motor-aberto --arquivo /caminho/propostas-motor-aberto.json
```

## Verificação real

- Biblioteca: 19 registros válidos, IDs comparados ao CSV e à auditoria anterior;
  prompts e fonte preservados byte a byte.
- Funcionamento fora do diretório do repositório e solicitações offline dos 19 canais.
- Tkinter real sob Xvfb: seleção/preparo e troca de canal durante geração em andamento.
- Gemini real: uma chamada para Motor Aberto, retornando **Como o Pistão Faz o
  Virabrequim Girar?**, em revisão local. Modelo `gemini-3.8-flash`, 6.252 tokens de
  entrada, 6.445 totais; custo estimado pelos preços locais: US$ 0,00541275.
- Repetição do ID real com cliente que proíbe rede confirmou reuso sem nova chamada.
- Importação real de uma proposta de biomecânica, repetida sem duplicação e mantendo
  separado o histórico do Motor Aberto. Os dados de teste ficaram em uma base isolada.
- Testes incluem regressões do planejador, ciclos editoriais, monitor, configuração
  de produção e comando criativo anterior.

Evidências em `/home/lpao/Documents/ChatGPT/autoshorts/reports/editorial-local-2026-11-05/`:
`library-validation.json`, `request-motor-aberto.json`, `gemini-result.json`,
`manual-biomecanica.json`, `idempotency.json` e `smoke-state/topics.db`.

Limites: propostas exigem revisão editorial/técnica; não são roteiros nem vídeos
aprovados. Não foi implementada uma fase além do trecho recebido. A conexão dessas
pautas ao criador/scheduler deve preservar uma autorização explícita para produzir
ou publicar; esta entrega não muda os 19 canais pausados ou os 11 reservas.
