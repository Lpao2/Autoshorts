/* Máquina Preguiça 3D • L01-I50 • Tartaruga Aquática VOXEL V2
 * 3D real: malha facetada do casco e segmentos retangulares articulados.
 * Three.js 0.160.0, IIFE, +Y alto, +Z frente. Nenhum side effect na cena.
 */
(function(w){'use strict';
const K=w.K=w.K||{}, NS='MPVoxelTartarugaAquaticaV2',V='2.0.0';
if(K[NS])throw Error(NS+' já registrado');
const N=K.MPVoxelNucleoV2,Q=K.MPVoxelQueloniosNucleoV2,T=w.THREE;
if(!N||N.versao!==V||!Q||Q.versao!==V||!T||T.REVISION!=='160')throw Error(NS+' exige os dois núcleos V2 e Three.js 0.160.0');
const DUR=Object.freeze({repousar:1.2,atencao:1.0,caminhar_lento:3.5,estender_pescoco:1.3,recolher_cabeca:1.3,observar_alvo:1.4,piscar:1.0,nadar_lento:2.5,curva_suave_esquerda:1.4,curva_suave_direita:1.4,remar_patas:1.4,parar:1.0});
const ACT=Object.freeze(Object.keys(DUR));const AQUA=Object.freeze(['nadar_lento','curva_suave_esquerda','curva_suave_direita','remar_patas']);
const COLORS=Object.freeze({casco:0x61734d,placas:0x88936b,bordas:0x4c644c,plastrao:0xc1b88a,pele:0x8fa982,pintas:0xa5b795,cabeca:0x9ab28b,olhos:0x211d1b,iris:0x453d2f,brilho:0xf2ebd3,unhas:0xd8d0a3,agua:0x608b83});
const PI=Math.PI, cl=(x,a,b)=>Math.max(a,Math.min(b,x)),sm=x=>{x=cl(x,0,1);return x*x*(3-2*x);};
function finite(x,k){if(!Number.isFinite(x))throw RangeError(k+' deve ser finito');return x;}
function point(v,k){if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)))throw RangeError(k+' deve ser vetor [x,y,z]');return v;}
function validate(raw){const o=raw===undefined?{}:raw;if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError('opções inválidas');
 for(const k of Object.keys(o))if(!['posicao','rotacaoY','escala','cores','meio'].includes(k))throw RangeError('opção desconhecida '+k);
 const meio=o.meio??'terra';if(!['terra','agua'].includes(meio))throw RangeError('meio inválido');
 const pos=point(o.posicao??(meio==='terra'?[0,0,0]:[0,.7,0]),'posicao');
 const yaw=finite(o.rotacaoY??0,'rotacaoY'),escala=finite(o.escala??1,'escala');
 if(Math.abs(yaw)>PI||escala<.7||escala>1.3)throw RangeError('escala ou rotação fora dos limites');
 const c=o.cores??{};if(!c||typeof c!=='object'||Array.isArray(c))throw TypeError('cores inválidas');
 for(const [k,v] of Object.entries(c))if(!(k in COLORS)||!Number.isInteger(v)||v<0||v>0xffffff)throw RangeError('cor inválida: '+k);
 return{meio,pos:[...pos],yaw,escala,C:{...COLORS,...c}};
}
function criar(raw){const o=validate(raw),b=N.builder(),C=o.C;
 // Resources created outside b are pooled by the dedicated quelonian core and freed exactly once.
 const shellRes=Q.acquire(T,[C.bordas,C.casco,C.placas,C.placas,C.casco,C.placas]);
 const g=new T.Group();g.name=NS+'-'+o.meio;g.position.set(...o.pos);g.rotation.y=o.yaw;g.scale.setScalar(o.escala);
 const P=b.pivot,B=b.cube,E=b.eye,X=b.prism;
 const torso=P(g,'torso-rig');
 B(torso,'plastrao-retangular',0,.188,0,.375,.045,.435,C.plastrao);
 const shell=new T.Mesh(shellRes.geometry,shellRes.materials);shell.name='casco-baixo-12-arestas';shell.castShadow=true;shell.receiveShadow=true;torso.add(shell);
 // Large raised polygonal scutes, NOT voxel-fur or pixel texture.
 const plate=(name,x,z,pts,color)=>{const m=X(torso,name,x,.374,z,pts,.008,color);m.rotation.x=-PI/2;return m;};
 const hex=[[-.047,-.060],[.046,-.060],[.063,-.017],[.047,.060],[-.046,.060],[-.061,.015]];
 for(const [i,z] of [-.157,0,.157].entries())plate('escudo-vertebral-'+i,0,z,hex,i===1?C.placas:C.pintas);
 const sidePlate=[[-.051,-.050],[.030,-.067],[.064,-.013],[.038,.052],[-.054,.056]];
 for(const sign of [-1,1]){
   for(const [i,z]of [-.11,.11].entries()){
    const m=plate('escudo-costal-'+(sign<0?'E':'D')+'-'+i,sign*.111,z,sidePlate,C.placas);
    m.position.y=.347; // follows the 12-sided descending roof; avoids floating square panels
   }
 }
 const tail=P(torso,'cauda',0,.183,-.282);
 B(tail,'base-da-cauda-conectada',0,0,-.021,.058,.042,.087,C.pele);
 const tailPoly=X(tail,'ponta-caudal-prisma',0,0,-.044,[[-.040,.015],[.018,.028],[.028,-.008],[-.045,-.038]],.057,C.pele);tailPoly.rotation.y=PI/2;
 const neck=P(torso,'pescoco',0,.238,.275);
 B(neck,'pescoco-bloco',0,-.006,.093,.148,.102,.217,C.pele);
 const head=P(neck,'cabeca',0,0,.183);
 B(head,'cranio-retangular',0,.001,.016,.205,.157,.166,C.cabeca);
 B(head,'focinho-trapezoidal',0,-.044,.114,.151,.065,.108,C.pele);
 B(head,'nariz-frontal',0,-.051,.169,.106,.022,.014,C.pintas);
 for(const ss of [-1,1])B(head,'narina-'+(ss<0?'E':'D'),ss*.026,-.040,.178,.009,.008,.006,C.iris);
 B(head,'linha-da-boca',0,-.076,.168,.066,.005,.007,C.bordas);
 const eyePivots={},lids={};for(const s of [-1,1]){
   const tag=s<0?'E':'D',ep=P(head,'olho-pivo-'+tag,s*.099,.041,.052);eyePivots[tag]=ep;
   E(ep,'olho-'+tag,0,0,0,.019,C.olhos);
   B(ep,'reflexo-'+tag,s*.013,.008,.009,.008,.008,.006,C.brilho);
   lids[tag]=B(ep,'palpebra-bloco-'+tag,s*.016,.020,.005,.018,.006,.049,C.cabeca);
 }
 // Independent two-segment rectangular legs. Geometry stays pooled; only transforms update.
 const legs={},anchors={};const Y=new T.Vector3(0,1,0),tmp=new T.Vector3();
 for(const s of [-1,1])for(const front of [true,false]){
  const id=(front?'F':'H')+(s<0?'E':'D'),hx=s*.183,hz=front?.174:-.170;
  const top=P(g,'membro-'+id+'-superior');
  B(top,'segmento-superior-'+id,0,.5,0,.086,1,.095,C.pele);
  const low=P(g,'membro-'+id+'-inferior');
  B(low,'segmento-inferior-'+id,0,.5,0,.078,1,.087,C.pele);
  const foot=P(g,'pata-'+id);
  const pts=front?[[-.054,-.047],[.047,-.055],[.076,.029],[.046,.093],[-.046,.090],[-.069,.012]]:[[-.057,-.050],[.047,-.056],[.063,.028],[.040,.079],[-.045,.078],[-.071,.009]];
  const paddle=X(foot,'nadadeira-palmada-'+id,0,0,0,pts,.025,C.pele);paddle.rotation.x=-PI/2;
  for(const j of [-1,0,1])B(foot,'unha-'+id+'-'+j,j*.038,.006,.070,.020,.010,.028,C.unhas);
  const ank=P(foot,'ancora-apoio-'+id,0,-.013,.018);
  const H=new T.Vector3(hx,.231,hz),baseZ=front?.205:-.211;
  legs[id]={id,s,front,H,baseZ,top,low,foot,ank,L1:.158,L2:.154,phase:{FE:0,HD:.25,FD:.5,HE:.75}[id]};
  anchors['pata'+id]=ank;
 }
 const a={centro:P(torso,'ancora-centro',0,.28,0),casco:P(torso,'ancora-casco',0,.369,0),cabeca:P(head,'ancora-cabeca',0,.023,.041),boca:P(head,'ancora-boca',0,-.060,.167),olhar:P(head,'ancora-olhar',0,.038,.059),cauda:P(tail,'ancora-cauda',0,.005,-.081),...anchors};
 const joints={torso,pescoco:neck,cabeca:head,cauda:tail,olhos:eyePivots,palpebras:lids,patas:Object.fromEntries(Object.entries(legs).map(([k,v])=>[k,{superior:v.top,inferior:v.low,nadadeira:v.foot}]))};
 const home=[...o.pos],yawHome=o.yaw;
 let dead=false,st={};const live=()=>{if(dead)throw Error('tartaruga descartada');};
 const q=new T.Quaternion(),p1=new T.Vector3(),p2=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),knee=new T.Vector3();
 function legSet(L,F,swimPhase=0){
   const H=L.H,dist=H.distanceTo(F),d=cl(dist,.0001,L.L1+L.L2-.000001);
   u.copy(F).sub(H).normalize();const ac=(L.L1*L.L1-L.L2*L.L2+d*d)/(2*d);
   const hh=Math.sqrt(Math.max(0,L.L1*L.L1-ac*ac));
   v.set(L.s,0,.22*(L.front?1:-1)).addScaledVector(u,-u.dot(v)).normalize();
   knee.copy(H).addScaledVector(u,ac).addScaledVector(v,hh);
   p1.copy(knee).sub(H);p2.copy(F).sub(knee);
   L.top.position.copy(H);L.top.quaternion.setFromUnitVectors(Y,tmp.copy(p1).normalize());L.top.scale.set(1,p1.length(),1);
   L.low.position.copy(knee);L.low.quaternion.setFromUnitVectors(Y,tmp.copy(p2).normalize());L.low.scale.set(1,p2.length(),1);
   L.foot.position.copy(F);L.foot.rotation.set(swimPhase*.23,0,L.s*swimPhase*.16);
 }
 function feetRest(){for(const L of Object.values(legs))legSet(L,new T.Vector3(L.s*.277,.013,L.baseZ));}
 function reset(){g.position.set(...home);g.rotation.set(0,yawHome,0);torso.rotation.set(0,0,0);neck.position.set(0,.238,.275);neck.rotation.set(0,0,0);head.rotation.set(0,0,0);tail.rotation.set(0,0,0);for(const ep of Object.values(eyePivots))ep.rotation.set(0,0,0);for(const lid of Object.values(lids)){lid.scale.y=.006;lid.position.y=.020;}feetRest();g.updateMatrixWorld(true);}
 function aim(alvo,weight){point(alvo,'alvo');finite(weight,'progresso');const dx=alvo[0]-g.position.x,dz=alvo[2]-g.position.z;
   const raw=Math.atan2(dx*Math.cos(g.rotation.y)-dz*Math.sin(g.rotation.y),dx*Math.sin(g.rotation.y)+dz*Math.cos(g.rotation.y));
   const yaw=cl(raw,-.48,.48)*cl(weight,0,1);neck.rotation.y=yaw;
   for(const ep of Object.values(eyePivots))ep.rotation.y=cl(raw,-.11,.11)*cl(weight,0,1);
   g.updateMatrixWorld(true);return{limitado:Math.abs(raw)>.48,yaw,inclinacao:0};
 }
 function olharPara(alvo,progresso=1){live();return aim(alvo,progresso);}
 function atuar(nome,t,opts={}){live();if(!ACT.includes(nome))throw RangeError('ação desconhecida: '+nome);
   finite(t,'tempoLocalAbsoluto');if(t<0)throw RangeError('tempoLocalAbsoluto não negativo');
   if(!opts||typeof opts!=='object'||Array.isArray(opts))throw TypeError('opções inválidas');
   for(const k of Object.keys(opts))if(!['duracao','intensidade','alvo','tempoGlobal','deslocamentoBaseM','posicaoMundo','rotacaoMundo'].includes(k))throw RangeError('opção de atuação desconhecida: '+k);
   const d=finite(opts.duracao??DUR[nome],'duracao'),amp=finite(opts.intensidade??1,'intensidade'),gt=finite(opts.tempoGlobal??t,'tempoGlobal');
   if(d<.35||d>18||amp<0||amp>1||gt<0)throw RangeError('duração/intensidade/tempoGlobal fora dos limites');
   const base=finite(opts.deslocamentoBaseM??0,'deslocamentoBaseM');if(base<0||base>2)throw RangeError('deslocamentoBaseM fora dos limites');
   if(opts.posicaoMundo!==undefined)point(opts.posicaoMundo,'posicaoMundo');
   if(opts.rotacaoMundo!==undefined&&Math.abs(finite(opts.rotacaoMundo,'rotacaoMundo'))>PI)throw RangeError('rotacaoMundo inválida');
   if(opts.alvo!==undefined)point(opts.alvo,'alvo');
   if((nome==='caminhar_lento'&&o.meio!=='terra')||(AQUA.includes(nome)&&o.meio!=='agua'))throw RangeError('ação incompatível com o habitat '+o.meio);
   reset();if(opts.posicaoMundo)g.position.set(...opts.posicaoMundo);
   if(opts.rotacaoMundo!==undefined)g.rotation.y=opts.rotacaoMundo;
   const p=cl(t/d,0,1),bell=sm(p/.22)*sm((1-p)/.22)*amp,phi=2*PI*1.12*gt;
   const isWalk=nome==='caminhar_lento',moved=isWalk?.28*amp*p:0;
   const displaced=base+moved;
   if(o.meio==='terra'&&displaced>0){g.position.x+=Math.sin(g.rotation.y)*displaced*o.escala;g.position.z+=Math.cos(g.rotation.y)*displaced*o.escala;}
   if(nome==='estender_pescoco')neck.position.z+=.038*bell;
   if(nome==='recolher_cabeca'){neck.position.z-=.045*bell;head.rotation.x=.12*bell;}
   if(nome==='atencao')neck.rotation.x=-.10*bell;
   if(nome==='piscar'){const blink=Math.sin(PI*sm(p))*amp;for(const lid of Object.values(lids)){lid.scale.y=.006+blink*.055;lid.position.y=.020-blink*.027;}}
   if(nome==='curva_suave_esquerda')neck.rotation.y=-.15*bell;
   if(nome==='curva_suave_direita')neck.rotation.y=.15*bell;
   if(nome==='remar_patas')neck.rotation.x=-.045*bell;
   tail.rotation.y=.055*Math.sin(gt*.7)*amp;
   const feet={};
   for(const L of Object.values(legs)){
      let foot,stance=true,phase=0;
      if(isWalk){const q=4*p+L.phase,n=Math.floor(q),f=q-n,step=.070*amp;
         const follow=f<.72?0:sm((f-.72)/.28),worldZ=base+L.baseZ+step*(n+follow-L.phase);
         phase=f;stance=f<.72;foot=new T.Vector3(L.s*.277,.013+(!stance?.028*amp*Math.sin(PI*sm((f-.72)/.28)):0),worldZ-displaced);
      }else if(o.meio==='agua'){
         const offset={FE:0,HD:PI*.56,FD:PI,HE:PI*1.56}[L.id],ang=phi+offset,swing=(nome==='remar_patas'?1.1:1)*amp;
         foot=new T.Vector3(L.s*(.293+.034*Math.sin(ang)*swing),.110+.057*Math.sin(ang)*swing,L.baseZ+.065*Math.cos(ang)*swing);
         phase=Math.sin(ang)*swing;stance=false;
      }else foot=new T.Vector3(L.s*.277,.013,L.baseZ);
      legSet(L,foot,o.meio==='agua'?phase:0);feet[L.id]={apoiada:stance,altura:foot.y-.013,fase:phase};
   }
   let limitado=false,pupilaYaw=0;
   if(opts.alvo&&['observar_alvo','atencao','curva_suave_esquerda','curva_suave_direita'].includes(nome)){
     const a=aim(opts.alvo,sm(p/.25)*amp);limitado=a.limitado;pupilaYaw=eyePivots.E.rotation.y;
   }
   g.updateMatrixWorld(true);
   st={nome,meio:o.meio,tempoLocalAbsoluto:t,duracao:d,progresso:p,intensidade:amp,tempoGlobal:gt,
      submerso:o.meio==='agua',andar:isWalk?{ciclos:4,passoM:.07*amp,deslocamentoM:moved,contato:'cinemático com pontos de apoio invariantes'}:null,
      pescocoPitch:neck.rotation.x,pescocoYaw:neck.rotation.y,extensaoPescoco:neck.position.z-.275,piscar:nome==='piscar'?Math.sin(PI*sm(p))*amp:0,
      pupilaYaw,olharLimitado:limitado,caudaYaw:tail.rotation.y,faseAquatica:phi,apoios:feet,deslocamentoBaseM:base,
      posicaoMundo:g.position.toArray(),rotacaoMundo:g.rotation.y,
      resultado:o.meio==='terra'?'locomoção terrestre ilustrativa, sem colisão':'remada aquática ilustrativa, sem hidrodinâmica'};
   return JSON.parse(JSON.stringify(st));
 }
 function ancorasMundo(){live();g.updateMatrixWorld(true);const v=new T.Vector3(),out={};for(const [k,o]of Object.entries(a)){o.getWorldPosition(v);out[k]=v.toArray();}return out;}
 const api={g,versao:V,dimensoes:{comprimentoM:.993,larguraM:.730,alturaM:.378,habitat:o.meio,orientacao:'+Z'},
  limites:{escala:[.7,1.3],rotacaoY:[-PI,PI],pescocoPitch:[-.22,.42],pescocoYaw:[-.48,.48],extensaoPescocoM:[-.045,.038]},
  juntas:joints,ancoras:a,capacidades:[...ACT],duracoes:{...DUR},meio:o.meio,atuar,olharPara,
  restaurarPose(){live();reset();st={nome:'repousar',meio:o.meio,tempoLocalAbsoluto:0,duracao:DUR.repousar,progresso:0,submerso:o.meio==='agua',resultado:'pose neutra'};return api;},
  ancorasMundo,estado(){live();return JSON.parse(JSON.stringify(st));},
  descartar(){if(dead)return;dead=true;b.release();shellRes.release();if(g.parent)g.parent.remove(g);}
 };
 api.restaurarPose();return api;
}
K[NS]=Object.freeze({versao:V,criar,capacidades:ACT,duracoes:DUR,atuacoesAquaticas:AQUA});
})(window);
