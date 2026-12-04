# Mesa concentradora

`MPM03131MesaConcentradoraV1` · Do Fundo da Terra

Mesa gravimétrica inclinada, com alimentação pelo alto, canais no tampo e saídas separadas para material leve e pesado.

## Partes

- `base` — Berço de sustentação e isoladores.
- `estrutura` — Cavaletes e guias inclinadas.
- `mesa` — Tampo oscilante com ressaltos graduais.
- `alimentacao` — Alimentador de polpa e antecâmara.
- `distribuidor` — Tubo perfurado de água de lavagem.
- `acionamento` — Motor, volante excêntrico e ligação até o tampo.
- `coletores` — Calhas do concentrado e do rejeito.
- `indicador` — Leitura qualitativa do transporte lateral.
- `agua` — Pulsos transversais de lavagem.
- `fluxo` — Grãos claros e escuros em trajetórias separadas.

## Movimentos e controles

O excêntrico gira, o cabeçote sacode a mesa e a água desliza transversalmente. Os grãos leves descem com a lavagem, e os mais densos seguem junto aos ressaltos até a saída lateral.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "agitacao_parada"` — O tampo para de oscilar e o material denso perde avanço lateral.

## Usos em vídeo

1. Por onde entra a polpa? Veja o funil alimentando o canto elevado.
2. Por que as trajetórias se separam? Compare o caminho junto aos ressaltos com o fluxo da água.
3. Onde saem os produtos? Acompanhe o material até as duas calhas.

## Cuidados

A velocidade dos grãos e as cores exageram as trajetórias para distinguir o concentrado do rejeito.
