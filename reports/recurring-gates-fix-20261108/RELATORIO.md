# Recuperação das falhas recorrentes — 08/11/2026

As correções comuns estão no criador local e nas extensões instaladas da Máquina. Seis tentativas existentes passaram novamente pela revisão nativa e pela auditoria densa, com evidência atual nas próprias pastas de produção. Não são seis novos vídeos completos: áudio final, render e entrega continuam pendentes nesses jobs.

## Causas e prevenção

| Falha | Correção aplicada |
|---|---|
| Apontar para um alvo atrás do corpo continuava inválido mesmo encurtando a distância | Orientação corporal calculada uma vez a partir dos alvos reais; reaplicada por tempo absoluto. Não gira por beat. A indicação usa a mesma direção com proxy próximo do ombro. Contato explícito continua sujeito ao alcance real. Há opção `facing:'preserve'`. |
| Pausa `hold` do roteiro se perdia no mapa da câmera contínua | Preservar hold, intenção e razão na composição efetiva. Pausas sem objeto móvel ainda exigem objetos visíveis e declaração explícita. |
| Encerramento chamado `resposta`/`desfecho`, ou com duração zero | Reconhecer a cauda pela declaração `roteiro.cauda`, posição, texto vazio, palavras vazias e duração conferida. O nome não precisa ser `cartao`. Não permitir que a cauda sobrescreva a medição da fala com o mesmo ID. |
| Cauda zero produzia progresso `0/0`, contaminando a câmera com NaN | Adaptador de `K.blocos` exclui somente esse marcador comprovado dos blocos de animação, sem editar a timeline em disco nem o motor. Não cria transição para um trecho sem duração. |
| QA `timeline_words` recusava o marcador final de duração zero | Exceção restrita à cauda comprovada. Palavras fora de tempo, fala real de duração zero e marcadores sem declaração continuam reprovados. Testes conferem paridade entre os contratos Python e JavaScript. |
| Ficha numerada como `01 ·` era tratada como cena inexistente | Leitura dos formatos numerados comuns, vinculando cada bloco à fala exata na ordem correta. Não aceita uma fala diferente nem código sem o ID exigido. |
| Repetir autoria após rejeição local | Recuperar somente resposta com eventos de conclusão do provedor, JSON correspondente, modelo/esforço corretos e uso correspondente. Revalidar conteúdo antes da retomada. Não repetir chamadas incertas. |
| Reparador não recebia a API do personagem/pacote escolhido | Incluir os manuais completos selecionados e usados pelo código, dentro do limite de contexto, verificando o snapshot e seus hashes antes de qualquer chamada. Orçamento de duas tentativas foi preservado. |
| Cota do Codex era mostrada como erro genérico de configuração | Erro específico `CodexUsageLimitError`; ciclo entra em `WAITING_CODEX_LIMIT` e abre o bloqueio na primeira ocorrência confirmada, sem tentar os outros canais. Não há fallback de API. |

Também foram atualizadas as orientações de autoria: coordenadas locais da superfície de apoio; posição inicial calculada pelo envelope real da máquina; `objetoMovel` ligado à peça efetivamente animada; e a API pública de `K.seta`, que não expõe `.g`.

## Recuperações reais

| Tentativa | Correção específica | Resultado |
|---|---|---|
| Casa — `original-b59612865179e4a0dc0c56b6` | Centralizar a laje física no eixo da caixa-d'água; preservar a pausa do gargalo | Revisão atual aprovada |
| Irrigação — `original-96264c510676ba5ccb90dcbb` | Orientar o agricultor para o mecanismo; reconhecer cauda `resposta` e pausas | Revisão atual aprovada |
| Injetora — `original-7bba3a45a695b1657d63096b` | Orientar o operador; retirar a cauda zero dos blocos de animação | Revisão atual aprovada |
| Energia — `original-1f438911f58113580de81581` | Substituir acesso inexistente `.g` de K.seta por ArrowHelper físico; corrigir NaN do bloco final | Revisão atual aprovada |
| Prato Limpo — `original-0d70834e80ee488378cfdc84` | Apontar válido; declarar `moinho` como objeto móvel da passagem, confirmando o movimento dos rolos na amostragem | Revisão atual aprovada |
| Colheita — `original-877fe6489381e60deb0b6a7a` | Exportar autoria salva comprovada; posição inicial baseada no envelope; ângulo diferente para a tentativa, conectado pela câmera contínua | Revisão atual aprovada |

As mudanças foram feitas com lock por produção, backups e verificação de ausência de entrega/vídeo pronto. O JSON original retornado pelo provedor e os journals de reparo foram preservados. As tentativas continuam com o estado histórico de falha e uma anotação `local_recovery`; a revisão concluída está em `completed`. A retomada existente reconhece esses jobs, preservando autoria e cache.

## Verificação executada

- **131 testes automatizados passaram**, em 1,97 s na execução final; Ruff passou nos arquivos alterados.
- Seis cenas originais: **1.005 amostras densas**, **49 fronteiras de câmera**, determinismo confirmado e `assert_review` atual aprovado.
- Foram examinadas nove imagens de Casa/Irrigação/Injetora e nove imagens de Energia/Colheita/Prato. Essas imagens comprovam a inspeção dos fixes; não representam uma aprovação humana definitiva do acabamento de cada episódio.
- Trecho silencioso de Irrigação: **10 s, 1080×1920, H.264, 30 fps**, produzido em **21,8 s**. Não houve geração de narração para esse trecho.
- Episódio padrão `videos/exemplo --voz-teste --revisar`: **APROVADO**, com sete observações já classificadas como conferência pelo revisor.
- Casos negativos continuam cobrindo alcance/contacto inválido, fala diferente na ficha, palavras fora da frase, cauda sem declaração, falta de evidência, colisões e câmera inválida. Não foi criada aprovação genérica de falhas desconhecidas.
- Os MP4s prontos de Grana Clara e Voo mantiveram seus SHA256 anteriores. Nenhum upload ou migração de serviço foi executado por esta recuperação.
- **Zero chamadas reais adicionais a Codex/Gemini nos testes e na recuperação.** A produção que já estava rodando fez suas próprias chamadas antes de pausar; isso não significa consumo zero da conta durante todo o período.

Evidência estruturada: [resultado.json](/home/lpao/Documents/ChatGPT/Autoshorts/reports/recurring-gates-fix-20261108/resultado.json). Prévias adicionais: [previas-adicionais.jpg](/home/lpao/Documents/ChatGPT/Autoshorts/reports/recurring-gates-fix-20261108/previas-adicionais.jpg).

Trecho: `/home/lpao/Desktop/maquina-preguica-3d/videos/regressao-contratos-irrigacao-20261108/testes/posicionamento.mp4`.

## Estado do motor e pendências

O produtor está **pausado por cota do Codex**. Os eventos de Canos e Fluxos, Cidade por Dentro e Cronosfera confirmaram `usage limit`; foram classificados como `WAITING_CODEX_LIMIT`, preservando cópias dos estados anteriores em `quota/`. O circuito permaneceu bloqueando novas produções. Não foi feita chamada para sondar se a cota voltou.

As seis recuperações acima ainda precisam terminar os estágios locais restantes no fluxo normal. Nenhuma foi publicada por este trabalho. O caso Motor Aberto tinha um MP4 cujo bloqueio `timeline_words` era o marcador zero: a timeline real agora passa nessa função, mas isso **não substitui a revisão completa e atual dos demais arquivos** nem declara uma nova entrega aprovada.

Continuam separados dos bugs corrigidos:

- **Lente Aberta:** há colisões geométricas reais no episódio de fibra, que exigem recomposição; permanece bloqueado. Não foi aprovado por semelhança de heurística.
- **Do Fundo da Terra:** planejamento remoto terminou com timeout SSH; reconciliar o resultado central antes de repetir uma chamada.
- **Eureca Rápida:** tema retornou `REJECTED_DUPLICATE`; reconciliar/selecionar outro tema sem reaproveitar indevidamente o mesmo pedido.
- A qualidade vocal do Chatterbox não foi alterada nesta correção. Continua no preset aprovado, sem TTS premium.

## Arquivos principais

AutoShorts: `creative_episode.py`, `original_cycle.py`, `codex_script_provider.py`, `creative_video.py`, novo `timeline_contract.py`, `camera_editing.py`, `scene_codex_repair.py`, orientações em `actor_direction.py`, `spatial_layout.py` e `visual_direction.py`; assets `actor-direction.js`, `camera-continuity.js` e `visual-audit.js`; testes correspondentes, incluindo `tests/test_timeline_contract.py`.

Máquina: extensões instaladas `canal/pecas/autoshorts-actor-direction-v1.js` e `autoshorts-camera-continuity-v1.js`; somente os episódios pendentes descritos acima e suas cópias de regressão. **Nada em `motor/` foi modificado.** Configurações, credenciais e pipelines operacionais do servidor foram preservados.

## Reproduzir os testes sem chamadas pagas

```bash
cd /home/lpao/Documents/ChatGPT/Autoshorts
.venv/bin/pytest -q -o addopts='' tests/test_timeline_contract.py tests/test_camera_editing.py tests/test_creative_episode.py tests/test_original_cycle.py tests/test_scene_codex_repair.py tests/test_visual_repair.py tests/test_visual_direction.py tests/test_actor_direction.py tests/test_camera_continuity.py tests/test_spatial_layout.py tests/test_visual_catalog.py tests/test_shared_visual_assets.py tests/test_script_writer.py
```

Não apagar `circuit-open.json`, snapshots de autoria ou journals para forçar uma nova tentativa. A liberação da cota e os pedidos centrais incertos devem ser reconciliados preservando os identificadores existentes.
