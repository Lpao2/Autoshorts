# Migração da agenda e publicação para o servidor

## Estado desta migração

- Origem preservada: `/home/lpao/Documents/ChatGPT/Autoshorts` e dados do usuário no PC.
- Destino: `servidor:/srv/projects/autoshorts`, usuário `lpao`, hostname `autotech`.
- Chromium/Playwright instalado e testado em headless no servidor.
- Perfil e sessão copiados por SSH; o composer foi validado apenas pela presença dos
  campos de mídia e legenda. Nenhum campo foi preenchido ou post publicado.
- Linger confirmado `yes` no servidor.
- Unidades instaladas com `--preparar`: timer do servidor permanece inativo.
- Timer do PC desativado e **masked**, com backup reversível da unidade.
- Estados de agenda mesclados preservando SUCCESS nos dois lados.

A migração técnica não equivale à validação de uma publicação. O ensaio com geração e o
post real único não foram executados: falta confirmar o teste controlado não explícito e
se o pacote de 04/11 deve ser antecipado. Não ativar a agenda até essa validação.

## Transporte único e caminhos

`autoshorts.execution` decide entre execução local e SSH. No host `autotech`, com a
venv em `/srv/projects/autoshorts`, o padrão é local (`bash -c`); no PC, é SSH para
`servidor`. Geração, legenda e chat usam essa mesma decisão. Downloads usam cópia local
no servidor e SCP no PC. Não é necessário cadastrar um alias SSH do servidor para si.

O arquivo remoto `creative/desktop_commands.py` foi alterado somente nos pontos de
transporte, preservando a versão de geração que já estava viva no servidor. Os quatro
módulos scheduler/orchestrator não foram alterados.

`deploy/install-commands.sh` cria wrappers relocáveis para `postar`, `legenda`, `produzir`,
`publicado`, `abrir-navegador`, `lote`, `dia`, `chat` e `agenda`. Os corpos portáteis dos
comandos ficam em `deploy/commands/`; configurações, sessão, prompts e conversas ficam
fora do repositório. Wrappers do PC continuam como alternativa manual.

Postar/chat e abrir-navegador são headless por padrão no servidor. A agenda sempre passa
`--headless` a postar/chat. Os três acessos ao perfil compartilham o mesmo flock
`~/.config/autoshorts/postar.lock`. Expiração de sessão exige login manual no PC e nova
transferência; não se automatiza nem contorna autenticação.

Screenshots operacionais ficam em `$XDG_STATE_HOME/autoshorts` ou
`~/.local/state/autoshorts`; se não houver escrita, usa diretório temporário privado.
Não se depende de Desktop. Ensaio headless não espera Enter.

## Dados transferidos

Configurações em `~/.config/autoshorts`: perfil-01-morena-olho-azul, sessao-privacy.json,
privacy-seletores.json, personalidade-*.txt, calendario.json, pacotes.json,
festividades.json, orcamento.json e agenda.env. Também são preservados estado da agenda e
qualquer pendência de revisão existente. `oferta.json` não existia na origem e não foi
inventado. O arquivo de pendência tampouco existia nesta transferência.

Pastas: `autoshorts-fila`, `autoshorts-postados`, `autoshorts-chat`, `autoshorts-review` e
`Videos/venice-review`. A cópia não apaga a origem nem arquivos extras do destino.
Sobrescritas no servidor têm backup em `/srv/autoshorts/run/migration-backup-20261103`.
Locks/cache transitórios do Chromium não foram transferidos. Cookies e tokens não foram
exibidos. Configurações/sessão e dados privados têm acesso restrito ao usuário.

## Exclusividade e instalação

A instalação normal é somente no servidor. Se executada no PC, prepara/desativa o timer
de origem e recusa a instalação. Para ativar o destino exige um recibo 0600 do PC,
com no máximo cinco minutos, confirmando timer inativo/desabilitado/masked e serviço
inativo. Isso evita ativação baseada apenas em uma lembrança antiga de que o PC parou.
Não se deve desfazer o mask do PC enquanto o servidor estiver executando a agenda.

Preparar um recibo recente no PC, com o serviço parado:

```bash
cd /home/lpao/Documents/ChatGPT/Autoshorts
PYTHONPATH=src .venv/bin/python -m autoshorts.deployment --prepare-pc
scp ~/.config/autoshorts/agenda-pc-disabled.json \
  servidor:/home/lpao/.config/autoshorts/agenda-pc-disabled.json
```

No servidor:

```bash
cd /srv/projects/autoshorts
./deploy/install.sh --modelo 01-morena-olho-azul --preparar
agenda --modelo 01-morena-olho-azul --sim
# SOMENTE depois da validação de mídia e da confirmação de ativação:
./deploy/install.sh --modelo 01-morena-olho-azul
systemctl --user status agenda.timer
journalctl --user -u agenda.service -n 50
```

Sem Chromium funcional, recibo válido ou linger, o instalador falha sem ativar o timer.
O servidor precisa permanecer ligado; desligar o PC não afeta a operação após a ativação.

## Voltar ao PC como alternativa

Primeiro desativar o timer no servidor e aguardar agenda.service ficar inativo. Sincronizar
fila, histórico, estado SUCCESS e sessão de volta ao PC, sob lock, antes de qualquer
retomada — os dados antigos do PC não representam posts futuros feitos no servidor.
Só então remover o mask do PC e restaurar a unidade de timer guardada em
`~/.config/autoshorts/migration-backup-20261103/agenda.timer`. A unidade de serviço antiga
do PC foi preservada. Wrappers detectam o PC e voltam a usar SSH para gerar no servidor.
Nunca manter os dois timers ativos nem publicar simultaneamente nas duas cópias do perfil.
