# M075 · Serra de fita horizontal em corte

Serra horizontal de duas colunas para perfis metálicos. A fita dentada circula por dois volantes e desce com o cabeçote através do tubo fixado na morsa. Modelo para **Fábrica Aberta**.

## Partes

- `base` · Chassi com leito de apoio e colunas de deslizamento.
- `cabecote` · Carcaça do cabeçote aberta à frente e marcada em amarelo.
- `volante_motriz` · Roda raiada que transmite o giro do motor à fita.
- `volante_livre` · Roda de retorno que apoia o outro lado da fita.
- `fita` · Lâmina em laço com dentes que percorrem retas e arcos.
- `guias` · Dois conjuntos de roletes que estabilizam a lâmina perto do corte.
- `motor` · Motor aletado com eixo giratório.
- `morsa` · Mordentes que fecham sobre o perfil antes da descida.
- `avanco` · Rolos que avançam o tubo na direção da lâmina.
- `material` · Tubo quadrado oco e segmento separado durante o corte.
- `calha` · Calha inclinada que recebe o segmento.
- `indicador` · Mostrador de carga relativa da lâmina.
- `cavacos` · Pequenos fragmentos que saem do contato, fora dos alvos de câmera.

## Movimentos e controles

`ligado` aciona a demonstração e `comando` regula a cadência de 0 a 1. O perfil avança, a morsa fecha e o cabeçote desce enquanto a fita circula. `falha: 'fita_parada'` interrompe a lâmina e o avanço e marca alerta no indicador. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a lâmina fica em movimento contínuo? Siga um dente desde um volante até a reta inferior.
- Por que a serra prende a peça antes do corte? Mostre o avanço, o fechamento da morsa e a descida do cabeçote.
- De onde saem os cavacos? Enquadre os guias, o ponto de contato e a seção cortada caindo na calha.

## Cuidados

Use +Z ou três quartos para ver os dois volantes e a peça. A montagem demonstra o princípio e usa escala de força e geometria de dentes ilustrativas.
