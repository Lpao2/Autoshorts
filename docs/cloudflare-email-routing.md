# E-mails das marcas / Cloudflare

Em **Gerenciamento de Canais → E-mails / Cloudflare**, aplique **Migrar
e-mails com backup**. Isso atualiza somente a extensão multiplataforma de 1
para 2, preservando o schema legado 31. A migração é opcional, incremental e
idempotente; não a execute copiando um banco sobre o banco operacional.

Informe Zone ID e Account ID (32 caracteres hexadecimais). O domínio é
`autotech.gripe`. O token existente é lido em memória pelo `secret-tool`, com
atributos `application=autoshorts service=cloudflare-email-routing`; nenhum
campo de token aparece na GUI. É necessário acesso ao keyring da sessão Linux.

1. **Salvar configuração** e **Testar conexão**. O teste verifica token ativo,
   leitura de regras e destinos. Não prova permissão de escrita, pois não cria
   regras de teste.
2. **Sincronizar Cloudflare**. Regras inequívocas existentes, incluindo Outplay,
   são importadas por endereço exato. Catch-all não é alterado. A sincronização
   consulta a API e atualiza somente o SQLite local.
3. **Configurar destinos Google**: associe explicitamente cada GoogleIdentity
   ao Gmail verificado retornado pela API. Destinos pendentes são inelegíveis.
   Sincronize novamente para validar os destinos das regras importadas.
4. Revise uma marca, seu endereço e seu destino. **Alterar sugestão** permite
   resolver colisões antes de provisionar, sem acrescentar números sozinho.
5. **Criar encaminhamento** pede confirmação individual mostrando endereço e
   Gmail. Consulta novamente as regras e destinos antes do único POST.
6. **Consultar regra**, sincronizar e **Copiar endereço**. O onboarding das
   demais plataformas mostra endereço, grupo e estado, sem ler mensagens ou
   capturar códigos.

O endereço fica permanente após a criação ou uma resposta incerta, inclusive
quando a marca muda de nome. Timeout ou interrupção após POST mantém uma
intenção persistida e permite apenas reconciliação por leitura; não repita a
criação manualmente se o estado remoto continuar desconhecido. Regras
conflitantes ou desativadas exigem revisão humana no Cloudflare. Não há
operações de alteração, exclusão, DNS ou catch-all nesta integração.

**Preview 60 / dry-run** sincroniza por leitura, mostra resultados individuais,
conflitos e total a criar. Não existe execução em lote nesta versão; cada
criação continua individual e explicitamente confirmada. O limite verificado
antes do POST é de 200 regras. Outros escritores externos concorrentes ainda
podem alterar regras entre consulta e criação; sincronize e revise conflitos.

CLI auxiliar: `autoshorts-platforms email-migrate [--apply]`,
`email-preview` (somente leitura local) e `email-sync` (GET remoto e atualização
local). Use os argumentos globais `--state-db` e `--config` antes do comando.
Nenhum comando CLI cria regras.

Contratos oficiais: [Rules](https://developers.cloudflare.com/api/resources/email_routing/subresources/rules/)
e [Addresses](https://developers.cloudflare.com/api/resources/email_routing/subresources/addresses/).
