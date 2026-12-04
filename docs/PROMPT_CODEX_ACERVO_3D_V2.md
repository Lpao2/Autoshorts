# Prompt: acervo 3D no estilo AutoShorts — fundos, animais, pessoas e máquinas (v2, 03/12/2026)

Cole este documento inteiro para a IA que vai produzir os modelos. Ela trabalha dentro do repositório
`/home/lpao/Documents/ChatGPT/Autoshorts` e pode ler todos os arquivos citados. Este documento substitui o
`docs/PROMPT_MODELOS_3D_ESTILO_V1.md`. Máquinas que você já tenha feito pelo v1 em `experiments/modelos-m03/`
continuam valendo: deixe-as onde estão, cite no relatório e não refaça.

---

## Sua tarefa

Você vai criar modelos 3D procedurais (Three.js r160, só código, sem imagem, malha ou fonte externa) para vídeos
curtos verticais (9:16) em português que explicam como as coisas funcionam por dentro. São quatro tipos:

- **Fundos**: o lugar onde o vídeo acontece. A máquina fica num palco no centro e o fundo mostra onde ela vive
  (hangar, casa de bombas, usina, oficina...).
- **Animais**: bichos em blocos arredondados, fofos e expressivos, para cenas rurais e curiosidades.
- **Pessoas**: personagens em blocos arredondados (apresentadores e figurantes que trabalham no fundo).
- **Máquinas**: mecanismos reais em corte, animados, que o narrador explica peça por peça.

O dono do canal avaliou os protótipos. Os **fundos** ficaram excelentes e são o padrão a manter. Os **animais**
ficaram muito bons. As **pessoas** ficaram razoáveis e precisam chegar mais perto da arte conceitual (veja o
Tipo 3).

## Como trabalhar

1. Siga a **Fila de produção** no fim deste documento, lote por lote, na ordem. Dentro de um lote, faça um item
   por vez: escreva, rode as duas ferramentas de verificação, abra as imagens, corrija e só então passe para o
   próximo.
2. Ao terminar um lote, gere a folha de contato e escreva o relatório do lote (veja "Relatório de lote").
   **Depois pare e espere** a mensagem "segue" antes de começar o próximo lote.
3. Se um item não puder ser feito como pedido, faça a versão mais próxima possível e explique no relatório.
   Nunca pule as verificações.

## Referências que você DEVE abrir antes de começar

- Protótipos aprovados (código e imagens). Eles definem o padrão.
  - Fundos: `experiments/modelos-prototipo-v1/cenarios.js` (`MPProtoFundoHangarV1`, `MPProtoFundoCasaBombasV1`,
    `MPProtoFundoUsinaV1`).
  - Animais: `experiments/modelos-prototipo-v1/animais.js` (`MPProtoVacaV1`, `MPProtoCachorroV1`,
    `MPProtoCapivaraV1`).
  - Pessoas: `experiments/modelos-prototipo-v1/pessoas.js` (`MPProtoMecanicaAviacaoV1`, `MPProtoEncanadorV1`,
    `MPProtoEletricistaV1`).
  - Máquinas: `experiments/modelos-prototipo-v1/turbofan.js`, `bomba.js`, `gerador.js`.
  - Imagens e vídeos: `reports/revisao-modelos-3d-20261203/prototipos-v2/` (abra a `prototipos-v2-folha.jpg` e
    os `*-giro.mp4`) e `reports/revisao-modelos-3d-20261203/prototipos/` (máquinas).
- Arte conceitual das pessoas, que é o alvo do Tipo 3: `docs/visual-library/personagens-cozy-v1/conceito-humano-v1.png`.
- O que NÃO fazer: as folhas `reports/revisao-modelos-3d-20261203/canal-*.jpg`, em especial
  `canal-energia-em-giro.jpg` e `canal-voo-por-dentro.jpg`. Nelas, máquinas viraram uma caixa ou um cilindro
  verde liso, e vários fundos são um campo genérico que não diz onde a cena está.
- Ferramentas: `tools/prototype_check.cjs` (conferência automática), `tools/prototype_preview.cjs` (imagens e
  vídeo com o kit visual real da produção) e `tools/prototype_sheet.py` (folha de contato).

## Regras comuns a todos os tipos (obrigatórias)

1. **Paleta fosca e pastel.** A base é esta:
   - creme `0xd9e5d8`, verde-sálvia `0x68968a`, verde-petróleo `0x394f4d`, escuro de detalhe `0x2f3d3b`;
   - metal `0x9badae`, cobre `0xb88052`, amarelo de destaque `0xe3c07e`, laranja quente `0xe4a06a`, brasa `0xc47943`;
   - azul frio e água `0x64add1` / `0x75b9e1`, branco suave `0xf1f2ea`, vermelho de sinal `0xc8553d`.

   Pele, cabelo, pelo, madeira, grama e terra usam tons naturais e foscos, iguais aos dos protótipos. Nada de
   neon, preto puro (`0x000000`) ou branco puro (`0xffffff`), a não ser no brilho do olho. O céu é do kit: não
   pinte céu.
2. **Blocos de canto arredondado.** Pessoas, animais e objetos dos fundos são feitos com a função `bloco()` dos
   protótipos (a `BoxGeometry` com as quinas empurradas para uma esfera). Copie essa função para dentro de cada
   arquivo. Máquinas também usam cilindro, cone, toro, tubo e torno (`LatheGeometry`).
3. **Materiais.**
   - Use `MeshStandardMaterial`, com `roughness` de 0.35 a 0.9 (0.85 em pele, pelo e roupa) e `metalness` até 0.35.
   - Reaproveite materiais com um cache por cor e opções, como a função `M()` dos protótipos. Os três protótipos
     de máquina criam um material por malha: isso é um defeito conhecido e deve ser corrigido quando você os
     finalizar.
   - Brilho só com `emissive`, e apenas em luz, fluxo, tela, chama e olho.
   - Sem texturas e sem mapas.
4. **Determinismo.** Tudo deriva de `t` (em segundos) e dos controles:
   - o mesmo `t` dá sempre o mesmo quadro, não importa o que foi chamado antes;
   - nada de `Math.random`, `Date`, `performance.now`, timers ou estado acumulado entre quadros. Para
     "aleatório", use uma fórmula fixa como `((i * 37) % 9) / 9`.
5. **Sombra.** Objetos fazem sombra (`castShadow = true`). Chão, paredes grandes, teto, céu, morros distantes e
   água não fazem.
6. **Luz.** Não crie luz global. Uma lâmpada de máquina pode ter uma `PointLight` de alcance até 4. Um fundo pode
   ter no máximo 2 `PointLight`, com intensidade até 20 e alcance até 18.
7. **Sem texto.** Não escreva letras ou números nos modelos: legendas e rótulos vêm por cima do vídeo e
   brigariam com eles. Ícones simples (gota, raio, seta) são permitidos.
8. **Sem marcas e sem pessoas reais.** Nada de logotipos, nomes de empresas, modelos comerciais reconhecíveis ou
   rostos de pessoas reais.
9. **Arquivo autocontido.** Um arquivo por modelo, um namespace por arquivo, sem dependência de outro arquivo do
   acervo. Use exatamente este invólucro (troque `MPF04GalpaoUsinagemV1` pelo seu namespace):

   ```js
   (function (root, factory) {
     const api = factory();
     if (typeof module === 'object' && module.exports) module.exports = api;
     else { if (root.MPF04GalpaoUsinagemV1 && root.MPF04GalpaoUsinagemV1 !== api) throw Error('namespace ocupado'); root.MPF04GalpaoUsinagemV1 = api; }
   })(globalThis, function () {
     'use strict';
     // ...
     return Object.freeze({ partes, criar /* , acoes, defaults, ... */ });
   });
   ```
10. **Orçamento por tipo.** A ferramenta de conferência cobra estes limites:

    | Tipo | Malhas | Triângulos (máx.) | Materiais (máx.) |
    |---|---|---|---|
    | fundo | 150 a 650 | 90 000 | 45 |
    | animal | 25 a 90 | 12 000 | 20 |
    | pessoa | 50 a 130 | 16 000 | 32 |
    | máquina | 25 a 320 (contando as partículas) | 40 000 | 40 |

11. **Contrato mínimo de todo modelo.** `criar({ THREE, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 })` monta
    tudo dentro de um `THREE.Group` próprio e devolve pelo menos `{ g, grupo, partes, atualizar(t, controles), descartar() }`.
    - `g` e `grupo` apontam para o mesmo grupo.
    - `descartar()` libera as geometrias e os materiais.
    - Não chame `scene.add` e não mexa em nada fora do próprio grupo.

## Tipo 1 — Fundos (a prioridade)

**Para que serve.** Mostrar onde a máquina vive. A câmera de produção é vertical e fica em `(0, 2.6, 11)`
olhando para `(0, 2.1, 0)`; a máquina fica no palco, na origem. Quem olha o quadro precisa saber o lugar em
um segundo.

**Regras.**

- **Chão.** O chão é `y = 0`, com pelo menos 60 × 60 de área, e tem desenho feito com geometria: juntas, faixas,
  grade de ladrilho ou trilha de terra.
- **Palco livre.** Deixe livre o círculo de raio 3 na origem, até 4 de altura. Marque o palco com o anel amarelo
  tracejado dos protótipos (`anelPalco`) ou com uma base temática de até 0.12 de altura.
- **Faixa vertical.** No plano de produção só aparece uma faixa estreita: x de −4 a +4 atrás do palco. O que
  identifica o lugar tem de estar nessa faixa:
  - no hangar, o portão aberto e o avião;
  - na casa de bombas, os canos, a passarela e as janelas;
  - na usina, as comportas da represa.

  As laterais (|x| > 5) só aparecem no plano aberto e no movimento de câmera.
- **Três camadas de profundidade.**
  - Perto, de z −3 a −7: objetos médios, com até 3 de altura e fora do palco.
  - Meio, de z −8 a −15: a parede ou estrutura que dá o tema, com 5 a 10 de altura.
  - Longe, com z < −18: o exterior, como morros, pista e nuvens.
- **Frente aberta.** Com z > 3 nada passa de 0.3 de altura.
- **Interiores.** O topo do quadro `plano` nunca mostra céu vazio por cima das paredes. Feche o teto com
  painéis visíveis só de dentro: um plano com a face virada para baixo e `side: THREE.FrontSide`, que some para
  a câmera alta. Ponha por baixo treliças, vigas, luminárias, exaustores e claraboias (painel claro
  `0xcfe8f2` com `emissive` fraco). O céu só aparece pelas janelas, portões e claraboias. Paredes e teto não
  fazem sombra.
- **Céu.** Onde o céu aparece (exteriores, portões, janelas), ele nunca fica vazio. Use de 2 a 4 destes:
  - nuvens em blocos claros andando devagar, como na usina;
  - de 2 a 5 pássaros pequenos em V cruzando devagar, com as asas batendo;
  - um avião ou helicóptero pequeno ao longe, atravessando em 20 a 40 s;
  - fumaça ou vapor de chaminé: blocos claros que sobem, crescem e somem em ciclo;
  - balão, pipa ou biruta, quando combinar com o lugar.

  O título do vídeo fica por cima do terço de cima do quadro. Por isso, tudo no céu é claro, pequeno, lento e
  de baixo contraste: nada escuro e grande no alto, e nada que pisque.
- **Identidade própria.** Cada fundo tem arquitetura e materiais próprios. A "casca" do galpão industrial
  (parede creme com rodapé sálvia, faixa de janelas, telhado em shed verde, piso de ladrilho em grade) é só do
  galpão de usinagem (F04); nenhum outro fundo a repete. Antes de escrever o código, defina no manual do fundo:
  - piso (tábua, concreto manchado, epóxi, azulejo, mármore, borracha, terra);
  - paredes (tijolo, madeira, azulejo, chapa ondulada, rocha, papel de parede);
  - teto (forro, laje com dutos, vigas de madeira, rocha);
  - temperatura da luz (quente, fria ou neutra);
  - janela (qual e o que se vê por ela) ou nenhuma;
  - o elemento-assinatura que aparece no plano, atrás do palco.

  Postos lado a lado em miniatura, dois fundos nunca podem ser confundidos.
- **O nome manda no clima.**
  - "Noite": janelas com vidro azul-noite e pontinhos de luz da cidade ou estrelas, e luz interna quente.
  - "Subterrâneo": nenhum céu em vista alguma; o teto é de rocha.
  - "Laboratório de óptica": sala escura em que os feixes brilham.
  - "Casa" e "ateliê": madeira e luz quente, nunca cara de fábrica.

  Quando o fundo é escuro, ponha uma luz suave sobre o palco para a máquina continuar legível.
- **Movimento.** Ponha pelo menos 5 movimentos pequenos e contínuos: hélice, água, nuvem, pássaro, fumaça,
  ponteiro, luz que pisca, esteira, biruta.
  - Eles devem ser lentos e nunca disputar atenção com a máquina.
  - Nada pisca mais rápido que 2 vezes por segundo, a não ser LEDs minúsculos.
- **Contraste.** Atrás do palco use tons médios e claros. Não ponha massa escura logo atrás da máquina, porque a
  base dela é verde-petróleo.
- **Lições dos protótipos (não repita).**
  - Placas escuras soltas no meio da imagem.
  - Fios finos e escuros cruzando o quadro de cima a baixo.
  - Fachos de luz com opacidade acima de 0.06.
  - Queda d'água feita de faixas separadas, que parecem janelas. Use uma lâmina contínua com riscos claros
    descendo por cima.
  - Peças importantes fora da faixa vertical.
  - Objetos enfiados no chão.

**Contrato do fundo.**

```js
criar({ THREE, escala, posicao, rotacaoY }) → {
  g, grupo,
  partes: { chao, estrutura, fundo, objetos, luzes, movimento },   // THREE.Group cada um
  palco: { centro: [0, 0, 0], raio: 3 },
  ancoras: { figurante_1: [x, 0, z], figurante_2: [x, 0, z] },     // 2 a 4 pontos livres no chão, um de cada lado,
                                                                   // fora do quadro plano e inteiros no aberto:
                                                                   // |x| perto de 4,7 e z perto de −8 (veja abaixo)
  atualizar(t), descartar()
}
```

**Âncoras de figurante.** O quadro de produção é vertical e estreito: ao lado da máquina não cabe uma pessoa inteira.
Por isso o figurante fica fora do quadro `plano` e aparece inteiro no `aberto`. A conta: com a câmera do plano em
z = 11, a meia largura vista é 0,193 × (11 − z); com a do aberto em x = 5 e z = 21, é 0,193 × (21 − z), centrada em
x ≈ 0,2. Some 0,45 de meia largura do corpo. Na prática, |x| perto de 4,7 e z perto de −8, num ponto sem nenhum
objeto (0,9 × 0,7 de chão livre até 2,1 de altura). Nunca deixe o figurante cortado na borda do quadro.

**Verificação.** Rode a prévia com a máquina-protótipo mais próxima do tema no palco, para julgar o
enquadramento:

```
node tools/prototype_preview.cjs experiments/acervo-3d/fundos/<arquivo>.js <NS> reports/acervo-3d/<id> --tipo fundo --video \
  --com experiments/modelos-prototipo-v1/gerador.js:MPProtoGeradorV1:0,0,0:.85:.45
```

A prévia gera três vistas: `plano` (o quadro de produção), `aberto` e `alto`. O vídeo de 6 s aproxima do
aberto até o plano. Responda no relatório:

- [ ] No `plano`, dá para dizer o lugar sem ler nada? O que identifica o lugar está atrás do palco?
- [ ] A máquina se destaca do fundo (contraste e nada escuro atrás dela)?
- [ ] O `aberto` mostra as três camadas (perto, meio e longe)?
- [ ] O vídeo tem pelo menos 5 movimentos lentos? Nada pisca forte?
- [ ] Algum item das "lições dos protótipos" aparece? Precisa ser não.

## Tipo 2 — Animais

**Regras.**

- **Posição.** De frente para +x, com as patas tocando `y = 0`.
- **Tamanho.** Proporção real entre os bichos, tomando uma pessoa de 2.1 como referência: vaca com 1.6 de
  altura, cavalo 1.9, porco 0.9, cachorro 0.9, ovelha 1.0, capivara 0.75, galinha 0.5, gato 0.5.
- **Cabeça grande e expressiva.** Escala de cabeça de 1.1 a 1.3, como nos protótipos.
  - Os olhos ficam na frente da cara, como um bloco escuro com um brilho branco, e precisam aparecer na vista
    de frente.
  - A capivara mostra a solução quando o bicho tem olho de lado: testa alta com os olhos na frente e o focinho
    comprido embaixo.
- **Formas.** Orelha e rabo têm forma reconhecível. Orelha não pode parecer antena: faça a orelha larga e fina,
  com a face virada para a frente, e com a parte de dentro rosada quando o bicho tiver isso.
- **Acessórios.** Laranja, sino ou coleira encostam no corpo, sem nenhuma folga.
- **Ações obrigatórias:**
  - `parado`: respira, pisca e mexe orelha e rabo;
  - `olhar`: vira a cabeça para a câmera, que está em +z, com `rotation.y` negativo. Nos protótipos esse sinal
    estava trocado e o bicho olhava para trás;
  - `andar`: passada em diagonal, com a pata dianteira direita junto da traseira esquerda e o corpo balançando
    no lugar;
  - `especial`: uma ação marcante do bicho, descrita na fila;
  - `demo`: o padrão, que passa por todas em cerca de 9 s, com transição suave de 0.45 s.
- **Tempos do `demo`.** Mantenha a sequência e os tempos dos protótipos: `parado` 1.4 s, `olhar` 2.2 s,
  `andar` 2.8 s e `especial` 2.8 s, nessa ordem. As fotos da prévia são tiradas nesses tempos. Ações extras
  ficam fora do `demo`.
- **Bichos que não são de quatro patas.** As quatro ações continuam obrigatórias. Os nomes das partes e o
  sentido de `andar` mudam assim:
  - **ave de duas patas** (galinha, pintinho): `pata_te`/`pata_td` são as pernas e `asa_d`/`asa_e` ocupam o
    lugar das dianteiras. `andar` alterna as pernas com a cabeça indo e voltando;
  - **ave de poleiro** (arara, coruja): `andar` é dar passinhos de lado no poleiro, com as asas meio abertas
    para equilibrar;
  - **abelha**: `pata_*` são as patinhas e `asa_d`/`asa_e` batem sempre. `andar` é voar no lugar, num oito
    pequeno acima da flor;
  - **formiga**: seis patas, com `pata_md`/`pata_me` a mais no meio. `andar` usa a passada em tripé (três patas
    por vez);
  - **peixe**: nada na altura `y` entre 0.4 e 0.8, sobre uma pedra ou planta de apoio que toca o chão, e tem
    `nadadeira_d`, `nadadeira_e` e `cauda` no lugar das patas. `andar` é nadar no lugar, com o corpo ondulando e
    a cauda batendo;
  - **preguiça**: `andar` é escalar o galho bem devagar, uma mão depois da outra.

**Contrato do animal.**

```js
criar({ THREE, escala, posicao, rotacaoY }) → {
  g, grupo,
  partes: { corpo, cabeca, pata_fd, pata_fe, pata_td, pata_te, rabo, acessorios },
  acoes: ['parado', 'olhar', 'andar', 'especial', ...],
  atualizar(t, { acao = 'demo' }), descartar()
}
```

**Verificação.** Rode:

```
node tools/prototype_preview.cjs experiments/acervo-3d/animais/<arquivo>.js <NS> reports/acervo-3d/<id> --tipo animal --video
```

A prévia gera `heroi` (em t = 2.6, olhando), `lado` (em t = 5.0, andando) e `frente` (em t = 7.9, na ação
especial). Responda no relatório:

- [ ] Na vista `heroi`, a cabeça está virada para a câmera? Os olhos aparecem?
- [ ] Na `lado`, as patas tocam o chão e a passada é diagonal?
- [ ] Na `frente`, tem cara (olhos, focinho), e não um bloco liso?
- [ ] Orelhas e rabo têm forma de orelha e de rabo? Nada solto, nada flutuando?

## Tipo 3 — Pessoas

**Alvo.** A arte conceitual `docs/visual-library/personagens-cozy-v1/conceito-humano-v1.png`. Os protótipos
acertaram o jeitão, mas ainda ficam abaixo do conceito. O que falta:

- **Cabeça.** Maior, de 1.15 a 1.2 vez a dos protótipos.
- **Cabelo.** Em degraus de voxel com volume e mechas, como no conceito. Hoje parece um bloco chato.
- **Rosto.**
  - Olhos maiores com brilho e sobrancelhas grossas.
  - Nariz em bloco e sorriso que se vê de longe.
  - Orelhas com recorte.
- **Roupa em camadas.**
  - Jaqueta ou colete aberto sobre a camisa, com gola, bolsos de lapela com botão e cinto com fivela.
  - Calça cargo com bolsos laterais e barra dobrada.
  - Botas grandes com sola em degraus.
- **Mãos.** Em forma de luva com polegar; na ação `apontar`, aparece o indicador.
- **Silhueta da profissão.** O acessório da profissão (capacete, abafador, chave, prancheta) tem de ser legível
  numa miniatura de 180 px.
- **Diversidade.** Varie tom de pele, cabelo e corpo ao longo do elenco.

**Regras.**

- **Posição.** De frente para +z, pés em `y = 0`, altura de cerca de 2.1.
- **Ações:**
  - `repouso`;
  - `acenar`: o braço sobe para o lado, cerca de 1.95 rad, e o antebraço fica em pé. A mão nunca encosta na
    cabeça;
  - `explicar`;
  - `apontar`;
  - `surpresa`;
  - `demo`, o padrão, que passa por todas;
  - além disso, `fala: true` mexe a boca, e respirar, piscar e trocar o peso de perna acontecem sempre.
- **Tempos do `demo`.** Mantenha a sequência e os tempos dos protótipos: `repouso` 0.8 s, `acenar` 2.2 s,
  `explicar` 2.6 s, `apontar` 2.2 s e `surpresa` 1.8 s. As fotos da prévia são tiradas nesses tempos.
- **Piscar.** Não pode cair nos tempos das fotos da prévia (1.6, 4.0 e 6.1 s). Nos figurantes, o `demo` passa
  pelas duas ações de trabalho.
- **Figurantes** (lote 6). Eles trabalham **parados no lugar**, numa âncora do fundo, em ciclo de 2 a 4 s:
  `carregar_caixa`, `apertar_parafuso`, `digitar`, `prancheta`, `varrer`, `empurrar_carrinho`. Não andam pelo
  quadro. Têm detalhe mais simples, com 50 a 80 malhas.

**Contrato da pessoa.**

```js
criar({ THREE, escala, posicao, rotacaoY }) → {
  g, grupo,
  partes: { quadril, tronco, cabeca, rosto, braco_d, braco_e, perna_d, perna_e, acessorios },
  acoes: [...],
  atualizar(t, { acao = 'demo', fala = true }), descartar()
}
```

**Verificação.** Rode:

```
node tools/prototype_preview.cjs experiments/acervo-3d/pessoas/<arquivo>.js <NS> reports/acervo-3d/<id> --tipo pessoa --video
```

A prévia gera `heroi` (acenando), `frente` (explicando) e `perfil` (apontando). Responda:

- [ ] Ao lado da arte conceitual, a cabeça, o cabelo, o rosto e a roupa chegaram perto?
- [ ] Os olhos estão abertos nas três fotos? O aceno está longe da cabeça? O indicador aparece no `apontar`?
- [ ] A profissão se lê numa miniatura de 180 px?

## Tipo 4 — Máquinas

**Regras** (as mesmas do v1, que foram aprovadas):

- **Sempre em corte.** Meia casca ou tampa removida, ou vidro com opacidade de 0.35 a 0.45, sempre com o aro
  amarelo na borda do corte. O mecanismo aparece na vista de herói sem girar a câmera.
- **Detalhe.** Nenhuma peça lisa ocupa mais de 40% da silhueta sem detalhe por cima (aletas, parafusos, bobinas,
  pás, recortes). Se a peça real for uma caixa, como um transformador, abra a caixa e mostre o que tem dentro.
- **Apoio e tamanho.** A máquina apoia numa base, berço ou pés em verde-petróleo e toca `y = 0`.
  - Altura de 2 a 4.
  - Ocupa até 6 × 3 de chão.
  - Eixo principal entre `y = 1.2` e `y = 2`.
- **Fluxo e indicador.**
  - O fluxo aparece como bolinhas emissivas andando por curvas: azul para água ou ar frio, laranja para quente,
    amarelo para eletricidade.
  - Há um indicador que muda com o funcionamento (ponteiro, lâmpada, cor que esquenta, nível). É ele que
    responde à pergunta do vídeo.
- **Mínimos.** Pelo menos 5 partes nomeadas e 3 partes que se movem de forma visível.

**Contrato da máquina.**

```js
// exporta Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar })
criar({ THREE, scene?, tipo?, nome?, posicao, escala, rotacaoY }) → {
  g, grupo, partes, pois, portas, atualizar(t, controles), componente(id), pontoInteresse(id), descartar()
}
```

- **Ids de peça.** Em português, minúsculos, sem números, sem camelCase e sem acento: `rotor`, `estator`,
  `mancal`, `bocal`, `entrada`, `saida`, `manometro`. Esses ids aparecem na câmera e podem vazar para a
  narração.
- **`defaults`.** Inclui `duracao` (de 90 a 3600 s), `ligado` e `falha: 'nenhuma'`.
- **`falhas`.** Lista os defeitos que a máquina mostra sozinha (para, treme, esquenta em `0xc47943` emissivo,
  vaza bolinhas ou apaga o indicador).
- **`calcularEstado(tipo, t, controles)`.** Função pura que devolve os números da animação.
- **Manual em JSON.** Cada máquina também ganha `docs/acervo-3d/maquinas/<id>.json`, no formato dos manuais da
  biblioteca. O exemplo é
  `/home/lpao/Desktop/assets/AutoShorts-Biblioteca-Expandida-v1/integration-candidates/015-7cfaa14589ba518fd611/manual-objects/001479cdd39c066483c7c47c587cce0f115d41bac3853690cd3b24c7e3b5345d.json`
  (só leitura).

**Verificação.** Rode:

```
node tools/prototype_preview.cjs experiments/acervo-3d/maquinas/<arquivo>.js <NS> reports/acervo-3d/<id> --video
```

A prévia gera `heroi`, `frente` e `corte`. Responda:

- [ ] A máquina é reconhecível na vista `heroi` reduzida a 180 px?
- [ ] O interior aparece sem girar a câmera?
- [ ] Há 3 ou mais movimentos e um indicador que muda?
- [ ] O detalhe é igual ou maior que o dos protótipos?

## Arquivos e nomes

| Tipo | Código | Namespace | Manual |
|---|---|---|---|
| fundo | `experiments/acervo-3d/fundos/mpf<NN>-<nome>-v1.js` | `MPF<NN><Nome>V1` (ex.: `MPF04GalpaoUsinagemV1`) | `docs/acervo-3d/fundos/mpf<NN>-<nome>.md` |
| animal | `experiments/acervo-3d/animais/mpa<NN>-<nome>-v1.js` | `MPA<NN><Nome>V1` (ex.: `MPA04GalinhaV1`) | `docs/acervo-3d/animais/mpa<NN>-<nome>.md` |
| pessoa | `experiments/acervo-3d/pessoas/mpp<NN>-<nome>-v1.js` | `MPP<NN><Nome>V1` (ex.: `MPP01MecanicaAviacaoV1`) | `docs/acervo-3d/pessoas/mpp<NN>-<nome>.md` |
| máquina | `experiments/acervo-3d/maquinas/mpm03<NNN>-<nome>-v1.js` | `MPM03<NNN><Nome>V1` (ex.: `MPM03001TurbofanV1`) | `.md` e `.json` em `docs/acervo-3d/maquinas/` |

`<NN>` e `<NNN>` são o número do item na fila (F04 vira `mpf04`; M013 vira `mpm03013`). O `<id>` de cada
pasta de prévia é o nome do arquivo sem `-v1.js` (ex.: `reports/acervo-3d/mpf04-galpao-usinagem/`).

O manual em Markdown de cada modelo é curto:

- o que é e para qual canal serve;
- as partes, uma frase cada;
- as ações ou movimentos e os controles;
- 3 usos em vídeo (a pergunta e o que aparece na tela);
- cuidados de uso (ex.: "não pôr nada no palco além da máquina").

## Verificação de cada item (obrigatória)

1. Rode a conferência automática até todos os itens saírem `ok`:

   ```
   node tools/prototype_check.cjs <arquivo>.js <Namespace> --tipo fundo|animal|pessoa|maquina
   ```

   Ela confere o orçamento, o determinismo (o mesmo `t` por dois caminhos), se algo fura o chão, o código
   proibido e, nos fundos, o palco livre.
2. Rode a prévia do tipo (comandos acima) até terminar com `ok`. Rode **uma prévia por vez**: a máquina também
   renderiza os vídeos de produção.
3. Abra cada PNG gerado e responda à lista do tipo no relatório do lote. Se algo falhar, corrija e repita.

## Relatório de lote

Ao fim de cada lote:

1. Gere a folha de contato:

   ```
   python3 tools/prototype_sheet.py reports/acervo-3d/lote-<NN>-folha.jpg reports/acervo-3d/<id1> reports/acervo-3d/<id2> ...
   ```
2. Escreva `reports/acervo-3d/lote-<NN>.md` com:
   - por item: arquivo, namespace, a saída da conferência automática, as respostas da lista do tipo (sim ou não,
     mais uma linha) e o que ficou abaixo do pedido;
   - no fim: o que você aprendeu no lote e que muda o próximo.
3. Pare e espere "segue".

## O que não fazer

- **Onde escrever.** Grave somente em `experiments/acervo-3d/`, `docs/acervo-3d/` e `reports/acervo-3d/`. Não
  altere os protótipos, `tools/`, `src/`, `config/`, `tests/` nem outros documentos.
- **Pasta da Máquina.** **Nunca grave nada em `/home/lpao/Desktop/maquina-preguica-3d`**, nem em `canal/pecas/`
  de lá. A produção confere a lista de arquivos do motor e para se ela mudar. As ferramentas de prévia só leem de
  lá.
- **Produção.** Não rode comandos de produção (`original_cycle`, nada de `systemctl`, nenhum script em
  `src/autoshorts/`). Não publique nada e não mexa em serviços, timers, banco de dados ou no servidor.
- **Git.** Não use comandos de git que mudem o estado: `add`, `commit`, `stash`, `checkout`, `reset`, `clean`,
  `rebase`, `push`. O repositório tem alterações locais de outra pessoa que não podem ser tocadas. Ler com
  `git status`, `git diff` ou `git log` pode.
- **Rede e externos.** Sem rede, sem downloads e sem bibliotecas, texturas, fontes ou modelos externos.
- **Cópia.** Não copie código dos personagens antigos (`canal/pecas/mp-cozy-*.js`, `motor/bichos.js`). Pode ler
  para entender, mas o estilo novo é o dos protótipos.
- **Atalhos.** Não faça um modelo virar "caixa com um detalhe em cima" para economizar tempo.

## Fila de produção (em ordem de prioridade)

O critério da ordem foi:

1. primeiro, o que melhora **todos** os vídeos de um canal (o fundo aparece em todos os quadros);
2. depois, os quatro canais que hoje **não têm nenhum modelo bom**: Voo por Dentro, Canos e Fluxos, Fábrica
   Aberta e Energia em Giro;
3. por fim, os canais que mais publicam e os que hoje saem **sem fundo nenhum** (Prato Limpo e Cidade por
   Dentro).

O canal Tropa Pixel fica de fora: o visual voxel é a identidade dele.

### Lote 1 — Fundos dos canais críticos (4 itens)

**F01 Hangar** (Voo por Dentro). Finalize o protótipo `MPProtoFundoHangarV1`:
- avião com mais detalhe: linhas de painel, rebites em fileira, antena e luzes de navegação piscando devagar
  na ponta das asas;
- uma escada de manutenção encostada no motor do avião e uma caixa de ferramentas aberta no chão;
- duas âncoras de figurante (perto do avião e da bancada);
- mantenha o portão aberto com a pista atrás do palco.

**F02 Casa de bombas** (Canos e Fluxos). Finalize o protótipo `MPProtoFundoCasaBombasV1`:
- placas de sinalização sem texto (ícone de gota e seta de fluxo) nos canos;
- um segundo trecho de vidro com água correndo na vertical;
- um filtro em Y com dreno pingando de leve;
- âncoras de figurante perto do painel e da passarela.

**F03 Usina hidrelétrica** (Energia em Giro). Finalize o protótipo `MPProtoFundoUsinaV1`:
- névoa na base das quedas (blocos brancos translúcidos pulsando devagar);
- garça ou pássaros pequenos voando ao longe (no máximo 3, bem pequenos);
- luzes da casa de força acesas;
- âncoras de figurante perto da subestação.

**F04 Galpão de usinagem** (Fábrica Aberta). Novo:
- ponte rolante amarela em vigas altas, cruzando o galpão devagar com o gancho;
- atrás do palco, tornos e fresadoras em silhueta simples (sem competir com a máquina do palco);
- estante de barras de aço, esmeril com faíscas curtas em pulsos e carrinho de cavaco;
- faixas de segurança no piso e telhado em shed com janelas inclinadas.

### Lote 2 — Máquinas dos canais críticos (6 itens; números iguais aos do v1)

**M001 Turbofan.** Finalize `turbofan.js`:
- cache de materiais;
- pás com mais torção;
- reversor de empuxo;
- falha `ingestao_passaro`.

**M005 Bomba centrífuga.** Finalize `bomba.js`:
- cache de materiais;
- selo mecânico;
- falha `cavitacao`, com bolhas no olho do rotor.

**M012 Gerador.** Finalize `gerador.js`:
- cache de materiais;
- excitatriz;
- falha `curto_bobina`.

**M013 Transformador em corte:**
- núcleo laminado e enrolamentos primário e secundário de cores diferentes;
- óleo circulando, buchas e dois medidores de tensão.

**M002 Asa:**
- aileron, flap e slat articulados;
- fluxo de ar por cima e por baixo e um indicador de sustentação.

**M009 Fresadora CNC:**
- fuso de esferas em corte;
- mesa X/Y e cabeçote;
- cavaco saindo.

### Lote 3 — Fundos dos canais com mais vídeos e dos que estão sem fundo (5 itens)

**F05 Oficina do inventor** (Eureca Rápida, o canal que mais publica):
- bancada de madeira com potes e objetos do dia a dia abertos (caneta, apontador, grampeador);
- quadro de cortiça com rascunhos (desenhos simples, sem texto);
- luminária articulada, prateleiras e janela de dia;
- um móbile de engrenagens girando.

**F06 Laboratório de óptica** (Lente Aberta):
- bancada óptica com trilho, lentes em suportes e laser fraco atravessando um prisma, que faz um arco-íris na
  parede;
- microscópio, câmara escura com cortina e luz suave.

**F07 Laticínio** (Prato Limpo, hoje sem fundo nenhum):
- tanques de inox com visor de nível;
- esteira com garrafas andando;
- porta de câmara fria com névoa;
- ladrilho claro e canos sanitários.

**F08 Rua com subsolo em corte** (Cidade por Dentro, hoje sem fundo nenhum):
- calçada, prédios baixos e poste no nível da rua;
- o corte do subsolo logo atrás do palco, mostrando o cano de água, o esgoto, a galeria de chuva e os cabos em
  camadas coloridas, com fluxo nos canos;
- bueiro e sarjeta.

**F09 Casa em corte com quintal** (Casa em Corte):
- sobrado de dois andares aberto como casa de boneca: cômodos, encanamento e fiação à mostra, caixa d'água no
  alto;
- quintal com varal balançando e portão.

### Lote 4 — Animais de fazenda (6 itens)

**A01 Vaca.** Finalize `MPProtoVacaV1`. Especial: pastar mastigando. Inclua uma `mugir` extra, com a boca
abrindo e a cabeça erguendo.

**A02 Cachorro caramelo.** Finalize `MPProtoCachorroV1`. Especial: inclinar a cabeça, com a língua de fora e
o rabo abanando. Inclua uma `sentar` extra.

**A03 Capivara.** Finalize `MPProtoCapivaraV1`. Especial: fechar os olhos e mastigar, com a laranja na
cabeça. Inclua uma `nadar` extra, com só a cabeça e o lombo acima de um plano d'água.

**A04 Galinha com 3 pintinhos.** Especial: ciscar e bicar o chão, com os pintinhos seguindo atrás.

**A05 Porco.** Especial: fuçar o chão e balançar o rabinho em mola.

**A06 Cavalo.** Especial: balançar a crina e bater a pata. O `andar` é em trote, também em diagonal.

### Lote 5 — Fundos dos demais canais (9 itens)

**F10 Oficina mecânica** (Motor Aberto):
- elevador com um carro genérico erguido;
- pilha de pneus, painel de ferramentas e porta de enrolar meio aberta.

**F11 Tesouraria à noite** (Grana Clara):
- porta redonda de cofre-forte aberta;
- guichês e caixas eletrônicos com telas acesas;
- luz quente.

**F12 Fazenda** (Campo em Camadas e Colheita 3D):
- celeiro, silo e lavoura em faixas;
- trator parado e curral com cerca;
- âncoras para animais do lote 4.

**F13 Mina subterrânea em corte** (Do Fundo da Terra):
- galeria escorada com trilho e vagonete;
- camadas de rocha coloridas em corte;
- lanternas penduradas balançando.

**F14 Ateliê de relojoaria** (Cronosfera):
- parede de relógios com ponteiros andando;
- engrenagens grandes girando no fundo;
- bancada com lupa.

**F15 Canteiro de obras** (Estrutura Viva):
- prédio em estrutura de vigas e pilares;
- guindaste girando devagar, andaime e betoneira girando.

**F16 Linha de envase** (Fábrica em Movimento):
- esteiras com frascos;
- braços robóticos fazendo ciclo;
- caixas empilhadas.

**F17 Laboratório de movimento** (Biomecânica em Foco):
- esteira de corrida, esqueleto articulado num suporte;
- câmeras de captura em tripés com luz piscando;
- colchonetes.

**F18 Bancada de protótipos** (Engenharia em 3D):
- impressora 3D imprimindo (a camada sobe);
- osciloscópio com onda andando;
- ferramentas e peças.

### Retrabalho dos lotes 1 a 5 (feito em 03/12, não refaça)

Já feito fora do Codex, junto com o refino do lote 6 (cores, cabelo e capacetes das pessoas), as orelhas do gato e
as âncoras de todos os fundos. Veja `reports/acervo-3d/retrabalho.md` e `retrabalho-folha.jpg`. Siga da fila a
partir de onde parou. A lista abaixo fica como registro do que foi pedido.


Revisão humana das folhas dos lotes 1 a 5. Os fundos F01, F02, F03, F04, F08, F09, F12 e F15 estão aprovados.
Os animais e as máquinas M001, M005, M009, M012 e M013 também estão aprovados. Refaça estes, seguindo as regras
**Identidade própria** e **O nome manda no clima** do Tipo 1. Mantenha arquivo, namespace e âncoras; mude
arquitetura, materiais e luz.

- **F05 Oficina do inventor** é uma casa, não um galpão.
  - Piso de tábua em dois tons de madeira; parede de tijolinho ou papel de parede claro com rodapé de madeira.
  - Forro de madeira com vigas.
  - Luz quente: lâmpada pendente e luminária articulada acesas.
  - Janela de madeira com vista para um quintal com árvore.
  - Prateleiras com potes, livros e objetos abertos.
  - Atrás do palco: a bancada de madeira com o móbile de engrenagens.
- **F06 Laboratório de óptica** é uma sala escura.
  - Paredes petróleo e escuro de detalhe; piso de epóxi cinza-escuro; cortina grossa num lado.
  - Mesa óptica com grade de furinhos.
  - Dois ou três feixes finos e brilhantes passando por lentes e pelo prisma, com o arco-íris na parede atrás do
    palco.
  - Luz fraca e azulada, e uma luz suave sobre o palco.
- **F07 Laticínio** é branco e inox.
  - Parede de azulejo branco com rejunte, piso claro com ralo e teto de laje com luminárias tubulares.
  - Tanques inox.
  - Porta da câmara fria com cortina de tiras e névoa saindo.
  - Luz fria.
- **F10 Oficina mecânica.**
  - Galpão de chapa ondulada (nervuras verticais) com a porta de enrolar grande aberta para a rua.
  - Piso de concreto com manchas de óleo e parede de pneus. O carro no elevador fica.
  - Luz neutra.
- **F11 Tesouraria à noite** tem de ser noite de verdade.
  - Janelas com vidro azul-noite e luzes da cidade.
  - Lambris de madeira e piso de mármore em placas alternadas.
  - Luz quente de luminárias e o brilho que sai do cofre aberto.
- **F13 Mina subterrânea** não mostra céu nenhum.
  - Galeria em arco de rocha (blocos irregulares em três tons de terra) e camadas de rocha em corte.
  - Escoramento de madeira, trilho com vagonete e lanternas balançando.
  - Veios de minério brilhando de leve.
  - O teto de rocha usa a técnica de painel visível só por dentro, para a câmera alta.
- **F14 Ateliê de relojoaria.**
  - Piso de tábua, papel de parede listrado e luz quente.
  - A parede de relógios, as engrenagens e a bancada com lupa ficam.
- **F16 Linha de envase** é uma sala limpa.
  - Paredes e piso claros azulados, teto baixo com dutos e luminárias quadradas.
  - Sem faixa de janelas e sem shed. Esteiras e braços robóticos ficam.
- **F17 Laboratório de movimento.**
  - Piso emborrachado azul-esverdeado com faixas de pista e espelho na parede.
  - Câmeras de captura em tripés com luz piscando e colchonetes coloridos da paleta.
  - O esqueleto fica. Teto acústico. Hoje ele está vazio e genérico.
- **F18 Bancada de protótipos** é um espaço de inventor.
  - Pegboard com ferramentas e estantes com caixas organizadoras coloridas.
  - Duas impressoras 3D (uma imprimindo) e quadro branco com rabiscos sem texto.
  - Piso de vinil cinza e luz neutra.
- **M002 Asa** precisa parecer asa de avião numa miniatura de 180 px.
  - Monte o perfil de verdade com `THREE.Shape` + `ExtrudeGeometry`: bordo de ataque arredondado, extradorso
    curvo, intradorso quase reto e bordo de fuga fino.
  - O corte mostra nervuras com o mesmo perfil e duas longarinas.
  - Aileron e flap articulam no bordo de fuga; o slat abre no bordo de ataque e aparece na vista `heroi`
    (gire o modelo se precisar).
  - Ar por cima mais rápido, com bolinhas mais espaçadas, e por baixo mais lento.
  - Indicador: uma seta de sustentação que cresce com o ângulo.

Depois do retrabalho, gere de novo as imagens e os vídeos desses itens (as imagens do relatório têm de sair do
código atual), a folha `reports/acervo-3d/retrabalho-folha.jpg` e o relatório `reports/acervo-3d/retrabalho.md`.
Pare e espere "segue".

### Lote 6 — Pessoas (6 itens)

**P01 Mecânica de aviação.** Refaça `MPProtoMecanicaAviacaoV1` no nível da arte conceitual (veja a lista do
Tipo 3).

**P02 Encanador.** Refaça `MPProtoEncanadorV1` no nível da arte conceitual.

**P03 Eletricista.** Refaça `MPProtoEletricistaV1` no nível da arte conceitual.

**P04 Figurante de oficina:** `carregar_caixa` e `apertar_parafuso`.

**P05 Figurante de laboratório e escritório:** `digitar` (com notebook) e `prancheta`.

**P06 Figurante de obra:** `empurrar_carrinho` (carrinho de mão parado que balança) e `varrer`.

### Lote 7 — Animais para curiosidades (9 itens)

- **A07 Gato:** especial, se esticar e lamber a pata.
- **A08 Abelha:** voa no lugar sobre uma flor que toca o chão; especial, pousar na flor.
- **A09 Ovelha:** especial, balir com a lã balançando.
- **A10 Preguiça:** pendurada num galho que sai de um tronco apoiado no chão; especial, virar a cabeça bem
  devagar.
- **A11 Arara:** num poleiro; especial, abrir as asas.
- **A12 Tatu:** especial, virar bola e desvirar.
- **A13 Formiga:** especial, carregar uma folha maior que ela.
- **A14 Tilápia:** nada sobre uma pedra; especial, abrir e fechar as guelras.
- **A15 Coruja:** num galho; especial, girar a cabeça e piscar um olho de cada vez.

### Lote 8 — Máquinas restantes dos canais críticos (13 itens)

- **M003 Trem de pouso retrátil:** amortecedor óleo-pneumático em corte, atuador e porta do compartimento.
- **M004 Hélice de passo variável:** cubo em corte, contrapesos e governador.
- **M006 Válvulas:** válvula gaveta e válvula de esfera, lado a lado, em corte.
- **M007 Caixa d'água:** boia e registro, ladrão e nível subindo e descendo.
- **M008 Sifão de pia e caixa de gordura:** em corte, com o selo d'água.
- **M010 Torno mecânico:** placa de três castanhas, carro e ferramenta tirando material.
- **M011 Prensa hidráulica:** cilindro em corte, pistão e manômetro.
- **M014 Nacele eólica em corte:** cubo e pás, multiplicadora, freio, gerador e anemômetro.
- **M015 Turbina Francis em corte:** caracol, distribuidor e rotor, com a água girando.
- **M016 Caldeira e turbina a vapor em corte** (Energia em Giro): fornalha, tubos de água virando vapor, a
  turbina de pás girando e o condensador devolvendo a água.
- **M017 Filtro de água em corte** (Canos e Fluxos): camadas de areia e carvão, sujeira se acumulando por cima
  e um manômetro de cada lado mostrando a diferença de pressão subir. Tem também a lavagem em contracorrente.
- **M018 Drenagem de chuva em corte** (Canos e Fluxos): grelha segurando folhas, caixa de passagem com areia no
  fundo e o cano levando a água embora.
- **M019 Redutor de engrenagens em corte** (Fábrica Aberta): pinhão e coroa, eixos de entrada e saída girando
  em velocidades diferentes, óleo e rolamentos.

Os itens M016 a M019 cobrem os assuntos que hoje só têm modelos primitivos nesses canais (vapor, filtragem,
drenagem e redutores). Com eles prontos, os primitivos podem sair da produção.

### Lote 9 — Reposição dos modelos que saíram da produção (8 itens)

Estes oito foram tirados das escolhas da produção por serem primitivos ou do estilo antigo, e os assuntos deles
continuam caindo na pauta. Cada um substitui um modelo antigo, que pode ser lido só para entender o assunto. Para achar o
antigo, procure o nome dele nas bundles, por exemplo `grep -l M02AspersaoV1 src/autoshorts/assets/expanded-models-v1/bundles/*.js`
(os outros: `M02PivoV1`, `M02BombeamentoRuralV1`, `M02RelesV1`, `M02EmbreagensV1`, `M02CardanV1`,
`M02ArticulacoesV1`, `ConfortoTermicoV1`). Leia sem alterar. O visual é o deste
documento, não o do antigo.

- **M020 Aspersor de impacto** (Campo em Camadas): braço batendo e girando aos pulos, jato em arco com gotas
  caindo, válvula que muda o alcance e o círculo molhado no chão.
- **M021 Pivô central, trecho em escala** (Campo em Camadas): duas torres com rodas, a treliça com os bicos e o
  motor de cada torre. Enquadre de perto: o antigo ficava minúsculo ao longe.
- **M022 Bombeamento rural** (Campo em Camadas): bomba submersa em corte num poço, cano subindo até a caixa
  d'água elevada e a boia desligando a bomba.
- **M023 Relé eletromecânico em corte** (Engenharia em 3D): bobina, núcleo, armadura que bate, contatos com uma
  faísca pequena e os dois circuitos, o fraco e o forte, com lâmpada.
- **M024 Embreagem em corte** (Motor Aberto): volante, disco, platô com as molas e o pedal com o garfo, mostrando
  quando está acoplada e desacoplada.
- **M025 Eixo cardan** (Motor Aberto): duas cruzetas e o eixo deslizante, girando com os eixos em ângulo, e um
  marcador mostrando a velocidade que oscila.
- **M026 Joelho em corte** (Biomecânica em Foco): fêmur, tíbia e patela com cartilagem, ligamentos e o músculo
  puxando pelo tendão. Use cores de anatomia suaves (osso creme, músculo coral fosco, ligamento branco suave).
- **M027 Parede e janela em corte** (Casa em Corte): parede com isolamento contra parede sem, vidro duplo contra
  simples, setas de calor entrando e dois termômetros.


## Lotes 10 a 20 — oito modelos por canal (a partir de 04/12/2026)

Hoje sete canais têm quatro opções ou menos e a mesma máquina volta a cada dois a quatro dias. Estes lotes levam
todos os canais a oito. A fila completa, com o código e o arquivo de cada item, está em
`docs/acervo-3d/FILA_8_POR_CANAL.md`. Todas são do Tipo 4 (Máquinas); o Lote 20 é voxel (regras abaixo).

### Regras novas (valem para estes lotes, além das do Tipo 4)

1. **Corte virado para a câmera de frente (+z).** A câmera de produção olha de frente ou de três-quartos. No
   lote 2, o turbofan e a asa mostravam só duas peças em detalhe porque o corte ficava de lado.
2. **Ensaio de visibilidade, obrigatório para cada máquina**, depois da conferência e da prévia:

   ```
   .venv/bin/python tools/acervo_admissao.py reports/acervo-3d/amostragem --ensaio --so <arquivo sem -v1.js>
   ```

   Ele monta a máquina como a produção e grava um episódio de teste com um plano de detalhe e um de conjunto
   por peça. Diz quais peças cada câmera vê e se passou na regra: **6 ou mais peças em detalhe**. Se der
   `FALHA`, abra as fotos em `reports/acervo-3d/amostragem/<id>/amostra/` e corrija. Tire da frente o que
   tampa, ponha de vidro (opacidade até 0.45) a peça da frente que esconde o assunto principal, ou vire o
   mecanismo. Rode de novo até `ok`. Cole as linhas do ensaio no relatório do lote.
3. **Proporção:** o mecanismo principal ocupa a altura (2 a 4) e a maior parte da base. Uma peça pequena perdida
   numa base grande não serve (o aspersor do lote 9 teve de ser aumentado 1,6 vez).
4. **Efeitos à parte:** água, ar, óleo, vapor, calor, faíscas, jato, cavacos e bolhas ficam em grupos próprios
   com esses ids (`agua`, `ar`, `oleo`, `vapor`, `calor`, `faiscas`, `jato`, `cavacos`, `bolhas`, `fluxo`). Eles
   não viram alvo de câmera.
5. **Determinismo:** toda malha recebe posição, rotação, escala e visibilidade em todo quadro, inclusive as que
   estão escondidas. Uma malha escondida que guarda a pose do quadro anterior reprova a conferência.
6. **Manual JSON:** `"channel_suggestion": ["<slug do canal>"]`. Em `"tags"`, primeiro 4 a 8 palavras de pauta
   (o que alguém pesquisaria, por exemplo "britador", "brita", "mineração"), e depois os ids das peças. O ensaio e
   a admissão leem o canal e as palavras daí.
7. **Formas orgânicas** (olho, coluna): volumes, não perfis extrudados planos. Um perfil plano visto de
   três-quartos vira papelão; foi o que aconteceu com o joelho do lote 9.

O ensaio é a única ferramenta de `tools/` que você pode rodar além da conferência e da prévia, e sempre com
`--ensaio` e a pasta `reports/acervo-3d/amostragem`. Ele não escreve em `src/`.

### Lote 20 — voxel (Tropa Pixel)

O canal tem identidade voxel. Nos seis itens do Lote 20:
- tudo é feito de cubos alinhados numa grade de 0.1, sem cilindros nem esferas;
- as cores seguem as dos modelos voxel do canal, que você pode ler (só ler) em
  `src/autoshorts/assets/expanded-models-v1/bundles/31c174eb3735621861f6bd349011d49fb96201ce25a69707d07f741d739e51e3.js`
  e `05ee62c239ddd9de14972cbbc0e06aa829b143fc89074efc5e2d19243623ddda.js`;
- o contrato, a base, o corte virado para a frente e o ensaio são os mesmos;
- o mecanismo é genérico: não copie nomes, itens, blocos ou mecânicas de nenhum jogo existente.

### Lote 10 — do-fundo-da-terra (6 itens)

- **M032 Perfuratriz de sondagem** (`mpm03032-perfuratriz-sondagem-v1.js`, do-fundo-da-terra): Broca diamantada girando, camadas de rocha, testemunho subindo no barrilete; indicador de profundidade.
- **M033 Britador de mandíbula** (`mpm03033-britador-mandibula-v1.js`, do-fundo-da-terra): Mandíbula móvel esmagando pedras, excêntrico e volante, regulagem da abertura; britas saindo.
- **M034 Bomba de petróleo (cavalo de pau)** (`mpm03034-bomba-petroleo-v1.js`, do-fundo-da-terra): Balancim, contrapeso, haste até a bomba no fundo do poço em corte, óleo subindo.
- **M035 Célula de flotação** (`mpm03035-celula-flotacao-v1.js`, do-fundo-da-terra): Rotor agitando a polpa, bolhas carregando o minério para a espuma, raspador.
- **M036 Peneira vibratória** (`mpm03036-peneira-vibratoria-v1.js`, do-fundo-da-terra): Telas em andares separando britas por tamanho, motor vibrador.
- **M037 Prospecção sísmica** (`mpm03037-prospeccao-sismica-v1.js`, do-fundo-da-terra): Caminhão vibrador, ondas descendo e refletindo nas camadas, geofones, sismograma.

### Lote 11 — prato-limpo (6 itens)

- **M038 Pasteurizador de placas** (`mpm03038-pasteurizador-placas-v1.js`, prato-limpo): Leite frio e quente trocando calor nas placas, tubo de retenção, válvula de desvio; termômetro.
- **M039 Autoclave de enlatados** (`mpm03039-autoclave-enlatados-v1.js`, prato-limpo): Cesto de latas, vapor entrando, pressão e temperatura subindo; manômetro.
- **M040 Extrusora de alimentos** (`mpm03040-extrusora-alimentos-v1.js`, prato-limpo): Rosca empurrando a massa, matriz, faca cortando, produto expandindo.
- **M041 Forno túnel de pães** (`mpm03041-forno-tunel-paes-v1.js`, prato-limpo): Esteira atravessando zonas de calor, massa crescendo e dourando; termômetros por zona.
- **M042 Desnatadeira centrífuga** (`mpm03042-desnatadeira-centrifuga-v1.js`, prato-limpo): Pilha de discos girando, creme saindo por um lado e leite magro pelo outro.
- **M043 Moinho de trigo de rolos** (`mpm03043-moinho-trigo-rolos-v1.js`, prato-limpo): Pares de rolos, peneira plana separando farinha e farelo.

### Lote 12 — casa-em-corte, campo-em-camadas (6 itens)

- **M050 Quadro de luz** (`mpm03050-quadro-luz-v1.js`, casa-em-corte): Disjuntores, DR, barramento; curto acende e o disjuntor desarma.
- **M051 Aquecedor solar de água** (`mpm03051-aquecedor-solar-agua-v1.js`, casa-em-corte): Placa no telhado, água subindo por termossifão, reservatório térmico.
- **M052 Caixa de descarga acoplada** (`mpm03052-caixa-descarga-acoplada-v1.js`, casa-em-corte): Boia, válvula de saída, sifão do vaso esvaziando.
- **M053 Aquecedor a gás de passagem** (`mpm03053-aquecedor-gas-passagem-v1.js`, casa-em-corte): Água fria entra, chama acende com o fluxo, serpentina quente.
- **M054 Fossa séptica com filtro** (`mpm03054-fossa-septica-filtro-v1.js`, casa-em-corte): Câmaras, lodo assentando, filtro e sumidouro.
- **M086 Biodigestor** (`mpm03086-biodigestor-v1.js`, campo-em-camadas): Esterco entrando, bactérias, gás subindo para o gasômetro.

### Lote 13 — cronosfera (5 itens)

- **M055 Prensa de tipos móveis** (`mpm03055-prensa-tipos-moveis-v1.js`, cronosfera): Tipos na rama, tinta, fuso descendo, folha impressa.
- **M056 Tear de cartões perfurados** (`mpm03056-tear-cartoes-perfurados-v1.js`, cronosfera): Cartões, agulhas escolhendo os fios, lançadeira.
- **M057 Trabuco de contrapeso** (`mpm03057-trabuco-contrapeso-v1.js`, cronosfera): Contrapeso caindo, braço girando, funda soltando a pedra.
- **M058 Telégrafo** (`mpm03058-telegrafo-v1.js`, cronosfera): Chave, eletroímã, fita marcando pontos e traços.
- **M059 Fonógrafo** (`mpm03059-fonografo-v1.js`, cronosfera): Cilindro, agulha nos sulcos, diafragma, corneta.

### Lote 14 — voo-por-dentro, colheita-3d (6 itens)

- **M060 Prato oscilante do helicóptero** (`mpm03060-prato-oscilante-helicoptero-v1.js`, voo-por-dentro): Rotor, prato inclinando, pás mudando o passo.
- **M061 Comandos de voo** (`mpm03061-comandos-voo-v1.js`, voo-por-dentro): Manche, cabos e polias, profundor e leme mexendo.
- **M062 Tubo de pitot e velocímetro** (`mpm03062-tubo-pitot-velocimetro-v1.js`, voo-por-dentro): Ar entrando, pressão dinâmica, ponteiro da velocidade.
- **M063 Pressurização da cabine** (`mpm03063-pressurizacao-cabine-v1.js`, voo-por-dentro): Ar do motor, válvula de saída, altímetro de cabine.
- **M084 Ensiladeira** (`mpm03084-ensiladeira-v1.js`, colheita-3d): Rotor de facas picando o milho, bica jogando no reboque.
- **M085 Debulhadora de milho** (`mpm03085-debulhadora-milho-v1.js`, colheita-3d): Espigas entrando, cilindro debulhando, grão e sabugo separados.

### Lote 15 — estrutura-viva, biomecanica-em-foco (5 itens)

- **M064 Ponte estaiada** (`mpm03064-ponte-estaiada-v1.js`, estrutura-viva): Torre, estais tensionados, carga passando; tração em cor.
- **M065 Arco com pedra-chave** (`mpm03065-arco-pedra-chave-v1.js`, estrutura-viva): Aduelas, compressão passando pelo arco, cimbre saindo.
- **M066 Amortecedor de massa no prédio** (`mpm03066-amortecedor-massa-predio-v1.js`, estrutura-viva): Prédio balançando, pêndulo no topo freando o movimento.
- **M067 Treliça sob carga** (`mpm03067-trelica-sob-carga-v1.js`, estrutura-viva): Barras em tração e compressão mudando de cor com a carga.
- **M087 Coluna lombar** (`mpm03087-coluna-lombar-v1.js`, biomecanica-em-foco): Vértebras, disco com núcleo, carga comprimindo, nervo.

### Lote 16 — lente-aberta (4 itens)

- **M068 Farol com lente de Fresnel** (`mpm03068-farol-lente-fresnel-v1.js`, lente-aberta): Lâmpada, anéis de Fresnel, feixe girando.
- **M069 Periscópio** (`mpm03069-periscopio-v1.js`, lente-aberta): Dois espelhos ou prismas, caminho da luz.
- **M070 Olho em corte** (`mpm03070-olho-corte-v1.js`, lente-aberta): Córnea, cristalino mudando de forma, retina; foco perto e longe.
- **M071 Fibra óptica** (`mpm03071-fibra-optica-v1.js`, lente-aberta): Luz refletindo dentro do núcleo, casca, curva.

### Lote 17 — fabrica-aberta (4 itens)

- **M072 Injetora de plástico** (`mpm03072-injetora-plastico-v1.js`, fabrica-aberta): Funil, rosca, aquecimento, molde fechando, peça saindo.
- **M073 Braço robótico** (`mpm03073-braco-robotico-v1.js`, fabrica-aberta): Seis juntas girando, garra pegando peça.
- **M074 Estampagem progressiva** (`mpm03074-estampagem-progressiva-v1.js`, fabrica-aberta): Tira de chapa avançando, estações cortando e dobrando.
- **M075 Serra de fita** (`mpm03075-serra-fita-v1.js`, fabrica-aberta): Fita girando nos volantes, peça avançando, cavaco.

### Lote 18 — grana-clara (4 itens)

- **M076 Caixa eletrônico em corte** (`mpm03076-caixa-eletronico-corte-v1.js`, grana-clara): Cassetes, separador, correias levando a nota até a boca.
- **M077 Leitor de cartão** (`mpm03077-leitor-cartao-v1.js`, grana-clara): Chip com contatos, tarja na cabeça magnética.
- **M078 Detector de cédulas** (`mpm03078-detector-cedulas-v1.js`, grana-clara): Luz UV, sensor magnético, nota boa e falsa.
- **M079 Tubo pneumático de banco** (`mpm03079-tubo-pneumatico-banco-v1.js`, grana-clara): Cápsula, soprador, desvios, chegada no caixa.

### Lote 19 — cidade-por-dentro (4 itens)

- **M080 Semáforo com sensor** (`mpm03080-semaforo-sensor-v1.js`, cidade-por-dentro): Laço no asfalto, controlador, ciclos das luzes.
- **M081 Elevador de prédio** (`mpm03081-elevador-predio-v1.js`, cidade-por-dentro): Cabos, contrapeso, motor, freio de segurança.
- **M082 Escada rolante** (`mpm03082-escada-rolante-v1.js`, cidade-por-dentro): Degraus em corrente, corrimão, motor, degrau virando.
- **M083 Transformador de poste** (`mpm03083-transformador-poste-v1.js`, cidade-por-dentro): Rede de média tensão, transformador, ramais das casas.

### Lote 20 — tropa-pixel (6 itens)

- **M044 Elevador voxel** (`mpm03044-elevador-voxel-v1.js`, tropa-pixel): Cabine, contrapeso, polia e motor em blocos; andares.
- **M045 Guindaste de torre voxel** (`mpm03045-guindaste-torre-voxel-v1.js`, tropa-pixel): Lança, carrinho, gancho levantando blocos, contrapeso.
- **M046 Esteira com separador voxel** (`mpm03046-esteira-separador-voxel-v1.js`, tropa-pixel): Itens em blocos andando e desviando por tipo.
- **M047 Vagonete com desvio voxel** (`mpm03047-vagonete-desvio-voxel-v1.js`, tropa-pixel): Trilhos, desvio mudando, vagonete levando minério.
- **M048 Ponte levadiça voxel** (`mpm03048-ponte-levadica-voxel-v1.js`, tropa-pixel): Contrapeso, correntes, tabuleiro subindo.
- **M049 Moinho de vento voxel** (`mpm03049-moinho-vento-voxel-v1.js`, tropa-pixel): Pás, eixo, engrenagens e mó moendo.

