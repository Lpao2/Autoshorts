# Saúde da produção 3D — 07/11/2026

Auditoria de configuração e estado real no principal/servidor. Horários em America/Sao_Paulo.

19 canais original-3d habilitados no ciclo, com publicação automática após validação, 7 vídeos/semana e limite de 1 post/dia. Resolvedor efetivo: 19/19 Chatterbox, referência engenharia-alex-sintetica-v1, sem fallback, aceleração máxima 1,05. Os vínculos persistidos estão CONNECTED e correspondem aos IDs YouTube esperados; isso não representa uma nova validação OAuth online dos 19 destinos.

Os contextos reais foram montados sem chamar modelo: 19/19 incluem as extensões espaciais, direção visual e atuação. Maior contexto: 168.325 bytes de 200.000 permitidos. As novas materializações ativam luz depth, câmera steady/motivated, presença physical e acting beats. Isso configura o padrão e a auditoria, mas o acabamento de cada nova autoria continua dependendo do roteiro, dos recursos escolhidos e das capacidades do rig.

| Canal | Janela diária | Próximo job agendado | Plano anterior / situação |
|---|---|---|---|
| Canos e Fluxos | 19:20 | nenhum | Válvula de retenção de portinhola (check valve) — FAILED |
| Colheita 3D | 12:40 | nenhum | Sistema de trilha e separação axial em colheitadeiras de grãos — FAILED |
| Casa em Corte | 18:30 | nenhum | Como o sifão e o fecho hídrico impedem o retorno de gases e mau cheiro do esgoto para dentro de casa — FAILED |
| Grana Clara | 12:00 | nenhum | Mecanismo de separação por fricção em contadoras de cédulas — SCHEDULED |
| Energia em Giro | 18:10 | nenhum | Conversão de energia cinética e de pressão em energia mecânica rotativa na turbina Francis — SCHEDULED |
| Biomecânica em Foco | 20:00 | nenhum | BACKLOG |
| Do Fundo da Terra | 19:00 | nenhum | BACKLOG |
| Lente Aberta | 12:20 | nenhum | Como os prismas de Porro desviram a imagem dentro de um binóculo — SCHEDULED |
| Motor Aberto | 18:00 | nenhum | Como o diferencial automotivo permite curvas sem arrastar as rodas — FAILED |
| Fábrica em Movimento | 19:50 | nenhum | BACKLOG |
| Voo por Dentro | 18:20 | nenhum | Como o prato oscilante controla o voo do helicóptero — FAILED |
| Estrutura Viva | 19:10 | nenhum | BACKLOG |
| Prato Limpo | 12:30 | nenhum | Homogeneização de leite e quebra de glóbulos de gordura — FAILED |
| Fábrica Aberta | 18:50 | nenhum | Funcionamento interno de uma prensa excêntrica mecânica — FAILED |
| Cronosfera | 19:40 | nenhum | BACKLOG |
| Eureca Rápida | 12:10 | nenhum | Mecanismo interno do borrifador manual (gatilho) — SCHEDULED |
| Campo em Camadas | 18:40 | nenhum | Drenagem subterrânea agrícola e controle do lençol freático — NEEDS_RECONCILIATION |
| Tropa Pixel | 20:10 | nenhum | BACKLOG |
| Cidade por Dentro | 19:30 | nenhum | BACKLOG |
| Engenharia em 3D | 19:00 | nenhum | fora do ciclo recorrente |

Os temas da tabela são planos persistidos da execução de 06/11; FAILED/BACKLOG não são promessa de próxima postagem. A retomada diária pode selecionar outro tema pelo Gemini, considerando histórico. Não foi criado agendamento artificial para preencher a tabela.

Engenharia em 3D está vinculado e usa Chatterbox, mas permanece fora da biblioteca recorrente dos 19: produção/publicação desativadas, receita legada engrenagens-14 e revisão humana. Seus testes antigos em revisão foram preservados. Nenhum 21º canal 3D foi identificado nesse catálogo. A afirmação anterior de “todos os canais futuros” se refere ao caminho comum criar; não habilita por si só um canal fora do ciclo.

Publicador correto: systemctl --user no servidor, ativo e executando com sucesso. A consulta ao serviço de sistema retornava inativo porque não é a unidade usada. Scheduler e orquestrador de cortes permanecem ativos e não foram alterados.

O produtor no principal estava parado logicamente por circuit-open.json de 06/11 às 17:29, apesar do timer ativo. A causa registrada foi o fallback textual none repassado ao adaptador local, que aceita ausência de fallback ou objeto explícito Kokoro. production_voice já remove esse valor para novas materializações; episódios antigos preservam seus arquivos.

Nesta revisão foi corrigido o contador de falhas consecutivas: sucesso SCHEDULED também zera a contagem, como READY_FOR_REVIEW já fazia. Regressão reproduz falha -> agendamento bem-sucedido -> duas falhas e verifica que não abre um circuito indevido. 45 testes relacionados passaram em 0,48s.

Quatro publicações reais confirmadas na base central (manifestos/IDs/checksums declarados correspondentes; não foi refeito SHA256 dos MP4 remotos nesta rodada):
- Grana Clara: #379 — Como a contadora separa uma cédula por vez? — 07/11 12:00 — https://youtu.be/IbnfbaFjWcM
- Energia em Giro: #380 — Como a água faz uma turbina Francis girar? — 06/11 18:10 — https://youtu.be/OQAfDVS1u9Y
- Lente Aberta: #382 — Como os prismas desviram a imagem no binóculo? — 07/11 12:20 — https://youtu.be/9k5vtXS18k0
- Eureca Rápida: #381 — Como o gatilho do borrifador transforma água em gotas? — 07/11 12:10 — https://youtu.be/79U_WBgHVAI

## Retomada comprovada

Teste real do adaptador: chatterbox 0.1.7, 3.84s de áudio em 32.429s; segunda chamada reutilizou o mesmo arquivo/cache. O WAV foi validado quanto a formato/duração, sem nova avaliação de naturalidade.

circuit-open.json foi arquivado com seu conteúdo preservado, após o teste e 45 regressões. Recibo em resume-action.json. Retomado apenas autoshorts-original-3d.service no principal com --no-block; timer já habilitado. Não houve edição/reinício de serviços do servidor nem upload manual. O ciclo usa --agendar e continuará produzindo/publicando pelo caminho automático já autorizado.

- grana-clara: PRODUCING — Mecanismo de leitura e comunicação por indução em terminais NFC/aproximação; gpt-6.1-sol / high; novas orientações confirmadas no contexto: True.

A primeira nova produção é Grana Clara/NFC. Ainda não é um job SCHEDULED e não há horário confirmado na fila: o resultado precisa completar autoria, Chatterbox, revisão, render, QA e entrega. Se estiver pronto, a próxima janela do Grana Clara é 08/11 às 12:00 (São Paulo). Os outros temas serão escolhidos sequencialmente pelo Gemini; não estão todos definidos ainda. Não prometer os planos antigos falhos como próximos posts.

## Janelas atuais do ciclo ativo

| Canal | Horário diário | Tema novo confirmado nesta retomada |
|---|---|---|
| Grana Clara | 12:00 | Mecanismo de leitura e comunicação por indução em terminais NFC/aproximação |
| Eureca Rápida | 12:10 | a selecionar no ciclo |
| Lente Aberta | 12:20 | a selecionar no ciclo |
| Prato Limpo | 12:30 | a selecionar no ciclo |
| Colheita 3D | 12:40 | a selecionar no ciclo |
| Motor Aberto | 18:00 | a selecionar no ciclo |
| Energia em Giro | 18:10 | a selecionar no ciclo |
| Voo por Dentro | 18:20 | a selecionar no ciclo |
| Casa em Corte | 18:30 | a selecionar no ciclo |
| Campo em Camadas | 18:40 | a selecionar no ciclo |
| Fábrica Aberta | 18:50 | a selecionar no ciclo |
| Do Fundo da Terra | 19:00 | a selecionar no ciclo |
| Estrutura Viva | 19:10 | a selecionar no ciclo |
| Canos e Fluxos | 19:20 | a selecionar no ciclo |
| Cidade por Dentro | 19:30 | a selecionar no ciclo |
| Cronosfera | 19:40 | a selecionar no ciclo |
| Fábrica em Movimento | 19:50 | a selecionar no ciclo |
| Biomecânica em Foco | 20:00 | a selecionar no ciclo |
| Tropa Pixel | 20:10 | a selecionar no ciclo |

## Limitações remanescentes

- Engenharia em 3D tem 3 testes antigos em revisão e está fora da biblioteca de 19; não foi ativado nem foram publicados esses testes. Entrar no ciclo exigirá incorporar seu perfil ao catálogo editorial recorrente (hoje a biblioteca valida exatamente os 19 migrados) e definir a revisão/publicação dele.
- Episódios antigos/retomados com cena já criada não recebem uma reautoria visual completa automaticamente. As regras novas são materializadas nas autorias novas.
- Os próximos 19 resultados completos ainda não foram produzidos/assistidos nesta revisão. A auditoria confirma a configuração e o início real, não aprovação antecipada de todos.
- Qwen e Chatterbox PT-BR dedicado continuam sem instalação; a voz aprovada atual foi mantida.
