# Melhoria incremental dos vídeos — roteiro de execução

Este arquivo é a lista de trabalho principal. Estado inicial: diagnóstico, sem mudança dos serviços, agendas ou episódios entregues. Referência visual: `canal/referencias/reel-analise-20261107/ANALISE.md` na Máquina. Lotes L01/L02 completos na biblioteca não significam que todos estejam validados ou ativos no runtime; conferir registro/hash antes de usar. Não confundir associações de pacotes com fontes únicas compartilhadas.

## Referências criativas aprovadas

- **C17F24C2, transmissão por polias.** Referência visual original. [Vídeo](</home/lpao/Desktop/assets/golden video model.mp4>)
- **Golden Medal · Cronosfera, “Por que a âncora libera um dente por tique?”** Edição de 20/11/2026 aprovada pelo usuário como referência de qualidade. A pergunta parte do apresentador, passa ao detalhe da roda de escape e da âncora e volta ao conjunto para mostrar o ritmo do mecanismo. Use essa sequência como referência de gancho, enquadramento e demonstração de causa e efeito. O cenário permanece como ponto de melhoria, especialmente a cobertura e a profundidade do fundo nos planos abertos. [Vídeo arquivado](/home/lpao/Desktop/assets/golden-cronosfera-2026-11-20.mp4)

## Método e limites

Uma mudança por comparação. Preservar vídeo, fonte e áudio anteriores; usar uma cópia do episódio. Não regenerar narração ao mudar apenas posicionamento/luz/câmera. Primeiro quadros representativos, depois trecho de 8–12s, depois episódio. Conferir em tamanho de celular. Sem publicação ou scheduler no ciclo de refino. Não editar motor/. Sem dependências novas salvo necessidade demonstrada.

Separar correção de cena, correção de recurso compartilhado e regra do gerador. Um erro particular não deve virar uma substituição textual global. Não aceitar colisão desconhecida só porque a revisão anterior passou. Diagnóstico conservador produz candidatos, não prova penetração nem ausência de problema. Compatibilidade com episódios anteriores por opt-in.

## 1. Posicionamento — prioridade atual

### P1. Diagnóstico e reprodução [CONCLUÍDO NO PILOTO]
- [x] Examinar o que o auditor já detecta: câmera/texto, presença de ator, movimento e determinismo.
- [x] Criar diagnóstico separado do episódio de polias, sem alterar o render ou a fonte.
- [x] Examinar quadros dos piores candidatos e registrar quais partes realmente atravessam o móvel.
- [x] Criar cópia de teste do episódio com a mesma narração, sem sobrescrever o original.
Entrega: spatial-baseline.json + imagens com tempo/plano e classificação humana. A posição observada da mecânica é [-0.94,0,0.38], enquanto a bancada padrão ocupa profundidade 1.55m. Não basta mover o ator para fora da caixa global: braço e alvo também precisam continuar coerentes.

### P2. Contrato espacial v1 [A FAZER — ARQUITETURA COMPARTILHADA]
Definir metros/+Y, transformação local/mundo, origem e piso; proxies sólidos separados por parte; apoios com superfície/normal/área útil; âncoras de encaixe; volume varrido ou amostras de movimento; relações permitidas de contato; capacidades e limitações. Grupos decorativos não devem virar um sólido que preenche o ambiente. Estimar bounds automaticamente é permitido para diagnóstico; não inventar suporte, alcance ou encaixe.
Entrega: schema, adaptadores para núcleo humano e duas famílias de recursos, exemplos e testes negativos. Não fazer 200 contratos manuais antes de aprovar esse contrato.

### P3. Composição por relações [A FAZER]
Relações iniciais: apoiado-em, ao-lado-de, alinhado-com, olha-para. Resolver em ordem de dependência e respeitar restrições rígidas. Preferir candidatos determinísticos em espaço livre; manter escala e geometria. Contato de mão exige adaptador compatível, nunca teletransporte da mão ou escala do braço para alcançar. Manter folga declarada e tolerância em metros; não usar um limite percentual universal para todos os corpos.

### P4. Auditoria temporal [A FAZER]
Reutilizar o auditor WebGL existente. Testar repouso, extremos de ação, instantes da timeline e retorno no tempo. Broad phase AABB -> confirmação por proxies mais precisos para candidatos. Exceções de contato limitadas ao par/partes/fase, nunca liberar ator inteiro contra cenário inteiro. Reportar IDs e volumes, tempo, plano, gravidade, hipótese e evidência. Sampling não garante ausência de colisões entre amostras; movimentos rápidos requerem amostragem adaptativa/volume varrido.

### P5. Correção e câmera [A FAZER]
Tentativas locais limitadas: deslocar/girar ator ou item móvel dentro de limites; recalcular alvo, alcance e câmera; revalidar tudo. Não mover bancada/mecanismo já montado sem suas dependências. Se não houver solução: simplificar interação para gesto sem contato ou encaminhar para revisão. Gerar diff e razão de cada ajuste. Não invocar modelo automaticamente para todo candidato.

### P6. Aceitação e escala [A FAZER]
Validar três composições: humano/móvel, mecanismo sem bancada e objeto apoiado em outra superfície. Testes negativos para penetração, falta de apoio, alcance impossível; positivos para objeto sob uma mesa, contato intencional e grupos rotacionados. Fazer A/B com mesmo áudio/câmera quando possível. Só após validar o núcleo, adaptar biblioteca em lotes pequenos.

## 2. Câmera e iluminação

- [ ] C1: plano declara assunto, pergunta visual, contexto obrigatório e informação que revela; movimentos motivados por isso.
- [ ] C2: enquadrar volumes dos sujeitos e trajetória; reservar região de texto; preservar eixo e orientação entre cortes.
- [ ] C3: distinguir close intencional de corte indevido; checar obstrução e câmera dentro de sólido. Nenhum ajuste de câmera substitui corrigir colisão.
- [ ] L1: medir baseline da oficina e criar três variações de luz com mesma cena/câmera.
- [ ] L2: principal motivada pelo ambiente, preenchimento contido, separação de fundo, sombras de contato, materiais/roughness.
- [ ] L3: exposição/gerenciamento de cor estáveis; avaliar assunto escuro ou estourado, sem impor uma luminância global para todo estilo.
- [ ] L4: medir custo RX590 por quadro e trecho; mais luzes com sombra só com benefício visual medido. Névoa/bloom opt-in e somente após verificar APIs e custo.
Aceitação: assunto legível no celular, materiais distinguíveis, chão/contato claros e benchmark documentado. Escolher orçamento de render a partir das medições, sem prometer custo fixo antes.

## 3. Narração Chatterbox — não legendas

- [ ] V1: guardar preset e referência aprovados como controle; comparar WAV puro e mix final.
- [ ] V2: mesmo trecho em pergunta, tentativa, descoberta e conclusão; ouvir dicção/ênfase/pausas separadamente.
- [ ] V3: testar segmentação por unidade de intenção, parâmetros e referência autorizada em experimentos controlados. Não assumir que pontuação repetida ou exaggeration maior resolve entonação.
- [ ] V4: normalização técnica/fonética só na síntese; preservar texto exibido e significado.
- [ ] V5: medir cortes, respirações, aceleração, truncamento e alinhamento após cada mudança; cache separado por configuração.
Aceitação humana: dicção sem regressão de s/x, pergunta perceptível, descoberta expressiva, sem corte ou mudança de significado. Sem regenerar episódio inteiro para cada teste.

## 4. Roteiro e direção automática

- [ ] R1: ficha por cena com problema, função narrativa, causa física, mudança visível, assunto e intenção de câmera.
- [ ] R2: gancho concreto -> tentativa -> consequência -> descoberta -> solução que responde à abertura; remover repetição que não acrescenta evidência.
- [ ] R3: escolher recursos por capacidade; não mandar a biblioteca inteira ao modelo. Contratos compactos e hashes, no máximo exemplos pertinentes.
- [ ] R4: separar plano narrativo, seleção de recurso e implementação; custo extra de múltiplas chamadas precisa ser medido antes de adotar.
- [ ] R5: avaliação fixa com três temas diferentes; comparar clareza, factualidade, interesse, viabilidade da cena, tokens, retentativas e tempo final.
- [ ] R6: aprendizado por classe de falha com teste de regressão; não acumular instruções contraditórias após cada incidente.

## Divisão de trabalho e avisos ao usuário

### Neste chat: trabalho técnico focal
Diagnosticar falhas concretas; contrato/protótipo pequeno; integrar ao auditor; testes de regressão; A/B e medições. Nenhuma autorização para iniciar dezenas de chamadas de modelos está implícita neste plano.

### AVISAR antes de tarefas repetitivas: outro chat
Depois de estabilizar schema, extrair medidas e adaptar descritores por família; catalogar compatibilidades; gerar variações de poses/presets; executar checklists de muitos pacotes. Entregar ao outro chat schema congelado, 1 exemplo aprovado, IDs de entrada, arquivos permitidos, validação, pasta de saída e relatório. Primeiro piloto de 3–5; depois lote maior. Não pedir “50 posições” genéricas: a posição depende da cena.

### AVISAR antes de decisões de alto reaproveitamento: modelo forte
Revisão do contrato espacial/solver e desenho final do prompt de narrativa+direção. Preparar evidências, exemplos bons/ruins, restrições de APIs, orçamento e critérios de aceitação. Usuário escolhe o modelo e o chat; não chamar modelos adicionais automaticamente. O prompt mestre só deve ser consolidado após capacidades espaciais/câmera estarem claras, para não prometer APIs inexistentes.

## Próxima entrega concreta
Concluir P1 e prototipar P2 com uma cena original preservada e uma cópia corrigida. Sem lote de 50/100 modificações, sem reescrever prompt mestre ainda. Só depois escalar.

## Baseline executado nesta rodada

Diagnóstico WebGL do episódio de polias: 55 quadros, 30 com candidatos de sobreposição AABB entre malhas do ator visível e o tampo sólido. Nenhum erro JavaScript. Evidência em `/home/lpao/Desktop/maquina-preguica-3d/videos/original-8344ce5de4bcf072f0146794/testes/spatial-baseline.json`. O diagnóstico não corrige a cena e não foi ligado como bloqueio de produção.

Reproduzir: `node tools/diagnose_spatial_layout.cjs /home/lpao/Desktop/maquina-preguica-3d /home/lpao/Desktop/maquina-preguica-3d/videos/original-8344ce5de4bcf072f0146794`. Usa o navegador e a timeline existentes; não chama TTS/modelos. A seleção do tampo pelo primeiro filho é específica deste fixture e precisa ser substituída por metadados explícitos antes de generalizar.

## Fix de posicionamento — primeira entrega

Contrato piloto e limites em ESPACO-V1.md. Implementados beside/placeOn, colisão por caixas orientadas de partes visíveis, apoio explícito e integração opt-in no auditor existente. Cópia de polias: 165 amostras sem falhas; fixture sem bancada com apoio de bloco: 45 sem falhas. Ambas determinísticas. P2–P6 têm implementação parcial de piloto; não considerar generalização final ou biblioteca inteira concluída. Próxima decisão de alto reaproveitamento: revisar contrato e semântica antes de adaptação em lote e prompt mestre. Nenhuma alteração de serviços ou publicação.

## Atualização após aprovação de produção incremental

Integração nas NOVAS autorias autorizada e implementada. Contrato espacial obrigatório,
checagem de cobertura dos atores e extensões instaladas pelo comando criar. Autoria
persistida anterior permanece compatível. Câmera/luz v1 também disponíveis no contexto
automático, com comparação visual e benchmark em CAMERA-LUZ-V1.md. Nenhuma adaptação
em massa de arquivos da biblioteca, publicação ou alteração de serviço no servidor.
Próximo ponto de avaliação: prévia depth e comportamento nos próximos jobs reais.

## Próxima sessão — prioridade definida pelo usuário

08/11/2026: focar somente na revisão de áudio (dicção, naturalidade, entonação e mix), com trechos curtos comparáveis e escuta humana. Manter o padrão visual aprovado. A produção segue com o Chatterbox atual até haver uma alternativa validada.
