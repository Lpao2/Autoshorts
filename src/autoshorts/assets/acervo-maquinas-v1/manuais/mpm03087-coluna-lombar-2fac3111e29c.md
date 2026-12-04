# M087 · Coluna lombar em corte

Modelo procedural em corte para **Biomecânica em Foco**.

## Partes

- `base` · Suporte verde-petróleo da peça anatômica.
- `sacro` · Base óssea triangular com asas e marcos dos forames.
- `corpos` · Cinco corpos vertebrais em marfim com contorno reniforme.
- `placas` · Placas terminais entre os corpos e os discos.
- `arcos` · Pedículos, lâminas e processos ósseos posteriores.
- `facetas` · Processos articulares com superfícies de cartilagem.
- `discos` · Discos em camadas, com retirada de um setor no nível L4–L5.
- `nucleo` · Núcleo pulposo exposto em tom dessaturado.
- `nervos` · Raízes nervosas que saem entre os níveis lombares.
- `canal` · Saco dural e feixes indicados no canal vertebral.
- `ligamento` · Faixa que acompanha a face anterior dos corpos.
- `carga` · Placa externa que aplica compressão à maquete.
- `indicador` · Mostrador da carga axial relativa.

## Movimentos e controles

`atualizar(t, controles)` recebe o tempo em segundos. A carga axial baixa sobre L1. As cinco vértebras se aproximam, os discos perdem altura e se alargam, e as raízes acompanham a mudança de espaço entre as vértebras. Em `falha: "carga_elevada"`, a compressão é mais marcada no disco seccionado.

`ligado` aciona a demonstração. `comando` varia de 0 a 1 e regula o ritmo ou a intensidade. `duracao` aceita de 90 a 3600 s para o roteiro. O modo disponível é `demo`. A montagem aceita `escala`, `posicao` e `rotacaoY`.

## Usos em vídeo

- O que acontece com um disco sob carga? Observe sua altura e seu diâmetro no corte.
- Onde saem os nervos lombares? Siga as raízes desde a região posterior até o espaço entre vértebras.
- Qual a função do arco posterior? Compare o corpo, os processos e a passagem do canal.

## Cuidados

L1 está no topo e L5 repousa sobre o disco acima do sacro. Os volumes foram simplificados e o curso ampliado para mostrar compressão axial.
