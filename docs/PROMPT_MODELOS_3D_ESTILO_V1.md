# Prompt: novos modelos 3D no estilo AutoShorts (v1, 03/12/2026)

> **Substituído por `docs/PROMPT_CODEX_ACERVO_3D_V2.md`**, que cobre fundos, animais, pessoas e máquinas e traz a fila
> de prioridade. Use o v2; este fica só como histórico.

Cole este documento inteiro para a IA que vai produzir os modelos. Ela trabalha dentro do
repositório `/home/lpao/Documents/ChatGPT/Autoshorts` e pode ler os arquivos citados.

---

## Sua tarefa

Você vai criar modelos 3D procedurais (Three.js r160, só código, sem arquivos de imagem ou
malha externos) para vídeos curtos educativos em português sobre "como as máquinas funcionam
por dentro". Cada modelo é um mecanismo real em corte, animado, que um narrador explica peça
por peça. O espectador precisa entender o mecanismo só de olhar, mesmo numa tela de celular.

Faça um modelo por vez, na ordem da lista no fim deste documento. Para cada um, entregue os
arquivos da seção "Entregáveis", rode a verificação e só então passe para o próximo.

## Referências que você DEVE abrir antes de começar

- Protótipos aprovados, que definem o padrão:
  - `experiments/modelos-prototipo-v1/turbofan.js` (motor de avião em corte)
  - `experiments/modelos-prototipo-v1/bomba.js` (bomba centrífuga com a tampa aberta)
  - `experiments/modelos-prototipo-v1/gerador.js` (gerador elétrico em corte, com lâmpada)
  - Imagens deles: `reports/revisao-modelos-3d-20261203/prototipos/`
- Modelos bons já em produção (veja a estrutura e a paleta):
  - `src/autoshorts/assets/expanded-models-v1/bundles/ef89d11d000d7759*.js` (geladeira, `MPM02102GeladeirasV1`)
- Exemplos do que NÃO fazer: `reports/revisao-modelos-3d-20261203/canal-energia-em-giro.jpg` e
  `canal-voo-por-dentro.jpg`. Ali, geradores, transformadores, asas e motores viraram uma caixa ou um
  cilindro verde liso, sem nenhuma peça interna. Isso é exatamente o que está proibido.
- Harness de pré-visualização: `tools/prototype_preview.cjs`.

## Estilo travado (regras visuais, todas obrigatórias)

1. **Paleta fosca e pastel.** Use somente estas cores, com no máximo duas extras, desde que sejam
   do mesmo tom e saturação:
   - creme estrutural `0xd9e5d8`
   - verde-sálvia para carcaças `0x68968a`
   - verde-petróleo escuro para bases e chassis `0x394f4d`
   - escuro de detalhe `0x2f3d3b`
   - metal `0x9badae`
   - cobre para peças que giram ou esquentam `0xb88052`
   - amarelo de destaque, usado na borda do corte e em indicadores `0xe3c07e`
   - laranja quente `0xe4a06a`
   - brasa `0xc47943`
   - azul frio ou água `0x64add1` / `0x75b9e1`
   - vermelho e azul só para polos e sinais: `0xc8553d` / `0x64add1`

   Nada de cores neon, preto puro ou branco puro.
2. **Materiais.** `MeshStandardMaterial` com `roughness` entre 0.35 e 0.6 e `metalness` até 0.35.
   - Brilho só com `emissive`, e apenas em: chama, lâmpada, fluxo e destaques.
   - Sem texturas e sem mapas.
   - `DoubleSide` só em cascas abertas.
3. **Formas.** Monte tudo com primitivas do Three.js (Box, Cylinder, Cone, Sphere, Torus, Tube,
   Lathe), em grande quantidade, como nos protótipos.
   - O modelo precisa ter de **25 a 120 malhas**, pelo menos **5 partes nomeadas** e pelo menos
     **3 partes que se movem** de forma visível.
   - Nenhuma peça lisa sozinha pode ocupar mais de 40% da silhueta sem detalhe por cima (aletas,
     parafusos, bobinas, pás, recortes).
4. **Sempre em corte.** A carcaça externa é aberta para mostrar o interior:
   - use meia casca (`CylinderGeometry(..., openEnded=true, thetaStart=Math.PI, thetaLength=Math.PI)`
     com o eixo deitado) ou tampa removida, ou vidro com `opacity` entre 0.35 e 0.45;
   - a borda do corte leva um aro amarelo `0xe3c07e`;
   - o mecanismo interno precisa aparecer na vista de herói sem precisar girar a câmera.
5. **Nunca flutua.** Todo modelo fica apoiado numa base, berço ou pés (verde-petróleo), tocando o
   chão em y=0.
6. **Escala e proporção.** Altura total entre 2 e 4 unidades, ocupação no chão de até 6 × 3 unidades,
   eixo principal entre y=1.2 e y=2.
7. **O fluxo e a resposta aparecem.** Mostre o que o mecanismo faz com bolinhas emissivas andando por
   curvas (`CatmullRomCurve3`): azul para água ou ar frio, laranja para quente e amarelo para
   eletricidade. Inclua um indicador que muda com o funcionamento: ponteiro de manômetro, lâmpada que
   acende, cor que esquenta ou nível que sobe. É ele que responde à pergunta do vídeo.
8. **Leitura no celular.** A silhueta precisa ser reconhecível como aquele objeto numa miniatura de
   180 px. Peças-chave contrastam com o fundo: cobre ou creme sobre sálvia ou petróleo.
9. **Movimento determinístico.** Tudo deriva de `t` (segundos) e dos controles:
   - nada de `Math.random`, `Date`, `performance.now` ou estado acumulado entre quadros;
   - o mesmo `t` sempre dá o mesmo quadro;
   - a animação precisa ser periódica ou estável por pelo menos `defaults.duracao` segundos.

## Contrato técnico

- **Arquivo:** `experiments/modelos-m03/mp-m03<NNN>-<nome>-v1.js`, módulo UMD igual aos protótipos.
  - Namespace `MPM03<NNN><Nome>V1` (ex.: `MPM03001TurbofanV1`), registrado em `globalThis`.
  - Primeira linha: a mesma guarda de namespace ocupado das bundles de produção.
- **Exporta** `Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar })`.
- **`criar({ THREE, scene?, tipo?, nome?, posicao=[0,0,0], escala=1, rotacaoY=0 })`** devolve
  `{ g, grupo, partes, pois, portas, atualizar(t, controles), componente(id), pontoInteresse(id), descartar() }`.
  - `partes`: mapa id → `THREE.Group`, com um grupo por peça que o narrador cita.
  - Ids de peça em português, minúsculos, **sem números, sem camelCase e sem acento**: `rotor`, `estator`,
    `mancal`, `bocal`, `entrada`, `saida`, `manometro`. Use `_` só quando inevitável. Esses ids aparecem na
    câmera e podem vazar para a narração.
  - `pontoInteresse(id)` devolve o centro mundial da peça. `descartar()` libera geometrias e materiais.
- **`defaults`**: controles com valores padrão, incluindo `duracao` (em segundos, 90 a 3600),
  `ligado` (booleano) e `falha: 'nenhuma'`.
- **`falhas`**: lista dos defeitos que o modelo sabe mostrar sozinho (ex.: `['nenhuma', 'sem_oleo',
  'rotor_travado']`). Cada falha muda a animação de forma visível: para, treme, esquenta (cor
  `0xc47943` com emissive), vaza (bolinhas saindo) ou apaga (indicador desliga).
- **`calcularEstado(tipo, t, controles)`**: função pura que devolve os números que a animação usa
  (rotação, pressão, temperatura, nível), coerentes com a física simples do mecanismo.
- **Sem luzes globais.** `PointLight` só dentro de lâmpadas, com alcance de até 4 unidades.
- Sem `scene.add` fora de `criar` e sem tocar em nada fora do próprio grupo.

## Entregáveis por modelo

1. O `.js` do modelo em `experiments/modelos-m03/`.
2. O manual JSON em `docs/modelos-m03/<id>.json`, no formato dos manuais da biblioteca:
   - campos `id`, `version`, `title`, `category`, `namespace`, `entrypoint`, `channel_suggestion`,
     `tags`, `axes`, `types`, `public_api`, `controls`, `faults`, `use_cases` e `avoid`;
   - um exemplo está em
     `/home/lpao/Desktop/assets/AutoShorts-Biblioteca-Expandida-v1/integration-candidates/015-7cfaa14589ba518fd611/manual-objects/001479cdd39c066483c7c47c587cce0f115d41bac3853690cd3b24c7e3b5345d.json`.
3. Um manual curto em Markdown, `docs/modelos-m03/<id>.md`, com:
   - o que cada peça faz, em uma frase;
   - 3 perguntas de vídeo que o modelo responde, cada uma com a peça e a mudança visível que mostra
     a resposta;
   - as falhas e o que se vê em cada uma.
4. As imagens da verificação abaixo.

## Verificação antes de entregar (obrigatória)

Rode o harness:

```
node tools/prototype_preview.cjs experiments/modelos-m03/<arquivo>.js <Namespace> reports/modelos-m03/<id> --video
```

Ele gera 3 vistas (herói, frente e corte) e um vídeo girando. Abra as imagens e confira, uma a uma:

- [ ] O objeto é reconhecível na vista de herói reduzida a 180 px de largura?
- [ ] O interior aparece sem girar a câmera? A borda do corte tem o aro amarelo?
- [ ] Há pelo menos 3 movimentos visíveis no vídeo e um indicador que muda?
- [ ] Nenhuma peça lisa domina a silhueta? Comparado aos protótipos, o nível de detalhe é igual ou maior?
- [ ] O modelo apoia no chão, nada flutua, e só aparecem cores da paleta?
- [ ] O console do harness termina com `ok`, sem erros de página?

Se qualquer item falhar, corrija e rode de novo. Não entregue com item falhando.

## O que não fazer

- Não altere nada fora de `experiments/modelos-m03/`, `docs/modelos-m03/` e `reports/modelos-m03/`.
- **Nunca grave nada em `/home/lpao/Desktop/maquina-preguica-3d`** (nem em `canal/pecas/` de lá): a produção
  confere a lista de arquivos do motor e para se ela mudar. A integração na produção é feita depois, à parte.
- Não mexa nas bundles de produção, no catálogo, nos cenários ou no motor (`motor/kit.js`).
- Não use bibliotecas, texturas, fontes ou arquivos externos.
- Não faça animais, pessoas ou personagens: o elenco já existe.
- Não deixe um modelo virar "caixa com um número em cima". Se a peça real for uma caixa, como um
  transformador, abra a caixa e mostre o núcleo, os enrolamentos e o óleo por dentro.

## Lista de modelos (em ordem de prioridade)

Estes canais hoje não têm nenhum modelo bom.

**Voo por Dentro** (aviação)
1. Turbofan em corte. Ponto de partida: `experiments/modelos-prototipo-v1/turbofan.js`. Refine as pás e
   acrescente reversor de empuxo e falha `ingestao_passaro`.
2. Asa com aileron, flap e slat articulados, mostrando o fluxo de ar por cima e por baixo, e um
   indicador de sustentação.
3. Trem de pouso retrátil com amortecedor óleo-pneumático em corte, atuador e porta do compartimento.
4. Hélice de passo variável com cubo em corte, contrapesos e governador.

**Canos e Fluxos** (hidráulica)
5. Bomba centrífuga. Ponto de partida: `experiments/modelos-prototipo-v1/bomba.js`. Acrescente selo
   mecânico e falha `cavitacao` (bolhas no olho do rotor).
6. Válvula gaveta e válvula de esfera lado a lado, em corte, com o fluxo abrindo e fechando.
7. Caixa d'água com boia e registro, ladrão e nível subindo e descendo.
8. Sifão de pia e caixa de gordura em corte, com o selo d'água.

**Fábrica Aberta** (usinagem)
9. Fresadora CNC com fuso de esferas em corte, mesa X/Y, cabeçote e cavaco saindo.
10. Torno mecânico com placa de três castanhas, carro e ferramenta tirando material.
11. Prensa hidráulica com cilindro em corte, pistão e manômetro.

**Energia em Giro** (energia)
12. Gerador em corte. Ponto de partida: `experiments/modelos-prototipo-v1/gerador.js`. Acrescente
    excitatriz e falha `curto_bobina`.
13. Transformador em corte, com núcleo laminado, enrolamentos primário e secundário de cores diferentes,
    óleo, buchas e dois medidores de tensão.
14. Nacele de turbina eólica em corte, com cubo e pás, multiplicadora, freio, gerador e anemômetro.
15. Turbina Francis em corte, com caracol, distribuidor e rotor, e a água girando.
