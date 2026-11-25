# Atuação e didática V1 — 17/11/2026

Implementado no compilador compartilhado, para novos planos com presentation-v1.json:
- Olhar para a câmera, breve olhar para o objeto e gesto de apresentação em tomadas de apresentador.
- Movimento corporal leve e determinístico, sem mudar câmera/iluminação e sem prometer caminhada ou contato.
- Boca ilustrativa abre durante intervalos das palavras e fecha nas pausas. Não é sincronização de fonemas.
- Setas projetadas no alvo 3D real quando seu nome aparece na fala, com duração curta e margem para legendas. Evita duplicar shots com efeito focus já selecionado.
- Orientação editorial para linguagem próxima, exemplos cotidianos, humor pontual adequado ao público e etiquetas quantitativas apenas quando sustentadas pelo manual. Não interpretar unidades da maquete como medidas reais.
- Corrigido o filtro que tratava a chamada do diretor de recursos como roteiro já iniciado e impedia oferecer capacidades opcionais de boca/gesto.

Verificação limitada: estruturas de cabeça, boca e ombros presentes nos 14 apresentadores usados pelos canais; amostra renderizada na caneta, com boca aberta/fechada, olhar frontal e setas no came/refil. Sete verificações de contratos e prévia passaram. Isso não equivale a revisar visualmente 14 vídeos. A revisão antiga ainda aponta enquadramento apertado e fica como aviso para QA.

Comparação: original-91e6a189cc288d7c0b9def05-presentation-v1, trecho de 22 segundos, mesma fala e voz do episódio anterior; sem novas chamadas de roteiro e com 12 frases do cache. Demonstra a atuação e as indicações, não o novo estilo de roteiro.

## Ideia futura, deliberadamente não implementada
Abertura encenada em ambientação específica: personagem segura um objeto na escala cotidiana (ex.: caneta pequena), aciona o mecanismo e surge um card de dúvida. Exige interação mão/objeto, estados e escala coerentes; não prometer essa cena antes da montagem física funcionar.

## Limites que continuam
Não há IK de dedos/mãos nem caminhada; gestos indicam a direção aproximada do objeto. Novos personagens sem o mesmo rig precisam de adaptação. A quantificação continua dependente de informação explícita no manual; não foram criadas linhas de cota ou razões físicas automaticamente a partir da geometria.

## Ajuste após QA da comparação
O apontamento por quaternion genérico torcia o braço rígido; removido esse controle e preservados os gestos nativos, boca e olhar. Apontamento preciso continua pendente de solução específica para ombro/cotovelo/mão. A seta trocava de lado quando o alvo cruzava o centro da tela e recalculava o centro da caixa animada a cada quadro. Agora usa um ponto fixo no espaço local da peça e mantém a etiqueta do mesmo lado. Comparação corrigida: pasta presentation-v1-fix2, trecho de 22 s com áudio do cache.
