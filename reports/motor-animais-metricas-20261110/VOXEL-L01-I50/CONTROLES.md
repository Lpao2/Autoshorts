# tartaruga-aquatica — K.MPVoxelTartarugaAquaticaV2

Modelo procedural voxel, sem mídia externa. Fonte: /home/lpao/Desktop/Biblioteca-Visual-3D/Animais-Voxel-v2/MP-VOXEL-ETAPA-B-15-TARTARUGA-AQUATICA/canal/pecas/mp-voxel-tartaruga-aquatica-v2.js
Usar criar(opcoes), .g, .capacidades, restaurarPose(), atuar(acao,tempoAbsoluto,{duracao,intensidade}). Consultar capacidades antes de animar; não presumir gestos humanos. Metros; apoio é determinado pelas âncoras/bounds. Preservar dimensões da espécie. Consulte README/VALIDACAO do pacote original para controles específicos.

Habitat obrigatório para ações: criar({meio:'agua'}) para nadar_lento, curva_suave_esquerda, curva_suave_direita, remar_patas; criar({meio:'terra'}) para caminhar_lento. O padrão é terra. Não chamar ação aquática na instância terrestre. Todas as capacidades não são válidas em todo habitat.
