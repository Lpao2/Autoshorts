# M028 · Enfardadeira em corte

Modelo procedural em corte para **Colheita 3D**.

## Partes

- `base` · Chassi, leira de feno no chão e a roda de trás (a da frente foi cortada para abrir a vista).
- `cardan` · Eixo da tomada de força do trator, com cruzeta e proteção, que gira o volante.
- `recolhedor` · Tambor com dedos de mola que puxa o feno da leira.
- `alimentador` · Garfos que fazem uma volta e enfiam o feno por baixo da câmara.
- `camara` · Canal de prensagem aberto para a câmera, com aro amarelo no corte e rampa de saída.
- `pistao` · Pistão de face vermelha que prensa uma fatia a cada golpe.
- `volante` · Volante com manivela e biela: uma volta, um golpe.
- `agulhas` · Duas agulhas que sobem por baixo da câmara quando o fardo fecha.
- `atador` · Discos atadores e carretéis de barbante em cima da câmara.
- `fardo` · Fatias de feno prensadas, fardos amarrados com barbante vermelho saindo pela rampa.
- `indicador` · Pressão da prensagem, luz de amarração e contador de fatias do fardo.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. Cada volta do volante dá um golpe do pistão e prensa uma fatia; 12 fatias fecham o fardo, as agulhas sobem e o atador amarra. Com `falha: 'embuchamento'` o recolhedor engasga, o feno para no meio do caminho e a pressão sobe. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como a enfardadeira faz um fardo? Acompanhe uma fatia do recolhedor até o pistão.
- Por que o fardo não desmancha? Mostre as agulhas subindo e o barbante nos fardos prontos.
- O que o volante faz? Enquadre a manivela, a biela e o pistão indo e voltando.

## Cuidados

A câmara tem a lateral da frente cortada; mantenha a câmera na frente ou de três quartos. As fatias são grossas para serem lidas no vídeo.
