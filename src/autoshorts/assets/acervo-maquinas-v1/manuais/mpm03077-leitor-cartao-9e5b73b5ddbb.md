# M077 · Leitor de cartão com chip e tarja

Terminal genérico ampliado em corte. A mesma via mostra a tarja passando pela cabeça magnética e o chip parando sob os contatos. Modelo para **Grana Clara**.

## Partes

- `base` · Pés, chassi inclinado e moldura amarela do recorte.
- `terminal` · Tela genérica, teclado e gabinete superior.
- `entrada` · Fenda de entrada e guias de alinhamento.
- `cartao` · Cartão cenográfico com chip na frente e tarja no verso.
- `roletes` · Pares de rolos que puxam e devolvem o cartão.
- `cabeca_magnetica` · Cabeça com face polida ao lado da tarja no verso.
- `contatos` · Pente que encosta nas ilhas metálicas do chip durante a parada.
- `placa` · Circuito estilizado, conectores e trilhas à vista.
- `indicador` · Sinalização das duas etapas e do erro de contato.
- `fluxo` · Pulsos elétricos ilustrados ao lado do cabo de sinais.

## Movimentos e controles

Na entrada, o cartão se alinha e é puxado pelos roletes. A tarja passa pela cabeça magnética, o cartão para e o pente fecha sobre o chip. `falha: 'contato_interrompido'` mantém o pente afastado e acende o alerta. `ligado` habilita a demonstração e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que a tarja precisa se mover? Acompanhe a passagem pela cabeça magnética.
- Por que o cartão para antes da leitura do chip? Mostre as ilhas e a descida do pente.
- Como o terminal devolve o cartão? Siga os roletes girando em sentido inverso.

## Cuidados

A vista +Z mostra o chip e a abertura do módulo. O cartão vira ao sair para mostrar o verso. O caminho reúne dois modos de leitura num único demonstrador.
