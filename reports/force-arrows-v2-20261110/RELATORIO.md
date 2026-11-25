# Flechas de força v2

Causa da imagem: o laboratório de rewind não declarava direcaoVisual.annotations, portanto sua ArrowHelper continuava com linha WebGL de1px. As cabeças eram malhas, mas a haste era uma linha quase invisível. Não era alteração da voz.

Correção geral AutoShorts:
- materialize declara readable-v2 nas próximas autorias.
- Cenas continuous-v1 também recebem a política quando a flag não foi declarada; false/legacy desativa explicitamente.
- ArrowHelper usa cilindro sólido espesso, cabeça proporcional e marcador claro que percorre a haste por tempo absoluto (0,8ciclos/s). Ponto, orientação e comprimento do vetor permanecem fixos. Não pulsar força nem mover câmera para chamar atenção.
- K.seta agora utiliza o mesmo renderer nas cenas opt-in, mantendo controlador em/esconder. Conteúdo legado fora da política mantém API anterior.
- Imagem óptica: annotationKind=optical-image desliga o marcador sem alterar alturas/inversões; mpArrowMotion=false mantém seta estática quando necessário.
- Autor recebe instrução para usar os helpers, em vez de cones/linhas soltos. Malhas arbitrárias de terceiros não são identificadas automaticamente como flechas.
- Assinatura da extensão entrou na evidência visual e na revisão de reparos, evitando reutilizar QA antigo após mudar o desenho.
- Movimento do marcador NÃO é aceito como prova de que a máquina se moveu: o auditor exclui glyphs adaptativos e acompanha transformação/comprimento reais do vetor.

Validação:
- TestesJS: haste sólida, tempos repetíveis, pontas preservadas, mudança direcional, óptica sem movimento, cobertura de K.seta, flag ausente, opt-out legado e independência entre animação do marcador e movimento físico.
- Regressões de direção, materialização, rewind e revisão visual passaram; Ruff/sintaxeJS passaram.
- Laboratório anterior preservado. Nova cópia lab-rewind-causal-setas-v2-20261110 reutiliza exatamente o áudio já existente, sem TTS nem modelos pagos.
- Prévia10s em testes/posicionamento.mp4, recorte24–34s do laboratório. Render20,942s, trêsimagens sem erros; QA completo de estados151quadros e determinismo passou no driver do laboratório. Imagem06aberta e examinada: haste e marcador visíveis.

Arquivos: assets/annotation-readability.js; visual_direction.py; creative_episode.py; visual_repair.py; original_cycle.py; assets/visual-audit.js; testesJS/annotation_readability.cjs, testes de direção/materialização. Extensão atualizada em canal/pecas; motor/ inalterado. Nenhuma publicação, reinício de serviço ou ativação de rewind automático.
