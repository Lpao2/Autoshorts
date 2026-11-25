# Primeiro fix de câmera e iluminação integrado

## Resultado e evidência

A composição espacial aprovada foi mantida. fitCamera enquadra a caixa de volume
real dos assuntos em um retângulo vertical configurável. Considera aspecto, FOV,
profundidade e distância limite; usa tempo absoluto para pequenos movimentos.
Não escala modelos. Atores podem sair deliberadamente de closes de mecanismo.
A câmera inclui partes necessárias, não todo o cômodo. Deve ser chamada após a
pose/animação. Testes matemáticos verificam projeção dos oito cantos em ângulos
diferentes e retorno ao mesmo frame. Não garante ausência de oclusão, contato com
paredes ou estabilidade de enquadramento para qualquer animação futura.

API: K.direcaoVisualV1.fitCamera(camera,subjects,{direction,rect,fov,minDistance,maxDistance}).
subjects: Object3D, controlador .g ou Box3. rect normalizado left/top/right/bottom.
A luz usa K.direcaoVisualV1.applyLights({key,fill,rim,ambient,renderer},preset).
O pacote MPOficinaV1 expõe luzes={key,fill,rim}, sem mudar seu comportamento padrão.
As luzes e alvos permanecem na mesma árvore; não usar outro cenário simultaneamente.
O helper de luz assume as coordenadas originais do rig. Para oficina deslocada ou
rotacionada arbitrariamente, fornecer/adaptar rig compatível antes de usar presets.

## Comparação controlada

Mesma geometria, câmera, texto e áudio; três looks na cópia de teste, em
videos/polias-posicionamento-v1-teste/testes/looks/{original,depth,soft}/.
Três trechos de 10s cobrindo 19–29s do episódio, 1080×1920, 30fps. Áudio extraído
nessa mesma janela do MP4 existente. Nenhuma síntese ou nova autoria.

| Look | Principal | Preenchimento | Recorte | Ambiente | Execução da prévia |
|---|---:|---:|---:|---:|---:|
| original | 3.8 | 1.6 | 1.5 | .65 | 20.073s |
| depth | 3.7 | .8 | 1.15 | .38 | 19.898s |
| soft | 3.3 | 1.2 | .85 | .52 | 20.240s |

Também variam as posições das luzes conforme preset. Mesmos 176 draw calls e
80.830 triângulos no quadro de referência; uma luz principal com sombra em todos.
Nenhuma luz adicional, mapa maior, bloom ou pass de pós-processamento. Tempos
incluem navegador, prévias, screenshots JPEG, transferência e FFmpeg: não são
medição isolada de GPU. Diferença pequena de tempo não prova ganho de desempenho.

Inspeção: três looks no quadro 23s e depth em 5s; priorizado depth como ponto de
partida técnico, soft como alternativa para manter detalhes legíveis. Profundidade
é uma primeira melhoria de contraste; não equivale ao acabamento final da referência.
Cópia com novo enquadramento/look: 165 amostras sem falhas, determinística.
Fixture sem bancada: 45 amostras sem falhas, determinística.

## Produção automática

creative_episode inclui os contratos compactos, instala extensões antes da autoria
e grava direcaoVisual={version:1}. Review inclui hash da extensão na evidência.
O gerador recebe orientação para câmera e para usar depth/soft em rig compatível;
a escolha editorial é feita na autoria, não se força esse look em todos os canais.
O reparador de cenas recebe também esses contratos, sem chamada extra nesta rodada.
Verificação final registrada: 65 testes pytest relacionados passaram.
Contexto completo medido sem perfil: polias 144.793 bytes, pistão 145.889, lentes
135.618; abaixo dos 200KB. Perfil do canal pode alterar o tamanho e continua sujeito
ao mesmo limite. Não inclui toda a biblioteca de pacotes.

## Próximos refinamentos

Verificar oclusão/câmera dentro de volumes, estabilizar fit durante gestos e definir
intenção de enquadramento por plano. Melhorar penumbra/material e fundo conforme
retorno humano. Presets de outros ambientes devem usar seus próprios rigs. Antes
de adaptação repetitiva de dezenas de pacotes, avisar usuário para delegar lote.

## Fix do bounce após aprovação de câmera/luz

Causa identificada no motor/kit.js: K.render aplica senoides de rotação X/Y no
estilo redondo, mesmo depois da câmera definida pela cena. A pose é restaurada
APÓS o desenho, portanto medir somente K.camera depois de K.quadro escondia essa
oscilação. Há ainda re-enquadramento por caixas dos braços em movimento; a versão
anterior da cena também variava a direção por senoide.

Novas produções impõem direcaoVisual.cameraMotion=steady. A extensão intercepta o
momento do desenho e usa o quaternion planejado pela cena, mantendo estilo,
materiais e sombras; restaura o método do renderer em finally. Nada em motor/ foi
editado. Sem steady, os episódios antigos continuam com comportamento anterior.
Novas autorias também recebem instrução para capturar frameBounds na montagem,
com envelope das poses/trajetórias, e usar esse volume por plano. Não se usa filtro
acumulando o frame anterior; seek continua determinístico. A montagem precisa
considerar extremos reais: padding sozinho não garante cobertura em qualquer cena.

Teste real de 300 frames em 19–29s:
- Antes: rotação extra máxima no draw 0,2446316°; passo máximo de posição dentro
  do mesmo plano ~0,02818m.
- Depois: rotação extra ~0,0000024° (precisão numérica); passo máximo ~0,00547m.
O segundo número inclui movimentos intencionais e a composição mudou; não é uma
métrica universal de estabilidade. A redução de jitter angular foi medida antes
do desenho e independe do quaternion restaurado pelo kit depois.

Nova cópia preservando os testes anteriores:
/home/lpao/Desktop/maquina-preguica-3d/videos/polias-camera-estavel-v1-teste/.
Prévia de 10s: testes/looks/depth/camera-luz-19s.mp4, validada com FFprobe/FFmpeg.
165 amostras da timeline passaram sem falhas e com determinismo. Regressões unitárias
cobrem pose no draw, preservação de redondo, restauração do hook em erro e envelope
fixo independente do movimento do ator. 65 testes relacionados passaram.

Iluminação aprovada foi consolidada: novas autorias gravam lightingPreset=depth;
oficina.atualizar aplica esse look automaticamente quando o contrato está presente.
Outros ambientes continuam exigindo rig compatível; não recebem oficina implícita.
