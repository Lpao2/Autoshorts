# Resultado real — 10/11/2026

Concluído: cinco chamadas reais CPU, cinco WAVs intermediários e quatro WAVs
comparativos em `run-02/`. Estado `generated_pending_listening`; nenhuma voz
foi aprovada, escolhida como vencedora ou classificada como premium.

| Comparativo cego | Duração efetiva |
|---|---:|
| teste1-X.wav | 7,00 s |
| teste1-Y.wav | 7,16 s |
| teste2-X.wav | 4,64 s |
| teste2-Y.wav | 4,76 s |

Pergunta e resposta isoladas: 2,04 s e 5,12 s. Bordas silenciosas de 470 ms e
440 ms: fronteira total 910 ms, sem inserir silêncio adicional ao alvo 710 ms.
O comparativo contínuo contém intervalo interno de 615 ms; sem alinhamento
verbal, sua atribuição à pergunta exige escuta. Contrastes contêm intervalos
internos longos de 360 ms e 440 ms, respectivamente. Todos os intervalos
acústicos de ao menos 50 ms, incluindo bordas, constam de `run-02/resultado.json`.
Esses números não estabelecem foco correto nem preferência humana.

Abrir `run-02/comparar.html`. Identidade das condições fica separada em
`run-02/mapeamento.json`. Textos/hashes em `run-02/integridade.json`.
Não consultar identidade antes de registrar preferência X/Y/empate por teste,
justificativa e eventuais palavras incorretas. Sem ASR nesta rodada.

## Tentativas e testes

- `run-01`: falha real antes de inferência, zero chamadas. O audit hook recusou
  alternativas de temporário fora da rodada; diretório TMPDIR ainda não existia.
  Falha e traceback preservados. Essa primeira versão retornou zero no shell
  apesar de `status=failed`; o harness final retorna 2 em falha. Não houve áudio.
- Criação explícita dos diretórios temporários dentro da próxima rodada resolveu
  o carregamento, sem alterar runtime instalado ou afrouxar o bloqueio.
- `run-02`: cinco chamadas, zero erros de síntese, saída do processo 0. Não
  houve downloads, serviços, render, publicação, instalação ou agentes.
- Sete testes unitários finais passaram. Primeiro teste de recusa da raiz
  esperava o tipo errado de exceção; corrigido para o contrato ValueError.
- `verify.py` conferiu nove WAVs, hashes, PCM mono, durações, cinco chamadas,
  integridade de entrada, links cegos e mapeamento separado. Passou. A primeira
  asserção confundia a menção genérica à palavra “mapeamento” com vazamento de
  identidade; corrigida para verificar links e pares de identidade reais.
- `testes-executados.json` e `verificacao.json` registram os resultados finais.
- Busca de arquivos do repositório com mtime posterior à criação da pasta,
  excluindo esta pasta: nenhuma ocorrência. Isso é uma verificação por mtime,
  não uma prova criptográfica de todo o repositório antes/depois. Alterações
  preexistentes observadas por `git status` foram preservadas.

## Arquivos novos

`benchmark.py`, `test_benchmark.py`, `verify.py`, `README.md`, `EXECUCAO.md`,
`testes-executados.json`, `verificacao.json`, `arquivos-novos.json`;
`run-01/` com falha, integridade, mapeamento, HTML de indisponibilidade e caches
novos isolados; `run-02/` com resultado, integridade, mapeamento, HTML, nove WAVs
e caches/temporários novos em `runtime/`. O inventário JSON lista cada arquivo.
Nada em caches existentes foi substituído. O HTML não carrega bibliotecas,
fontes nem outros recursos externos.

A documentação de método, parâmetros, normalização, textos literais e limites
está em `README.md`. Não extrapolar este pequeno teste para uma recomendação de
voz nem iniciar nova rodada automaticamente.
