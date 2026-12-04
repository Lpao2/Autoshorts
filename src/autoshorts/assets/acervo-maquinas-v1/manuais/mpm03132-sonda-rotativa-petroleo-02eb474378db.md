# Sonda rotativa de petróleo

`MPM03132SondaRotativaPetroleoV1` · Do Fundo da Terra

Torre de perfuração rotativa sobre um corte do subsolo. A face aberta mostra a broca, o revestimento, a descida de lama na coluna e o retorno no espaço anular.

## Partes

- `base` — Berço e plataforma de trabalho.
- `subsolo` — Estratos e frente aberta do corte.
- `torre` — Treliça, polia de topo e bloco de suspensão.
- `mesa_rotativa` — Cabeça rotativa no piso da sonda.
- `coluna` — Tubos e juntas da coluna rotativa.
- `revestimento` — Meia casca do poço e passagem anular.
- `broca` — Cabeça de corte trilobada.
- `bomba` — Unidade superficial de circulação.
- `reservatorio` — Tanque de lama com superfície aparente.
- `retorno` — Linha de volta e peneira de cascalho.
- `indicador` — Leitura qualitativa da circulação.
- `fluxo` — Lama de ida, retorno e cascalho.

## Movimentos e controles

A mesa e a coluna giram, a broca desce em um avanço curto, a bomba pulsa e o cascalho sobe com a lama até a peneira.

Use `ligado` para iniciar ou parar. `comando` (0–1) regula o ritmo da demonstração. `duracao` vai de 90 a 3600 s, com 120 s por padrão. O modo é `demo`.

`falha: "lama_sem_circulacao"` — A circulação desacelera até parar na demonstração, o avanço da broca cessa e o cascalho deixa de subir.

## Usos em vídeo

1. Por que a mesa gira? Observe a ligação entre mesa, coluna e broca.
2. Como a lama circula? Siga a descida no centro e a subida ao redor da coluna.
3. Onde o cascalho se separa? Veja a lama retornando pela calha e passando sobre a peneira.

## Cuidados

As camadas, o poço e os fluxos representam o princípio de circulação. O diâmetro da seção foi ampliado para leitura em vídeo.
