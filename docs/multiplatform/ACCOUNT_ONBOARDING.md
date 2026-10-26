# Primeiro cadastro e autorização

1. Abra `autoshorts-gui` → **Gerenciamento de Canais**.
2. Faça preview e migração com backup. Confira grupo e marca; corrija somente a
   associação administrativa quando necessário.
3. Abra os detalhes da marca e a aba da plataforma. O painel mostra IDs, estado,
   perfil, assets, pendências e capacidades.
4. **Cadastro assistido** abre a página oficial e prepara username/bio/arquivos.
   A disponibilidade do username fica UNVERIFIED até você conferi-la na rede.
5. Faça cadastro, e-mail/SMS/idade/CAPTCHA/2FA manualmente. Use a conferência para
   registrar CREATED, BRANDED ou MANUAL_ONLY. Registro não significa autorização.
6. Registre o perfil real em **Registrar conta**. A conta fica desativada até a
   aprovação de rollout. Uma conta ativa por marca/plataforma.

## Instagram Login

Configure app Meta com Instagram Login, conta profissional Creator/Business,
redirect URI HTTPS registrado e permissões/revisão apropriadas. Configure no
ambiente privado `AUTOSHORTS_INSTAGRAM_CLIENT_ID`,
`AUTOSHORTS_INSTAGRAM_CLIENT_SECRET`, `AUTOSHORTS_META_API_VERSION`.

Instale `.[multiplatform]` para keyring. Se não houver keyring seguro, escolha
explicitamente `AUTOSHORTS_MP_CREDENTIAL_BACKEND=file` e
`AUTOSHORTS_MP_CREDENTIAL_DIR` fora do Git. Arquivos usam 0600/diretório 0700.
Não há fallback silencioso.

Use **OAuth**, conclua a autorização no site oficial e cole a URL de retorno
em **Concluir OAuth** (campo oculto). O aplicativo verifica hash de state,
redirect exato, expiração, consumo único, perfil profissional e ID esperado
antes de substituir a credencial. Não registra code/token em logs ou SQLite.
O fluxo Instagram Login documentado não oferece PKCE neste adaptador; não se
inventa parâmetro. Secrets do app ficam no ambiente, nunca no pacote público.

**Verificar** consulta o perfil real. `refresh-account ID` renova uma autorização
ainda válida; token expirado/revogado exige nova autorização. Desconectar desativa
a referência local. Revogue também o acesso nas configurações oficiais se desejar
invalidar a autorização no provedor; nenhum endpoint de revogação não confirmado
é chamado automaticamente.

TikTok/Kwai/Bilibili: modo manual. Nunca registrar uma conta manual como AUTHORIZED.
Para contas existentes, use o mesmo registro de perfil e onboarding, sem criar
outra conta remota. Grupos não representam logins universais dessas plataformas.
