# Dobradeira de chapa

`MPM03128DobradeiraChapaV1` · Fábrica Aberta

Dobradeira em corte transversal com os montantes recuados. A chapa apoia sobre a matriz em V e dobra quando o punção desce entre os ombros.

## Partes

- `base` — Berço, guias inferiores e piso de apoio.
- `estrutura` — Pórtico com recorte amarelo no lado aberto.
- `cilindros` — Dois acionamentos hidráulicos e suas hastes.
- `puncao` — Ferramenta superior presa no porta-punção.
- `matriz` — Bloco inferior com garganta em V.
- `chapa` — Duas abas solidárias à linha de dobra.
- `batente` — Carro de referência com fuso e encostos.
- `indicador` — Leitura qualitativa do curso.
- `oleo` — Pulsos hidráulicos nos circuitos.

## Movimentos e controles

O batente faz o avanço inicial, a pressão baixa o punção e as duas abas levantam. O mostrador acompanha o curso e a chapa conserva a dobra na retirada.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "curso_limitado"` — O punção desce um trecho curto e a chapa abre um ângulo menor.

## Usos em vídeo

1. Por que a matriz tem um V? Veja o punção deslocar a linha central entre os dois apoios.
2. Como se repete a posição da dobra? Siga o batente antes da descida do punção.
3. O que acontece na retirada? Observe o punção subir e a chapa conservar parte do ângulo.

## Cuidados

A seção destaca a relação entre chapa, punção e matriz. O retorno da chapa ao estado plano representa a troca da peça.
