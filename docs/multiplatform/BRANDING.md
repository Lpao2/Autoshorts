# Branding e pacotes

O BrandPlan ID é a identidade permanente. A extensão resolve logo/banner dos
assets APPROVED existentes e usa a logo como avatar de origem. Nome, descrição,
paleta, prompts e presets originais não são sobrescritos.

O assistente prepara username e bio com limites locais conservadores por
plataforma. São sugestões editáveis; não são prova de disponibilidade ou de que
todos os campos são aceitos na região da conta. Conflitos locais são sinalizados.

**Exportar branding** gera `setup.json` sem secrets e os assets com SHA-256.
Os arquivos originais não são alterados nem regenerados. Reutiliza hardlinks
quando possível e links para o original quando os volumes diferem: não edite os
arquivos vinculados. Para transportar a outro computador, copie os bytes dos
assets, sem levar credenciais. Formatos/dimensões não confirmados exigem revisão
manual; não há transformação silenciosa para encaixar uma regra desconhecida.

Novas redes não têm atualização automática de avatar/bio implementada; aplicar
no site oficial e marcar BRANDED na conferência. O fluxo de branding YouTube
existente continua disponível na sua aba original.

Preparação em lote: somente fase 4 e `allow_bulk_onboarding`. Selecione um grupo;
gera até 15 pacotes independentes, registra pendências e aponta NEEDS_ASSET quando
não há logo. Não cria perfis nem executa cadastro em massa.

```bash
autoshorts-platforms export-branding BRAND_ID instagram platform-exports/setup
autoshorts-platforms branding-batch instagram GROUP_ID platform-exports/batch
```

Exports são diretórios novos; nunca sobrescrevem um pacote anterior.
