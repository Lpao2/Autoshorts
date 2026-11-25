# M02.018 — Transmissões diferenciais | 1.0.0
Candidato modular Cozy industrial: diferencial aberto simétrico de dois satélites e variante com bloqueio positivo por pino. Reutiliza sem alterações a malha cônica de M02.004 v1.0.0. O modelo não substitui qualquer pacote existente. Auditoria: li o código, a interface pública e o manifesto dos pacotes M02.004 e M02.017 disponíveis; pesquisei referências da biblioteca mãe, mas não pude acessar sua árvore real ou comprovar ausência de um diferencial existente. Revisão de duplicidade obrigatória antes do registro.

## Integração não destrutiva
1. Extraia o ZIP em staging. Rode `python3 integrar.py --motor ~/Desktop/maquina-preguica-3d --biblioteca ~/Desktop/Biblioteca-Visual-3D` (somente auditoria de nomes e conteúdo). Compare também mecanismos de transmissão veicular. Não registra catálogo, não toca em motor/ e não modifica os pacotes existentes.
2. Após revisão, acrescente `--confirmar`. Se M02.004 estiver ausente, use também `--instalar-dependencia` para copiar a versão fornecida. Um arquivo existente com hash diferente ou link simbólico bloqueia a instalação. Não remova uma instalação existente para contornar o conflito. Carregar ambas as extensões antes da factory; a ordem entre elas não importa enquanto não se chamar a factory.
3. Prévia: `npm install`, `npm test`, `npm run test:runtime`, `python3 tests/integracao.test.py`, `npm run serve`; navegador em `http://localhost:8765/demo/`. Three.js 0.160.0 fixo; sem dependências de execução adicionais. Cena da Máquina em `videos/m02-018-demo/cena.js` é exemplo de staging, não copiada automaticamente.

## API pública
`K.MPM02DiferenciaisV1` (IIFE com window.K/window.THREE). `criar(op)`, `criarAberto(op)`, `criarBloqueavel(op)`, `dimensoes(op)`, `cinematica(t,op)`. Registro apenas; não insere na cena nem muda luz/câmera. Retorna `{g,pecas,dimensoes,pontos,ponto,atualizar,estado,descartar}`. `g` deve ser adicionado pelo chamador. `descartar()` remove e libera recursos próprios. `estado()` retorna o último estado calculado. `dimensoes` e `cinematica` são puras.

| Opção construtiva | Padrão | Domínio |
|---|---|---|
| tipo | bloqueavel | aberto, bloqueavel |
| zLateral / zSatelite | 28 / 20 | pares de 18 a 56; zSatelite ≤ zLateral ≤ 2*zSatelite |
| modulo | 0.004 | 0.001–0.02 m |
| escala | 1 | 0.001–1000, visual |
| posicao / rotacaoY | [0,0,0] / 0 | metros / radianos |
| cores | paleta interna | direita, esquerda, satelite, porta, tampa, aco, bronze, marca, lock |

`atualizar(t,frame)` recebe t em segundos e controles absolutos:
- `rpm` (40, sinal permitido), `deltaRpm` (15, sinal permitido), `direcao` (±1), `velocidade` (1, multiplicador ≥0), `fase` (0 rad, fase comum do porta).
- `modo`: manual (delta arbitrário), reta (delta=0), curva (delta=rpm*curvatura, padrão .45, faixa [-1,1]), esquerdaParada (delta=rpm), direitaParada (delta=-rpm). Não são modelos de dinâmica do pneu.
- `estado`: normal, bloqueado (somente bloqueável, delta=0), travado (tudo parado). Bloqueado é uma configuração já engatada, não simulação de engate em movimento. Alterações de parâmetros recalculam a pose desde t=0; para continuidade temporal use trechos com fase ajustada ou cortes de câmera. `rpmEsquerda`, `rpmDireita`, `rpmPorta` são sinalizados no mesmo eixo global Z; `rpmSatelite` é relativo e no eixo local de cada satélite.
- `vista`: montado, corte (remove o painel nomeado janelaFrontal, que acompanha o porta), transparente (carcaça). `explodir` 0–1, `marcadores` boolean, `destaque` e `ocultar` arrays de IDs, `isolar` ID ou null, `opacidade` mapa ID→0–1 e `deslocamentos` mapa ID→[x,y,z] no pai local. Explosão é ilustração: não simula sequência de manutenção.

IDs: planetariaDireita, planetariaEsquerda, satelite1, satelite2, semiEixoDireito, semiEixoEsquerdo, pinoSatelites, tampaDireita, tampaEsquerda, janelaFrontal, janelaTraseira, flangeEntrada. Bloqueável acrescenta flangeBloqueio, guiaBloqueio, pinoBloqueio. IDs em `pecas` são grupos; não dependa da ordem dos filhos. Pontos: centro, entrada, direita, esquerda, contato, apoio. `ponto(id)` retorna a posição mundial da referência nominal, não acompanha giro, explosão ou deslocamentos; `contato` é referência em repouso. Eixo global local Z (positivo = direita), Y para cima; origem no ápice comum. `apoio` é referência inferior nominal, não pé de sustentação (a montagem real pede mancais externos). Escala é visual, não altera relações físicas.

```js
const obj=K.MPM02DiferenciaisV1.criarBloqueavel({rpm:40,escala:4});
K.scene.add(obj.g);
obj.atualizar(t,{modo:'curva',curvatura:.5,vista:'corte',destaque:['satelite1']});
// 40 RPM porta; 20 esquerda; 60 direita.
```

## Física e limites
Com engrenagens laterais idênticas: `ωE+ωD=2ωC`, `ωD=ωC+Δω`, `ωE=ωC−Δω`. Em relação ao porta, as duas laterais têm velocidades opostas no eixo comum; os satélites giram localmente a `−Δω*zLateral/zSatelite`. O número par de dentes facilita compatibilidade nominal de fase nos quatro contatos. A geometria de cone usa o ápice comum e dentes cônicos aproximados do M02.004: não validada como perfil conjugado fabricável. A entrada é o flange ligado ao porta; não há coroa/pinhão hipóide, redução final, pneus, carcaça externa fixa ou rolamentos detalhados. Tampas, estrias implícitas, mancais lisos e pino de bloqueio são estilizados; o pino representa o princípio de travamento e não um acionador automotivo comercial. Não há dinâmica de torque, atrito, escorregamento, cargas ou durabilidade. Não implica que uma roda parada cause necessariamente o dobro da velocidade em toda situação real; vale para porta a rotação constante, diferencial aberto ideal. Não usar como projeto de fabricação.

## Validação
12 testes Node do núcleo aprovados, incluindo 1.803 poses de cinemática e 1.448 fases nominais de contato, verificação de índices das malhas herdadas e limites dimensionais. 5 testes de integração aprovados. Teste real Three.js não iniciou (MODULE_NOT_FOUND); não houve render WebGL, validação estética, teste de colisões 3D ou integração no motor. Ver TESTES.txt e PLANO-DEMO.md.
