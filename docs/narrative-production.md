# Histórias, personagens e ações na produção automática

Implementado em 06/11/2026 após feedback do episódio óptico: cenário e câmera
aprovados, mas faltavam personagem, gancho/história e movimento dos objetos.

## Novas autorias

`narrative_policy.GUIDANCE` é incluído pelo comando `criar`, também usado pelo
ciclo automático. O schema externo da resposta permanece igual. Dentro de
`script_json`, o contrato novo exige:

- narrativa version=1: gancho, problema, descoberta e desfecho concretos;
- função narrativa e mudança visual em cada frase;
- personagem obrigatório no gancho, no desfecho e em pelo menos mais um plano,
  com uma ação descrita em vez de presença decorativa;
- tentativa/consequência e descoberta entre os planos;
- objeto móvel em pelo menos metade das frases, vinculado a uma referência real
  de Object3D em `CENA.objetosNarrativos`.

`validate_story(..., required=True)` verifica o contrato antes de materializar uma
nova resposta de autoria. Textos de estúdio que permitiam omitir todo personagem
foram ajustados. A narração mantém o perfil de voz escolhido. Nenhuma nova chamada
de modelo é introduzida por essas regras ou pelos testes.

## Revisão real

O auditor denso verifica a presença do personagem nos pontos intermediários dos
planos marcados (visível na tela, não atrás da câmera, pelo menos 80 pixels de
altura). Ausência gera `missing_story_character`.

Nos planos com `objetoMovel`, captura transformações/visibilidade do objeto e seus
descendentes ao longo de 15 amostras. Referência ausente gera
`missing_story_object`; nenhuma mudança gera `static_story_object`. Transformações
da câmera não contam. Mudanças exclusivamente em vértices, shader ou textura não
são medidas por esse teste: escolher a referência do objeto físico que muda.

As falhas entram na revisão visual existente e no fluxo de correção já limitado.
Não foi adicionado novo ciclo pago independente de reparo. Exemplos antigos sem
metadados novos não recebem essas exigências retroativamente.

## Limites

Verificar presença/movimento não comprova qualidade do gancho, coerência da
história, naturalidade da atuação ou contato correto entre mãos e mecanismos.
Esses pontos precisam da inspeção do próximo episódio produzido com o contrato.
O prompt instrui usar apenas APIs reais do personagem e gesto de comando quando
não houver rig apropriado para contato. Não promete IK ou animação que não existe.

Nenhum novo episódio completo foi gerado nesta implementação. O episódio óptico
e suas mídias permanecem preservados. O teste negativo usa cópia isolada em
`videos/optica-pacote-v1-demo/testes/narrative-audit-fixture`.

Validação: 64 testes Python aprovados; Ruff e sintaxe do auditor aprovados.
Teste negativo no renderizador real detectou personagem ausente e objeto estático.
Regressão do episódio óptico: 180 quadros, zero falhas, determinístico.

### Convite final pelo tema editorial do canal

O encerramento usa `config/production/closing-channels.json`, indexado pelo ID
interno estável do canal. Cada canal tem um tema amplo por idioma. Por exemplo,
Colheita 3D usa “colheitas e plantações”; Fábrica Aberta usa “máquinas e processos
industriais”. `encerramento.tema` vindo do modelo é ignorado: o assunto de um vídeo
não muda a proposta do canal no convite. Novos canais devem cadastrar seu tema;
sem configuração no idioma, o fallback fala dos temas do canal.

A materialização grava `encerramentoAutoShorts.scope=channel` e `channel_id`,
acrescenta a fala depois da conclusão e mantém o cartão nativo sincronizado. A
operação é idempotente e substitui um convite antigo registrado sem duplicá-lo.
A mudança entra nas novas materializações; não regenera episódios já em produção.

### Direção editorial e roteiro 3D V2

O documento integral recebido está em `docs/direcao-editorial-roteiro-3d-v2.md`.
A adaptação operacional fica em `creative_direction.py` e `narrative_policy.py`.
A–E (conceito, roteiro, ficha visual, notas e revisão) ficam no `scene_plan` atual;
o gerador continua entregando `scene_js` no mesmo JSON/call exigido pelo AutoShorts.
Não foi adicionada uma segunda chamada de roteiro ou avaliador.

Novas autorias usam `narrativa.version=2`, registram a pergunta, resposta simples,
papel do guia e uma entre seis estruturas. Falha, montagem, comparação, rewind,
três aparições do ator e movimento em metade das falas não são requisitos V2.
Pausas úteis são declaradas como hold, com intenção e razão. As auditorias mantêm
as verificações reais de presença, movimento declarado, câmera, apoio, escala,
fala e integridade do vídeo. Confirmações técnicas essenciais pendentes bloqueiam
a autoria; simplificações e ressalvas comuns ficam nas notas.

Os limites operacionais atuais de 100–230 palavras e 6–18 blocos foram preservados;
a direção pede selecionar o necessário dentro do orçamento, com reserva para CTA.
A narração é medida depois da síntese, sem acelerar para encaixar excesso de texto.
Versão narrativa 1 continua aceita com seu contrato anterior para reaproveitar
respostas e episódios existentes sem nova cobrança de autoria.

Cada nova materialização grava `testes/editorial-direction.json`. As próximas
pautas do mesmo canal recebem até três estruturas V2 de episódios com QA concluído
e sem rejeição humana. O histórico não lê roteiros/logos/contextos/logs completos,
não reconstrói estruturas antigas por palpite e não obriga uma escolha inadequada.
