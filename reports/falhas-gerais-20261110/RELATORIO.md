# Falhas do motor3D — prevenção geral — 10/11/2026

## Casos e correções

| Canal | Causa real | Correção / estado |
|---|---|---|
| Campo em Camadas | Glossário declarava “deposição”, mas a fala dizia apenas “se depositar” e explicava o processo | Reconciliação determinística remove só rótulo técnico não dito quando sua explicação está literalmente na fala. Resposta salva agora válida. Não altera voz/texto/cena. |
| Lente Aberta | Glossário exigia “imagem real”, mas a fala explicava “Ela é real porque a luz passa por seus pontos” sem essa expressão literal | Mesma regra geral. Resposta salva válida; o motor já retomou o episódio e entrou na narração sem nova autoria. |
| Eureca Rápida | Escala não uniforme+rotação produziu caixas afins que o validador recusava como shear; depois a espiral rigidamente ligada ao eixo era classificada como imóvel por só medir coordenadas locais | SAT para caixas afins: normais das faces+produtos vetoriais das arestas, sem substituir por AABB nem ignorar colisão. Auditoria mede matriz mundial do objeto além das poses locais. Cópia da cena original passou150quadros,0falhas, determinismo e revisão efetiva completa sem mudar a cena. |
| Cronosfera | Busca heurística de cilindros não encontrou colar que existe na API .regulador.colar; duas propostas pagas repetiram a falha | Direcionamento e contexto de reparação incluem portas públicas verificadas e proíbem inferir identidade só por raio/posição. Teste WebGL confirmou grupo/rotor/colar/alavanca. O regulador nativo é ilustrativo: não simula controle físico real. Cena antiga não foi aprovada, não houve terceira chamada paga. |
| Casa em Corte | Recusa explícita por cota ficou confundida com chamada de resultado incerto | Retomada permitida só com evidência local de turn.failed por cota e sem qualquer turn.completed. Nenhuma repetição de chamada ambígua; evidência e histórico de rejeições preservados. Caso real identificado como retomável com segurança. |
| Motor Aberto | SSH falhou, mas o planejador terminou no servidor | Reconciliação somente leitura da pauta por request_id+IDreal do canal. Caso real retornou pauta READY do comando de válvulas, sem chamar Gemini novamente. Pending/generating/canal errado continuam bloqueados. Contexto/ID persistidos; próxima invocação do coordenador pode prosseguir. |
| Colheita3D | Pauta de colhedora de cana para recurso de grãos | Fix anterior mantido: inventário verificado no planejamento, ausência real de recurso bloqueia antes de render/reparos pagos. Não transformar recurso incompatível silenciosamente. |
| Biomecânica em Foco | Ulna reconhecida como unha/una; punho como ponho. Rejeições repetidas de termo técnico, não mera equivalência textual | Não aprovar unhas como osso. Novo speech-blocker.json e mensagem detalhada indicam frases, termos, SHA256 e ação pronunciation_review. Limite de tentativas mantido. Experimento fonético úlna/úl-na preparado, mas DEFERRED_TTS_BUSY porque produção ocupa worker; nenhuma pronúncia experimental ativada sem teste. Esta causa de dicção ainda NÃO foi eliminada. |

## Invariantes
- Não removidas checagens de colisão, números, negações, palavras técnicas ou integridade do áudio.
- Remoção de rótulo de glossário não introduz jargão no roteiro nem aceita explicação ausente. Registra annotationCorrections auditável e é idempotente.
- Movimento mundial é independente da câmera; mover a câmera não torna peça estática “animada”. Filho que segue o eixo conta como movimento real.
- Qualquer turn.completed nos eventos impede retentativa de autoria, mesmo havendo erro de cota posterior. Chamadas de resultado incerto continuam bloqueadas.
- Reconciliação da pauta consulta SQLite remoto mode=ro; nunca chama generate ou muda de tema/conta em silêncio.
- Novas autorias e reparações recebem uso de portas públicas do recurso; limites físicos ilustrativos precisam ser preservados.

## Validação real
- Campo/Lente: validate(model-response salvo) passou sem nova chamada de modelo.
- Eureca: videos/teste-affine-spatial-20261110,3PNGs e150quadros densos; passed=true, deterministic=true, sem falhas. Revisão local efetiva também passou. Imagem24s aberta e examinada. Isso comprova correção do falso bloqueio; não é aprovação humana de todo o vídeo nem garantia de precisão científica do modelo.
- Cronosfera: teste browser real confirmou 4portas expostas em MPMaquinaVaporV1; governador continua ilustrativo.
- Casa: eventos reais confirmaram rejeição explícita por cota; testes protegem caso com turno concluído seguido de erro.
- Motor Aberto: pauta existente recuperada por leitura autenticada do servidor; não chamado Gemini.
- 131 testes de regressão passaram (Python, SAT/JS, metadados, autoria, reconciliação, reservas e relatórios de fala). Ruff e sintaxe JS passaram.

## Arquivos alterados
- src/autoshorts/educational_policy.py e creative_episode.py: reconciliação de anotações e retomada de autoria explicitamente recusada por cota.
- src/autoshorts/assets/spatial-layout.js, spatial_layout.py: caixas afins, mantendo detecção de colisões.
- src/autoshorts/assets/visual-audit.js: prova de movimento local+mundial.
- src/autoshorts/original_cycle.py: elegibilidade segura e reconciliação de pauta.
- src/autoshorts/codex_script_provider.py: nunca classificar chamada concluída como quota recuperável.
- src/autoshorts/creative_speech.py: diagnóstico estruturado da divergência de fala.
- src/autoshorts/visual_catalog.py e scene_codex_repair.py: portas públicas e limites reais no contexto.
- Testes de regressão correspondentes e tests/test_speech_blocker.py.
- Extensão espacial instalada em canal/pecas; motor/ intocado.
- original_cycle.py sincronizado ao servidor com backup em /srv/autoshorts/run/backups/failure-prevention-20261110. Nenhum serviço operacional reiniciado.

## Operação
Motor principal continuou ativo. Episódios entregues não foram sobrescritos ou reimportados. Nenhum Codex/Gemini foi chamado por esta investigação/revisão; o motor independente continuou suas próprias produções autorizadas. Rotinas do coordenador já carregadas só recebem funções novas na próxima invocação, sem interromper a produção atual.

## Limite remanescente
A pronúncia ulna ainda exige ensaio local/escuta e validação antes de promover adaptação fonética. Não foi usado fallback de voz nem aprovação automática para ocultar essa falha. O relatório não afirma que todas as falhas futuras estão eliminadas.
