# Escuta experimental v0.1 — etapa 8

Harness manual isolado. Não integra produção, serviços, automação, render ou
publicação. Não instala dependências. Nenhum controle direto de ênfase por
palavra é oferecido pelo adaptador inspecionado.

## Reprodução

Da raiz do repositório, testes leves:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -B -m unittest discover -s experiments/voice-director-v04/listening-v01 -p 'test_*.py' -v
```

Benchmark (somente quando uma nova rodada de até cinco gerações for autorizada):

```sh
PYTHONDONTWRITEBYTECODE=1 /home/lpao/tts-ptbr-lab-v021/venv-chatterbox-ptbr/bin/python -B experiments/voice-director-v04/listening-v01/benchmark.py --output experiments/voice-director-v04/listening-v01/nova-rodada --synthesize
```

A saída deve ser uma subpasta inexistente deste harness; caminhos existentes
são recusados. Sem `--synthesize`, registra ausência de síntese. Resultados são
criados com modo exclusivo. Falha retorna código 2 na versão final do script.
O limite é de cinco chamadas por execução, sem repetição automática; não há
orquestração de rodadas. Não executar outra rodada nesta entrega após cinco
chamadas, mesmo se a avaliação vocal for ruim.

## Desenho controlado

Cinco chamadas reais a `model.generate`:

1. Pergunta isolada.
2. Resposta isolada.
3. Pergunta e resposta contínuas.
4. Contraste original com vírgula.
5. Contraste com ponto antes de “mas”.

A junção de 1 e 2 não é inferência adicional. Usa `join_pcm` existente,
preenche somente silêncio faltante e preserva bordas. O alvo escolhido é
710 ms (`pergunta_exclamacao` do perfil efetivo v0.3), e não 320 ms.
`pause-policy.json` v0.4 oferece faixa experimental de 450–700 ms, explicitamente
não aplicada. Não existe um valor único v0.4 já aprovado; este teste usa a
transição configurada no backend atual.

Todas as chamadas usam seed 42, CPU, quatro threads, mesma referência e mesmos
parâmetros globais do perfil `explicacao`: exaggeration 0.56, temperature 0.8,
cfg_weight 0.45. Não se aplicam overrides de pergunta nem perfis distintos,
pois isso confundiria contexto e pontuação com mudança de configuração. Logo,
o teste A reproduz a transição atual, mas não toda a direção v0.3 de produção.
O contexto contínuo e os contrastes passam diretamente ao método existente,
sem `chunk_text`, que separaria frases e vírgulas, invalidando esta comparação.
Defaults adicionais da instalação: repetition_penalty=1.2, min_p=0.05, top_p=1.0.

A variante de contraste mantém “mas” minúsculo para preservar exatamente as
palavras; o ponto é uma hipótese de fronteira prosódica, não garantia de foco.
O normalizador instalado mantém esse ponto; converter `;`, `:` ou `...` em
vírgula impediria um contraste efetivo dessas outras pontuações.

## Integridade e avaliação

Os textos canônicos são literais ao pedido: `terraco agricola` e `agua` não
ganham acentos automaticamente. UTF-8 e testes com `água` verificam que acentos
existentes não são descartados. Não se altera `torque` para `tórque`.
`integridade.json` inclui hashes canônicos, igualdade de palavras Unicode
sensível a maiúsculas/acentos e igualdade de caracteres quando aplicável.
Não há ASR: integridade da entrada não garante integridade do que foi falado.
Ouvir para detectar omissões, repetições, pronúncia e alteração de significado.

Abrir `comparar.html` da rodada concluída sem consultar `mapeamento.json`.
A página só expõe X/Y; nomes dos arquivos comparativos não revelam A/B. A
cegueira é operacional: quem consulta o JSON, código ou áudios intermediários
conhece a identidade. Não é um ensaio estatístico com ouvintes independentes.

Avaliar conclusão natural da pergunta, separação perceptível da resposta,
foco na desaceleração/infiltração e no contraste “mais devagar”/“mais torque”,
fluidez, cortes e integridade. Registrar preferência X/Y/empate e motivo em
arquivo novo. Maior volume, entusiasmo ou silêncio não equivalem a ênfase.
Nenhuma nota automática, escolha de vencedor ou classificação premium.

## Segurança e limites

Inspeção: protótipo v0.4, `ptbr_v03.py`, `direction_v03.py`, `tts_v03.py`,
`tts_lab.py` e `chatterbox/mtl_tts.py` instalado. Carregador real:
`lab.load_chatterbox` → `ChatterboxMultilingualTTS.from_local`, selecionando
`t3_pt_br.safetensors`. Mantém a exceção existente somente para os dois buffers
esperados do S3Gen, sem relaxar a validação dos demais pesos.

Preflight exige quatro arquivos locais e referência existente, com SHA-256.
Não chama `from_pretrained`. Flags offline, rede e subprocessos bloqueados via
audit hook Python; caches novos/temporários redirecionados para a rodada.
O hook não é um sandbox para chamadas nativas arbitrárias; a execução também
ocorre no sandbox do ambiente. Se um componente tentar buscar recurso ausente
ou escrever fora da rodada, a execução falha; não autoriza download automático.

Duração e pausas são calculadas dos WAVs reais: PCM16 mono, janelas de 5 ms,
limiar de pico -42 dBFS, trechos silenciosos de pelo menos 50 ms. São estimativas
acústicas, não alinhamento de palavras: respiração, fricativas e ruído podem
alterar a detecção. Em fala contínua, não se identifica automaticamente qual
intervalo corresponde ao fim da pergunta ou ao “mas”. A fronteira da junção é
medida pelas bordas dos segmentos; os demais intervalos ficam disponíveis no
JSON, sem atribuição semântica falsa. Nada é recortado, acelerado ou normalizado.

Uma seed fixa não garante reprodução bit a bit em outra versão de bibliotecas
ou máquina. Apenas uma amostra por condição; diferenças podem ser estocásticas.
Passar testes de contrato e medir silêncio não comprova naturalidade nem ênfase.
