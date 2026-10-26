# Rollout independente por plataforma

| Fase | Teto ativo total | Limite por grupo | Branding em lote |
|---|---:|---:|---|
| 1 | 1 | uma conta piloto | Não |
| 2 | 4 | 1 | Não |
| 3 | 8 | 2 | Não |
| 4 | 60 | 15 | Após aprovação |

Todas as novas plataformas começam na fase 1 **desabilitadas**; real publish,
bulk publish, bulk onboarding e profile updates começam desativados. YouTube
existente não recebe um novo limite artificial de uma conta.

Primeiro autorize a fase 1, cadastre/conecte uma conta e teste apenas essa marca.
Confirme ID, bytes, direitos, privacidade, resultado, histórico e persistência
após reinício. Só depois aprove a fase seguinte. Não se pode pular etapas.

A GUI exige checkboxes de evidências (testes, conector, contas, histórico,
ausência de bloqueios) e nota. São declarações do responsável, não uma alegação
de auditoria/aprovação pela plataforma. Registre evidência real do piloto na nota.

CLI equivalente: arquivo privado de evidências, sem secrets:

```json
{"tests":true,"connector":true,"accounts":true,"history":true,
 "no_critical_blocks":true,"note":"Piloto conferido no perfil correto e após reinício"}
```

```bash
autoshorts-platforms approve-stage instagram 1 evidence.json --confirm
# Apenas quando o app/conta realmente forem elegíveis:
autoshorts-platforms approve-stage instagram 1 evidence.json --confirm --allow-real-publish
```

As mesmas validações ficam no repository e em triggers SQL para contas ativas.
Importar uma conta desativada não a habilita para publicar. Reatribuir marcas
entre grupos também verifica limites. Tokens continuam independentes por conta.
Bulk publish permanece desligado; chegar à fase 4 não autoriza 60 posts.
TikTok/Kwai/Bilibili não recebem real publish apenas porque o usuário marcou
uma flag: seus conectores continuam limitados ao suporte efetivamente implementado.
