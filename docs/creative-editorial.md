# Fluxo editorial paralelo — legado, fora de produção

O fluxo diário usado em produção é o comando externo `dia`, seguido de `postar`.
O agendador correspondente é `autoshorts.agenda`; consulte [agenda.md](agenda.md).

`creative/editorial.py` e `creative/editorial_job.py` são uma implementação paralela
baseada em tabelas TSV, com fila própria. Não são adapters dos comandos de produção,
não devem ser apresentados como a ligação entre `dia` e `postar` e não têm timer
instalado por essa implementação.

## Por que os módulos ainda não foram removidos

Há dependências no código atual:

- `scheduler_cli.py`: `create_parser()` importa `add_parser` do módulo editorial,
  mesmo quando se executa outro subcomando. O ramo `editorial` importa `dispatch`.
- `orchestrator_cli.py`: mesma dependência em `build_parser()` e `main()`.
- `creative/editorial.py`: seu executor invoca `creative/editorial_job.py` remotamente.
- `tests/test_creative_editorial.py`: cobre esse caminho paralelo.

Portanto, apagar os dois módulos agora quebraria os CLIs existentes. A tarefa de
revisão proíbe alterar esses CLIs: os módulos foram mantidos por compatibilidade,
sem ativação nem mudança de comportamento.

Para removê-los de forma completa numa limpeza futura, primeiro retirar os imports e
subcomandos `editorial` de ambos os CLIs, retirar seus testes específicos e confirmar
que não há uso externo ou manifests pendentes. Depois remover os módulos, esta nota e
avaliar a cópia remota isolada anteriormente disponibilizada. Nada remoto foi removido
ou alterado nesta revisão.

## Dados e backups

Todo `data/` é runtime local ignorado pelo Git, inclusive as tabelas TSV desse fluxo
legado. Elas não são fonte de verdade do fluxo diário de produção. Sua fonte é
`~/.config/autoshorts/calendario.json`, junto de `pacotes.json`.

Todos os nomes contendo `.bak` são backups locais ignorados, independentemente do
sufixo. Backups antes rastreados foram retirados apenas do índice, preservando qualquer
arquivo local ainda existente. Exclusões anteriores não foram restauradas nem ampliadas
para os arquivos reais de produção.
