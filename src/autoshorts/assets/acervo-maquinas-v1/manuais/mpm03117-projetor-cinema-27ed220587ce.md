# Projetor de cinema

`MPM03117ProjetorCinemaV1` · Lente Aberta

Projetor de película com dois carretéis e caixa óptica em corte. A tira perfurada passa perpendicularmente ao eixo entre a lâmpada e a lente.

## Partes

- `base` — Berço com pés e reforços.
- `carcaca` — Estrutura aberta com bordas amarelas no plano de corte.
- `carreteis` — Bobinas de alimentação e recolhimento.
- `lampada` — Bulbo, refletor e contatos.
- `condensador` — Par óptico que concentra a luz sobre o filme.
- `filme` — Tira perfurada com os fotogramas.
- `grifa` — Dente de avanco ligado à manivela.
- `obturador` — Disco setorial que bloqueia a projeção na troca.
- `lente` — Objetiva com anéis de foco.
- `tela` — Plano de projeção do fotograma.
- `indicador` — Leitura qualitativa da exposição.
- `fluxo` — Pulsos de luz no caminho óptico.

## Movimentos e controles

Os carretéis giram, a grifa avança a tira um quadro por vez e o obturador interrompe o facho durante a troca. A tela e o indicador respondem à luz projetada.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "filme_travado"` — O obturador bloqueia o facho enquanto os carretéis param.

## Usos em vídeo

1. Como a película cruza o facho? Acompanhe a tira do carretel superior até o inferior.
2. Por que a imagem não arrasta? Observe o obturador fechando durante a troca do fotograma.
3. O que a lente faz? Siga a luz do condensador até a tela.

## Cuidados

O ciclo é desacelerado para distinguir avanco e exposição. A tela representa um fotograma geométrico.
