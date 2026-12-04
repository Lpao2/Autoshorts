# Teleférico voxel

`MPM03154TelefericoVoxelV1` · Tropa Pixel

Teleférico monocabo de circulação contínua, com duas cabines entre estações de alturas diferentes. O corte para +Z abre a carcaça da estação baixa.

## Partes

- `base` — Estrado verde-petróleo que reúne as duas estações.
- `estacao` — Plataformas de embarque com coberturas traseiras, bordas amarelas e acesso em degraus.
- `motor` — Motor em corte com bobinas de cobre e rotor ligado à polia motriz.
- `polia` — Polia da estação baixa que movimenta o cabo.
- `retorno` — Polia livre da estação alta que devolve o cabo ao outro ramal.
- `torre` — Mastro intermediário com travessa e guias para os dois ramais.
- `cabo` — Laço fechado em degraus, com marcas claras que acompanham o avanço.
- `cabines` — Duas gôndolas suspensas com assento visível pela abertura dianteira.
- `indicador` — Painel de marcha com três luzes de velocidade e sinal de bloqueio.

## Movimentos e controles

O rotor aciona a polia motriz. As marcas do cabo e as gôndolas percorrem o mesmo laço, com uma cabine subindo enquanto a outra desce. A polia alta acompanha a passagem do cabo.

`ligado` inicia ou para a demonstração. `comando` ajusta o ritmo de 0 a 1 e a quantidade de luzes acesas. `duracao` aceita de 90 a 3600 s e tem padrão de 120 s. Em `falha: "acionamento_travado"`, o conjunto para e acende a luz vermelha.

## Usos em vídeo

1. O que puxa a cabine? Enquadre o rotor, suba para a polia motriz e acompanhe as marcas do cabo.
2. Como o cabo volta? Siga a passagem na polia alta e a cabine que começa a descer.
3. Para que serve a torre? Mostre a travessa guiando os dois ramais enquanto as cabines seguem em sentidos opostos.

## Cuidados de uso

Use a câmera de frente para +Z ou de três-quartos para ver bobinas e assentos. O deslocamento segue a grade de 0,1. A demonstração simplifica a entrada na estação e mantém as cabines presas ao cabo nas curvas.
