# M065 · Arco com pedra-chave e cimbre

Modelo procedural em corte para **Estrutura Viva**.

## Partes

- `base` · Estrado verde-petróleo de exposição.
- `sapatas` · Apoio inferior dos pilares.
- `pilares` · Alvenaria em fiadas sob a linha de nascença.
- `impostas` · Pedras de transição entre pilares e arco.
- `aduelas` · Pedras radiais chanfradas ao longo do arco.
- `chave` · Aduela central amarela que fecha a coroa.
- `cimbre` · Armação de madeira temporária dentro do vão.
- `macacos` · Apoios telescópicos que baixam o cimbre.
- `carga` · Bloco central aplicado sobre o arco.
- `indicador` · Mostrador da transferência de carga relativa.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. A pedra-chave assenta, o suporte temporário desce e o bloco de carga encosta. As aduelas mudam de cor da coroa em direção aos apoios. Em `falha: "chave_suspensa"`, a chave permanece suspensa e o cimbre sustenta as aduelas.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que a pedra-chave é colocada por último? Mostre o fechamento na coroa.
- O que sustenta as pedras durante a montagem? Enquadre o cimbre antes que desça.
- Como o peso chega aos pilares? Siga a mudança de cor pelas aduelas até as impostas.

## Cuidados

A cor mostra o caminho da compressão em escala didática. As juntas foram ampliadas para distinguir as pedras.
