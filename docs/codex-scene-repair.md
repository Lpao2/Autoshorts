# Reparador Codex de cenas — 06/11/2026

Implementado no worker principal e integrado ao criador original existente. O planejador e os serviços de cortes no servidor não foram alterados. A produção 3D em andamento não foi interrompida; processos seguintes e retomadas carregam o reparador atualizado.

## Política ativa

- Modelo fixo gpt-6.1-sol, reasoning_effort=high, via adaptador Codex CLI autenticado com ChatGPT já existente. Sem fallback para outra API/modelo.
- Até DUAS chamadas de reparo por episódio, compartilhadas entre syntax, visual_review e visual_review_final. Journal persistente sobrevive a retomadas e novas versões do reparador; não reinicia a cota por etapa.
- Reparo local determinístico primeiro. Se a validação passar, zero chamadas Codex.
- Cada chamada: timeout 600s, pacote de contexto até 100 KB, resposta até 32 KB e até 8 substituições literais únicas, com orçamento combinado old+new de 16 mil caracteres. Esses limites não equivalem a um teto rígido de tokens internos/limite de 5 horas do Codex.
- Contexto: cena atual, campos editoriais/mostra necessários para preservar conteúdo, diagnóstico limitado, fragmentos reais de até 10 funções do kit e o diagnóstico da tentativa anterior. Não envia o projeto inteiro, OAuth, arquivos .env, logos base64 ou histórico do chat.
- O modelo devolve apenas explanation e patches old/new. Sem ferramentas, shell, execução de comandos, alterações de validadores, narração, credenciais ou publicação.
- Uma reserva REQUESTING é persistida antes da chamada. Timeout/desconexão vira UNCERTAIN; nenhuma repetição paga automática enquanto não reconciliar.

## Aplicação e validação

Backup por tentativa (before.js), resposta, uso, logs do CLI, candidato e checagem Node guardados em testes/codex-repair/N/. Patch exige ocorrência única, ausência de sobreposição, limite de tamanho, contrato original de cena e ausência de recursos de rede/execução dinâmica proibidos. Sintaxe é verificada antes da troca atômica de cena.js. Alteração concorrente é preservada: recusa aplicar por cima.

A revisão local e a auditoria visual densa decidem a aprovação técnica, nunca o modelo. Se o candidato não passar, pode usar a segunda tentativa com o erro novo. Esgotando ou perdendo resultado confirmado, restaura o código anterior se ainda for o código aplicado pelo reparador, conserva as evidências e bloqueia a produção. Uma aplicação interrompida pode ser validada na retomada sem outra chamada. Aprovação visual antiga é invalidada; mudanças de cena invalidam render, mix, QA e pacote antigos e arquivam arquivos existentes antes de nova produção. Áudio/narração válidos permanecem reutilizáveis.

Não atua em upload, entrega, OAuth/autenticação, SSH, falta de espaço, permissões ou navegador ausente. Não modifica episódios que já tenham recibo de entrega. Os validadores vocais existentes continuam independentes. Código gerado continua sujeito aos limites de segurança do renderizador existente; checks estáticos não são um sandbox adicional.

## Testes

137 testes passaram na suíte de integração selecionada. Depois da melhoria final dos diagnósticos, os 42 testes diretamente relacionados passaram novamente. Ruff aprovado. Cobertura: patches inválidos, orçamento de duas chamadas compartilhado, sintaxe inválida, timeout sem novo gasto, rollback após reprovação, preservação de edição concorrente, bloqueio de rede/entrega/autenticação e retomada de candidato já aplicado sem outra chamada.

### Chamada real

Foi criada uma cópia técnica isolada do Casa em Corte, com falha controlada K.lugar(undefined) no lugar de K.lugar(modulo). Os episódios de produção e o piloto original não foram alterados. Não foi produzido nem publicado outro vídeo completo nesse teste; a revisão usou voz de teste local.

- Pasta: /home/lpao/Desktop/maquina-preguica-3d/videos/teste-reparo-sol-high-1793975675940403889
- Chamadas: 1; modelo gpt-6.1-sol/high.
- Tempo da chamada/aplicação: 19.29s.
- Contexto enviado: 46062 bytes.
- Resultado: VALIDATED; revisão aprovada e 255 amostras da auditoria densa aprovadas.
- Uso registrado pelo CLI: {"cache_write_input_tokens": 0, "cached_input_tokens": 30208, "input_tokens": 61136, "output_tokens": 578, "reasoning_output_tokens": 272}. input_tokens pode incluir entrada em cache; não somar cached_input_tokens novamente. Não há conversão direta comprovada desses números para percentual da assinatura.

## Arquivos

- src/autoshorts/scene_codex_repair.py: política, contexto, journal, patches e rollback.
- src/autoshorts/visual_repair.py: reparo local antes do fallback Codex.
- src/autoshorts/creative_episode.py: integra sintaxe e revisão, invalida produtos derivados quando o código muda.
- src/autoshorts/original_cycle.py: retomada de falhas de sintaxe/visuais com autor completo; fingerprint inclui o novo reparador.
- tests/test_scene_codex_repair.py: regressões específicas.

A fila 3D e seu timer continuam ativos. Publicação automática permanece pausada. O reparador melhora a recuperação dos erros de cena; não promete que toda falha desconhecida possa ser resolvida em duas tentativas.
