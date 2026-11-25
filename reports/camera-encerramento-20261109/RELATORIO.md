# Câmera estável e encerramento — 09/11/2026

## Causa comprovada
O ajuste anterior usava caixas e centros dos objetos animados no momento do draw para decidir profundidade, intensidade do pedestal e zoom. Mudanças de visibilidade ou de limites da caixa trocavam o objeto usado como referência e o conjunto de cantos de proteção. Na casa, a amostragem de 1.337 frames a 15 Hz encontrou um salto de correção de 0,169 m numa amostra e variação de zoom de 0,083. A orientação era restaurada depois do draw, mas os valores de correção mudavam no próximo quadro, produzindo bombeamento vertical.

## Correção compartilhada
fitCamera agora incorpora direção/retângulo vertical e aproximação no enquadramento do envelope fixo fornecido pelo plano. Zoom é representado no FOV real (mínimo 20 graus), incluído na pose interpolada de continuous-v1. O renderer não recalcula altura ou zoom usando mãos/partículas por quadro. K.enquadrar/K.filmar recebem a compensação via espaço superior antes das verificações nativas de obstáculos. O helper portraitBias legado permanece disponível por compatibilidade, mas não é usado automaticamente e o prompt proíbe duplicá-lo por quadro.

Medição no mesmo episódio: segunda diferença máxima da posição vertical caiu de 0,2173 para 0,01938 por amostra (~91%). Movimentos grandes intencionais continuam; não se trata de congelar a câmera. A correção adicional no draw e o zoom adicional por quadro passaram a zero. Estes números verificam a causa medida; não garantem ausência de todos os problemas artísticos futuros.

## Encerramento obrigatório nas novas materializações
O produtor acrescenta à última fala, após a conclusão, “Gostou do conteúdo e quer saber mais sobre [tema]? Segue a gente!”. A autoria informa encerramento.tema curto; há fallback seguro “esse tema”. O schema externo e os IDs/quantidade de planos são mantidos. O convite entra ANTES da síntese, portanto voz, duração medida, legendas e QA incluem o texto. O prompt reserva 6–9 segundos dentro do orçamento e não duplica o convite.

A extensão chama o cartão NATIVO K.cartaoSeguir usando @ e logo do canal vinculado. O início vem da palavra real medida da timeline (Gostou/Enjoyed/Te), não de um tempo estimado. Rótulos concorrentes são ocultados durante o cartão; scrub antes/depois recompõe o estado. Sem cue medido, a revisão falha. Não foi criado som adicional.

## Evidência
- Imagens reais abertas em 1s, 69,13s e 90s.
- Dois trechos silenciosos de 10s, render em 30,525s e 26,720s.
- A prévia de encerramento usa tempos simulados SOMENTE para testar o cartão visual; não contém nova narração. A produção real usa os tempos de TTS/ASR.
- Revisão nativa + auditoria densa/editorial passou sem reparos ou modelos adicionais.
- Teste real de navegador confirmou logo, @, botão Seguir/Seguindo e visibilidade determinística em seek aleatório.
- Os MP4s entregues de Casa e Voo não foram substituídos. Demonstração separada, sem importação/agendamento.

## Artefatos
/home/lpao/Desktop/maquina-preguica-3d/videos/teste-camera-encerramento-v2-20261109/testes/camera-estavel-32s.mp4
/home/lpao/Desktop/maquina-preguica-3d/videos/teste-camera-encerramento-v2-20261109/testes/encerramento-cartao-84s.mp4

## Papel da Máquina
A Máquina Preguiça continua como runtime local: motor/kit.js, motor/render.js, Three.js, navegador e FFmpeg. AutoShorts monta roteiro/cena, aplica extensões canal/pecas, aciona render e coordena QA, entrega, fila e publisher. Chatterbox fornece a voz local. Nenhum arquivo motor/ foi alterado.

- 70 testes direcionados passaram; Ruff passou. Integração materialize também conferida: texto final e plano do cartão são gravados no roteiro de produção.
