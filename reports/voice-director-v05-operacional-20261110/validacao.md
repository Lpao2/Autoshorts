# Validação operacional final — 2026-11-10

Resultado: ATIVO. Política voice-director-ptbr-v0.5 confirmada em inferência real pelo serviço HTTP local de produção (backend ptbr-v03).

Antes do reinício: /health ready, supervisor 528056 e worker 528110 com identidade antiga 62a386678e8aa416779c28a2c31dabac26576e576455d70a78d916419e206913. Locks de CPU e original-cycle livres; serviço de produção inactive/dead, MainPID=0; nenhum render/síntese em execução. Banco consultado somente para leitura: publication_jobs CANCELLED=1, COMPLETED=4, SCHEDULED=2; mp_jobs vazio. Estados locais do ciclo sem execução ativa. Timer preexistente active/waiting, preservado.

Controlador, serviço e worker instalados iguais byte a byte às cópias deploy/tts. Reinício somente pelo controlador existente, sob locks de CPU e ciclo: python3 ~/tts-lab/ttsctl.py restart --engine chatterbox --backend ptbr-v03. Novo supervisor 1421881; novo worker 1422177.

Identidade carregada: e77fb51cd1af07d10f608c1e8dadaa251fe9c4dd3c1d24a2a1b798349af50dff. Política habilitada; internal_pause_edits=false. Snapshot obtido pelo seletor de voz de produção e enviado ao endpoint 127.0.0.1:3910/v1/audio/speech. Texto: “A voz está pronta? Sim, podemos continuar.” HTTP 200, WAV mono 24 kHz, 3,845 s. Dois segmentos novos, sem cache hit. Evento generation_complete confirma voice_director v0.5, seis parâmetros configurados, transição resposta, alvo 710 ms e complemento de 5 ms. /health final ready e mesma identidade. Evidências completas em resultado.json, request.json e eventos-integracao.json; áudio em integracao.wav.

122 testes passaram em 4,29 s, sem cacheprovider nem escrita de bytecode, cobrindo a suíte da etapa 12. Saída em testes.txt.

A política foi utilizada pelo trecho TTS real de produção. Não foi executado episódio completo, render de vídeo, ASR ou avaliação auditiva; isso não comprova qualidade perceptiva nem continuidade entre cenas. Código, configuração, motor, vendor, episódios e caches antigos não foram editados. A inferência criou novos segmentos no cache de produção. Sem instalação, download, API externa, ativação de agendamento, publicação, outro agente ou commit.
