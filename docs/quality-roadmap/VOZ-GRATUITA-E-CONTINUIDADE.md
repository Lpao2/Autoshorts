# Correção de presença e próximo benchmark de voz gratuito

## Personagem que desaparecia: corrigido

A fonte reiniciava mecanica.g.visible=false em toda frase. Planos técnicos não
chamavam atuar(), portanto a personagem sumia no primeiro frame da aproximação,
antes de sair do campo visual. Esse reset fazia sentido em cortes independentes,
mas contradizia a continuidade física da nova câmera.

Novas autorias recebem direcaoVisual.actorContinuity=physical. A extensão mantém
visíveis as raízes reais de CENA.atoresNarrativos e K.bonecos. A câmera/oclusão
física define o que aparece; um close não remove o ator do mundo. Desaparecimentos
intencionais por corte exigem lifecycle explícito, evento em tempo absoluto e
corte declarado com motivo. Pais invisíveis e eventos inválidos geram issues no
auditor. O comportamento anterior permanece nos episódios sem o novo contrato.

Foi encontrado outro detalhe: olharPara no núcleo v1 restaura a pose completa.
Encadeá-lo depois de atuar apagava os gestos. Na cópia corrigida usar atuar com
alvo e manter uma pose de observação contínua antes/durante o close, sem reset a
cada frase. O contrato de autoria registra essa restrição; não foram alterados
os 38 personagens nem o núcleo original.

Cópia: /home/lpao/Desktop/maquina-preguica-3d/videos/polias-presenca-continua-v1-teste.
165 amostras WebGL passaram com determinismo; revisão nativa e política editorial
completa também passaram (somente as 10 heurísticas de câmera já previstas foram
classificadas). As duas correções iniciais de personagem parado foram resolvidas
pela pose de observação coerente, sem ampliar a política de aceitação. Regressões
cobrem persistência, actors nativos, eventos de corte, seek e pai invisível.
76 testes pytest relacionados aprovados. Prévia 22–32s, 1080×1920, 30fps, 10s, áudio
existente; produção da prévia levou 20,004s incluindo navegador/captura/FFmpeg.
Sem publicar nem sobrescrever o episódio original.

## Voz: opções selecionadas por capacidade e licença

Objetivo: narração profissional em pt-BR, sem cobrança por caracteres/API, rodando
localmente. Isso não garante equivalência ao ElevenLabs em toda frase. Avaliar
qualidade por escuta humana; ASR completo não prova naturalidade.

### Primeiro candidato: Qwen3-TTS 1.7B VoiceDesign

Português entre as línguas documentadas; criação de voz por descrição, com licença
Apache-2.0. Pode criar uma identidade original (por exemplo, narrador masculino
brasileiro educativo), sem usar amostra da Lotus. Sotaque brasileiro, prosódia e
estabilidade precisam ser verificados, não inferidos da etiqueta “Portuguese”.
VoiceDesign, Base e CustomVoice têm interfaces/capacidades diferentes: não presumir
que Base aceita todas as instruções de atuação de outras variantes. Conferir a
operação de manter a identidade em episódios longos antes de integrar.

Fontes primárias:
- https://github.com/QwenLM/Qwen3-TTS
- https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign

### Segundo candidato: Chatterbox Multilingual PT-BR

Finetune oficial especializado em português brasileiro, licença MIT. Não é o mesmo
checkpoint multilingue antigo carregado pelo worker 0.1.7. Loader/tokenizador e
decoder compatíveis devem ser preparados separadamente. Faz sentido como controle
pela proximidade com o adaptador atual, mas ganho de naturalidade local ainda não
foi demonstrado.

Fonte: https://huggingface.co/ResembleAI/Chatterbox-Multilingual-pt-br

### Kokoro e outros candidatos

Kokoro permanece referência leve/fallback; usuário já considerou a naturalidade
insuficiente. Não insistir nele como teto de qualidade. F5-TTS original não foi
priorizado: código MIT, mas pesos base CC-BY-NC segundo o repositório oficial,
o que exige outra análise para canais comerciais.
Fontes: https://huggingface.co/hexgrad/Kokoro-82M e https://github.com/SWivid/F5-TTS.

## Caminho de teste

1. Ambiente separado, mantendo worker atual e configuração aprovada recuperáveis.
2. Planejar memória antes de carregar modelos: Ryzen 7 3700X, 32GB RAM, RX590; no
   momento da auditoria havia ~8,7GiB disponíveis e swap ocupada. Testar um modelo
   por vez; não competir com produção ativa. Os TTS atuais estão configurados em
   CPU. Não prometer aceleração da RX590 para novos backends antes de verificá-la.
3. Mesmo roteiro curto de pergunta/resposta, explicação técnica e trecho narrativo;
   voz original com descrição consistente; referência autorizada quando necessária.
4. Guardar WAV bruto, seed, parâmetros, versão, hashes e tempo/memória/CPU. Escuta
   para dicção, sotaque, entonação, ritmo e consistência; conteúdo/truncamento em
   validação separada. Sem aceleração artificial no primeiro comparativo.
5. Comparar com o controle Chatterbox atual. Escolher qualidade e capacidade diária,
   não só uma frase bonita. Só então adaptar motor, cache, QA e perfil de canal.

Nesta rodada houve pesquisa e preparação do plano; Qwen e o novo checkpoint PT-BR
não foram instalados nem tiveram performance medida. Nenhum crédito ElevenLabs
foi consumido e nenhum serviço premium foi usado. “Gratuito” aqui significa sem
cobrança de serviço/modelo por narração; continua existindo uso do computador e energia.
