"""Install the explicit spatial pilot only for scenes that opt in."""

from pathlib import Path

ASSET = Path(__file__).with_name("assets") / "spatial-layout.js"
NAME = "autoshorts-spatial-v1.js"


def install(machine):
    target = machine / "canal/pecas" / NAME
    target.parent.mkdir(parents=True, exist_ok=True)
    content = ASSET.read_bytes()
    if not target.is_file() or target.read_bytes() != content:
        temporary = target.with_suffix(".part")
        temporary.write_bytes(content)
        temporary.replace(target)
    return target


GUIDANCE = """
COMPOSIÇÃO ESPACIAL v1 — obrigatória nas novas produções:
A produção impõe roteiro.espacoSeguro={version:1,required:true}. Defina CENA.espaco
no montar: {version:1,pairs:[{id:'ator-obstaculo',a:ator.g,b:movel.g}],supports:[]}.
Exponha todos os protagonistas reais em CENA.atoresNarrativos. Declare pares de
cada ator com móveis, máquinas e sólidos próximos de sua trajetória. Não registre
o cenário inteiro como um sólido: registre os grupos sólidos relevantes por parte.
Um palco livre pode usar pairs:[] SOMENTE com environment:'open_stage' e uma
explicação concreta em openStageReason; nunca chamar oficina/móveis de palco livre.
O auditor compara também os atores reais visíveis contra os pares declarados.

API instalada K.espacoSeguro (não criar substitutos nem importar scripts):
// No montar, ANTES de K.lugar/K.nomear e antes de registrar transformações:
const ajuste=K.espacoSeguro.beside(ator.g,obstaculo.g,
 {axis:'x',side:-1,gap:.18,maxDistance:3});
// axis x ou z mundial; side -1/+1. Calcular relação, não copiar coordenadas de exemplo.
// Inicializar ator perto do destino obtido do Box3 real do obstáculo; [0,0,0]
// pode estar no meio de uma máquina de vários metros. maxDistance limita a correção,
// não o tamanho da máquina; não aumentar esse limite para esconder uma origem errada.
// Depois do ajuste: conferir olhar, alcance e reenquadrar a câmera incluindo o ator.
// K.boneco pode registrar sua raiz na fábrica. Nesse caso usar um novo Group pai
// (identidade no pai original), compor esse Group e registrar o Group só no fim;
// manter o boneco filho sem alterar seus transforms registrados. Pares usam o Group.
K.lugar(ator.g); K.nomear('personagem',ator.g);
// Para objeto apoiado em superfície HORIZONTAL documentada, usar coordenadas LOCAIS:
const surface={object:suporte.g,area:[minX,minZ,maxX,maxZ],y:alturaLocal};
K.espacoSeguro.placeOn(peca.g,surface,{maxDistance:2}); K.lugar(peca.g);
CENA.espaco.supports.push({id:'peca-apoiada',object:peca.g,surface});
area e y são coordenadas LOCAIS de surface.object, correspondentes à geometria
física real. Conferir o envelope completo (incluindo aros/alças) transformado para
esse referencial. placeOn só corrige altura, não centraliza x/z. Se a peça exceder
a base, reposicionar a peça ou a base física; nunca ampliar apenas a área declarada.
Não usar limites fictícios: obter medidas/pontos do recurso; explicar simplificações.
Não usar beside se ator precisa caminhar por entre móveis; planejar caminho livre.
Se o movimento/alvo não cabe no alcance do rig, trocar por apresentação sem contato
ou uma composição segura; nunca alongar membros nem inventar IK. Não chamar beside
por quadro: é montagem determinística. O kit restaura K.lugar a cada quadro.
Caixas afins aproximam as malhas e suportam escala não uniforme com rotação
(sem tratar shear como erro). Instanced/SkinnedMesh exigem proxies explícitos;
não registrar vegetação/ambiente inteiro em um par de colisão.
A auditoria não valida contato de mãos preciso nem colisão entre amostras. Mantenha
folga e confira poses extremas. Um personagem correto ainda pode ser mal posicionado.
"""
