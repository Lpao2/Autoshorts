# Ordenhadeira mecânica

**M03.095 · Campo em Camadas** · `MPM03095OrdenhadeiraMecanicaV1`

Ordenhadeira portátil em corte, com quatro teteiras, pulsador, bomba de vácuo e tarro coletor.

## Peças e efeitos

- `base` — Chassi baixo com sapatas e rodas de transporte.
- `ubere` — Volume demonstrativo e pontas onde as teteiras se encaixam.
- `teteiras` — Quatro copos e revestimentos flexíveis de ordenha.
- `coletor` — Câmara que reúne as quatro saídas de leite.
- `mangueira_leite` — Linha que sobe do coletor até o tarro.
- `pulsador` — Dispositivo que alterna o vácuo nas câmaras.
- `bomba` — Unidade que fornece a depressão.
- `tarro` — Recipiente do leite com tampa e visor em corte.
- `indicador` — Mostrador do nível de vácuo.
- `fluxo` — Bolinhas claras que percorrem a linha de leite.

## Movimentos e controles

O pistão da bomba mantém a depressão, o pulsador alterna a câmara das teteiras e os revestimentos flexionam. O leite percorre o coletor e a mangueira até elevar o nível no tarro. Em perda de vácuo o pistão pode continuar em movimento, com mostrador baixo e leite parado.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'perda_vacuo'` para o defeito descrito acima.

## Pautas

1. Por que a teteira abre e fecha? Veja o revestimento flexionar com as duas posições do pulsador.
2. Como o leite chega ao tarro? Siga a mangueira clara que sai do coletor.
3. O que muda se perder o vácuo? Compare o manômetro, o revestimento e o leite na mangueira.

## Cuidados de uso

A porção de úbere é estilizada e serve de apoio visual para o conjunto de ordenha. Enquadre pelo lado +Z para mostrar o corte.
