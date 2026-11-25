# Prensa — falha confirmada e contenção — 12/11/2026

Vídeo: original-837116e887362b9f83189ded, publicação 522, scheduler 529.
Avaliação humana: REJECTED. O arquivo não foi refeito nem sobrescrito.

## Causa da imagem escura

Frames extraídos do MP4 em 8s e 35s mostram uma parede escura, com textos sobrepostos.
O raycast real, em 8s, encontra primeiro `background-wall` do `continuous-environment`
(distância 13,65m), antes do mecanismo. Câmera: [9,43;3,52;-15,66]; cabeçote
aproximadamente [1,75;1,81;-1,18]. A câmera olha através do fundo construído.

As luzes estão ativas: preenchimento hemisférico 0,68 e direcionais do pacote
2,1 / 1,02 / 1,12. O JSON contém steady, continuous-v1, shot-anchors-v1 e depth,
mas esses rótulos NÃO comprovam um resultado correto. Não é corrupção do MP4 ou
simples ausência de luz. A iluminação efetiva é aplicada pelo próprio pacote.

O QA antigo testava bounding boxes/frustum, não pixels ocluídos. `blackdetect`
verificava preto quase absoluto (limiar 0,02); parede cinza-escura e texto branco
não são um intervalo totalmente preto. Por isso o erro passou, indevidamente.

## Causa editorial

O autor classificou uma prensa como `causal_layers` e só declarou cabeçote e disco
como montagem. Base, estrutura e demais elementos continuaram prontos. O validador
v5 aceitava a existência do contrato, sem verificar a cobertura do mecanismo.
Foi uma brecha da integração/QA: não corresponde ao padrão H aprovado pelo usuário.

## Correções implementadas

- Direção v6: máquinas/circuitos exigem construction; causal_layers fica reservado
  a sistemas naturais. Nova autoria declara raiz completa, base/estrutura e
  mecanismo distinto. O runtime rejeita malhas do sistema fora das peças montadas,
  componentes aninhados e um conjunto pronto disfarçado de peça única.
- Revisão visual mede pixels reais do sujeito, com/sem obstáculos, sem legendas
  ou rótulos DOM. Reprova oclusão e sujeito sem iluminação. Registra resultados
  de pixels, em vez de confiar somente no enquadramento geométrico.
- Peças abaixo da resolução do passe reduzido ficam explicitamente não mensuráveis;
  não são falsamente aprovadas como visíveis nem tratadas como parede por esse teste.
  As demais conferências de tamanho/frustum/mostra continuam em vigor.
- Hash do auditor de pixels participa da validade da evidência visual.
- Saída alternativa de relatório permite reavaliar entregas sem substituir seus
  relatórios. Na primeira reavaliação da prensa, o visual-dense local foi substituído
  pelo resultado reprovado; aprovação anterior permanece documentada em qa-video
  e visual-review-evidence, copiados neste diretório. MP4/voz/roteiro preservados.

Reprodução do erro: auditor novo reprovou 27 amostras da prensa. Cabeçote: zero
pixels visíveis contra 645 pixels projetáveis, apesar de estar no frustum.
Teste de regressão no navegador: sujeito iluminado passa, parede bloqueando reprova,
mesmo sujeito sem luz reprova. Fixture boa: 45 amostras, zero falhas, determinística.
130 testes selecionados passaram; Ruff e sintaxe JavaScript passaram.

## Contenção e limites

Timer de produção desativado; worker já estava inativo. Apenas scheduler 529 foi
cancelado por avaliação humana, antes de upload. Demais publicações não alteradas.
Human review rejeitada registrada no automation e checkpoint dos três testes.

H aprovada preservada por hashes de cena, voz e MP4. Sem chamadas a modelos/TTS,
sem render completo novo e sem alteração de motor/ original. Não se afirma que a
prensa esteja consertada: ela precisa de cena/roteiro novos que construam realmente
uma prensa, enquadramento fora da parede e avaliação visual antes de religar.

Os outros dois arquivos não foram reprovados automaticamente por essa reclamação.
A medição reduzida encontrou apenas casos abaixo da sua resolução nesses dois,
que precisam da avaliação humana; não se confundem com a oclusão maciça da prensa.
