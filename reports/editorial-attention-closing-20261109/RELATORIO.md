# Atenção editorial e encerramento obrigatório — 09/11/2026

Orientação aplicada às futuras autorias de todos os canais: abertura com surpresa
observável, investigação com respostas progressivas, contraste causal quando válido,
conclusão memorável e convite. Sem aumentar complexidade visual ou alongar a fala.
Mantidos60–90s simples e90–120s complexos. Convite preservado EXATAMENTE no formato
pedido: “Gostou do conteúdo e quer saber mais sobre [tema amplo do canal]? Segue
a gente!”, com cartão. Não aplicada a sugestão anterior de abreviar o convite.
A orientação não promete viralização; retenção precisa ser medida em vídeos reais.

Causa confirmada no trifásico original-850b93b1ad9190223094ba61: autoria antiga
retomada sem encerramentoAutoShorts nem convite na última fala. O QA anterior
verificava fala/conteúdo, mas não exigia CTA. Episódio já entregue preservado.

Novo ensure_episode é executado antes dos estágios, sob o lock de produção, também
nas retomadas. Se faltar o convite, acrescenta somente à última fala, mantém
conclusão, atualiza roteiro.md e invalida áudio/render/QA/entrega posteriores.
Autorias e cache por frase permanecem; render/entrega antigos ainda não entregues
são arquivados em versoes/closing-*. Idempotente. Receipt local/central impede
alteração de episódio entregue. Não houve atualização em lote de jobs ativos.

QA final passa a exigir spoken_channel_closing e visible_follow_card. Primeiro
confere texto do convite de canal e cue falado medido. Segundo exige evidência da
auditoria densa no Three.js: cartão realmente presente, opacidade/visibilidade,
dimensões e enquadramento. Convite ausente não pode mais passar silenciosamente.
A auditoria verifica cartão após a cue com câmera/estado real e preserva seek.
Demos legadas sem CTA podem continuar sendo revistas visualmente; entrega produtiva
exige CTA e cartão. Nenhuma publicação antiga foi modificada.

Testes:78 direcionados passaram; Ruff e sintaxe JS aprovados. Teste real da patela
em cópia:150quadros, determinístico, cartão visível aprovado a72.517292s com
@biomecanicaemfocooficial. Sem chamadas a Codex/Gemini/TTS para testar.
Contextos dos canais ativos montados localmente; ver context-check.json.
Motor independente não foi interrompido. Novas autorias carregam o prompt atualizado;
retomadas ainda não entregues são ajustadas no início da próxima execução.
