# Branding dos 19 canais 3D

O piloto Grana Clara foi concluído: logo, banner e descrição aplicados e verificados.
Seu nome permaneceu Grana Clara e o identificador atual foi preservado.

Cada pasta numerada contém logo.png, banner.png, descrição, nome, sugestão de
identificador, ID real, conta Google e link direto do Studio.

## Aplicar a parte automática nos outros 18

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/autoshorts-publish branding-rollout \
  --channels-file /home/lpao/Documents/ChatGPT/Autoshorts/branding/maquina-preguica-3d/entrega-manual-19/proximos-18.json \
  --confirm-branding
```

Aplica banner e descrição pela API, importa versões dos PNGs e atualiza o perfil
interno com o prompt editorial existente. Mantém canais desativados e pausados,
sem produzir/publicar vídeos, mudar horários ou chamar Codex/Gemini.
O comando faz backup, valida IDs/hashes e salva recibos por canal em
`~/.local/state/autoshorts/branding-rollouts/`. Uma repetição reutiliza as etapas
concluídas. Se um upload ficar com resultado incerto, o comando para e exige
reconciliação em vez de enviar imagens novamente às cegas.

Sem `--confirm-branding`, apenas mostra os 18 destinos e operações.

## Parte manual no Studio

Depois da API, abra o link em LEIA-ME.md da pasta correspondente. Confirme o ID.
Carregue logo.png em Foto de perfil e altere o nome quando necessário. O handle
é apenas uma sugestão: disponibilidade não verificada. Não substitua por um nome
improvisado se estiver indisponível. Salve somente o perfil, sem publicar vídeos.

Para conferir depois das alterações manuais:

```bash
/home/lpao/Documents/ChatGPT/Autoshorts/.venv/bin/autoshorts-publish branding-rollout \
  --channels-file /home/lpao/Documents/ChatGPT/Autoshorts/branding/maquina-preguica-3d/entrega-manual-19/proximos-18.json \
  --verify-studio
```

A conferência consulta o ID autenticado, nome, descrição, banner e mudança da foto.
Ela não altera o YouTube. `COMPLETE` exige nome esperado, banner/descrição
confirmados e foto diferente do backup; a conferência visual do PNG escolhido
continua sendo responsabilidade de quem fez o upload manual.

Os 11 canais reserva não aparecem na seleção. O piloto não é repetido pelo lote.
Nenhum serviço operacional precisa ser reiniciado. Alterações de produção diária
e publicação continuam sendo uma etapa separada.
