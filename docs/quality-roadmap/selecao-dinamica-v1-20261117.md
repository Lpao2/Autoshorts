# Seleção dinâmica de elenco e cenário — V1

Antes: o diretor escolhia pauta/mecanismo; personagem vinha fixado no adaptador e a maioria dos cenários estava apenas inventariada. Isso não atendia à intenção de aproveitar o acervo na produção.

Agora, novas decisões do diretor exigem cinco campos: topic, model_id, actor_id, scene_id e reason. O catálogo oferecido reúne os 115 mecanismos existentes (ou o mecanismo nativo do canal), 20 apresentadores humanos e 25 ambientes. Oficinas e laboratórios anteriormente só arquivados entram no mesmo caminho de execução. Animais e objetos de apoio não são apresentados como apresentadores humanos ou ambientes completos.

O diretor recebe escolhas recentes de cenário/personagem para evitar repetição sem sentido. Não deve escolher um ambiente incoerente apenas para variar. O mecanismo nativo também recebe escolha de elenco e cenário: essa possibilidade não depende de estar entre os 13 canais dos modelos expandidos.

A decisão fica em asset-cast-v1.json, com os arquivos originais e hashes. O compilador carrega a fábrica real do apresentador escolhido e os arquivos do ambiente com suas dependências, preservando o descritor e os mecanismos originais. A camada de atuação continua responsável pela boca e pelo olhar. A arquitetura usa a API de corte da própria biblioteca para não esconder o cenário atrás de paredes/tetos. Piso e suportes de segurança do primeiro plano são preservados.

A composição atual usa cenário contextual estático atrás do primeiro plano educativo. Não há personagem segurando objetos, caminhada, uso físico do mobiliário nem encenação cotidiana. Essa ideia continua futura. Os 25 ambientes são opções para prévias; não são 25 combinações aprovadas visualmente com todos os mecanismos.

## Resultado concreto
O diretor ERNIE gratuito selecionou oficina mecânica V2 + engenheiro mecânico para remontar a caneta. Foram carregados paredes, ambientes internos, decoração e oficina do acervo, além do personagem. A chamada registrou custo 0. O vídeo completo reaproveita roteiro e voz, para comparar somente a integração visual. Arquivos na pasta original-91e6a189cc288d7c0b9def05-cast-v1.

A primeira montagem expôs uma dependência de paredes ausente no índice principal e a parede frontal escondendo o mobiliário. Ambos corrigidos antes da entrega; tentativa preservada em pasta incomplete-dependencies. Não foram relaxados os hashes do catálogo antigo nem alterado o motor de câmera/iluminação.

Sete verificações focadas passaram: persistência da escolha, ausência de repetição de chamada incerta, seleção também em canal nativo, rejeição de IDs inventados, GPU e regras de prévia. Uma composição real foi conferida em três instantes e renderizada completa; não foi feita auditoria de todas as combinações.

A rotina foi recarregada para aplicar a seleção aos novos planos. Roteiros já concluídos são preservados e não recebem mudanças retroativas silenciosas. A ferramenta genérica tools/remount_library_cast.py permite remontar um roteiro existente com seleção do diretor e voz em cache. Publicação automática continua desligada, e a abertura automática do MP4 continua ativa.
