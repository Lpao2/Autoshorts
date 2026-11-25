# Contrato espacial v1 — piloto implementado

Status: API técnica inicial, com teste em cópias isoladas. Não é o contrato final dos lotes e não foi imposto ao gerador/scheduler. Biblioteca Three.js instalada: r160. Sem dependências novas ou edição de motor/.

## Interface e opt-in

Fonte: src/autoshorts/assets/spatial-layout.js. Instalação: autoshorts.spatial_layout.install(machine), na extensão canal/pecas/autoshorts-spatial-v1.js. Apenas registra K.espacoSeguro: não muda câmera, cena ou objetos ao carregar.

No roteiro: `"espacoSeguro":{"version":1}`. No CENA: `espaco={version:1,pairs:[{id,a:Object3D,b:Object3D}],supports:[{id,object,surface}]}`. Os grupos são referências reais, não nomes inventados ou cópias. Auditoria existente executa as checagens nos mesmos 15 instantes por frase; uma falha produz issue com par/partes/tempo. O hash da extensão participa da evidência de revisão nos episódios que optaram pelo contrato. Alterar a extensão invalida sua evidência.

## Composição antes do registro no kit

```js
// Unidade: metros, +Y para cima. Construir primeiro com transforms finais.
const adjustment = K.espacoSeguro.beside(actor.g, obstacle.g, {
  axis:'x', side:-1, gap:.24, maxDistance:3
});
K.lugar(actor.g); // somente DEPOIS da composição
CENA.espaco = {version:1,pairs:[
  {id:'actor-obstacle',a:actor.g,b:obstacle.g,options:{tolerance:.005}}
],supports:[]};
```

beside desloca apenas o eixo mundial X ou Z escolhido, com folga pela caixa de volume total; não muda escala, direção ou animação. Mantém o resultado em aplicações repetidas antes do registro. O resultado inclui delta mundial para rastreabilidade. Essa relação deliberadamente coloca o objeto fora da projeção total do obstáculo; não é um solver universal de espaço livre e pode deixar a composição mais larga.

Objetos registrados em K.lugar são restaurados no início de cada quadro. A API recusa reposicionar raiz com userData.casa já existente, evitando um fix que desaparece no próximo quadro. Não manipula a tabela privada do motor. Se precisar mudar um objeto previamente registrado, refazer a montagem da cópia com a ordem correta.

## Apoio em uma superfície explícita

```js
const surface={object:housing,area:[-.475,-.25,.475,.25],y:.775};
K.espacoSeguro.placeOn(weight,surface,{maxDistance:2,tolerance:.005});
K.lugar(weight);
CENA.espaco.supports=[{id:'weight-on-housing',object:weight,surface}];
```

area contém minX/minZ/maxX/maxZ no referencial local da superfície; y é a altura local. Somente superfícies horizontais e orientadas para cima na v1. placeOn corrige apenas Y mundial, exige footprint contido e limita deslocamento. Não desloca X/Z para forçar um encaixe. supportInfo reporta falta de apoio/folga, mas não calcula equilíbrio, centro de massa ou distribuição de carga. A área de contato precisa ser fornecida por quem conhece o recurso. Não inferir do volume geral de um cenário.

## Detecção e limites

- Cada Mesh visível gera uma caixa orientada a partir do bounding box local da geometria e matrixWorld.
- Teste SAT em eixos de ambas as caixas e produtos vetoriais. Respeita grupos rotacionados e escala ortogonal.
- Testa partes separadas: o vazio entre pernas de um móvel não vira um bloco sólido. Corpo dentro do tampo é detectado.
- Não é interseção exata entre triângulos: geometrias arredondadas/côncavas podem gerar candidatos conservadores.
- Não detecta autocolisão de mãos/roupa, equilíbrio, câmera dentro de sólidos, oclusão, alcance de rig ou encaixe mecânico.
- Nenhuma exceção de contato com penetração foi implementada. Tocar sem penetrar dentro da tolerância é permitido; demais exceções precisam de contrato por parte/fase antes de ativação.
- InstancedMesh/SkinnedMesh, shear e transformações degeneradas produzem erro explícito; fornecer proxies ortogonais próprios para esses recursos.
- Apenas pares registrados são auditados. Isso não equivale a verificar todos os objetos do mundo.
- Amostragem temporal não prova ausência de colisão entre amostras; volumes varridos/amostragem adaptativa ficam pendentes.
- Apoio usa footprint conservador da AABB mundial convertido ao referencial da superfície; pode rejeitar encaixes rotacionados apertados.
- Custo proporcional ao produto das partes de cada par; não registrar cenário completo ou centenas de animais indiscriminadamente. O próximo estágio deve cachear sólidos estáticos e otimizar broad phase após medir.

## Fix real e provas

Cópia: /home/lpao/Desktop/maquina-preguica-3d/videos/polias-posicionamento-v1-teste.
Original preservado: original-8344ce5de4bcf072f0146794.

1. Mecânica deslocada por relação ao-lado-da-bancada, 24cm de margem inicial; teste temporal por partes confirma os instantes amostrados.
2. Poses com alcance limitado foram substituídas nesta cópia por explicar, sem inventar alcance/contato. O gesto antigo não comporta a nova distância. A futura composição deve escolher entre aproximação segura, alvo acessível ou gesto de apresentação.
3. Reenquadramento existente por volumes passou a incluir a personagem na nova posição. Ficou mais aberto: solução de legibilidade de câmera ainda será refinada.
4. 165 quadros da timeline, 0 falhas, determinismo confirmado; inspeção de imagens em 1, 5, 9, 23 e 60s.
5. Trecho de 10s 1080×1920 a 30fps, com áudio cortado do MP4 original, sem síntese. Extração+render+codificação da prévia: 19,987s. Não é benchmark de render completo; usa screenshot JPEG e inclui inicialização/prévias. FFprobe e decodificação FFmpeg passaram.

Fixture sem bancada: /home/lpao/Desktop/maquina-preguica-3d/videos/espaco-sem-bancada-v1-teste.
Carcaça no piso + ator ao lado + bloco apoiado na carcaça. 45 quadros, 0 falhas, determinístico. Inspeção de imagem realizada. É fixture funcional de formas simples, não pacote artístico acabado.

Regressões geométricas: penetração, contato de superfície, vazio sob mesa, AABB com falso positivo rejeitado por SAT, grupos rotacionados/escalados, apoio/falta de apoio, footprint inválido, superfície inclinada, instâncias/shear não suportados, visibilidade herdada, limites de deslocamento e registro precoce. 45 testes pytest relacionados aprovados, incluindo invalidação de evidência após mudança espacial.

## Próximo passo e divisão de trabalho

Revisar contrato antes de distribuí-lo em massa: esta é decisão de alto reaproveitamento que merece modelo forte, com este arquivo + plano + baseline e imagens como entrada. Não enviar 200 fontes integrais sem seleção. Depois da revisão, piloto de 3–5 descritores por família; a adaptação repetitiva e extração de medidas podem ir para outro chat. Ainda não gerar 50 posições genéricas.

Antes de ativar automaticamente no gerador, completar: seleção de pares/proxies por semântica, política de alcance, dependências de encaixe, casos de autocolisão, conjunto de testes de câmera e orçamento de custo. Consolidar prompt mestre somente com as APIs aprovadas.

## Atualização: integração autorizada nas novas produções

Após aprovação do usuário, a criação impõe espacoSeguro={version:1,required:true},
instala a extensão e inclui o contrato compacto no contexto do gerador. A auditoria
rejeita contrato ausente ou ator visível sem par declarado (raízes de staging são
aceitas). Palco livre exige environment=open_stage e motivo explícito; é uma
exceção semântica declarada, não inferência comprovada da geometria do ambiente.
Não cobre móveis que o autor deixar de registrar; isso exige ampliar descritores.
Os contratos das novas APIs também são enviados ao reparador existente quando
habilitados. Nenhuma chamada extra ao modelo foi feita para esta integração.

O serviço autoshorts-original-3d usa a mesma árvore editable em
/home/lpao/Documents/ChatGPT/Autoshorts; não requer restart. Novos jobs de autoria
recebem os controles. Jobs que já possuem autoria persistida mantêm a configuração
anterior. Nenhum MP4 antigo foi refeito ou sobrescrito; o servidor não foi alterado.
O plano de adaptação em massa continua pendente e será tratado por famílias.
