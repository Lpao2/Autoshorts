# Sprinkler de incêndio

**M03.101 · Canos e Fluxos** · `MPM03101SprinklerIncendioV1`

Sprinkler pendente em corte, ligado a uma linha pressurizada com registro e manômetro.

## Peças e efeitos

- `base` — Pés e coluna que apoiam a linha demonstrativa.
- `alimentacao` — Curva, tubo pressurizado e conexão do sprinkler.
- `registro` — Corpo e volante da válvula a montante.
- `bocal` — Corpo seccionado e orifício central da descarga.
- `armacao` — Duas hastes que sustentam o defletor.
- `ampola` — Elemento térmico em vidro com líquido visível.
- `obturador` — Disco e assento que vedam a saída até o disparo.
- `defletor` — Disco dentado que desvia o jato radialmente.
- `indicador` — Manômetro na linha de alimentação.
- `agua` — Pulsos do trecho pressurizado antes do bocal.
- `jato` — Fluxo axial e leque radial sob o defletor.
- `fluxo` — Fragmentos da ampola durante a abertura.

## Movimentos e controles

No início, a ampola sustenta a vedação. O líquido fica mais quente, a ampola rompe e a vedação cai. A água bate no defletor fixo e se espalha em leque. Em pressão baixa, a ampola ainda rompe, com alcance menor do jato e leitura inferior no manômetro.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'pressao_baixa'` para o defeito descrito acima.

## Pautas

1. O que segura a água antes do disparo? Mostre a ampola sustentando o obturador.
2. Como o sprinkler espalha a água? Siga o jato vertical atingindo as aletas do defletor.
3. O que muda quando a pressão é menor? Compare o alcance visual do leque e a leitura do manômetro.

## Cuidados de uso

O calor, a pressão e o alcance são qualitativos. Ao voltar ao início da demonstração, a ampola e o obturador são rearmados para repetir a sequência. Enquadre pelo lado +Z para mostrar o corte.
