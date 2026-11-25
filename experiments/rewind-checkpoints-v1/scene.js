// Isolated causal illustration; not an engineering calculation or a construction plan.
(function(){'use strict';
const T=THREE,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
let room,actor,rig,fx,clock,parts={},actorBase,arrowDown,arrowSide,labels={},timing={};
let baseY;const topY=2.28,left=-.95,right=.95;
const api={montar,cena,capa,objetosNarrativos:{},atoresNarrativos:{}};window.CENA=api;
function mesh(name,size,color){const m=K.malha(new T.BoxGeometry(...size),K.mat(color,{roughness:.46,metalness:.18}));m.name=name;rig.add(m);parts[name]=m;return m;}
function rod(m,a,b,width,depth){const delta=b.clone().sub(a);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());m.scale.set(1,delta.length(),1);}
function cue(plan,word){const p=K.tl.frases.find(f=>f.plano===plan);const n=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/gi,'').toLowerCase();const w=p.palavras.find(w=>n(w.texto)===n(word));if(!w)throw Error('Missing measured cue '+plan+'/'+word);return w.inicio;}
function montar(){
 room=K.MPOficinaV1.criar();room.mecanismo.g.visible=false;baseY=room.bancada.apoio[1]+.04;
 rig=new T.Group();K.scene.add(rig);
 mesh('base',[2.1,.04,.85],0x2d414c).position.set(0,baseY-.02,0);
 mesh('plataforma',[2.4,.12,.76],0xd2b17e);
 mesh('apoio_fixo',[.12,1,.22],0x527d8d);mesh('coluna',[.12,1,.22],0x32b9bd);mesh('diagonal',[.09,1,.12],0xee7952);
 mesh('caixa',[.46,.43,.43],0xe7a134);
 for(const x of [left,right]){const foot=K.malha(new T.BoxGeometry(.25,.05,.4),K.mat(0xb0c4cc));foot.position.set(x,baseY+.025,0);rig.add(foot);}
 actor=K.MPCozyEngenheiraCivilV1.criar({posicao:[-2.28,0,.40],rotacaoY:.55});K.scene.add(actor.g);
 actor.g.updateMatrixWorld(true);const actorBounds=new T.Box3().setFromObject(actor.g);actorBase=actor.g.position.clone();actorBase.y-=actorBounds.min.y;
 api.atoresNarrativos={guia:actor};api.objetosNarrativos={plataforma:parts.plataforma,coluna:parts.coluna,diagonal:parts.diagonal,caixa:parts.caixa,personagem:actor.g};
 arrowDown=new T.ArrowHelper(new T.Vector3(0,-1,0),new T.Vector3(),.55,0xffd46c,.20,.15);K.scene.add(arrowDown);
 arrowSide=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),.65,0xff7855,.20,.15);K.scene.add(arrowSide);
 clock=K.rewindDirectorV1.create(window.AS_REWIND);fx=K.rewindDirectorV1.overlay(K);
 const source=t=>clock.sample(t).sourceTime;
 timing={load0:cue('tentativa','caixa'),column:source(cue('volta_apoio','coluna')),load1:source(cue('solucao_vertical','caixa')),push1:source(cue('tentativa_lateral','lado')),brace:source(cue('volta_diagonal','diagonal')),push2:source(cue('solucao_lateral','empurrão')),ending:K.tl.frases.find(p=>p.plano==='conclusao').inicio,cta:K.tl.frases.find(p=>p.plano==='convite').inicio};
 const texts={tentativa:'SEM APOIO',volta_apoio:'UMA COLUNA',solucao_vertical:'APOIO VERTICAL',tentativa_lateral:'E DE LADO?',volta_diagonal:'A COLUNA CONTINUA',solucao_lateral:'LIGAÇÃO DIAGONAL',conclusao:'APOIAR ≠ TRAVAR'};
 for(const[k,text]of Object.entries(texts))labels[k]=K.etiqueta(text,'azul');
 labels.modelo=K.etiqueta('Modelo ilustrativo','laranja');
 labels.convite=K.cartaoSeguir('@EngenhariaEm3D1');
}
function state(t){
 const sample=clock.sample(t),s=sample.sourceTime,b=sample.branch;
 const placed=b===0?ease((s-timing.load0+.55)/1.05):b===1?ease((s-timing.load1+.55)/1.05):1;
 const column=b===0?0:b===1?ease((s-timing.column+.25)/.9):1;
 const brace=b<2?0:ease((s-timing.brace+.2)/1.0);
 const push=b===0?0:ease((s-(b===1?timing.push1:timing.push2)+.25)/1.2);
 // Qualitative illustrative deformations, deliberately without loads/resistance units.
 const droop=b===0?.23*ease((s-timing.load0+.1)/1.8):.018*placed;
 const side=(b===2?.025:.18)*push;
 return{...sample,placed,column,brace,push,droop,side};
}
function camera(t,s){
 // Freeze the camera clock during reversals, then continue in the same direction.
 const ct=s.cameraTime,p=ease((ct-1)/9),out=ease((ct-clock.sample(timing.ending).cameraTime)/3);
 const wide=new T.Vector3(2.2,3.7,12.0),near=new T.Vector3(2.2,3.1,7.1);
 K.camera.position.copy(wide).lerp(near,p*(1-out*.7));
 K.camera.lookAt(new T.Vector3(-.70,1.78,0).lerp(new T.Vector3(.18,1.90,0),p*(1-out*.7)));
 K.camera.fov=36;K.camera.updateProjectionMatrix();
}
function draw(t){
 const s=state(t),a=new T.Vector3(left+s.side,topY,0),b=new T.Vector3(right+s.side,topY-s.droop,0);
 rod(parts.apoio_fixo,new T.Vector3(left,baseY,0),a,.12,.22);
 rod(parts.coluna,new T.Vector3(right,baseY,0),new T.Vector3(right+s.side,baseY+(topY-baseY)*s.column-s.droop,0),.12,.22);parts.coluna.visible=s.column>.001;
 const diagStart=new T.Vector3(left,baseY,.16),diagEnd=new T.Vector3(right+s.side,topY-s.droop,.16);
 rod(parts.diagonal,diagStart,diagStart.clone().lerp(diagEnd,Math.max(.001,s.brace)),.09,.12);parts.diagonal.visible=s.brace>.001;
 parts.plataforma.position.copy(a).add(b).multiplyScalar(.5);parts.plataforma.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);
 parts.caixa.position.set(.62+s.side,topY+.275-s.droop*.83+.65*(1-s.placed),.02);parts.caixa.rotation.z=parts.plataforma.rotation.z*.7;
 arrowDown.visible=s.placed>.1;arrowDown.position.set(.62+s.side,topY+1.01-s.droop*.83,.04);
 arrowSide.visible=s.push>.03;arrowSide.position.set(left+.05,topY+.38,.12);
 actor.restaurarPose();actor.atuar('explicar',t%4,{duracao:4,intensidade:.45});actor.g.position.copy(actorBase);
 camera(t,s);fx.apply(t,s);
 const f=K.tl.frases.find(p=>p.inicio<=t&&p.fim>t);if(f&&labels[f.plano]){
  if(f.plano==='convite')labels.convite.em(t-f.inicio);else labels[f.plano].em({tela:[540,315]},t-f.inicio);
 }
 labels.modelo.em({tela:[540,430]},t);
 api.rewindEvidence={editorialTime:t,sourceTime:s.sourceTime,branch:s.branch,active:s.active,column:s.column,brace:s.brace,load:s.placed,side:s.side,camera:K.camera.position.toArray(),floorGap:new T.Box3().setFromObject(actor.g).min.y,supportGap:new T.Box3().setFromObject(parts.base).min.y-room.bancada.apoio[1]};
}
function cena(){draw(K.tc);}
function capa(){draw(5);}
})();
