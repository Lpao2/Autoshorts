# Recuperação de autoria após falso bloqueio — 08/11/2026

Três respostas completas (Casa em Corte, Campo em Camadas e Fábrica Aberta) foram
barradas porque o validador procurava IDs de código literalmente na ficha humana.
Os dez planos numerados de cada resposta trazem a fala exata do roteiro; os IDs
estão todos no código. Comparação agora aceita espaço em lugar de underscore ou
vinculação ordinal com fala EXATA. Não há comparação semântica/fuzzy nem dispensa
para IDs ausentes do código, plano numerado incompleto ou fala divergente.

O criador só reaproveita resposta anterior quando o evento terminal é
turn.completed, texto JSON da mensagem corresponde à resposta salva e modelo,
effort e usage correspondem aos recibos. Timeout, quota, JSON editado e tentativa
incerta não autorizam replay pago. 46 testes passaram, incluindo esses negativos.

Circuito de três falhas arquivado, estados diários reinscritos e motor retomado.
Nenhuma nova chamada de autoria para recuperar esses três roteiros. As etapas
posteriores mantêm QA e limite de reparos existentes. Dois roteiros já selecionam
C18-P2 e C15-P3 do catálogo novo; Casa preserva o snapshot nativo anterior.
Nenhum vídeo com o catálogo novo estava concluído no começo desta verificação.
