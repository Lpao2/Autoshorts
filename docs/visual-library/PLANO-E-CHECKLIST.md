# Plano de biblioteca visual — 06/11/2026

Auditoria somente leitura do catálogo central: 20 canais 3D confirmados, 19 com
produção automática habilitada; Engenharia em 3D está habilitado como canal, mas
production.enabled=false e revisão humana no perfil consultado. O 21º solicitado
não foi identificado. Não contar canais de cortes nem inventar nome/ID.

Meta: cinco associações canal/pacote por canal confirmado, 100 nesta tabela.
O 21º adicionará cinco posições após identificação. Compartilhar código base sem
reduzir as cinco opções temáticas úteis de cada canal. Não confundir associação
editorial com pacote único implementado: há dois implementados atualmente.

Legenda: ✅ aprovado; ◐ implementado, aguardando avaliação; demais = proposto.
Status por item e IDs reais em checklist-pacotes.json; catálogo em catalogo-auditado.json.
Não foram alteradas configurações operacionais.

| Canal | Pacote 1 | Pacote 2 | Pacote 3 | Pacote 4 | Pacote 5 |
|---|---|---|---|---|---|
| Engenharia em 3D | Oficina técnica ✅ | Laboratório de eletrônica ◐ | Bancada de fluidos | Mesa de estruturas | Bancada de instrumentação |
| Canos e Fluxos | Circuito hidráulico transparente | Sala de bombas | Bancada de válvulas | Central pneumática | Hidráulica de potência |
| Colheita 3D | Talhão mecanizado | Colheitadeira em corte | Plantio de precisão | Silo e secagem | Estufa agrícola |
| Casa em Corte | Casa modular seccionada | Cozinha e área de serviço | Banheiro hidráulico | Conforto térmico | Instalações residenciais |
| Grana Clara | Caixa eletrônico em corte | Contagem e triagem | Cofres e fechaduras | Terminal de pagamento | Produção de cédulas e moedas |
| Energia em Giro | Hidrelétrica seccionada | Parque eólico | Gerador eletromagnético | Usina térmica | Sistema fotovoltaico |
| Biomecânica em Foco | Articulações em corte | Músculos e tendões | Laboratório de marcha | Movimento esportivo | Próteses e órteses |
| Do Fundo da Terra | Terreno geológico em corte | Mina subterrânea | Mineração a céu aberto | Perfuração e sondagem | Beneficiamento mineral |
| Lente Aberta | Bancada óptica ◐ | Observatório | Câmera em corte | Microscopia | Prismas e fibras |
| Motor Aberto | Motor de combustão em corte | Transmissão e diferencial | Motor elétrico seccionado | Turbo e admissão | Lubrificação e arrefecimento |
| Fábrica em Movimento | Linha de montagem | Célula robótica | Triagem automatizada | Logística intrafabril | Controle de processo |
| Voo por Dentro | Hangar e avião seccionado | Aerodinâmica de asas | Helicóptero | Propulsão aeronáutica | Drones e controle |
| Estrutura Viva | Laboratório de cargas | Pontes e cabos | Fundações em corte | Estrutura de edifício | Canteiro e içamento |
| Prato Limpo | Processamento de leite | Moagem e panificação | Envase e embalagem | Refrigeração industrial | Separação e processamento |
| Fábrica Aberta | Máquinas-ferramenta | Prensas e conformação | Injeção e extrusão | Redutores industriais | União e corte |
| Cronosfera | Relojoaria histórica | Máquina a vapor | Oficina de impressão | Moinhos históricos | Instrumentos antigos |
| Eureca Rápida | Objetos de escrita | Travas do cotidiano | Bombeamento doméstico | Cozinha mecânica | Pequenos mecanismos |
| Campo em Camadas | Solo agrícola em corte | Irrigação | Drenagem rural | Água na propriedade | Terreno e conservação |
| Tropa Pixel | Oficina voxel | Construção vertical voxel | Fazenda automatizada voxel | Fábrica voxel | Infraestrutura voxel |
| Cidade por Dentro | Rua em corte | Saneamento urbano | Metrô e ferrovia | Túneis e escavação | Drenagem e mobilidade |

## 21º canal

PENDENTE DE IDENTIFICAÇÃO. Pacotes P1–P5 não definidos até confirmar nome, ID e nicho.

## Aplicações por pacote

### Engenharia em 3D

- [x] **C01-P1 — Oficina técnica**: polias, engrenagens e rolamentos. Status: APPROVED.
- [ ] **C01-P2 — Laboratório de eletrônica**: resistor e LED; fontes e sinais. Status: READY_FOR_VISUAL_REVIEW.
- [ ] **C01-P3 — Bancada de fluidos**: bombas, válvulas e pressão. Status: PROPOSED.
- [ ] **C01-P4 — Mesa de estruturas**: treliças, alavancas e distribuição de forças. Status: PROPOSED.
- [ ] **C01-P5 — Bancada de instrumentação**: sensores, medição e controle. Status: PROPOSED.

### Canos e Fluxos

- [ ] **C02-P1 — Circuito hidráulico transparente**: vazão, perdas de carga e ramificações. Status: PROPOSED.
- [ ] **C02-P2 — Sala de bombas**: bomba centrífuga, sucção e recalque. Status: PROPOSED.
- [ ] **C02-P3 — Bancada de válvulas**: retenção, esfera e alívio em corte. Status: PROPOSED.
- [ ] **C02-P4 — Central pneumática**: compressor, reservatório e cilindro. Status: PROPOSED.
- [ ] **C02-P5 — Hidráulica de potência**: bomba, distribuidor e atuador. Status: PROPOSED.

### Colheita 3D

- [ ] **C03-P1 — Talhão mecanizado**: tratores, implementos e tração. Status: PROPOSED.
- [ ] **C03-P2 — Colheitadeira em corte**: corte, trilha e separação de grãos. Status: PROPOSED.
- [ ] **C03-P3 — Plantio de precisão**: dosador, semente e sulcador. Status: PROPOSED.
- [ ] **C03-P4 — Silo e secagem**: aeração, elevador e transporte de grãos. Status: PROPOSED.
- [ ] **C03-P5 — Estufa agrícola**: ventilação, estrutura e controle ambiental. Status: PROPOSED.

### Casa em Corte

- [ ] **C04-P1 — Casa modular seccionada**: paredes, lajes e camadas construtivas. Status: PROPOSED.
- [ ] **C04-P2 — Cozinha e área de serviço**: geladeira, máquina de lavar e exaustão. Status: PROPOSED.
- [ ] **C04-P3 — Banheiro hidráulico**: sifão, caixa de descarga e ralos. Status: PROPOSED.
- [ ] **C04-P4 — Conforto térmico**: isolamento, janela e ar-condicionado. Status: PROPOSED.
- [ ] **C04-P5 — Instalações residenciais**: percursos conceituais de água e eletricidade. Status: PROPOSED.

### Grana Clara

- [ ] **C05-P1 — Caixa eletrônico em corte**: transporte de cédulas e sensores. Status: PROPOSED.
- [ ] **C05-P2 — Contagem e triagem**: roletes, separação e detecção de espessura. Status: PROPOSED.
- [ ] **C05-P3 — Cofres e fechaduras**: travas e mecanismos genéricos em corte. Status: PROPOSED.
- [ ] **C05-P4 — Terminal de pagamento**: teclas, chip e comunicação conceitual. Status: PROPOSED.
- [ ] **C05-P5 — Produção de cédulas e moedas**: impressão, cunhagem e inspeção genéricas. Status: PROPOSED.

### Energia em Giro

- [ ] **C06-P1 — Hidrelétrica seccionada**: conduto, turbina e gerador. Status: PROPOSED.
- [ ] **C06-P2 — Parque eólico**: pás, nacele e transmissão. Status: PROPOSED.
- [ ] **C06-P3 — Gerador eletromagnético**: rotor, estator e indução. Status: PROPOSED.
- [ ] **C06-P4 — Usina térmica**: caldeira, turbina e condensador. Status: PROPOSED.
- [ ] **C06-P5 — Sistema fotovoltaico**: células, inversor e armazenamento. Status: PROPOSED.

### Biomecânica em Foco

- [ ] **C07-P1 — Articulações em corte**: joelho, ombro e amplitude. Status: PROPOSED.
- [ ] **C07-P2 — Músculos e tendões**: tração, inserções e alavancas. Status: PROPOSED.
- [ ] **C07-P3 — Laboratório de marcha**: pé, tornozelo e distribuição de carga. Status: PROPOSED.
- [ ] **C07-P4 — Movimento esportivo**: salto, pedalada e cadeia cinética. Status: PROPOSED.
- [ ] **C07-P5 — Próteses e órteses**: dobradiças, apoio e amortecimento conceituais. Status: PROPOSED.

### Do Fundo da Terra

- [ ] **C08-P1 — Terreno geológico em corte**: estratos, falhas e minerais. Status: PROPOSED.
- [ ] **C08-P2 — Mina subterrânea**: galerias, escoramento e ventilação conceituais. Status: PROPOSED.
- [ ] **C08-P3 — Mineração a céu aberto**: bancadas, carregamento e transporte. Status: PROPOSED.
- [ ] **C08-P4 — Perfuração e sondagem**: broca, haste e testemunho. Status: PROPOSED.
- [ ] **C08-P5 — Beneficiamento mineral**: britador, peneira e separação. Status: PROPOSED.

### Lente Aberta

- [ ] **C09-P1 — Bancada óptica**: lentes, foco e formação de imagem. Status: READY_FOR_VISUAL_REVIEW (ajustes de câmera pendentes).
- [ ] **C09-P2 — Observatório**: telescópio, montagem e orientação. Status: PROPOSED.
- [ ] **C09-P3 — Câmera em corte**: lente, diafragma e sensor. Status: PROPOSED.
- [ ] **C09-P4 — Microscopia**: objetiva, ocular e iluminação. Status: PROPOSED.
- [ ] **C09-P5 — Prismas e fibras**: refração, dispersão e reflexão interna. Status: PROPOSED.

### Motor Aberto

- [ ] **C10-P1 — Motor de combustão em corte**: pistão, válvulas e virabrequim. Status: PROPOSED.
- [ ] **C10-P2 — Transmissão e diferencial**: marchas, embreagem e curvas. Status: PROPOSED.
- [ ] **C10-P3 — Motor elétrico seccionado**: rotor, estator e campo. Status: PROPOSED.
- [ ] **C10-P4 — Turbo e admissão**: compressor, turbina e intercooler. Status: PROPOSED.
- [ ] **C10-P5 — Lubrificação e arrefecimento**: bomba de óleo, galerias e radiador. Status: PROPOSED.

### Fábrica em Movimento

- [ ] **C11-P1 — Linha de montagem**: estações, esteiras e sequência. Status: PROPOSED.
- [ ] **C11-P2 — Célula robótica**: garra, alcance e montagem. Status: PROPOSED.
- [ ] **C11-P3 — Triagem automatizada**: sensor, desvio e separação. Status: PROPOSED.
- [ ] **C11-P4 — Logística intrafabril**: transportador, pallet e armazém. Status: PROPOSED.
- [ ] **C11-P5 — Controle de processo**: sensores, atuadores e sincronização. Status: PROPOSED.

### Voo por Dentro

- [ ] **C12-P1 — Hangar e avião seccionado**: estrutura, comandos e sistemas. Status: PROPOSED.
- [ ] **C12-P2 — Aerodinâmica de asas**: perfil, sustentação e estol conceituais. Status: PROPOSED.
- [ ] **C12-P3 — Helicóptero**: rotor, prato oscilante e controle. Status: PROPOSED.
- [ ] **C12-P4 — Propulsão aeronáutica**: hélice, compressor e turbina. Status: PROPOSED.
- [ ] **C12-P5 — Drones e controle**: rotores, atitude e estabilização. Status: PROPOSED.

### Estrutura Viva

- [ ] **C13-P1 — Laboratório de cargas**: viga, pilar e flexão. Status: PROPOSED.
- [ ] **C13-P2 — Pontes e cabos**: treliça, arco e suspensão. Status: PROPOSED.
- [ ] **C13-P3 — Fundações em corte**: sapata, estaca e solo. Status: PROPOSED.
- [ ] **C13-P4 — Estrutura de edifício**: pórtico, laje e contraventamento. Status: PROPOSED.
- [ ] **C13-P5 — Canteiro e içamento**: grua, polias e equilíbrio. Status: PROPOSED.

### Prato Limpo

- [ ] **C14-P1 — Processamento de leite**: pasteurização e homogeneização. Status: PROPOSED.
- [ ] **C14-P2 — Moagem e panificação**: moinho, misturador e forno. Status: PROPOSED.
- [ ] **C14-P3 — Envase e embalagem**: dosagem, selagem e transporte. Status: PROPOSED.
- [ ] **C14-P4 — Refrigeração industrial**: trocador, evaporador e túnel. Status: PROPOSED.
- [ ] **C14-P5 — Separação e processamento**: centrífuga, filtro e extrusora. Status: PROPOSED.

### Fábrica Aberta

- [ ] **C15-P1 — Máquinas-ferramenta**: torno, fresa e cavaco conceituais. Status: PROPOSED.
- [ ] **C15-P2 — Prensas e conformação**: matriz, punção e força. Status: PROPOSED.
- [ ] **C15-P3 — Injeção e extrusão**: rosca, aquecimento e molde. Status: PROPOSED.
- [ ] **C15-P4 — Redutores industriais**: engrenagens, eixo e mancais. Status: PROPOSED.
- [ ] **C15-P5 — União e corte**: soldagem, corte e fixação conceituais. Status: PROPOSED.

### Cronosfera

- [ ] **C16-P1 — Relojoaria histórica**: escapamento, pêndulo e corda. Status: PROPOSED.
- [ ] **C16-P2 — Máquina a vapor**: caldeira, cilindro e volante. Status: PROPOSED.
- [ ] **C16-P3 — Oficina de impressão**: prensa, tipos e rolos. Status: PROPOSED.
- [ ] **C16-P4 — Moinhos históricos**: vento, água e transmissão. Status: PROPOSED.
- [ ] **C16-P5 — Instrumentos antigos**: autômatos, navegação e medição. Status: PROPOSED.

### Eureca Rápida

- [ ] **C17-P1 — Objetos de escrita**: caneta, lapiseira e apontador. Status: PROPOSED.
- [ ] **C17-P2 — Travas do cotidiano**: cadeado, zíper e fecho. Status: PROPOSED.
- [ ] **C17-P3 — Bombeamento doméstico**: borrifador, dispenser e válvula. Status: PROPOSED.
- [ ] **C17-P4 — Cozinha mecânica**: abridor, saca-rolhas e moedor. Status: PROPOSED.
- [ ] **C17-P5 — Pequenos mecanismos**: guarda-chuva, trena e grampeador. Status: PROPOSED.

### Campo em Camadas

- [ ] **C18-P1 — Solo agrícola em corte**: poros, raízes e infiltração. Status: PROPOSED.
- [ ] **C18-P2 — Irrigação**: gotejo, aspersão e distribuição. Status: PROPOSED.
- [ ] **C18-P3 — Drenagem rural**: tubos, lençol e escoamento. Status: PROPOSED.
- [ ] **C18-P4 — Água na propriedade**: captação, reservatório e bombeamento. Status: PROPOSED.
- [ ] **C18-P5 — Terreno e conservação**: curvas de nível, terraços e erosão. Status: PROPOSED.

### Tropa Pixel

- [ ] **C19-P1 — Oficina voxel**: engrenagens e mecanismos em blocos. Status: PROPOSED.
- [ ] **C19-P2 — Construção vertical voxel**: elevadores, guinchos e contrapesos. Status: PROPOSED.
- [ ] **C19-P3 — Fazenda automatizada voxel**: plantio, coleta e transporte conceituais. Status: PROPOSED.
- [ ] **C19-P4 — Fábrica voxel**: esteiras, separadores e pistões. Status: PROPOSED.
- [ ] **C19-P5 — Infraestrutura voxel**: pontes, água e transporte em blocos. Status: PROPOSED.

### Cidade por Dentro

- [ ] **C20-P1 — Rua em corte**: redes de água, energia e comunicação. Status: PROPOSED.
- [ ] **C20-P2 — Saneamento urbano**: reservatório, elevatória e tratamento. Status: PROPOSED.
- [ ] **C20-P3 — Metrô e ferrovia**: via, estação e mudança de trilho. Status: PROPOSED.
- [ ] **C20-P4 — Túneis e escavação**: tuneladora, revestimento e ventilação. Status: PROPOSED.
- [ ] **C20-P5 — Drenagem e mobilidade**: galerias, reservatórios e tráfego conceitual. Status: PROPOSED.

## Como acompanhar

Atualizar o status do assignment_id no JSON e a caixa correspondente neste documento.
APPROVED significa aprovação visual humana, não integração de seleção automática.
REGISTERED exige manifesto versionado e interface disponíveis ao seletor. Não
marcar pacotes propostos como construídos. Reutilização entre canais deve apontar
para o mesmo asset_package_id, sem copiar código nem alterar a marca de outro canal.
