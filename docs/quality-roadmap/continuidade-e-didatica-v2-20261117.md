# Continuidade do mundo e didática V2

Referência do usuário: demonstração em corte inserida num lugar completo, com solo, construções, vegetação, céu e nuvens. O objetivo desta etapa é a composição contínua; o estilo dos assets continua estilizado, sem promessa de fotorealismo.

Novos planos recebem didactic-v2.json. O compilador compartilhado passa a usar os módulos originais A01 (cobertura visual), A09 (atmosfera), A02 (terreno), A05 (vegetação), D56 (edifícios) e árvores do acervo. As fontes, caminhos de origem no ZIP e hashes estão em src/autoshorts/assets/world-context-v1/sources.json. Não houve instalação por cima do motor nem alteração dos hashes das admissões antigas.

O solo se estende a 220 unidades, com região central plana; o céu original opaco é substituído pela cobertura atmosférica com nuvens. Casas e árvores são apoiadas na altura consultada do terreno. A grama tem exclusões para o primeiro plano, o cenário selecionado e as construções. Os pisos anteriores continuam como referência de suporte, mas ficam transparentes para não causar sobreposição visual. A atmosfera não adiciona iluminação nem neblina. Construtores de edifícios sem luzes adicionais preservam a luz aprovada.

O perfil de entorno atual é campus (construções e vegetação) ou natural (sem construções), conforme o cenário selecionado. Espaço e ambiente subaquático não recebem esse entorno terrestre. É um primeiro padrão compartilhado; não é encenação de personagens segurando objetos nem reconstrução fotográfica das referências.

## Mecanismos
O adaptador anterior descartava o segundo argumento de atualizar(t, controles). Para escrita (caneta/lapiseira) e torneiras, a V2 conecta os controles nativos ao tempo e ao alvo da tomada. Em conjunto, o mecanismo opera mais devagar; nos detalhes, desacelera e mantém a pose para inspeção, destaca a peça e aplica transparência à carcaça quando o alvo é interno. A geometria permanece inteiramente do módulo original. A amostragem é por tempo absoluto e não depende da ordem dos quadros. As demais famílias continuam no modo padrão até serem conectadas: não foi prometido suporte a todos os 115 modelos.

## Evidência e operação
Amostra completa: original-bd3693cfe7aa48a5e5bf9094-world-v2, com o roteiro e a voz da torneira já existentes. O diretor gratuito escolheu o cenário de água modular e o profissional de construção. A remontagem remove somente complementos de ator/cenário presos ao rig anterior; preserva os textos e reaproveita a voz em cache.

Três instantes foram conferidos no renderer real. A amostra registra quatro construções, 18 árvores, 2500 tufos de grama, atmosfera e controles nativos ativos. Duas verificações novas cobrem pausa, independência da ordem dos quadros e preservação dos compiladores antigos; com as sete verificações existentes, nove passaram. Isso não equivale a revisar todas as combinações.

A rotina foi recarregada. Uma pauta interna de 109 caracteres deixara o circuito pausado; o teto do brief do diretor agora é 300, distinto do título público, que continua limitado a 100. A resposta salva foi reaproveitada e o novo plano do Prato Limpo já recebeu seleção de elenco/cenário e checkpoint V2. A abertura automática continua ativa e a publicação automática desligada.

## Composição contextual após QA
O usuário rejeitou o entorno genérico da torneira. As árvores vinham do acervo, mas foram usadas sem critério de lugar. A seleção agora oferece tipo de ambiente, conteúdo e função dos recursos; superfície de água não é aceita como cozinha. Para o tema torneira, o diretor escolheu MPCozinhaV1 e a cozinheira demonstradora. Corrigido o resolvedor de dependências para reconhecer chamadas dep('Namespace'), além de K.Namespace, carregando paredes e ambientes internos da cozinha.

Novas decisões do diretor incluem composition: profile, vegetation, buildings, sky e reason. O contrato é executado pelo compositor: interiores não recebem céu, casas ou vegetação externa; exteriores só recebem construções/espécies selecionadas. A composição é persistida em composition-plan-v1.json e asset-cast-v1.json, com os mesmos recursos em todas as tomadas. O contexto inclui as últimas cinco composições do próprio canal e a identidade visual compartilhada. Coerência tem prioridade sobre variar por variar. Para novos vídeos, isso integra a chamada existente do diretor; para remontar esta prévia antiga foi feita uma chamada gratuita de composição, preservando voz e roteiro.

A prévia interior-v3 usa a cozinha real, piso alinhado ao primeiro plano, materiais do próprio ambiente na continuidade das paredes/piso e céu original desativado. Não há entorno genérico. A prévia de comparação tem 40 segundos e abre automaticamente; não é uma nova pauta diária. Fotorealismo e interação mão/objeto continuam fora desta etapa.
