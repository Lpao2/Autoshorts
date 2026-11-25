# AutoShorts — Modelo Narrativo Universal v18

**Objetivo:** todo episódio precisa dar ao espectador um motivo concreto e honesto para descobrir algo. A versão B (snack) é a referência de fluidez; a versão D testa uma abertura com propósito mais forte. **Isso é um modelo para qualquer canal, não um roteiro fixo para todos os vídeos.**

## Contrato narrativo transversal

1. **Âncora familiar ou humana:** objeto, uso, problema, decisão ou consequência que o público reconheça. Não forçar “você já se perguntou?” ou “você usa isso todo dia”.
2. **Anomalia demonstrável:** surpresa, transformação, falha de intuição ou diferença real que a imagem consiga mostrar.
3. **Promessa de descoberta:** em poucas palavras, por que vale continuar? O público entenderá uma causa, saberá prever um resultado, reconhecerá um mecanismo ou enxergará algo comum de outra maneira.
4. **Investigação causal:** 2 a 4 relações essenciais, narradas com naturalidade, sem inventário de peças ou enxurrada de termos.
5. **Prova visual:** fenômeno central legível, no tempo da fala; closes e movimentos só quando acrescentam informação.
6. **Recompensa contextual:** resposta simples ao gancho e retorno explícito à experiência inicial.

**Opcional:** hipótese falsa comum, contraste, replay didático, guia/personagem, CTA. Só entram quando melhoram aquela história. Não antecipar um contraste secundário que roube a atenção do fenômeno principal.

## Contratos de imagem e ritmo

- O que é prometido no gancho precisa ficar visível cedo; não basta citar o objeto na narração.
- Câmera acompanha o pensamento: observar → investigar → revelar → reconhecer a consequência.
- Não trocar ângulo ou colocar gesto apenas para passar numa métrica; quando o validador exigir ação, a ação deve acrescentar explicação real.
- Manter português brasileiro conversacional, voz aprovada e duração guiada pela compreensão, não por aceleração artificial.
- Não vender relevância falsa, perigo inventado, funcionalidade impossível ou uma prova que não aparece.
- Final deve revelar o que muda para o espectador; não apenas repetir um conceito técnico.

## Como a âncora muda por canal

| Contexto | Âncora honesta | Promessa |
|---|---|---|
| Processamento de alimentos | Salgadinho crocante vindo de uma massa compacta | Entender como se formam os espaços internos |
| Eletrônica | Carregador esquenta mesmo sem partes móveis aparentes | Reconhecer de onde vem a dissipação de energia |
| Mecânica | Motor gira, mas a mesa precisa andar em linha reta | Entender a conversão de movimento |
| Ciência | Dois materiais parecem iguais e se comportam diferente | Descobrir qual propriedade muda o resultado |
| História/tecnologia | Uma inovação mudou uma atividade comum | Entender qual necessidade resolveu e a consequência |

**Nem sempre a motivação é utilitária:** uma surpresa visual verdadeira e uma descoberta concreta também justificam a atenção.

## Ficha obrigatória ANTES da escrita

```json
{
  "canal": "nome/contexto do canal",
  "tema": "pergunta central",
  "tipo_proposito": "uso_cotidiano",
  "ancora": "situação reconhecível",
  "anomalia": "o que a imagem mostra de surpreendente",
  "promessa": "descoberta concreta prometida",
  "cadeia_causal": ["primeira relação", "segunda relação"],
  "prova_visual": "mudança observável que demonstra a resposta",
  "recompensa": "a frase final reconecta a descoberta à âncora",
  "contraste_opcional": "se acrescentar clareza"
}
```

O módulo independente `src/autoshorts/editorial_model_v18.py` contém `AUTHORING_PROMPT`, `build_prompt()` e `validate_outline()` para integrar futuramente na geração automática. **Não modificar nem reativar a produção por causa do experimento D**: primeiro comparar B × D, depois ativar o novo contrato na autoria geral com testes.

## Experimento D: salgadinho

**B, referência:** “Olha o que acontece nessa saída...” = boa descoberta e fluidez, porém sem explicar o valor da curiosidade.

**D, teste:** “Esse salgadinho crocante começa como uma massa compacta. Olha: ela sai por um furinho e cresce na hora.” A segunda frase pergunta como uma massa compacta fica tão leve e cheia de bolhas; o restante segue a B. A resposta volta à textura do salgadinho.

**Hipótese editorial a testar:** uma âncora familiar aumenta a vontade de continuar sem tornar o vídeo artificial ou lento. Isso ainda não é resultado de experimento com espectadores; é um teste criativo A/B.

**Critérios de comparação:** clareza da promessa até ~8s, curiosidade genuína, naturalidade da narração, sincronia do fenômeno, ritmo nos 15s iniciais e recompensa final. Não confundir aprovação técnica do render com aprovação editorial.
