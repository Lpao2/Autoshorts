# Agenda diária — servidor, com alternativa no PC

A execução foi preparada no servidor **autotech**, com perfil de navegador e sessão
copiados para lá. No servidor, geração, legenda e chat executam localmente; no PC,
os wrappers continuam usando SSH para geração/texto. A ativação permanece pendente
dos testes de mídia. Consulte [server-migration.md](server-migration.md).

## Instalação para sobreviver ao logout

No servidor, em `/srv/projects/autoshorts`, execute como `lpao`, **sem sudo**, depois
de preparar o recibo recente do PC descrito em [server-migration.md](server-migration.md):

```bash
./deploy/install.sh --modelo 01-seu-modelo
```

O instalador valida a venv, os JSONs, a disponibilidade de `dia` e `postar` no PATH
(somente localização, sem leitura dos executáveis) e o systemd de usuário. Depois:

1. Copia as unidades para `~/.config/systemd/user`.
2. Configura `agenda.env`, o caminho do repo e o wrapper `~/.local/bin/agenda` (755).
3. Executa `loginctl enable-linger` e confirma `Linger=yes`.
4. Executa `daemon-reload` e `enable --now agenda.timer`, conferindo o resultado.

Se o usuário não puder habilitar linger, o instalador para **sem ativar o timer** e
mostra `sudo loginctl enable-linger SEU_USUARIO`. Execute esse comando e repita o
instalador. Para atualizar uma instalação existente, pare somente o timer e aguarde
uma execução já iniciada terminar; o instalador recusa substituir um serviço em execução.

**Ativar o timer pode gerar/publicar hoje se os horários já venceram.** Confira antes:

```bash
agenda --modelo 01-seu-modelo --sim
```

Linger mantém o gerenciador de usuário ativo após logout e permite iniciá-lo na subida.
**Desligar ou suspender o servidor impede o disparo durante esse período.** O PC pode
ficar desligado depois da ativação no servidor. Linger não liga nem acorda uma máquina. `Persistent=true` recupera o acionamento do timer na próxima subida/retomada
quando aplicável, mas a agenda usa o relógio atual e processa **somente hoje** por padrão.
Não reconstrói automaticamente a produção dos dias em que o PC ficou desligado.

SSH, credenciais e perfil do navegador precisam estar disponíveis sem interação aos
comandos externos. Linger não resolve sessões expiradas, chaves dependentes de uma
sessão interativa ou um perfil aberto por outro processo. Esses erros ficam no estado
para revisão; não se automatiza login.

## Horários e recuperação

Fuso fixo UTC-3 (Brasília), sem horário de verão. O timer verifica a cada cinco minutos.
Fonte de verdade: `~/.config/autoshorts/calendario.json` e `pacotes.json`.

```json
{"dias":{"4":{"pacotes":["P1"],"gerar_as":"07:00","postar_as":"19:00"}}}
```

- `--atras 0` é o padrão no módulo e na unidade: somente o dia corrente.
- Datas futuras e de meses anteriores não são executadas.
- Dias anteriores do mês com pacotes, fora da janela, recebem SKIPPED com `reason`
  legível em cada etapa que ainda não tinha estado. Estados existentes são preservados.
- Catch-up precisa ser explícito: `agenda --modelo 01-seu-modelo --atras 2` inclui hoje
  e os dois dias anteriores do mês. Pode reabrir somente SKIPPED/OUTSIDE_WINDOW dessas
  datas; **SUCCESS nunca repete e FAILED nunca é retentado automaticamente**.
- Uma publicação SUCCESS protege o dia contra nova geração mesmo se faltar o registro
  da geração.

Se o PC subir às 14h e a geração das 07h estiver pendente, a agenda gera nesse tick e
**aguarda o horário de publicação das 19h**. Não publica às 14h. Se subir depois das 19h,
as duas etapas já estão vencidas: geração e publicação podem ocorrer no mesmo tick,
sempre condicionadas a sucesso e fila suficiente.

Dias sem pacotes escrevem `sem postagem` a cada tick. Lock ocupado escreve horário,
modelo e `outro tick está em curso`, retornando 4 sem executar comandos.

## Comandos e relógio de teste

```bash
agenda --modelo 01-seu-modelo
agenda --modelo 01-seu-modelo --status
agenda --modelo 01-seu-modelo --sim --agora 2026-11-04T20:00:00-03:00
```

**`--agora` só é aceito com `--sim`.** Sem `--sim`, a CLI rejeita o pedido antes de
abrir a agenda ou gravar estado. Assim, um relógio adiantado de teste não cria chaves de
produção futuras nem bloqueia depois a execução pelo relógio real. Sem offset, o
relógio simulado é interpretado como Brasília.

Simulação imprime comandos e não chama o executor nem altera o estado. Ao simular uma
geração nova, pode mostrar a publicação prevista sem exigir mídia que não chegou a
gerar; não é comprovação de fila completa.

A etapa gerar usa a `.venv/bin/python` do repo para executar o caminho externo de `dia`
resolvido no PATH, com `--modelo SLUG --data AAAA-MM-DD --estrito`. Publicação chama
`postar SLUG --headless --nao-gerar`. Ambos partem da raiz do repo. O limite de 30 minutos
que já existia no executor foi preservado: timeout retorna 124 e exige revisão manual.

A mídia esperada é a soma dos tamanhos das listas dos pacotes do dia. Antes de publicar,
conta arquivos de mídia diretamente em `~/autoshorts-fila/<modelo>/`, sem textos,
subdiretórios ou links. Essa contagem não comprova a origem de cada arquivo; os comandos
externos continuam responsáveis pela organização e pelo consumo da fila.

## Estado, alertas e operação

Estado: `~/.config/autoshorts/agenda-estado.json`, chaves `modelo|data|gerar` e
`modelo|data|postar`. Escrita atômica, tmp 0600, fsync e replace; lock não bloqueante
em `agenda.lock`.

- SUCCESS: etapa concluída, nunca repetida.
- FAILED: não retenta; outras datas elegíveis continuam sendo verificadas.
- RUNNING após queda: FAILED/rc -1, sem replay.
- Fila curta: FAILED/rc -2, `error_code=QUEUE_SHORT`, sem chamar publicação.
- Executável indisponível: FAILED/rc 127.
- SKIPPED: data excluída pela janela, com motivo e indicação OUTSIDE_WINDOW.
- Retorno do tick: 0 sem falha, 1 com falha, 4 se outro tick segura o lock.

Toda nova marcação FAILED, inclusive fila curta e recuperação de queda, recebe `alerta`
legível e tenta `notify-send` se disponível. `notificacao` registra SENT, FAILED ou
UNAVAILABLE. O estado é salvo **antes** da notificação; falha do desktop não apaga o alerta
nem causa retry do trabalho. O mesmo FAILED não notifica novamente a cada tick.

Notificações são best effort: após logout pode não haver sessão gráfica que as mostre.
O instalador importa variáveis da sessão disponíveis para o user manager, mas isso não
substitui um desktop ativo. Consulte os alertas persistidos com `--status`.

```bash
systemctl --user status agenda.timer
journalctl --user -u agenda.service -n 50
agenda --modelo 01-seu-modelo --status
systemctl --user disable --now agenda.timer
```

Para retry manual, primeiro confira fila e perfil remoto: falha não prova ausência de
publicação. Com timer parado e nenhum comando em andamento, remova somente a chave da
etapa que decidiu repetir. Não apague o estado inteiro. Repetir geração pode gastar créditos.

## Validação desta entrega

Os testes usam HOME temporário e executores simulados, inclusive systemctl/loginctl.
Nesta migração, linger foi habilitado e as unidades foram instaladas no servidor em
modo preparado, sem ativação do timer. Não houve geração nem publicação de validação. Os quatro módulos YouTube protegidos permaneceram intactos.
