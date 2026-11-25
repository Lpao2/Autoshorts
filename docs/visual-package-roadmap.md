# Biblioteca visual multicanal — próximos lotes

Solicitação de 06/11/2026: após laboratório de eletrônica, construir pelo menos
cinco pacotes utilizáveis para cada canal e deixá-los disponíveis para seleção
automática pelo tema. Com 20 canais 3D, meta mínima: 100 associações canal/pacote.
Isso não exige duplicar o código de um recurso compartilhado entre canais.

## Ordem

1. Concluir e avaliar visualmente o laboratório de eletrônica V1.
2. Inventariar os 20 perfis e propor cinco ambientes/recursos apropriados a cada
   linha editorial; registrar por UUID real e identidade atual.
3. Produzir em lotes pequenos, com três imagens, trecho, hashes, dimensões,
   origem/licença e medições, reutilizando módulos aprovados.
4. Registro central de pacotes com versão, compatibilidade, tags, dependências,
   status de revisão, interface compacta, exemplos e custo de render medido.
5. Seleção pelo perfil + tema antes da autoria; enviar somente as interfaces
   relevantes, evitando anexar 100 implementações a cada contexto.
6. Validar episódios completos com as combinações e habilitar seleção automática
   somente de versões aprovadas. Manter fallback para recurso compatível existente.

## Situação atual

- MPOficinaV1: aprovado pelo usuário; interface integrada ao contexto de autoria.
- MPEletronicaV1: implementado e em demonstração para avaliação; reutiliza móveis
  e materiais da oficina sem instanciar dois cenários.
- Não foram iniciadas gerações em massa, novas chamadas de modelo, alterações de
  agenda ou publicações como parte da criação destes pacotes.

Escalabilidade: manter geometria de repouso, encaixes/pivôs e animações funcionais
em módulos; definir para cada tema o objeto real demonstrado. Escolha livre pelo
gerador deve respeitar tema, capacidades e identidade, sem misturar mecanismos
decorativos que não correspondem à fala.
