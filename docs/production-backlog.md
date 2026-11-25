# Afazeres — fábrica automática Máquina Preguiça + AutoShorts

- [x] Etapa 1: contrato versionado e configuração de produção por canal, validação, persistência e CLI; perfil inicial local Engenharia em 3D.
- [x] Etapa 2 (implementação local): planejador Gemini com perfil editorial, histórico da base AutoShorts, temas reservados, deduplicação e receitas viáveis. Ver docs/topic-planner.md.
- [x] Validar modelo/preço e testar uma chamada Gemini real autorizada: p04-gemini-real-001 em AWAITING_SCRIPT, 3,92s, US$ 0,000882 estimados; replay sem nova chamada.
- [x] Orquestrador editorial central e timer instalados, encadeando tema → roteiro remoto → fila de produção → revisão; ciclo existente #353 adotado sem duplicação.
- [x] Gemini do planejador liberado sem teto local por autorização do usuário; consumo e proteção contra duplicação preservados.
- [ ] Definir modelo/limites do roteirista e ativar chamadas apenas depois das melhorias e teste; sincronizar histórico direto do YouTube quando houver vídeos fora da base.
- [ ] Realizar primeiro ciclo integral com chamadas reais ao Gemini e ao roteirista automático após configuração de consumo. Até aqui, fluxo completo testado com clientes simulados e integração real de acompanhamento #353.
- [x] Etapa 3 — estrutura base: contrato de roteiro/cenas, persistência, importação, exportação e adaptador Codex CLI, sem fallback API. Login ChatGPT confirmado; 85 testes no conjunto. Ver docs/script-writer.md.
- [ ] Ativar/testar uma chamada real do roteirista com política de consumo definida; limites de saída do CLI são observados após uso, sem presumir teto de assinatura.
- [x] Etapa 4 — estrutura: adaptador de pacote no worker, voz/metadados por roteiro, entrega SSH e timer automático de roteiros prontos.
- [x] Produção real mp3d-script-a3b67d07d364ca047aedf220 validada, publicação #353 READY_FOR_REVIEW; 14 falas novas, uma renderização, retomada de QA sem regenerar áudio. Ver docs/script-worker.md.
- [x] OAuth central conectado e validado para Engenharia em 3D; credencial no diretório do publisher operacional.
- [ ] Etapa 5: ativar agenda/publicação após melhorias e teste completo, com recuperação e prevenção de duplicações. Cadência proposta: um vídeo por dia às 19h, ainda desativada.

## Qualidade Chatterbox — antes de ampliar a cadência

- [x] Localizar os WOW do #353 nos pulsos extras dos WAVs originais das frases6/14; comparação sem pulsos e bloqueio preventivo adicionados. Ver p15/RELATORIO.md no workspace de integração.
- [ ] Validar por escuta a cópia sem WOW e a entonação da voz nova em pergunta/resposta.
- [ ] Refinar a voz ainda percebida como um pouco esquisita no #353; preservar a configuração atual durante a construção da automação.

- [ ] Melhorar a naturalidade e dicção em português brasileiro ao máximo comprovável: comparar referências autorizadas, narradores, seeds, pontuação, segmentação e parâmetros em amostras pequenas.
- [ ] Investigar troca de S por X, termos técnicos e truncamentos; manter dicionário de pronúncia e texto original das legendas.
- [ ] Avaliar velocidade moderada, silêncio e sincronização por escuta humana; registrar configuração vencedora e regressões. Não presumir que aumentar expressividade sempre melhora.
- [ ] Medir CPU/GPU e latência; testar otimizações compatíveis com RX590 sem comprometer voz ou estabilidade. Sem prometer uso de GPU não suportado.

## Consumo mínimo do roteirista — antes do primeiro ciclo pago

- [ ] Medir tokens e custo real por roteiro; não usar conversão presumida de porcentagem do limite de cinco horas para tokens.
- [ ] Usar contrato compacto, receitas e instruções reutilizáveis; enviar somente contexto editorial/histórico relevante, sem repositório ou logs inteiros.
- [ ] Reaproveitar roteiros/artefatos e aplicar correções pontuais; limitar tamanho, tentativas e chamadas, com retomada sem repetir etapas concluídas.
- [ ] Comparar qualidade e custo de modelos/modalidades autorizados; impor teto por vídeo/dia e tokens antes da chamada, com registro e interrupção ao atingir o limite.

## Revisão final de eficiência — quando o fluxo completo estiver pronto

- [ ] Auditar tema → roteiro → voz → cenas → render → legendas → transferência → publicação.
- [ ] Medir tempo por etapa, custo por vídeo, CPU/GPU/RAM, armazenamento e taxa de falhas/retrabalho com casos frios e cache.
- [ ] Medir ganho de sobrepor narração do próximo vídeo com renderização do anterior, respeitando limites de recursos.
- [ ] Revisar caches, duplicação de processamento/transcrição, concorrência, retenção e recuperações; otimizar os maiores gargalos e repetir a comparação de qualidade.
- [ ] Registrar baseline, ganho obtido e custo operacional antes de elevar frequência ou habilitar notebook.
