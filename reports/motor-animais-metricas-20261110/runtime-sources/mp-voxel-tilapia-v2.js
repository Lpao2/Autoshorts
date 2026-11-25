/* Máquina Preguiça 3D · L01-I49 · Tilápia Voxel V2
 * Modelo original em blocos e extrusões poligonais, sem esferas exceto olhos.
 * Requires Three.js r160 + K.MPVoxelNucleoV2; IIFE; no scene side effects.
 */
(function(w){'use strict';
const K=w.K=w.K||{}, NS='MPVoxelTilapiaV2', N=K.MPVoxelNucleoV2;
if(K[NS])throw Error(NS+' já registrado');
if(!N||N.versao!=='2.0.0')throw Error('requer K.MPVoxelNucleoV2 2.0.0');
const A=Object.freeze(['repousar','atencao','nadar_lento','curva_suave_esquerda','curva_suave_direita','observar_alvo','abrir_nadadeiras','inspecionar','flutuar']);
const DUR=Object.freeze({repousar:1.4,atencao:1.2,nadar_lento:1.8,curva_suave_esquerda:1.5,curva_suave_direita:1.5,observar_alvo:1.7,abrir_nadadeiras:1.3,inspecionar:1.4,flutuar:1.6});
const BASE=Object.freeze({escamas:0x7f9674,ventre:0xd1c7a0,costas:0x4b6e60,cabeca:0x95a487,barbatana:0x667f69,raios:0xb2b18c,cauda:0x607865,branquia:0x698575,olho:0x221f1a,pupila:0x1f2421,boca:0x536558,brilho:0xf1e6c4});
const PI=Math.PI,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=x=>{x=cl(x,0,1);return x*x*(3-2*x);};
function finite(v,k){if(!Number.isFinite(v))throw RangeError(k+' deve ser finito');return v;}
function vec(v,k){if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)))throw RangeError(k+' deve ser [x,y,z] finito');return v;}
function validar(o){o=o===undefined?{}:o;if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError('opcoes invalidas');
 for(const k of Object.keys(o))if(!['posicao','rotacaoY','escala','cores'].includes(k))throw RangeError('opcao de criacao desconhecida '+k);
 const pos=o.posicao===undefined?[0,.65,0]:vec(o.posicao,'posicao');
 const yaw=finite(o.rotacaoY??0,'rotacaoY'),scale=finite(o.escala??1,'escala');if(Math.abs(yaw)>PI||scale<.7||scale>1.3)throw RangeError('escala ou rotacaoY fora dos limites');
 const colors=o.cores??{};if(!colors||typeof colors!=='object'||Array.isArray(colors))throw TypeError('cores invalidas');
 for(const[k,v]of Object.entries(colors))if(!(k in BASE)||!Number.isInteger(v)||v<0||v>0xffffff)throw RangeError('cor invalida '+k);
 return{pos:[...pos],yaw,scale,C:{...BASE,...colors}};
}
function criar(raw){const o=validar(raw),b=N.builder(),T=b.THREE,C=o.C;
 const g=new T.Group();g.name=NS;g.position.set(...o.pos);g.rotation.y=o.yaw;g.scale.setScalar(o.scale);
 const V=b.pivot,B=b.cube,P=b.prism,E=b.eye;
 // Polygon local (z, y), with constant x-depth; geometry is an extruded planar prism.
 // A Y=90deg transform takes the polygon's local X into world -Z.
 const side=(par,name,x,y,z,pts,width,color)=>{const m=P(par,name,x,y,z,pts.map(([zz,yy])=>[-zz,yy]),width,color);m.rotation.y=PI/2;return m;};
 const torso=V(g,'corpo-peixe');
 // Broad laterally-compressed BODY; intentionally NOT an ellipsoid/rounded capsule.
 side(torso,'corpo-prisma-onze-faces',0,0,0,[[-.211,-.012],[-.182,.051],[-.098,.091],[.019,.095],[.123,.069],[.182,.023],[.188,-.024],[.127,-.071],[.025,-.091],[-.109,-.083],[-.190,-.047]],.093,C.escamas);
 side(torso,'dorso-placa-lateral',0,0,0,[[-.176,.051],[-.103,.089],[.016,.094],[.132,.065],[.142,.044],[.024,.062],[-.097,.067]],.097,C.costas);
 side(torso,'ventre-painel-claro',0,0,0,[[-.171,-.045],[-.112,-.078],[.027,-.089],[.128,-.066],[.164,-.029],[.075,-.046],[-.060,-.061]],.099,C.ventre);
 // Subtle flat flank panels. No hundreds of individual scale cubes.
 for(const s of [-1,1]){const x=s*.052;
  for(let i=0;i<3;i++){
    const z=.00-i*.063,y=.025-(i%2)*.024;
    side(torso,'escama-placa-'+(s<0?'E':'D')+'-'+i,x,y,z,[[-.023,.005],[.004,.013],[.027,-.003],[.002,-.018],[-.024,-.009]],.004,i===1?C.branquia:C.cabeca);
  }
 }
 // Head has a separate short yaw hinge, broad angular cheek and flat snout.
 const head=V(torso,'cabeca',0,0,.105);
 side(head,'cranio-cabeca-poligonal',0,0,0,[[-.037,-.058],[-.032,.058],[.013,.071],[.080,.055],[.115,.019],[.118,-.025],[.062,-.063]],.102,C.cabeca);
 side(head,'mandibula-fixa-inferior',0,0,0,[[.040,-.042],[.105,-.047],[.122,-.030],[.076,-.026]],.106,C.ventre);
 const jaw=V(head,'mandibula',0,-.036,.111);
 B(jaw,'labio-inferior-blocado',0,-.007,.004,.066,.012,.023,C.boca);
 B(head,'labio-superior-em-bloco',0,-.022,.122,.068,.014,.025,C.cabeca);
 for(const s of [-1,1]){
  const tag=s<0?'E':'D',x=s*.059;
  side(head,'operculo-'+tag,x,-.009,-.014,[[-.024,.030],[.015,.047],[.047,.016],[.040,-.031],[-.006,-.051],[-.027,-.018]],.006,C.branquia);
  side(head,'risco-operculo-'+tag,s*.063,-.014,-.016,[[-.027,.020],[-.021,-.026],[-.008,-.035]],.005,C.costas);
  const eyePivot=V(head,'olho-pivo-'+tag,s*.055,.038,.063);
  E(eyePivot,'olho-'+tag,0,0,0,.014,C.olho);
  B(eyePivot,'brilho-'+tag,s*.008,.005,.007,.004,.004,.004,C.brilho);
 }
 // Dorsal fin: jagged angular profile, attached along upper edge.
 const dorsal=V(torso,'dorsal',0,.085,-.040);
 side(dorsal,'nadadeira-dorsal-dentada',0,0,0,[[-.116,-.013],[-.116,.039],[-.095,.062],[-.077,.041],[-.052,.072],[-.032,.048],[.004,.063],[.033,.025],[.098,-.012],[.099,-.027]],.013,C.barbatana);
 side(dorsal,'raio-dorsal-placa',0,.011,0,[[-.083,.034],[-.059,.063],[-.053,.021]],.014,C.raios);
 const anal=V(torso,'anal',0,-.083,-.087);
 side(anal,'nadadeira-anal-prisma',0,0,0,[[-.068,.017],[-.080,-.038],[-.038,-.056],[.009,-.040],[.094,.002]],.011,C.barbatana);
 // Pectoral & pelvic fins: real articulated broad angular fins, not decorative sticks.
 const pectorais={},pelvicas={};
 for(const s of [-1,1]){
  const tag=s<0?'E':'D';
  const pc=V(torso,'peitoral-'+tag,s*.055,-.009,.055);pectorais[tag]=pc;
  side(pc,'leque-peitoral-'+tag,s*.002,0,-.014,[[-.009,.018],[-.071,.013],[-.108,-.031],[-.068,-.054],[.004,-.019]],.012,C.barbatana);
  side(pc,'faixa-peitoral-'+tag,s*.011,-.007,-.033,[[-.006,.014],[-.064,-.016],[-.046,-.029]],.013,C.raios);
  const pv=V(torso,'pelvica-'+tag,s*.029,-.073,.010);pelvicas[tag]=pv;
  side(pv,'nadadeira-pelvica-'+tag,0,0,0,[[-.022,.008],[-.068,-.037],[.024,-.032],[.032,.005]],.013,C.cauda);
 }
 // TWO distinct tail pivots with opposite phased yaw, shaft remains connected.
 const ped=V(torso,'pedunculo',0,0,-.194);
 side(ped,'base-pedunculo',0,0,-.014,[[-.065,-.019],[.008,-.036],[.025,.019],[-.061,.026]],.049,C.escamas);
 const caudal=V(ped,'caudal',0,0,-.067);
 side(caudal,'cauda-fan-bifurcada',0,0,-.007,[[.008,.026],[-.058,.076],[-.118,.108],[-.105,.045],[-.082,.007],[-.108,-.037],[-.120,-.105],[-.053,-.065],[.008,-.022]],.016,C.cauda);
 side(caudal,'raios-da-cauda',0,0,-.007,[[-.003,.012],[-.097,.088],[-.069,.026],[-.015,-.004]],.018,C.raios);
 const anc={centro:V(torso,'ancora-centro'),cabeca:V(head,'ancora-cabeca',0,.017,.041),boca:V(head,'ancora-boca',0,-.029,.134),olhar:V(head,'ancora-olhar',0,.038,.062),cauda:V(caudal,'ancora-cauda',0,0,-.097),dorsal:V(dorsal,'ancora-dorsal',0,.045,-.038),peitoralE:V(pectorais.E,'ancora-peitoral-E',-.008,-.024,-.066),peitoralD:V(pectorais.D,'ancora-peitoral-D',.008,-.024,-.066)};
 const joints={cabeca:head,pedunculo:ped,caudal,dorsal,anal,peitorais:pectorais,pelvicas,mandibula:jaw,olhos:{E:head.getObjectByName('olho-pivo-E'),D:head.getObjectByName('olho-pivo-D')}};
 const home=[...o.pos],yawHome=o.yaw;
 let gone=false,st={nome:'repousar',tempoLocalAbsoluto:0,duracao:DUR.repousar,progresso:0,submerso:true};
 const live=()=>{if(gone)throw Error('tilapia descartada');};
 function reset(){g.position.set(...home);g.rotation.set(0,yawHome,0);torso.position.set(0,0,0);torso.rotation.set(0,0,0);head.rotation.set(0,0,0);ped.rotation.set(0,0,0);caudal.rotation.set(0,0,0);dorsal.rotation.set(0,0,0);anal.rotation.set(0,0,0);jaw.rotation.set(0,0,0);for(const t of Object.values(pectorais))t.rotation.set(0,0,0);for(const t of Object.values(pelvicas))t.rotation.set(0,0,0);for(const t of Object.values(joints.olhos))t.rotation.set(0,0,0);g.updateMatrixWorld(true);}
 function targetAngle(alvo){const v=vec(alvo,'alvo');const dx=v[0]-g.position.x,dz=v[2]-g.position.z;const raw=Math.atan2(dx,dz)-g.rotation.y;return Math.atan2(Math.sin(raw),Math.cos(raw));}
 function olharPara(alvo,progresso=1){live();finite(progresso,'progresso');const raw=targetAngle(alvo),yaw=cl(raw,-.11,.11)*cl(progresso,0,1);for(const e of Object.values(joints.olhos))e.rotation.y=yaw;g.updateMatrixWorld(true);return {limitado:Math.abs(raw)>.11,yaw,inclinacao:0};}
 function atuar(nome,t,op={}){live();if(!A.includes(nome))throw RangeError('atuacao desconhecida '+nome);
  finite(t,'tempoLocalAbsoluto');if(t<0)throw RangeError('tempoLocalAbsoluto nao negativo');if(!op||typeof op!=='object'||Array.isArray(op))throw TypeError('opcoes invalidas');
  for(const k of Object.keys(op))if(!['duracao','intensidade','alvo','tempoGlobal','posicaoMundo','rotacaoMundo'].includes(k))throw RangeError('opcao de atuacao desconhecida '+k);
  const d=finite(op.duracao??DUR[nome],'duracao'),amp=finite(op.intensidade??1,'intensidade'),gt=finite(op.tempoGlobal??t,'tempoGlobal');
  if(d<.35||d>18||amp<0||amp>1||gt<0)throw RangeError('duracao/intensidade/tempoGlobal fora dos limites');
  if(op.posicaoMundo!==undefined)vec(op.posicaoMundo,'posicaoMundo');if(op.rotacaoMundo!==undefined&&Math.abs(finite(op.rotacaoMundo,'rotacaoMundo'))>PI)throw RangeError('rotacaoMundo fora do limite');
  if(op.alvo!==undefined)vec(op.alvo,'alvo');
  reset();if(op.posicaoMundo)g.position.set(...op.posicaoMundo);if(op.rotacaoMundo!==undefined)g.rotation.y=op.rotacaoMundo;
  const p=cl(t/d,0,1),bell=sm(p/.22)*sm((1-p)/.22)*amp,phi=2*PI*1.42*gt;
  const swim=(nome==='nadar_lento'?1.0:nome==='flutuar'?.3:.48)*amp;
  ped.rotation.y=.23*Math.sin(phi)*swim;
  caudal.rotation.y=.38*Math.sin(phi-1.02)*swim;
  torso.rotation.z=(nome==='flutuar'?.021:0)*Math.sin(phi*.31)*amp;
  for(const side of ['E','D']){
    const s=side==='E'?-1:1,off=s<0?0:PI;
    pectorais[side].rotation.y=s*(.14+.08*Math.sin(phi*.72+off))*amp;
    pectorais[side].rotation.x=(.17*Math.sin(phi*.78+off))*.7*amp;
    pelvicas[side].rotation.x=.11*Math.sin(phi*.57+off)*amp;
  }
  dorsal.rotation.x=.027*Math.sin(phi*.43)*amp;anal.rotation.x=.02*Math.sin(phi*.52)*amp;
  jaw.rotation.x=.045*(.5+.5*Math.sin(phi*.45))*amp;
  if(nome==='curva_suave_esquerda'||nome==='curva_suave_direita'){
    const s=nome.endsWith('esquerda')?-1:1;
    head.rotation.y=s*.085*bell;ped.rotation.y+=s*.13*bell;caudal.rotation.y+=s*.14*bell;
  }
  if(nome==='abrir_nadadeiras'){dorsal.rotation.x+=.13*bell;anal.rotation.x-=.08*bell;for(const side of ['E','D'])pectorais[side].rotation.y+=(side==='E'?-1:1)*.33*bell;}
  if(nome==='inspecionar')jaw.rotation.x+=.11*bell;
  if(nome==='atencao')jaw.rotation.x+=.042*bell;
  let olharLimitado=false,olhoYaw=0;
  if(op.alvo&&['observar_alvo','inspecionar','atencao'].includes(nome)){
    const r=olharPara(op.alvo,sm(p/.3)*amp);olharLimitado=r.limitado;olhoYaw=r.yaw;
  }
  g.updateMatrixWorld(true);
  st={nome,tempoLocalAbsoluto:t,duracao:d,progresso:p,intensidade:amp,tempoGlobal:gt,submerso:true,resultado:'nado ilustrativo sem simulacao de fluidos',caudaYaw:ped.rotation.y,pontaCaudaYaw:caudal.rotation.y,cabecaYaw:head.rotation.y,olhoYaw,olharLimitado,aberturaBoca:jaw.rotation.x,deslocamentoM:[0,0,0],viradaRad:0,posicaoMundo:g.position.toArray(),rotacaoMundo:g.rotation.y};
  return JSON.parse(JSON.stringify(st));
 }
 function ancorasMundo(){live();g.updateMatrixWorld(true);const v=new T.Vector3(),out={};for(const[k,a]of Object.entries(anc)){a.getWorldPosition(v);out[k]=v.toArray();}return out;}
 const api={g,versao:'2.0.0',dimensoes:{comprimentoM:.63,alturaM:.30,larguraM:.15,habitat:'agua',orientacao:'+Z'},limites:{escala:[.7,1.3],rotacaoY:[-PI,PI],pedunculoRad:[-.42,.42],caudalRad:[-.58,.58],cabecaRad:[-.13,.13],olhoRad:[-.11,.11]},juntas:joints,ancoras:anc,capacidades:[...A],duracoes:{...DUR},atuar,olharPara,restaurarPose(){live();reset();st={nome:'repousar',tempoLocalAbsoluto:0,duracao:DUR.repousar,progresso:0,submerso:true};return api;},ancorasMundo,estado(){live();return JSON.parse(JSON.stringify(st));},descartar(){if(gone)return;gone=true;b.release();if(g.parent)g.parent.remove(g);}};
 api.restaurarPose();return api;
}
K[NS]=Object.freeze({versao:'2.0.0',criar,capacidades:A,duracoes:DUR});
})(window);
