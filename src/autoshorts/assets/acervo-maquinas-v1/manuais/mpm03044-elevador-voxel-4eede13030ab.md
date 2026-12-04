# M044 · Elevador voxel com contrapeso

Poço de três níveis com a face frontal aberta, cabine azul e contrapeso de placas de aço. Modelo para **Tropa Pixel**.

## Partes

- `base` · Berço com batentes no fundo do poço.
- `estrutura` · Pórtico com travessas e aro amarelo na abertura frontal.
- `andares` · Três patamares laterais com soleiras.
- `guias` · Perfis verticais para a cabine e o contrapeso.
- `cabine` · Cabine aberta com porta deslizante em grade.
- `contrapeso` · Pilhas de aço suspensas que se deslocam no sentido oposto ao da cabine.
- `cabos` · Cabos ligando a cabine e o contrapeso à polia.
- `polia` · Roda de tração escalonada que movimenta os cabos.
- `motor` · Carcaça aletada do acionamento no topo.
- `indicador` · Três janelas de altura e indicação vermelha de bloqueio.

## Movimentos e controles

A cabine e o contrapeso seguem sentidos opostos. A polia acompanha o percurso e a porta desliza nas paradas. `falha: 'bloqueio'` retém a cabine entre andares, fecha a porta, para a polia e acende a janela vermelha. `ligado` habilita o ciclo e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que há um peso do outro lado? Compare as duas massas em movimento.
- Como a cabine para no andar? Mostre a soleira, a porta e a janela acesa.
- Como se reconhece um bloqueio? Mostre o curso interrompido e o alerta vermelho.

## Cuidados

Enquadre de +Z para preservar a vista da cabine e das guias. As distâncias são ilustrativas.
