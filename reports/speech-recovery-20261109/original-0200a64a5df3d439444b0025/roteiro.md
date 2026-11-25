A CONCEITO
Pergunta central: como desviar a peça escolhida sem parar a esteira nem atingir a seguinte?
Resposta simples: manter a decisão associada à peça e coordenar sua chegada com o tempo de resposta do empurrador.
Estrutura: comportamento_investigacao.
Relações necessárias: inspeção escolhe; transporte muda a posição; comando antecipado permite que o movimento pneumático coincida com a chegada.
Guia: operadora industrial acompanha a linha na abertura, indica a inspeção sem contato e reaparece no enquadramento final para observar a saída.
Complexidade: complexa, pela ligação entre identificação, deslocamento e atraso de resposta. Orçamento editorial: aproximadamente 96 s de explicação e 8 s reservados ao convite acrescentado pelo produtor; confirmar 90–120 s com o TTS local, sem acelerar a voz.

INVENTÁRIO E GEOMETRIA
Ambiente: fábrica pronta de K.MPTriagemAutomatizadaV1, com seu piso, bancada, proteções fechadas, materiais, calhas e iluminação. Não acrescentar oficina ou plataforma elevatória.
Unidade: 1 unidade = 1 metro. Escala global do conjunto = 1; escala da operadora = 1. Não redimensionar componentes isolados.
Eixos: transporte em +X; vertical +Y; desvio B em +Z; desvio C em −Z. Preservar orientações e montagem nativas.
esteira: grupo real pecas.esteira.g; duas polias e 64 palhetas, dimensões e apoios nativos. Transporte identificado por um descendente real que muda de transformação.
inspecao: pecas.sensores.g; fotocélula e portal sintético originais. Representa a estação de inspeção, sem ser apresentado como câmera funcional. Dimensões relativas, localização e altura obtidas do Box3 real, sem inventar tamanho de câmera.
peca_b: segundo produto real, classe B na configuração padrão; sua altura é superior ao limiar ilustrativo de 0,215 m. Não chamar essa classe de defeito. peca_c: terceiro produto real, que segue atrás e passa pelo primeiro desviador.
atuador_b: pecas.atuadorB.g, com cilindro, haste, palheta, válvula e mangueiras nativas. Eixo lateral e curso preservados; não deslocar corpo, conexões ou pivôs. ejetor_movel: descendente real desse grupo com variação de posição ou escala durante o pulso; nunca um objeto auxiliar.
saida_b: calha e bandeja reais de pecas.saidaB.g; manter encaixe original com o percurso +Z. Demais saídas continuam presentes no mundo.
personagem: controlador K.MPCozyOperadoraIndustrialV1, origem nos pés. Posição inicial derivada do limite esquerdo dos sólidos reais, seguida de beside com folga de 0,32 m e apoio no piso medido. Sem caminhada ou contato manual.
Dimensões relativas e envelopes: usar os limites geométricos reais do pacote para bancada, esteira, portal, atuador, calha e ator. A largura da peça, curso da haste e profundidade da calha permanecem os do modelo; não substituí-los por medidas presumidas. As câmeras usam envelopes fixos que incluem trajetórias e extremos dos gestos.
Encaixes: os apoios, eixos concêntricos, conexões de mangueiras, cilindro e haste são os originais do pacote. A autoria não altera a hierarquia mecânica nem cria novos encaixes.
Limites: opções padrão de classificação, velocidade 1, grade fechada; apenas o relógio absoluto da demonstração é reparametrizado para acompanhar a fala. Não representa mudança da velocidade física da linha.
Teste dos substantivos: peça, esteira, portal, haste, palheta, válvula, cilindro e calha usam malhas reais. Imagem e câmera real são referências à aplicação industrial, explicitamente substituídas pelo portal sintético; não se exibe captura fictícia. Ar é a causa física explicada, sem partículas ou simulação de pressão.

B/C ROTEIRO E PLANEJAMENTO

PLANO 1 [gancho]
Fala: A esteira continua andando, mas o empurrador precisa desviar esta peça sem atingir a que vem atrás.
Função: gancho; mostrar transporte contínuo antes da intervenção lateral.
Objetos/mostra: esteira, peca_b, personagem. Proteção e estrutura permanecem como contexto.
Fenômeno e ação causal: a peça B avança em +X; as palhetas e polias acompanham o mesmo relógio nativo. Ainda não há ejeção.
Gatilho: “peça”; operadora acompanha a peça, sem tocar na máquina.
Estado inicial/final: B antes da inspeção → B próxima ao portal.
Câmera: tomada fluxo; conjunto em três quartos pelo lado +Z, incluindo operadora e percurso. Começo estável, seguido da aproximação contínua ao grupo de inspeção.
Observação: reconhecer qual peça será acompanhada; sem corte.
Rótulo: “Esteira em movimento”, acima da máquina. Efeitos e sons adicionais: nenhum.

PLANO 2 [portal]
Fala: O segredo começa antes: aqui, o portal representa uma inspeção por câmera, com informações da peça simuladas.
Função: observação; estabelecer a representação e seu limite.
Objetos/mostra: inspecao, peca_b.
Fenômeno e ação causal: a peça atravessa a região do portal; os feixes são os originais da leitura sintética.
Gatilho: “portal”; operadora indica direcionalmente o grupo real, permanecendo no mundo e fora do close.
Estado inicial/final: B chegando → B na estação ilustrada.
Câmera: tomada inspecao, aproximação pelo mesmo lado livre; enquadrar portal e envelope de B.
Observação: permitir identificar o portal sem sugerir reconhecimento por uma câmera funcional.
Rótulo: “Inspeção ilustrada”. Efeitos e sons adicionais: nenhum.

PLANO 3 [decisao]
Fala: Na linha real, o sistema analisa a imagem e decide qual peça deve sair; enxergar e empurrar são etapas diferentes.
Função: explicação; distinguir decisão e execução.
Objetos/mostra: inspecao, peca_b.
Fenômeno e ação causal: B deixa lentamente a região de inspeção, enquanto o empurrador permanece distante. O rótulo representa a decisão conceitual, sem criar um sinal elétrico fictício.
Gatilho: “decide”; substituir o único rótulo por “Decisão de desvio”.
Estado inicial/final: peça na inspeção → peça identificável imediatamente adiante.
Guia: observação física discreta, fora do enquadramento técnico.
Câmera: continuar exatamente a tomada inspecao; sem novo zoom ou inversão de lado.
Observação: a separação espacial permite entender por que a decisão antecede o empurrão.
Efeitos e sons adicionais: nenhum.

PLANO 4 [associacao]
Fala: Essa decisão precisa continuar ligada à mesma peça, mesmo depois que ela deixa a área de inspeção.
Função: descoberta; preservar a associação durante o transporte.
Objetos/mostra: peca_b, inspecao.
Fenômeno e ação causal: a mesma peça B continua em +X, mantendo forma e cor; nenhuma cópia ou troca de produto.
Gatilho: “mesma”; rótulo “A mesma peça”.
Estado inicial/final: B ao sair do portal → B mais adiante na esteira.
Guia: permanece no posto inicial, sem novo gesto.
Câmera: mesma tomada inspecao, com envelope fixo abrangendo a pequena saída de B.
Observação: acompanhar identidade e posição, sem alegar memória real do controlador do pacote.
Efeitos e sons adicionais: nenhum.

PLANO 5 [percurso]
Fala: Enquanto a esteira avança, o controle acompanha quanto falta para a peça alcançar o empurrador.
Função: explicação; conectar transporte e posição de atuação.
Objetos/mostra: peca_b, atuador_b, esteira.
Fenômeno e ação causal: B se aproxima longitudinalmente da palheta lateral; a distância restante diminui.
Gatilho: “quanto falta”; rótulo “Distância até o desvio”.
Estado inicial/final: B distante → B mais próxima do atuador.
Guia: fora do enquadramento, acompanhando a linha sem contato.
Câmera: tomada aproximacao; deslocamento contínuo que revela B e o atuador na mesma composição, sem órbita.
Observação: manter referências espaciais para perceber a redução do intervalo.
Efeitos e sons adicionais: nenhum.

PLANO 6 [previsao]
Fala: Com velocidade constante e sem escorregamento, distância e velocidade permitem prever essa chegada.
Função: explicação; apresentar as condições da previsão.
Objetos/mostra: peca_b, esteira, atuador_b.
Fenômeno e ação causal: movimento nativo coerente da peça com o transportador; não demonstrar escorregamento inexistente.
Gatilho: “constante”; rótulo “Sem escorregamento”.
Estado inicial/final: B em aproximação → B antes da janela de atuação.
Guia: sem gesto adicional.
Câmera: mesma tomada aproximacao, mantendo a orientação e o enquadramento do percurso.
Observação: condições explicitadas na fala; não exibir fórmula ou precisão inventada.
Efeitos e sons adicionais: nenhum.

PLANO 7 [antecipacao]
Fala: O comando precisa sair um pouco antes: a válvula libera o ar, e o cilindro leva tempo para responder.
Função: descoberta; ligar antecipação ao atraso físico.
Objetos/mostra: atuador_b, peca_b.
Fenômeno e ação causal: mostrar válvula, mangueiras e cilindro reais enquanto B termina a aproximação. A fala explica o princípio industrial; o modelo não calcula pressão ou atraso de válvula.
Gatilho: “antes”; rótulo “Antecipar a resposta”.
Estado inicial/final: peça antes da estação → instante anterior ao pulso geométrico do atuador.
Guia: fora do close, sem manipulação.
Câmera: continuar tomada aproximacao; a passagem para o detalhe ocorre suavemente junto ao início do próximo bloco.
Observação: não adicionar LED, fluxo de ar ou comando simulado que não exista no pacote.
Efeitos e sons adicionais: nenhum.

PLANO 8 [ejecao]
Fala: Na chegada, o ar move a haste, e a palheta empurra a peça para a calha lateral: é a ejeção pneumática.
Função: consequência; revelar o desvio físico.
Objetos/mostra: atuador_b, peca_b, saida_b.
Fenômeno e ação causal: pulso nativo da haste e palheta; B sai do eixo longitudinal em +Z, em direção à calha. Não animar B independentemente do mecanismo do pacote.
Gatilhos: “move” associa o avanço real da parte móvel; “empurra” associa o início do deslocamento lateral observado.
Estado inicial/final: palheta recolhida e B alinhada → palheta avançada e B sendo transferida lateralmente.
Guia: continua no mundo, fora do detalhe.
Câmera: tomada ejecao; aproximação contínua por +Z com inclinação superior suficiente para enxergar o contato ilustrado e a calha.
Observação: dar tempo à mudança de direção; manter dimensões das peças.
Rótulo: “Ejeção pneumática”. Efeitos e sons adicionais: nenhum.

PLANO 9 [recuo]
Fala: Depois, a haste recua e libera a passagem para a próxima peça, que continua seu caminho.
Função: consequência; mostrar recuperação do espaço de passagem.
Objetos/mostra: ejetor_movel, peca_c.
Fenômeno e ação causal: o descendente móvel real do atuador retorna; C avança pelo percurso longitudinal, sem receber o desvio B.
Gatilho: “recua”; rótulo “Passagem liberada”.
Estado inicial/final: curso avançado → atuador recolhido e próxima peça seguindo.
Guia: observação sem novo gesto, fora do detalhe.
Câmera: mesma tomada ejecao, com envelope fixo que já inclui o recuo e a aproximação de C.
Observação: mostrar a consequência do retorno; não confundir C com a peça B.
Efeitos e sons adicionais: nenhum.

PLANO 10 [condicoes]
Fala: Se a velocidade variar ou a peça escorregar, aquela previsão pode falhar; a linha real precisa acompanhar o deslocamento de cada peça.
Função: explicação; delimitar a validade da previsão.
Objetos/mostra: esteira, transporte_movel.
Fenômeno e ação causal: a linha continua no estado coerente do pacote. Não fabricar falha, colisão ou escorregamento; explicar verbalmente a condição que exigiria acompanhamento real.
Gatilho: “variar”; rótulo “Previsão tem condições”.
Estado inicial/final: transporte normal → transporte normal em instante posterior.
Guia: reaparece pelo afastamento da câmera, acompanhando o resultado.
Câmera: tomada resultado, afastamento contínuo para recuperar esteira, calha B e operadora.
Observação: não é uma comparação animada; é uma ressalva sobre a demonstração observada.
Efeitos e sons adicionais: nenhum.

PLANO 11 [limite_modelo]
Fala: Aqui, os movimentos são programados: não estamos calculando pressão do ar nem analisando imagens de uma câmera real.
Função: explicação; identificar os limites da representação.
Objetos/mostra: esteira, transporte_movel, saida_b.
Fenômeno e ação causal: avanço nativo continua, sem introduzir subsistemas novos. A câmera real e o processamento mencionados estão explicitamente ausentes da simulação.
Gatilho: “programados”; rótulo “Modelo ilustrativo”.
Estado inicial/final: transporte normal → transporte normal em instante posterior.
Guia: mantém presença física na vista de resultado, sem gesticular para conceitos abstratos.
Câmera: continuar exatamente a tomada resultado.
Observação: manter a operação visível para relacionar a ressalva ao que foi mostrado.
Efeitos e sons adicionais: nenhum.

PLANO 12 [conclusao]
Fala: Então, acertar a peça depende de juntar a decisão da inspeção, o avanço da esteira e o tempo de resposta do empurrador. Gostou do conteúdo e quer saber mais sobre automação e linhas de montagem? Segue a gente!
Função: conclusão; responder ao gancho antes do convite automático.
Objetos/mostra: esteira, atuador_b, saida_b, personagem.
Fenômeno e ação causal: linha segue funcionando; a saída lateral e o empurrador recolhido permanecem reconhecíveis. Não repor manualmente a peça já transferida.
Gatilho: “acertar”; operadora realiza observar_resultado, com intensidade moderada, voltada para a saída real.
Estado inicial/final: resultado da separação preservado → continuidade da linha durante a fala e a extensão do produtor.
Câmera: mesma tomada resultado, estável; ator inteiro e mecanismo no alvo, topo livre para o cartão nativo acrescentado pelo produtor.
Observação: reservar 8 s do orçamento para a CTA automática, mantendo o mesmo enquadramento e relógio determinístico. Não gerar convite nem cartão próprios.
Rótulo: “Decisão + chegada + resposta”; retirar durante a extensão final para liberar o cartão. Efeitos e sons adicionais: nenhum.

D NOTAS TÉCNICAS
Base: manual e demonstração fornecidos de MP-Triagem-Automatizada-V1 e contratos da Operadora Cozy, direção visual, atuação e espaço seguro. Não usar a ação MPSensorAtuadorV1: sua plataforma vertical não representa esta ejeção lateral.
A estação óptica é uma representação sintética da inspeção por visão; não implementa captura, classificação de imagens, encoder, memória de CLP ou realimentação. A associação da decisão e a antecipação são princípios explicados, sem alegar implementação industrial pelo pacote.
O movimento pneumático é cinemático; sem cálculo de pressão, forças, colisões ou atraso real. A classe B é uma regra sintética de triagem, não uma rejeição por defeito.
Os marcos de aproximação, deslocamento lateral e retorno são obtidos das transformações reais do modelo durante a montagem da cena. Isso evita presumir instantes de ejeção a partir dos presets da demonstração.
A dilatação do relógio serve à observação; não equivale a alterar a velocidade física da máquina ou seus limiares. Não há rewind nem salto de estado entre frases.
Câmeras: continuous-v1, shot-anchors-v1, cinco tomadas com envelopes fixos; sem cortes estratégicos e sem interpolação adicional concorrente.
Áudio: voz local do perfil, música discreta; efeitos sintéticos desligados, nenhum efeito sonoro adicional.
Legenda: reservar y=1137..1343. Rótulos únicos em y=350; detalhe principal acima da faixa reservada. Sem partículas adicionais.

E VALIDAÇÃO
Autoria vinculada em 12 planos com falas idênticas ao roteiro. Uma pergunta e uma conclusão causal; aproximadamente 232 palavras antes da CTA. Identidade Fábrica em Movimento preservada.
Protagonistas, partes móveis reais, pares espaciais, apoio ambiental e planos de câmera são expostos no código. Ator permanece no mundo durante os closes.
Nenhuma ferramenta, execução, renderização ou auditoria local foi realizada nesta resposta. Produção deve medir o TTS e conferir enquadramentos, trajetória de câmera, chão, poses extremas, associação visual de B/C e sincronização do pulso. Não há confirmação técnica externa essencial pendente.