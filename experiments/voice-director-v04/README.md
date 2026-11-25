# ETAPA 7 — direção vocal semântica experimental v0.4.0

Protótipo offline, isolado e sem dependências adicionais. Nenhum arquivo de
produção é importado. Não sintetiza, não acessa rede, não inicia serviços e
não altera legendas, roteiros, caches ou parâmetros de modelos.

## Execução local

Da raiz do repositório:

```sh
python3 -B experiments/voice-director-v04/planner.py
PYTHONDONTWRITEBYTECODE=1 python3 -B -m unittest discover -s experiments/voice-director-v04 -p 'test_*.py' -v
```

A demonstração escreve JSON legível em stdout. `demo-plan.json` é uma amostra
já gerada. Uma política local alternativa pode ser lida com `--policy CAMINHO`.
Não há opção de síntese. Os testes usam apenas unittest da biblioteca padrão.

## Implementado

- `plan.schema.json`: contrato JSON Schema 2020-12 fechado, versão 0.4.0.
  Cada bloco contém texto original, SHA-256 UTF-8, função discursiva, ênfase
  exata com offsets Unicode (início inclusivo/fim exclusivo), justificativa,
  transição para a próxima fala, segmentação e revisão humana.
- `planner.py`: construtor determinístico a partir de anotações semânticas
  explícitas e validador executável, sem biblioteca de JSON Schema. O schema
  descreve estrutura; o validador também verifica relações entre campos:
  original externo confiável, hash, offsets, concatenação preservada (um bloco),
  política de pausas, revisão identificada e ausência de transição no fim.
  Consumidores devem chamar `validate(plan, originals)` com os originais
  independentes; um hash fornecido pelo próprio plano não basta.
- `fixtures.json`: os três exemplos solicitados, exatamente como fornecidos
  (linhas de apresentação unidas com espaço). Sem normalização, correção de
  acentos, fonetização, expansão de números ou substituição de termos.
- `pause-policy.json`: faixas candidatas em ms por continuidade,
  pergunta_resposta, descoberta, contraste, conclusao e observacao_visual.
  Faixas distintas são hipóteses configuráveis, nunca silêncios aplicados.
  Não existe regra universal de 320 ms. Não se somam esses números à pausa
  natural do modelo: primeiro seria necessário medir o áudio gerado.
- Segmentação conservadora `preservar_bloco`: mantém todas as orações e a
  pergunta inteira, inclusive pontuação. Não corta em vírgulas nem impõe
  limites automáticos de comprimento. Blocos longos exigem revisão futura.
- Estado humano: pendente, revisar, aprovado ou rejeitado. Qualquer estado
  diferente de pendente exige responsável e notas. Avaliação de áudio fica
  pendente nesta etapa; aprovação editorial não comprova naturalidade vocal.
- `adapter_preview`: relatório de compatibilidade para chatterbox-ptbr-v03,
  não executável, com textos falados e legendas idênticos aos originais.
  Não fornece markup, payload TTS ou instrução direta de ênfase por palavra.
  Ênfase e transições ficam sem aplicação. Outros modelos são recusados.
- `test_planner.py`: oito testes de segmentação, integridade (inclusive
  números, negação e termos), ênfase, seis transições, configuração de pausas,
  revisão, versão e compatibilidade. Não foram executados testes antigos.

## Hipóteses e limites

A escolha de foco e transição é curada nas fixtures, não produzida por um
classificador semântico. O protótipo valida consistência, não a correção
editorial de uma justificativa. Os três exemplos são uma coleção demonstrativa;
não constituem roteiro coerente. A pergunta da enxurrada não é respondida pela
explicação de absorção, e a engrenagem muda de assunto. Essas lacunas estão
registradas nas justificativas; não usar essa sequência como candidato de áudio.
O teste de pergunta_resposta usa uma resposta sintética coerente para verificar
o contrato, sem afirmar a validade factual de um roteiro.

As faixas de pausa, os focos escolhidos e o benefício de preservar o bloco são
hipóteses. Testes textuais não medem ênfase, ritmo, clareza, emoção ou entonação.
Não foi provada a conformidade com uma engine externa de JSON Schema; não foi
instalada nenhuma. A validação operacional é a função Python independente.
A comparação exata impede qualquer diferença de caracteres, mas não garante
que uma síntese futura pronuncie o texto corretamente.

## Próximo experimento de áudio (não executado)

Preparar primeiro pares pergunta–resposta editorialmente coerentes e blocos
causais/contrastivos com foco aprovado por humano. Manter as perguntas inteiras
e as orações relacionadas juntas. Fixar voz, seed e parâmetros globais.
Ouvir a síntese íntegra como referência, medir a pausa natural e só então
avaliar candidatos contextuais de transição, variando uma decisão por vez.
Não repetir o A/B de pausas atuais versus 320 ms em todas as junções.

Avaliação cega por escuta: conclusão natural da pergunta, separação perceptível
da resposta, foco causal/contrastivo correto, integridade dos números/negações,
fluidez e ausência de cortes. Registrar avaliações e durações medidas antes de
escolher qualquer faixa. Se o Chatterbox não realizar o foco desejado, registrar
a limitação; testar controles globais ou outro adaptador exigirá experimento
separado. Nenhuma integração de produção é autorizada por estes resultados.
