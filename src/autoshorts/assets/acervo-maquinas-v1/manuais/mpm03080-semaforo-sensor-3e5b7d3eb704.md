# M080 · Semáforo com laço indutivo no asfalto

Trecho de via em miniatura com o detector sob o pavimento e o gabinete do controlador abertos para a frente. Modelo para **Cidade por Dentro**.

## Partes

- `base` · Bloco estratificado de rua e calçada.
- `via` · Marcas da faixa, linha de retenção e janela no asfalto.
- `laco` · Espiras do laço indutivo embutidas no piso.
- `veiculo` · Carro genérico que para sobre o laço e segue com o verde.
- `eletroduto` · Cabo do laço ao controlador, com trecho à vista no piso.
- `controlador` · Placa de comando, bornes e relé móvel no gabinete.
- `poste` · Coluna, abraçadeiras e braços de fixação.
- `semaforo` · Cabeçote com três focos e visores antirreflexo.
- `indicador` · Medidor ilustrativo de detecção no gabinete.
- `fluxo` · Pulsos de sinal entre laço, gabinete e cabeçote.

## Movimentos e controles

O carro para sobre o laço e o detector solicita o verde. O relé muda de posição, o medidor responde e as luzes mudam na ordem do ciclo. Em `falha: 'laco_aberto'`, a demonstração mantém o vermelho e mostra o veículo aguardando. `ligado` habilita a demonstração e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o semáforo percebe um carro? Veja o veículo sobre a espira e a indicação no gabinete.
- Como o pedido chega à luz? Siga o eletroduto até o relé e depois o poste.
- O que acontece no ciclo mostrado quando o laço abre? Compare o medidor, o carro parado e o vermelho.

## Cuidados

A animação mostra uma aproximação isolada e uma resposta de demonstração. O tempo do ciclo e a reação à falha variam entre instalações.
