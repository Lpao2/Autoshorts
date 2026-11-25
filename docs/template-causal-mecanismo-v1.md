# Template causal v1 — Entrega B (AutoShorts)

Contrato reutilizável para vídeos com peça ausente, falha visual, rewind local,
instalação e prova. O template USA a política já existente em
`autoshorts.rewind_policy` e os tempos reais de `timeline.json`.

## Integração atual

- `src/autoshorts/causal_template.py`: constrói/valida contrato genérico.
- `src/autoshorts/assets/templates/causal_guincho_v1.json`: episódio exemplar.
- NÃO altera `render.js`, `kit.js`, produção de voz ou seletor visual existente.
- Ainda NÃO está conectado automaticamente ao gerador de novos episódios.

## Regras cinematográficas

1. Apresentador → mecanismo; construção progressiva.
2. Testar o mecanismo sem a peça crítica e mostrar consequência física.
3. Rewind LOCAL, apenas da consequência; nada de voltar à construção inteira.
4. Manter câmera estável, narração avançando, indicador visível, efeito sonoro real.
5. Instalar peça crítica e provar visualmente o resultado; retorno ao apresentador e CTA.

## Política de som

Ganho do SFX original do rewind: 0,27 (40% menos que 0,45 da revisão J).
Isso é ganho linear, não necessariamente percepção subjetiva de volume.
O SFX exige fonte real do usuário e mixagem efetiva; não basta `K.som` se
`roteiro.efeitos.ganho` é zero. Não adicionar efeito a MP4 já remixado.

## Entrega C — futura conexão global

O gerador de episódios precisará chamar `compile_template(...)` antes de
renderizar e ligar cada plano ao controlador visual e ao seletor de assets.
A política de assets será catálogo existente > composição compatível > fallback
procedural registrado. Conferir compatibilidade funcional, não apenas nome.

## Segurança

Não publicar automaticamente. Requer inspeção humana. Não alterar vídeos aprovados.
