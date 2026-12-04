# Dreno subterrâneo

**M03.098 · Campo em Camadas** · `MPM03098DrenoSubterraneoV1`

Corte de um talhão com solo estratificado, envoltório de brita, tubo perfurado e saída no valo lateral.

## Peças e efeitos

- `base` — Contorno estrutural e base verde do corte.
- `horizontes` — Camadas de solo e grãos visíveis na seção.
- `cultivo` — Faixa de vegetação e raízes no topo do bloco.
- `envelope` — Brita ao redor do tubo onde a água se reúne.
- `tubo_perfurado` — Tubo em meia casca com perfurações e juntas.
- `valo` — Canal rebaixado que recebe a descarga.
- `saida` — Boca da tubulação e proteção articulada.
- `indicador` — Visor piezométrico com boia e ponteiro de nível.
- `agua` — Lençol, infiltração e descarga em grupos de efeito.

## Movimentos e controles

A chuva infiltra pelas camadas e eleva o lençol. A água chega ao tubo pela brita, segue pela tubulação inclinada e abre a proteção articulada na descarga. A boia do visor acompanha o nível do lençol. Na saída bloqueada o nível permanece alto e a descarga para.

`ligado` ativa a cena. `comando` varia de 0 a 1 e regula o ritmo da demonstração. `duracao` descreve a duração solicitada, entre 90 e 3.600 s, com padrão de 120 s. Use `falha: 'nenhuma'` para a operação normal ou `falha: 'saida_bloqueada'` para o defeito descrito acima.

## Pautas

1. Por onde a água entra no tubo? Siga os pulsos que atravessam o filtro de brita e entram nas perfurações.
2. Por que o tubo tem queda? Mostre a água escoando até a boca no valo.
3. O que indica um bloqueio? Compare o lençol alto no visor com a boca sem água.

## Cuidados de uso

A proteção articulada é uma variante ilustrada de terminal de drenagem. As camadas e a inclinação foram simplificadas. Enquadre pelo lado +Z para mostrar o corte.
