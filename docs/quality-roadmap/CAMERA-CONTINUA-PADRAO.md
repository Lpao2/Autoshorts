# Câmera contínua por padrão — 08/11/2026

A nova autoria de todos os canais usa `direcaoVisual.transitions="continuous-v1"`.
A regra está no materializador comum, no contexto de autoria e no contexto de reparo.
O produtor cria um processo por episódio, portanto as próximas autorias carregam a
alteração sem reiniciar serviços. Roteiros já materializados e episódios concluídos
mantêm sua montagem; nenhum MP4 existente foi refeito.

## Comportamento

`canal/pecas/autoshorts-camera-continuity-v1.js` calcula poses dos planos vizinhos
sem desenhar quadros extras e interpola posição, orientação e FOV por tempo absoluto.
A passagem fica centrada na troca de frase, normalmente durante 1,2 segundo; encurta
quando os intervalos vizinhos exigem. A cena é restaurada ao instante solicitado
antes de desenhar. Não depende do quadro anterior e não acrescenta bounce.

Novo estado do mesmo mecanismo, novo rótulo, pergunta, resposta ou novo plano não
justificam corte. Planejar também a animação física: interpolar a câmera não anima
uma tampa nem impede que um código de cena teletransporte um objeto.

Cortes precisam de seleção editorial explícita no `CENA.montar`:

```js
CENA.cameraEditing = {
  version: 1,
  plans: { detalhe: {
    shot: 'explicacao', intent: 'aproximar',
    reason: 'O movimento revela o contato entre as duas peças.'
  } },
  cuts: [{
    time: inicioDoOutroLocal,
    kind: 'strategic',
    category: 'tempo_local',
    reason: 'A história avança para outro local após o teste na oficina.'
  }]
};
// Opcional: sólidos reais que a câmera precisa evitar.
CENA.cameraObstacles = [parede, armario.g];
```

Categorias: `tempo_local`, `revelacao_oculta`, `comparacao_incompativel`,
`trajeto_obstruido`. Razão concreta com pelo menos 20 caracteres e tempo válido.
A orientação editorial é normalmente 0–2 cortes em 45–80s; não há uma quota cega.
Cortes sem classificação válida viram transição e aparecem em `converted_cuts`.
Eventos que ocultam personagens só podem coincidir com cortes aprovados.

## Verificação

A auditoria registra pedidos, montagem efetiva e medições antes/depois da fronteira.
Falha em saltos não autorizados e câmera dentro de sólidos declarados na amostragem.
Mantém as verificações de enquadramento, objetos, legendas, colisões e atuação.
O hash da extensão participa da validade da revisão. Revisor não pode liberar
falhas geométricas usando a exceção de mesma câmera/câmera estática.

A verificação de trajetória é amostrada e depende de sólidos declarados; não é
planejamento de rota automático nem prova de ausência de toda oclusão. Mudanças
internas à frase devem ser contínuas por tempo absoluto, ou declarar o corte para
que a camada o trate. Cortes estratégicos ainda exigem julgamento editorial.
Split-screen não é suportado durante essas transições e gera erro explícito.

## Evidência

Cena isolada: `videos/polias-transicoes-padrao-v1-teste/`.
Três PNGs antes/meio/depois e `testes/posicionamento.mp4` (10s, 1080×1920/30fps).
O trecho reutiliza áudio de referência já existente; não sintetiza nova voz.
Relatório real: `testes/visual-dense.json`; revisão nativa: `testes/revisao.txt`.
165 amostras nos planos, 10 fronteiras contínuas, zero falhas, seek determinístico.
O corte antigo não classificado em 42,73725s foi convertido em afastamento suave.
Render do trecho: 25,704s. Teste negativo injetou salto de 2m e foi reprovado.

Integração já instalada no principal e verificada nos contextos dos 19 canais:
144.016–173.380 bytes, todos abaixo de 200.000. Nenhuma chamada de modelo adicional.
Relatório e checksums do episódio #425 preservado:
`reports/camera-continuity-20261108/`.
