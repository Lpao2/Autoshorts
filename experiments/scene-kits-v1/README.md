# Piloto de kits de cenário do AutoShorts

O catálogo contém quinze ambientes e dezesseis montagens de teste. Cada montagem usa
o roteiro, o modelo, o apresentador, as câmeras e a narração gravada do episódio.
O piloto roda no visualizador nativo da Máquina como uma prévia local.

| Kit | Montagens de teste | Camadas |
| --- | --- | --- |
| Campo verde de dia | Colheita 3D e Do Fundo da Terra | Cerca, trilha, árvores, casas, nuvens e pardais em voo. Feno e lavoura ou afloramento em camadas opcionais. |
| Oficina de precisão ao anoitecer | Cronosfera | Luminárias, armários e ferramentas. Pela janela, rua com faixa, calçada, banco, carro e pedestre. |
| Laboratório de materiais de dia | Estrutura Viva | Bancadas, tubulação, chaminé, exaustor e pardal no telhado. Campus com nuvens e circulação na rua e nas calçadas. |
| Oficina automotiva de dia | Motor Aberto | Portão elevado, carro na plataforma, gaveteiros, ferramentas, pneus e rua ao fundo. |
| Base aérea de manutenção pela manhã | Voo Por Dentro | Pátio demarcado, pista, hangar aberto, avião de manutenção, equipamentos de solo e biruta em movimento. |
| Canteiro de obras de dia | Estrutura Viva | Tapume, alvenaria em construção, laje com formas, pilhas de materiais e grua animada. |
| Bairro residencial pela manhã | Eureca Rápida | Praça, fonte, casas com jardins, faixa de pedestres e circulação na rua e nas calçadas. |
| Parque de energia ao fim da tarde | Energia em Giro | Fileiras de painéis, caminho de manutenção, inversores, cerca, nuvens e uma turbina distante. |
| Linha de montagem aberta para a doca | Fábrica Aberta | Esteira em operação, estoque e galpão com abertura para o pátio logístico. |
| Cozinha com área de serviço e quintal | Casa em Corte | Pia e eletrodomésticos junto à passagem para a lavanderia, com árvores e roupas no varal. |
| Estação de tratamento e bombeamento ao ar livre | Canos e Fluxos | Tanques abertos, raspadores em movimento, tubulação, casa de bombas e entorno arborizado. |
| Esquina comercial à noite | Grana Clara | Fachadas com vitrines acesas, calçadas, rua lateral, carro e pedestres. |
| Estufa agrícola aberta pela manhã | Campo em Camadas | Portas abertas, cobertura translúcida, canteiros, ventilação e pássaros sobre o campo. |
| Academia ao ar livre no parque | Biomecânica em Foco | Plataforma de treino, barras, aparelhos, bancos e caminhada no parque. |
| Sala de aula aberta para o pátio | Eureca Rápida | Carteiras, quadro e varanda com vista para a quadra, a rua e as casas vizinhas. |

O mesmo seed conserva as âncoras, o terreno e o entorno nas duas montagens
do campo. A colheita preserva a superfície do talhão dentro de seu perímetro
medido. A geologia usa o chão contínuo do kit e conserva o suporte do corte.
Os interiores usam um material de piso por lado da fachada. O cenário usa o
tempo absoluto para mover as nuvens, o exaustor, os pardais, os carros e os
pedestres. O arquivo vida-fundo.js monta as camadas de circulação e céu.
Os carros e os pedestres vêm dos modelos nativos da Máquina. Bancos e
lixeiras vêm da biblioteca de decoração urbana.

## Material para repetir o teste

Da raiz do AutoShorts, com a Máquina e a biblioteca disponíveis nos caminhos
habituais, execute o render de amostra com os arquivos originais de narração.

    .venv/bin/python experiments/scene-kits-v1/preview.py \
      --output "$HOME/Desktop/assets/AutoShorts-Kits-Cenarios-V2" \
      --mode video --only 01-campo-colheita --only 02-campo-geologia \
      --only 03-oficina-cronosfera --only 04-laboratorio-estrutura-viva

Use o comando abaixo para renderizar o segundo lote.

    .venv/bin/python experiments/scene-kits-v1/preview.py \
      --output "$HOME/Desktop/assets/AutoShorts-Kits-Cenarios-Lote-2" \
      --mode video --only 05-oficina-motor-aberto --only 06-base-aerea-voo \
      --only 07-canteiro-estrutura-viva --only 08-bairro-eureca --only 09-parque-energia

Use o comando abaixo para renderizar o terceiro lote.

    .venv/bin/python experiments/scene-kits-v1/preview.py \
      --output "$HOME/Desktop/assets/AutoShorts-Kits-Cenarios-Lote-3" \
      --mode video --only 10-linha-fabrica --only 11-cozinha-casa-em-corte \
      --only 12-estacao-canos-e-fluxos --only 13-esquina-grana-clara \
      --only 14-estufa-campo-em-camadas --only 15-academia-biomecanica \
      --only 16-sala-aula-eureca

O modo full, com --only 03-oficina-cronosfera, renderiza o episódio inteiro
na oficina. O relatório de cada montagem registra a GPU, as fontes, os
elementos montados e as câmeras amostradas. O catálogo permite mudar a lista
de camadas para testar um mesmo ambiente com outros assuntos compatíveis.

Para integrar após a revisão visual, o compilador pode usar os IDs do
catálogo, carregar as fontes verificadas e registrar a configuração do kit
uma vez por episódio. Os adaptadores dos cenários de demonstração ficam no
host compartilhado. As fábricas de cenário recebem o espaço, as âncoras e
as camadas escolhidas.
