/* Máquina Preguiça 3D — L01-I51 — Águia Voxel V2
 * Geometria autoral blocada, poses pousada/voo; Three.js 0.160.0.
 * Nova espécie: contrato próprio, nunca instalado na produção.
 */
(function(w){'use strict';
 const K=w.K=w.K||{}, NS='MPVoxelAguiaV2';
 if(K[NS])throw Error(NS+' ja registrado');
 const core=K.MPVoxelNucleoV2;if(!core||core.versao!=='2.0.0')throw Error('Requer MPVoxelNucleoV2 2.0.0');
 const ACTIONS=Object.freeze(['repousar_pousada','atencao','observar_alvo','inclinar_cabeca','abrir_asas','preparar_voo','decolar','voar_planando','bater_asas','pousar']);
 const DUR=Object.freeze({repousar_pousada:1.5,atencao:1.5,observar_alvo:1.6,inclinar_cabeca:1.3,abrir_asas:1.5,preparar_voo:1.5,decolar:1.6,voar_planando:2.2,bater_asas:2.0,pousar:1.8});
 const BASE=Object.freeze({corpo:0x624332,peito:0x866044,cobertura:0x49352c,penas:0x322c2a,penasClaras:0x816a53,cabeca:0xf0e7ce,sombraCabeca:0xe2d7b8,bico:0xe6aa35,bicoSombra:0xb97c24,olhos:0x22211f,patas:0xdaa233,garras:0x2c302d,cauda:0xdfd5bf});
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},finite=(v,n)=>{if(!Number.isFinite(v))throw TypeError(n+' deve ser finito');return v;};
 function validate(raw){const o=raw??{};if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError('opcoes invalidas');
   for(const k of Object.keys(o))if(!['posicao','rotacaoY','escala','cores'].includes(k))throw RangeError('opcao desconhecida: '+k);
   const pos=o.posicao??[0,0,0];if(!Array.isArray(pos)||pos.length!==3||pos.some(v=>!Number.isFinite(v)))throw TypeError('posicao invalida');
   if(pos[1]!==0)throw RangeError('posicao y precisa ser 0, solo de referencia');
   const yaw=finite(o.rotacaoY??0,'rotacaoY'),scale=finite(o.escala??1,'escala');
   if(Math.abs(yaw)>Math.PI||scale<.7||scale>1.3)throw RangeError('limites de criacao');
   const palette=o.cores??{};if(!palette||typeof palette!=='object'||Array.isArray(palette))throw TypeError('cores invalidas');
   for(const [k,v] of Object.entries(palette))if(!(k in BASE)||!Number.isInteger(v)||v<0||v>0xffffff)throw RangeError('cor invalida: '+k);
   return{pos,yaw,scale,c:{...BASE,...palette}};
 }
 function criar(raw){const o=validate(raw),b=core.builder(),T=b.THREE,C=o.c,B=b.cube,P=b.prism,V=b.pivot,E=b.eye;
   const g=new T.Group();g.name=NS;g.position.set(...o.pos);g.rotation.y=o.yaw;g.scale.setScalar(o.scale);
   const body=V(g,'corpo',0,0,0);
   // Peito vertical robusto, cintura angulosa: nada de capsulas nem esferas grandes.
   P(body,'tronco-taper-prisma',0,.64,0,[[-.20,-.21],[.20,-.21],[.245,.09],[.185,.23],[-.185,.23],[-.245,.09]],.37,C.corpo);
   B(body,'peito-frontal-plano',0,.627,.19,.286,.37,.023,C.peito);
   P(body,'peito-ponta-angular',0,.47,.202,[[-.14,.11],[.14,.11],[.09,-.05],[0,-.12],[-.09,-.05]],.021,C.peito);
   B(body,'colar-pescoço',0,.845,.035,.165,.17,.19,C.corpo);
   const head=V(body,'cabeca',0,.944,.104);
   P(head,'cabeca-bloco-facetado',0,.016,.024,[[-.108,-.113],[.108,-.113],[.124,-.045],[.109,.113],[-.109,.113],[-.124,-.045]],.222,C.cabeca);
   P(head,'nuca-plana-facetada',0,.023,-.079,[[-.095,-.077],[.095,-.077],[.104,.080],[-.104,.080]],.042,C.sombraCabeca);
   for(const s of [-1,1]){const side=s<0?'E':'D';
     E(head,'olho-'+side,s*.104,.030,.097,.015,C.olhos);
     B(head,'sobrancelha-angular-'+side,s*.101,.056,.099,.055,.014,.018,C.sombraCabeca);
   }
   // Bico hooked em 3 blocos/prismas, ponta curva para baixo.
   P(head,'bico-raiz-em-cunha',0,-.023,.165,[[-.064,.052],[.064,.052],[.041,-.019],[0,-.068],[-.041,-.019]],.11,C.bico);
   B(head,'bico-superior-avanco',0,-.028,.232,.088,.062,.064,C.bico);
   P(head,'bico-gancho-descendente',0,-.072,.257,[[-.043,.051],[.043,.051],[.024,-.030],[0,-.088],[-.024,-.030]],.041,C.bicoSombra);
   // Asas de duas articulacoes, placas e primarias, dobrando de verdade.
   const wings={};for(const s of [-1,1]){const side=s<0?'E':'D',wing=V(body,'asa-ombro-'+side,s*.202,.789,-.042);
     P(wing,'asa-proximal-'+side,s*.222,0,-.012,[[0,.095],[s*.28,.088],[s*.46,.025],[s*.445,-.102],[s*.17,-.138],[0,-.065]],.13,C.cobertura);
     for(let j=0;j<1;j++){
       P(wing,'secundaria-'+side+'-'+j,s*(.23+j*.118),-.125,-.022,[[-.063,.035],[.063,.029],[.052,-.097],[0,-.120],[-.054,-.070]],.065,j?C.penasClaras:C.corpo);
     }
     const elbow=V(wing,'asa-cotovelo-'+side,s*.44,0,-.012);
     P(elbow,'asa-distal-'+side,s*.239,.013,-.017,[[0,.073],[s*.28,.084],[s*.50,.028],[s*.49,-.091],[s*.13,-.125],[0,-.058]],.103,C.cobertura);
     for(let j=0;j<4;j++){
       const x=s*(.17+j*.096),tip=-.20+(j===3?.035:0);
       P(elbow,'primaria-'+side+'-'+j,x,-.105,-.016,[[-.055,.030],[.052,.027],[.048,tip*.78],[.008,tip],[-.053,tip*.72]],.068,j%3===0?C.penasClaras:C.penas);
     }
     wings[side]={wing,elbow};
   }
   // Leque caudal baixo, placas planas. Articulado independentemente.
   const tail=V(body,'cauda',0,.480,-.193);
   for(const j of [-1,0,1]){
     const plume=B(tail,'pena-cauda-'+j,j*.057,-.010,-.146+Math.abs(j)*.018,.065,.027,.28,Math.abs(j)===2?C.penasClaras:C.cauda);
     plume.rotation.y=j*.085;plume.rotation.x=-.11;
   }
   // Coxa, tarso, dedos e garras; sem esferas nas juntas.
   const legs={};for(const s of [-1,1]){const side=s<0?'E':'D',leg=V(body,'perna-'+side,s*.120,.433,.030);
     B(leg,'coxa-bloquinho-'+side,0,-.074,0,.105,.164,.106,C.corpo);
     const shin=V(leg,'joelho-'+side,0,-.145,0);
     B(shin,'caneleira-de-penas-'+side,0,-.043,.010,.091,.101,.093,C.corpo);
     B(shin,'tarso-retangular-'+side,0,-.133,.012,.061,.118,.067,C.patas);
     const foot=V(shin,'pe-'+side,0,-.230,.045);
     B(foot,'pe-palma-'+side,0,.036,.013,.112,.074,.112,C.patas);
     for(let i=-1;i<=1;i++){
       const x=i*.043;
       B(foot,'dedo-'+side+'-'+i,x,.023,.091,.039,.040,.105,C.patas);
       P(foot,'garra-'+side+'-'+i,x,.003,.145,[[-.020,.028],[.021,.028],[.017,-.022],[0,-.061],[-.017,-.022]],.032,C.garras);
     }
     legs[side]={leg,shin,foot};
   }
   const ancoras={cabeca:V(head,'ancora-cabeca',0,.04,.025),olhar:V(head,'ancora-olhar',0,.03,.14),bico:V(head,'ancora-bico',0,-.084,.268),peito:V(body,'ancora-peito',0,.60,.208),cauda:V(tail,'ancora-cauda',0,-.009,-.274),asaE:V(wings.E.elbow,'ancora-asa-E',-.48,-.105,-.017),asaD:V(wings.D.elbow,'ancora-asa-D',.48,-.105,-.017),peE:V(legs.E.foot,'ancora-pe-E',0,-.056,.153),peD:V(legs.D.foot,'ancora-pe-D',0,-.056,.153),garraE:V(legs.E.foot,'ancora-garra-E',0,-.056,.163),garraD:V(legs.D.foot,'ancora-garra-D',0,-.056,.163),centroVoo:V(body,'ancora-centro-voo',0,.65,0)};
   const juntas={corpo:body,cabeca:head,asas:{E:{ombro:wings.E.wing,cotovelo:wings.E.elbow},D:{ombro:wings.D.wing,cotovelo:wings.D.elbow}},pernas:{E:legs.E.leg,D:legs.D.leg},joelhos:{E:legs.E.shin,D:legs.D.shin},pes:{E:legs.E.foot,D:legs.D.foot},cauda:tail};
   const LIMIT={escala:[.7,1.3],rotacaoY:[-Math.PI,Math.PI],cabecaYaw:[-.76,.76],cabecaPitch:[-.37,.37],alturaVooM:[.5,1.5],avancoM:[0,1.0],envergaduraAproximadaM:2.78*o.scale};
   let dead=false,state={nome:'repousar_pousada',tempoLocalAbsoluto:0,progresso:0,duracao:0,habitat:'solo',emApoio:true};
   function live(){if(dead)throw Error('aguia descartada');}
   function reset(){g.position.set(...o.pos);g.rotation.set(0,o.yaw,0);body.position.set(0,0,0);body.rotation.set(0,0,0);head.rotation.set(0,0,0);tail.rotation.set(0,0,0);
     for(const s of [-1,1]){const k=s<0?'E':'D',w=wings[k];w.wing.rotation.set(.0,s*.92,-s*.76);w.elbow.rotation.set(0,s*1.34,s*.20);w.elbow.scale.set(.64,.78,.85);w.wing.scale.set(.58,.85,.90);legs[k].leg.rotation.set(0,0,0);legs[k].shin.rotation.set(0,0,0);legs[k].foot.rotation.set(0,0,0);}
   }
   function flyPose(mix,flap,tuck=mix){mix=clamp(mix,0,1);body.rotation.x=-.10*tuck;
     for(const s of [-1,1]){const k=s<0?'E':'D',w=wings[k];
       w.wing.rotation.y=s*.92*(1-mix);
       w.wing.rotation.z=-s*.76*(1-mix) + s*(.07+flap)*mix;
       w.wing.rotation.x=-.09*mix;
       w.elbow.rotation.y=s*1.34*(1-mix);
       w.elbow.rotation.z=s*.20*(1-mix) + s*(.04+flap*.34)*mix;
       w.elbow.scale.set(.64+.36*mix,.78+.22*mix,.85+.15*mix);
       w.wing.scale.set(.58+.42*mix,.85+.15*mix,.90+.10*mix);
       legs[k].leg.rotation.x=1.50*tuck;
       legs[k].shin.rotation.x=-2.65*tuck;
       legs[k].foot.rotation.x=1.10*tuck;
     }
     tail.rotation.x=.09*mix;
   }
   function parseTarget(target){if(Array.isArray(target)&&target.length===3&&target.every(Number.isFinite))return target;
     if(target?.isVector3&&[target.x,target.y,target.z].every(Number.isFinite))return[target.x,target.y,target.z];throw TypeError('alvo invalido');}
   function headLook(target,intensity=1){const tgt=parseTarget(target);g.updateMatrixWorld(true);const p=new T.Vector3();head.getWorldPosition(p);
     const d=new T.Vector3(...tgt).sub(p);d.applyAxisAngle(new T.Vector3(0,1,0),-o.yaw);
     const yaw=Math.atan2(d.x,d.z),pitch=-Math.atan2(d.y,Math.hypot(d.x,d.z));
     head.rotation.y=clamp(yaw,-.76,.76)*intensity;head.rotation.x=clamp(pitch,-.37,.37)*intensity;
     return{limitado:Math.abs(yaw)>.76||Math.abs(pitch)>.37,cabecaYawRad:head.rotation.y,cabecaPitchRad:head.rotation.x};
   }
   function atuar(nome,tempo,opts={}){live();if(!ACTIONS.includes(nome))throw RangeError('acao desconhecida: '+nome);finite(tempo,'tempoLocalAbsoluto');if(tempo<0)throw RangeError('tempo negativo');
     if(!opts||typeof opts!=='object'||Array.isArray(opts))throw TypeError('opcoes invalidas');
     for(const k of Object.keys(opts))if(!['duracao','intensidade','alvo','alturaM','avancoM','baseAvancoM'].includes(k))throw RangeError('parametro desconhecido: '+k);
     const dur=finite(opts.duracao??DUR[nome],'duracao'),int=finite(opts.intensidade??1,'intensidade'),h=finite(opts.alturaM??.95,'alturaM'),av=finite(opts.avancoM??.6,'avancoM'),base=finite(opts.baseAvancoM??0,'baseAvancoM');
     if(dur<.3||dur>20||int<0||int>1||h<.5||h>1.5||av<0||av>1||base<0||base>2)throw RangeError('parametros fora dos limites');
     const tgt=opts.alvo===undefined?null:parseTarget(opts.alvo),p=clamp(tempo/dur,0,1),q=smooth(p),env=smooth(p/.20)*smooth((1-p)/.20)*int;
     reset();let flight=false,travel=0,alt=0,wingMix=0,flap=0;
     if(nome==='repousar_pousada'){head.rotation.y=.035*Math.sin(p*2*Math.PI);}
     else if(nome==='atencao'){head.rotation.y=.17*env;head.rotation.x=-.10*env;}
     else if(nome==='observar_alvo'){headLook(tgt||[.6,.9,2],env);}
     else if(nome==='inclinar_cabeca'){head.rotation.z=.21*env;head.rotation.y=.15*env;}
     else if(nome==='abrir_asas'){wingMix=.68*env;flyPose(wingMix,0,0);}
     else if(nome==='preparar_voo'){wingMix=.42*env;flyPose(wingMix,0,0);}
     else if(nome==='decolar'){flight=q>.035;alt=h*q;wingMix=q;flap=.16*Math.sin(p*Math.PI*5)*q;flyPose(wingMix,flap);}
     else if(nome==='voar_planando'){flight=true;alt=h;wingMix=1;travel=av*q;flyPose(1,.055*Math.sin(p*2*Math.PI));body.rotation.x=-.11;}
     else if(nome==='bater_asas'){flight=true;alt=h;wingMix=1;travel=av*q;flap=.42*Math.sin(p*2*Math.PI*3);flyPose(1,flap);body.rotation.x=-.08;}
     else if(nome==='pousar'){flight=q<.965;alt=h*(1-q);wingMix=1-q;travel=av*q;flyPose(wingMix,.11*Math.sin(p*Math.PI*4)*(1-q));}
     g.position.y=o.pos[1]+alt*o.scale;g.position.z=o.pos[2]+(base+travel)*o.scale;
     g.updateMatrixWorld(true);
     state={nome,tempoLocalAbsoluto:tempo,duracao:dur,progresso:p,habitat:flight?'ar':'solo',emApoio:!flight,alturaM:alt*o.scale,deslocamentoM:(base+travel)*o.scale,aberturaAsas:wingMix,batimentoRad:flap,observacaoLimitada:false};
     return JSON.parse(JSON.stringify(state));
   }
   function ancorasMundo(){live();g.updateMatrixWorld(true);const res={};const v=new T.Vector3();for(const [k,a] of Object.entries(ancoras)){a.getWorldPosition(v);res[k]=v.toArray();}return res;}
   const actor={g,versao:'2.0.0',id:'L01-I51',dimensoes:{alturaPousadaM:1.08*o.scale,comprimentoCorpoM:.70*o.scale,envergaduraVooAproxM:2.78*o.scale},limites:LIMIT,juntas,ancoras,capacidades:[...ACTIONS],duracoes:{...DUR},atuar,
     olharPara(alvo,progress=1){live();finite(progress,'progresso');if(progress<0||progress>1)throw RangeError('progresso fora dos limites');return headLook(alvo,progress);},
     restaurarPose(){live();reset();state={nome:'repousar_pousada',tempoLocalAbsoluto:0,duracao:0,progresso:0,habitat:'solo',emApoio:true};g.updateMatrixWorld(true);return true;},
     ancorasMundo,estado(){live();return JSON.parse(JSON.stringify(state));},
     descartar(){if(dead)return;dead=true;b.release();if(g.parent)g.parent.remove(g);}
   };reset();g.updateMatrixWorld(true);return actor;
 }
 K[NS]=Object.freeze({versao:'2.0.0',id:'L01-I51',criar,acoes:[...ACTIONS],duracoes:{...DUR},sobre:'Aguia voxel autoral com articulacao de asas, pouso e voo; sem física aerodinâmica.'});
})(window);
