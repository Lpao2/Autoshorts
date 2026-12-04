# M031 · Pulverizador de barras em corte

Modelo procedural em corte para **Colheita 3D**.

## Partes

- `base` · Chassi, carreta e a roda de trás.
- `lavoura` · Faixa de terra com plantas debaixo da barra.
- `tanque` · Tanque transparente com aros amarelos e a calda, cujo nível baixa com o uso.
- `agitador` · Eixo com pás que mantém a calda misturada.
- `filtro` · Filtro em linha entre o tanque e a bomba.
- `bomba` · Bomba de três pistões com camisas transparentes.
- `cardan` · Eixo da tomada de força que gira a bomba.
- `regulador` · Válvula reguladora que divide a calda entre a barra e o retorno ao tanque.
- `barra` · Barra com treliça que leva a calda até os bicos.
- `bicos` · Dez bicos de leque; o vermelho é o que entope na falha.
- `calda` · Bolinhas no circuito, na barra e os leques de gotas caindo na lavoura.
- `indicador` · Manômetro da pressão e visor de nível do tanque.

## Movimentos e controles

Use `atualizar(t, controles)`. `ligado` controla o funcionamento, `comando` regula a intensidade de 0 a 1 e `duracao` aceita de 90 a 3600 s. A ação de demonstração é `modo: 'demo'`. A calda sai do tanque, passa pelo filtro, ganha pressão na bomba e vai para a barra; cada bico abre um leque de gotas. Com `falha: 'bico_entupido'` o bico vermelho para, fica uma faixa sem gotas e a pressão sobe. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Como o pulverizador cobre a lavoura por igual? Mostre os leques se encontrando debaixo da barra.
- Para que serve o manômetro? Compare a pressão com um bico entupido.
- Por que a calda volta para o tanque? Siga a linha de retorno e o agitador.

## Cuidados

Não descreva produtos nem doses: o modelo mostra só o funcionamento da máquina.
