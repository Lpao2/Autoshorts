# M038 · Pasteurizador de placas em corte

Modelo procedural em corte para **Prato Limpo**.

## Partes

- `base` · Chassi sanitário com pés nivelados e travessas.
- `alimentacao` · Conexões da entrada e bomba de alimentação.
- `regenerador` · Primeiro pacote de placas que troca calor entre leite frio de entrada e leite quente de retorno.
- `aquecedor` · Segundo pacote de placas que completa o aquecimento por um circuito auxiliar.
- `retencao` · Tubo longo que mantém o leite aquecido durante o trajeto.
- `desvio` · Válvula que seleciona a saída ou o retorno, conforme a temperatura.
- `retorno` · Linha que leva de volta o leite desviado.
- `saida` · Conexão da linha que segue para a etapa seguinte.
- `termometro` · Mostrador da temperatura à saída da retenção.
- `fluxo` · Bolinhas azuis e quentes em trajetos separados para mostrar a troca de calor.

## Movimentos e controles

`atualizar(t, controles)` recebe tempo em segundos. `ligado` aciona a máquina, `comando` regula o ritmo de 0 a 1, `duracao` aceita de 90 a 3600 s para o roteiro e `modo` é `demo`. O leite frio recebe calor do leite que volta quente. O circuito auxiliar completa o aquecimento antes da retenção. Em `falha: "temperatura_baixa"`, a válvula devolve o leite à entrada. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o leite quente ajuda a aquecer o leite frio? Compare os dois percursos em sentidos opostos.
- Por que existe um tubo tão longo? Siga o leite quente depois de sair das placas.
- O que acontece abaixo da temperatura prevista? Compare a saída normal e a recirculação.

## Cuidados

A escala é ilustrativa. O modelo demonstra o princípio de controle do processo.
