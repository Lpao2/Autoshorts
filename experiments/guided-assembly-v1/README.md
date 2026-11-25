# Montagem guiada — laboratório H v20h1

Estado: candidato local para avaliação humana. Produção automática permanece
pausada; nenhum conteúdo foi importado, agendado ou publicado por este laboratório.

## Diagnóstico real da cena 2

O rig fazia `explicar`: o ombro direito chegava a -0,486 rad. Porém a câmera de
entrada deixava o ator fora da tela nas primeiras três amostras do QA nativo.
Na última, só entrava uma faixa da silhueta e o gesto já decaía a 0,160 rad,
abaixo do critério de atuação (>0,3 rad ou deslocamento >0,25m).
A política `actorContinuity:physical` aplicava presença persistente após a cena,
portanto `visible=false` era restaurado. Aumentar intensidade ou esconder sem
entender essa camada não resolvia a composição. Além disso, a referência do alvo
`ingredientes_h` era capturada antes de sua criação.

Correção: criar objetos antes da track; preservar presença física; enquadrar guia
e ingredientes usando envelope espacial FIXO, sem bounds das mãos a cada quadro
(para não introduzir pumping de câmera). Nenhum limiar do QA foi alterado.

## Correções da montagem

- Bandeja e pés formam uma montagem única; nada aparece antecipadamente.
- Instalações ligadas a palavras exatas da frase medida, sem fallback percentual.
- Rosca só gira e fluxo só começa após instalação do motor.
- Matriz permanece instalada; extrudato sai da sua abertura, em vez de um objeto
  parado/flutuando à frente. Cortador separa porções por tempo absoluto.
- Ingredientes misturam visualmente; secagem e tempero possuem ações discretas.
- Amostra é apoiada em pedestal de demonstração antes da bandeja. O pedestal é
  retirado e a amostra vai para a área livre da bandeja, sem sobrepor o secador.
- Tubulações alheias do cenário de leite ficam fora da demonstração.
- Estados são reconstruídos por tempo absoluto, inclusive objetos ocultos.

## Reproduzir

`run.py` é um artefato autocontido com cena/validador/mixer versionados e hashes.
Não procura funções por texto nem aplica substituições frágeis. Recusa arquivos
com edições posteriores ou voz/roteiro diferentes dos aprovados no laboratório.

```bash
python3 run.py --revisar
python3 run.py --renderizar
```

Validação nativa obrigatória, seguida de inspeção de montagem (36 quadros e
301 testes de seek). Sem `--mesmo-assim`. Preload cache-only recusa qualquer
requisição nova de síntese. Voz e texto existentes são preservados; PCM/shim
reaproveitados de G. Timeout de processo e grupo; recibo evita render duplicado.

Os arquivos de apoio neste diretório são laboratório, não extensões do canal.
O motor original e a produção não recebem patches. A captura de G adiciona
apenas evidências novas em testes; cena, voz e MP4 de referência não mudam.

## Próxima extração universal (após aprovação visual humana)

A H confirma a mecânica, não resolve por si só a autoria universal. Extrair um
contrato por componente com: objetivo, necessidade real, nome comum/técnico,
função simples, objeto/encaixe, plano+palavra exata, pose inicial/final, duração,
dependências, estado de operação parcial, câmera que mostra o encaixe e evidência.

Planejar a cadeia antes da fala; cada peça responde à necessidade anterior. A
função precisa aparecer na animação. A autoria retorna o contrato junto do roteiro;
o render resolve tempos somente depois da voz local. Validar persistência,
encaixes, visibilidade, fluxo e resultado. Não chamar um modelo para cada peça.

Não impor montagem artificial a temas não construtivos: circuitos, fluidos,
mecanismos etc. precisam de contratos apropriados. Não inventar obstáculos ou
alegar simulação física/termodinâmica exata. A extrusão aqui é corte didático:
modela sequência e movimentos, sem predizer pressão, expansão, umidade ou sabor.

A G permanece referência positiva de fluidez; a F, de linguagem. H é mais longa
(83,689s contra 63,526s de G), por isso a vantagem didática precisa compensar o
ritmo. Não afirmar maior retenção/viralização sem dados de público.
