# Direção de roteiro e cenas a partir das referências

Data: 2026-11-06. Direção implementada: `causal-scenes-v1`.

## Evidência e limites

Os cinco links foram abertos no YouTube pelo navegador. Foram examinados quadros
da abertura e de um trecho central de cada vídeo, junto com as legendas disponíveis
nesses trechos. Não foi uma decupagem integral, quadro a quadro, nem uma avaliação
auditiva completa. Não foram medidos lux, parâmetros de materiais, duração exata
de cada plano ou recursos usados pelo autor. As prescrições abaixo são decisões
para nosso gerador, não afirmações sobre o código dos vídeos de referência.

| Referência | Observação nos trechos examinados | Aplicação original ao gerador |
|---|---|---|
| [Ar-condicionado](https://www.youtube.com/shorts/WRF6yZDeMDA) | Situação doméstica de calor, ventilador e balde de gelo; depois circuito exposto com partículas e fluxo. O título contraria a ideia de fabricar frio. | Partir da necessidade, revelar o processo interno e manter relação entre aparelho e fenômeno. |
| [Micro-ondas](https://www.youtube.com/shorts/aKlvL0pZphg) | Comparação com frigideira, fundo queimado e meio gelado; mais adiante ondas e manchas térmicas no alimento. | Comparação concreta antes da explicação; cor e movimento mostram causa e resultado. Não reproduzir afirmações científicas sem conferência. |
| [Telhado](https://www.youtube.com/shorts/910WubkL-vw) | Casa, laje e chuva acumulada; trecho central mostra estrutura, barras e telhas com partes transparentes. | Mostrar o problema sem a solução, depois revelar estrutura e função. Não afirmar que toda laje necessariamente acumula água: considerar caimento e drenagem. |
| [Motor](https://www.youtube.com/shorts/s4UX7ZNWXFY) | Ciclista cansado cria necessidade de força; depois corte de cilindro, pistão, válvulas e transmissão mecânica em oficina. | Conectar situação humana ao mecanismo; cada peça responde a uma dificuldade específica. |
| [Paraquedas](https://www.youtube.com/shorts/GzG4Y9wHbho) | Salto com personagem, dados de altura/velocidade; trecho central mostra velame, cordas e seta de direção durante comando. | Demonstrar ação e consequência com continuidade espacial; números somente se verificáveis e necessários. |

Os cinco são do canal @DesmontandoOMundo. As referências têm visual estilizado,
personagem em situação, contextualização e componentes internos revelados.
Preservamos identidade, texto, personagem e composição próprios dos nossos canais.

## Diagnóstico do prompt anterior

Já solicitava acabamento, cenas variadas, inventário e sincronização. Entretanto,
não tornava explícita a progressão causal entre frases nem exigia relações de
dimensão/encaixe no inventário. Podia resultar em sequência de definições com
movimento decorativo e peças dimensionadas independentemente.

## Implementação

- `src/autoshorts/creative_direction.py`: orientação compacta de narrativa causal,
  contrafactuais corretos, resposta ao gancho, escala, pivôs, encaixes, montagem,
  câmera, luz, legibilidade e autorrevisão na chamada existente.
- `src/autoshorts/creative_episode.py`: inclui orientação na construção de contexto
  usada pelo comando `criar`, inclusive pelo ciclo automático multicanal.
- Usa `scene_plan` já existente; nenhuma mudança de schema ou credenciais.
- Voz aprovada, parâmetros, limites de aceleração e efeitos desligados preservados.
- Não acrescenta chamada de modelo nem nova etapa de produção. Acrescenta texto
  ao contexto: há custo adicional de entrada, sem garantia de qualidade automática.
- Próximas autorias recebem a regra. Episódios com autoria concluída/em execução
  continuam com seu contexto salvo; não são reescritos nem renderizados novamente.

## Verificação

- 49 testes existentes aprovados: creative_episode, creative_channels, original_cycle.
- Ruff: dois módulos alterados aprovados.
- Construção de contexto com arquivos reais da Máquina: 111.489 bytes, regra presente,
  abaixo do limite de 200.000 bytes. Esse exemplo foi sem perfil multicanal.
- Nenhuma chamada paga de autoria, TTS, renderização ou publicação feita nesta tarefa.

## Próxima avaliação

Comparar o próximo roteiro novo e seus quadros com o anterior: gancho concreto,
uma cadeia causal clara, uma comparação útil, resposta final, encaixes e dimensões
mantidos entre planos. A regra de prompt ajuda, mas o auditor atual não valida
automaticamente coerência mecânica nem qualidade narrativa. Para garanti-las,
o próximo avanço é incorporar relações geométricas verificáveis às receitas;
não declarar esse problema resolvido somente pela mudança de prompt.
