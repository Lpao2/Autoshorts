# M083 · Transformador de poste com distribuição para duas casas

Trecho de distribuição com cruzeta, transformador monofásico em corte e dois ramais residenciais. Modelo para **Cidade por Dentro**.

## Partes

- `base` · Sapatas e terreno em miniatura que sustentam o poste e as casas.
- `poste` · Coluna, cruzeta, suportes e travessas.
- `rede_media` · Condutores superiores, isoladores e descida da fase demonstrada.
- `protecao` · Chave fusível ilustrada com cartucho que bascula na falha.
- `tanque` · Meia carcaça aberta com aletas e bordas amarelas.
- `nucleo` · Janela de aço laminado comum aos dois enrolamentos.
- `primario` · Bobina ligada à entrada de média tensão.
- `secundario` · Bobina de baixa tensão e travessias isoladas.
- `ramais` · Dois pares de condutores que seguem para as fachadas.
- `casas` · Duas casas em miniatura com janelas que respondem à alimentação.
- `indicador` · Mostradores relativos da carga de entrada e do ramal, com seletor de demanda.
- `fluxo` · Pulsos da rede e das ligações, fora dos alvos de câmera.

## Movimentos e controles

O seletor varia a demanda, os dois ponteiros respondem e os pulsos percorrem a entrada e os ramais enquanto as janelas acendem. `carga` ajusta a demanda de 0 a 1. `falha: 'fusivel_aberto'` bascula o cartucho e interrompe a alimentação ilustrada adiante. `ligado` habilita a demonstração e `comando` regula a cadência de 0 a 1. `duracao` aceita de 90 a 3600 s para o roteiro. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- Por que há duas bobinas dentro do tanque? Mostre o núcleo que as une por acoplamento magnético.
- Como a energia chega às casas? Siga a saída nos isoladores laterais e os dois ramais.
- O que muda com a proteção aberta? Compare o pulso no trecho de rede e as janelas apagadas.

## Cuidados

Relações de tensão e demanda são apenas qualitativas. Os pulsos indicam um circuito energizado e o sentido didático da distribuição.
