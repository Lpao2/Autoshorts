;(function(){if(Object.hasOwn(K,"MPM02127MagnetismoV1")||Object.hasOwn(window,"MPM02127MagnetismoV1"))throw Error("Expanded namespace occupied: "+"MPM02127MagnetismoV1");})();
(function(h,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else h.MPM02127MagnetismoV1=api;})(globalThis,function(){'use strict';
const tipos=Object.freeze(['ima','par_imas','solenoide','eletroima']),ids=Object.freeze(['base','fonte','segundo_ima','bobina','nucleo','campo','linhas','bussola','forca']),partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,ids]))),falhas=Object.freeze(['nenhuma','corrente_aberta','espiras_inativas','nucleo_ausente','desmagnetizado']);
const MU0=4*Math.PI*1e-7,TAU=2*Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),norm=v=>Math.hypot(...v),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),unit=v=>norm(v)>1e-20?mul(v,1/norm(v)):[0,0,0];
const defaults=Object.freeze({momentoAm2:2,distanciaM:.48,correnteA:2,espiras:120,comprimentoM:.4,raioM:.09,muEfetiva:4,polaridade:1,polaridade2:1,alternada:false,frequenciaHz:.4,sondaX:.3,sondaY:.18,velocidade:1,direcao:1,mostrarLinhas:true,mostrarVetores:true,corte:false,transparencia:0,explodido:0,destaque:'',isolamento:'',falha:'nenhuma'});
function normalizar(c={}){const o={...defaults};for(const [k,a,b]of [['momentoAm2',0,10],['distanciaM',.32,.85],['correnteA',0,8],['espiras',10,400],['comprimentoM',.2,.6],['raioM',.05,.14],['muEfetiva',1,12],['frequenciaHz',.1,2],['sondaX',-.65,.65],['sondaY',.0,.45],['velocidade',0,8],['transparencia',0,1],['explodido',0,1]])o[k]=clamp(Number.isFinite(c[k])?c[k]:o[k],a,b);o.espiras=Math.round(o.espiras);for(const k of ['polaridade','polaridade2','direcao'])o[k]=c[k]===-1?-1:1;for(const k of ['alternada','mostrarLinhas','mostrarVetores','corte'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])o[k]=ids.includes(c[k])?c[k]:'';o.falha=falhas.includes(c.falha)?c.falha:'nenhuma';return o;}
// Dipolo pontual: não é modelo interno do ímã. Retorno nulo dentro da esfera de exclusão.
function dipolo(p,centro,m){const x=p[0]-centro[0],y=p[1]-centro[1],z=p[2]-centro[2],r2=x*x+y*y+z*z;if(r2<.115**2)return null;const r=Math.sqrt(r2),s=MU0/(4*Math.PI)*m/(r2*r);return [s*(3*x*x/r2-1),s*3*x*y/r2,s*3*x*z/r2];}
// Quadratura axial de 16 anéis, cada um 48 segmentos de corrente. Regularização de 6 mm junto ao fio.
function anelSegmentos(L,R){const out=[];for(let j=0;j<16;j++){const x=L*((j+.5)/16-.5);for(let i=0;i<48;i++){const a=TAU*i/48,b=TAU*(i+1)/48,ya=R*Math.cos(a),za=R*Math.sin(a),yb=R*Math.cos(b),zb=R*Math.sin(b);out.push([x,(ya+yb)/2,(za+zb)/2,yb-ya,zb-za]);}}return out;}
function calcularEstado(tipo,t=0,controles={}){if(!tipos.includes(tipo))throw RangeError('tipo');if(!Number.isFinite(t))throw TypeError('tempo');const c=normalizar(controles),tempo=t*c.velocidade*c.direcao,coil=tipo==='solenoide'||tipo==='eletroima',pair=tipo==='par_imas',core=tipo==='eletroima'&&c.falha!=='nucleo_ausente',mu=core?c.muEfetiva:1,L=c.comprimentoM,R=c.raioM,N=c.espiras*(c.falha==='espiras_inativas'?.35:1),I=coil&&c.falha!=='corrente_aberta'?c.correnteA*c.polaridade*(c.alternada?Math.cos(TAU*c.frequenciaHz*tempo):1):0,m=c.momentoAm2*(c.falha==='desmagnetizado'?.08:1),centros=pair?[[-c.distanciaM/2,0,0],[c.distanciaM/2,0,0]]:[[0,0,0]],momentos=[m*c.polaridade,m*c.polaridade2],segs=coil?anelSegmentos(L,R):null,coeff=MU0/(4*Math.PI)*I*N/16*mu;
function campo(p){if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw TypeError('ponto [x,y,z] em m');if(!coil){let sum=[0,0,0];for(let i=0;i<centros.length;i++){const b=dipolo(p,centros[i],momentos[i]);if(b===null)return null;sum=add(sum,b);}return sum;}let bx=0,by=0,bz=0;for(const [x,y,z,dy,dz]of segs){const a=p[0]-x,b=p[1]-y,d=p[2]-z,r2=a*a+b*b+d*d+.006**2,s=1/(r2*Math.sqrt(r2));bx+=(dy*d-dz*b)*s;by+=dz*a*s;bz-=dy*a*s;}return [bx*coeff,by*coeff,bz*coeff];}
// Solenoide finito no eixo, aproximação contínua sem regularização. O fator de núcleo é apenas didático.
const centroAnaliticoT=coil?MU0*mu*N*I/(2*Math.sqrt(R*R+(L/2)**2)):null;
const forcaN=pair?-3*MU0*momentos[0]*momentos[1]/(2*Math.PI*c.distanciaM**4):null,sonda=campo([c.sondaX,c.sondaY,0]),sondaT=sonda===null?null:norm(sonda),estado=coil?(I===0?'sem_corrente':core?'nucleo_idealizado':'bobina_ar'):pair?(forcaN>0?'repulsao':forcaN<0?'atracao':'sem_interacao'):'dipolo_externo';
function linha(seed,passos=72,ds=.025){const p0=seed.slice();if(!campo(p0)||norm(campo(p0))<1e-15)return [];function half(sign){let p=p0,arr=[];for(let i=0;i<passos;i++){const b=campo(p);if(!b||norm(b)<1e-15)break;const mid=add(p,mul(unit(b),ds*sign/2)),bm=campo(mid);if(!bm||norm(bm)<1e-15)break;const next=add(p,mul(unit(bm),ds*sign));if(Math.abs(next[0])>.78||Math.abs(next[1])>.46||Math.abs(next[2])>.46||campo(next)===null)break;arr.push(next);if(i>10&&norm(next.map((v,j)=>v-p0[j]))<ds*1.2)break;p=next;}return arr;}return [...half(-1).reverse(),p0,...half(1)];}
return {tipo,tempo,controles:c,coil,pair,core,muEfetiva:mu,espirasEfetivas:N,correnteEfetivaA:I,momentoEfetivoAm2:m,centros,momentos,centroAnaliticoT,forcaN,sonda,sondaT,estado,campo,linha};}
function construir({THREE:T=globalThis.THREE,scene,tipo='ima',nome='M02.127-'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x759b86}={}){if(!T||!tipos.includes(tipo))throw Error('THREE/tipo');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ps={},mats=new Map(),vec=(x,y,z)=>new T.Vector3(x,y,z),S=4.2,Y=1.25,coil=tipo==='solenoide'||tipo==='eletroima';let disposed=false,last;for(const id of ids){const p=new T.Group();p.name=id;g.add(p);ps[id]=p;}
function mesh(id,geo,col,opacity=1,parent=ps[id]){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,roughness:.66,flatShading:true,opacity,transparent:opacity<1,depthWrite:opacity===1}));parent.add(m);mats.set(m,{id,col,opacity});return m;}
function box(id,col,x,y,z,l,h,d,opacity=1,parent=ps[id]){const m=mesh(id,new T.BoxGeometry(1,1,1),col,opacity,parent);m.position.set(x,y,z);m.scale.set(l,h,d);return m;}
function local(p){return vec(p[0]*S,Y+p[1]*S,p[2]*S);}
function seg(m,a,b,width=.018){const d=b.clone().sub(a),len=d.length();m.position.copy(a.clone().add(b).multiplyScalar(.5));m.scale.set(Math.max(len,1e-8),width,width);if(len>1e-10)m.quaternion.setFromUnitVectors(vec(1,0,0),d.normalize());else m.quaternion.identity();}
box('base',0xa88c66,0,.09,0,6.8,.18,2.1);box('base',0xd1c098,0,.20,0,6.7,.06,2);for(let i=0;i<15;i++)box('base',0x8e907a,-3+i*6/14,.24,.94,.012,.015,.13);
function magnet(id){const p=new T.Group();ps[id].add(p);const halves=[box(id,0x638fac,-.19,0,0,.38,.4,.4,1,p),box(id,0xc17c63,.19,0,0,.38,.4,.4,1,p)];for(const x of [-.36,.36])box(id,0xd7c9a7,x,0,0,.035,.42,.42,1,p);return {p,halves};}const m1=magnet('fonte'),m2=magnet('segundo_ima');
const supply=box('fonte',cor,-2,.45,.22,1.05,.42,.65),knob=box('fonte',0xe5ba72,-2,.48,.57,.2,.18,.06),leadA=box('fonte',0xc07c5c,0,0,0,1,.028,.028),leadB=box('fonte',0x608b9f,0,0,0,1,.028,.028);
const rings=Array.from({length:24},()=>{const m=mesh('bobina',new T.TorusGeometry(1,.045,6,32),0xbb8055);m.rotation.y=Math.PI/2;return m;});const tube=mesh('bobina',new T.CylinderGeometry(1,1,1,24,1,true),0x85a99a,.24);tube.rotation.z=-Math.PI/2;const core=mesh('nucleo',new T.CylinderGeometry(1,1,1,16),0x87958f);core.rotation.z=-Math.PI/2;const cutCore=box('nucleo',0x87958f,0,Y,-.1,1,.1,.2);
const vectors=[];function arrow(id,col){const p=new T.Group();ps[id].add(p);const shaft=box(id,col,0,0,0,1,.022,.022,1,p),head=mesh(id,new T.ConeGeometry(.05,.13,6),col,1,p);head.rotation.z=-Math.PI/2;return {p,shaft,head};}function setArrow(a,p,b,len){const n=norm(b);a.p.visible=n>1e-15;if(!a.p.visible){a.p.position.copy(p);a.p.quaternion.identity();a.shaft.position.x=0;a.shaft.scale.x=1;a.head.position.x=0;return;}a.p.position.copy(p);a.p.quaternion.setFromUnitVectors(vec(1,0,0),vec(...unit(b)));a.shaft.position.x=len*.4;a.shaft.scale.x=len*.8;a.head.position.x=len*.83;}
for(let i=0;i<13;i++)for(let j=0;j<7;j++)vectors.push({p:[-.72+i*.12,-.39+j*.13,0],a:arrow('campo',0x5b9baf)});
const curves=Array.from({length:5},()=>Array.from({length:144},()=>box('linhas',0xd9ae62,0,Y,0,1,.019,.019,.83)));
const compassDisk=mesh('bussola',new T.CylinderGeometry(.20,.20,.045,24),0xe4d4a9),needle=arrow('bussola',0xc57d5e),needle2=arrow('bussola',0x658eaf),forces=[arrow('forca',0xc17f52),arrow('forca',0xc17f52)];
const offsets={base:[0,-.3,0],fonte:[-.5,.1,0],segundo_ima:[.5,.1,0],bobina:[0,.45,.1],nucleo:[.55,0,.2],campo:[0,0,-.45],linhas:[0,.4,.25],bussola:[0,.3,.4],forca:[0,.45,0]},pois=['centro',...ids],portas=['entrada','sonda'];
function atualizar(t=0,c={}){if(disposed)throw Error('descartado');const s=calcularEstado(tipo,t,c);last=s;c=s.controles;for(const [id,p]of Object.entries(ps)){p.position.set(...offsets[id].map(v=>v*c.explodido));p.visible=!c.isolamento||id===c.isolamento;}
m1.p.visible=!coil;m2.p.visible=s.pair;m1.p.position.copy(local(s.centros[0]));m2.p.position.copy(local(s.centros[1]||[0,0,0]));m1.p.rotation.y=c.polaridade===1?0:Math.PI;m2.p.rotation.y=c.polaridade2===1?0:Math.PI;
supply.visible=knob.visible=leadA.visible=leadB.visible=coil;knob.rotation.z=s.correnteEfetivaA*.2;seg(leadA,vec(-2,.46,.54),local([-c.comprimentoM/2,0,c.raioM]),.035);seg(leadB,vec(-1.8,.46,.54),local([c.comprimentoM/2,0,c.raioM]),.035);
const n=Math.max(4,Math.round(24*s.espirasEfetivas/400));rings.forEach((m,i)=>{m.visible=coil&&i<n;m.position.copy(local([c.comprimentoM*((i+.5)/n-.5),0,0]));m.scale.set(c.raioM*S,c.raioM*S,c.raioM*S);});tube.visible=coil&&!c.corte;tube.position.copy(local([0,0,0]));tube.scale.set(c.raioM*S,c.comprimentoM*S,c.raioM*S);core.visible=s.core&&!c.corte;core.position.copy(local([0,0,0]));core.scale.set(c.raioM*S*.64,c.comprimentoM*S*1.18,c.raioM*S*.64);cutCore.visible=s.core&&c.corte;cutCore.position.copy(local([0,0,-c.raioM*.3]));cutCore.scale.set(c.comprimentoM*S*1.18,c.raioM*S*1.28,c.raioM*S*.64);
for(const {p,a} of vectors){const b=s.campo(p);setArrow(a,local(p),b||[0,0,0],b?Math.min(.32,.09+.075*Math.log1p(norm(b)*1e6)):.09);a.p.visible=a.p.visible&&c.mostrarVetores;}
const seeds=coil?[[0,c.raioM*.45,0],[0,c.raioM*1.3,0],[0,-c.raioM*1.3,0],[0,.29,0],[0,-.29,0]]:s.pair?[[s.centros[0][0],.145,0],[s.centros[1][0],.145,0],[0,.15,0],[0,-.15,0],[s.centros[0][0],-.18,0]]:[[0,.145,0],[0,.26,0],[0,.39,0],[0,-.145,0],[0,-.29,0]];curves.forEach((line,i)=>{const p=c.mostrarLinhas?s.linha(seeds[i],60):[];line.forEach((m,j)=>{m.visible=j+1<p.length;if(m.visible)seg(m,local(p[j]),local(p[j+1]),.019);else{m.position.set(0,Y,0);m.scale.set(1,.019,.019);m.quaternion.identity();}});});
const pp=local([c.sondaX,c.sondaY,0]);compassDisk.position.copy(pp);compassDisk.rotation.x=Math.PI/2;const b=s.sonda||[0,0,0];setArrow(needle,pp.clone().add(vec(0,0,.05)),b,.30);setArrow(needle2,pp.clone().add(vec(0,0,.05)),mul(b,-1),.30);forces.forEach((a,i)=>{const f=s.forcaN||0;setArrow(a,local([s.centros[i]?.[0]||0,.13,0]),[(i===0?-1:1)*f,0,0],.3+Math.min(.5,Math.abs(f)*3000));a.p.visible=s.pair&&a.p.visible;});
for(const [m,b]of mats){const mat=m.material,hi=c.destaque===b.id;mat.color.setHex(b.col);mat.emissive.setHex(hi?0x795c29:0);mat.emissiveIntensity=hi?.4:0;mat.opacity=b.opacity*(1-c.transparencia*.72);mat.transparent=mat.opacity<.999;mat.depthWrite=!mat.transparent;}return s;}
function pontoInteresse(id='centro'){if(!pois.includes(id))throw RangeError(id);g.updateMatrixWorld(true);if(id==='centro')return g.localToWorld(vec(0,Y,0));const b=new T.Box3().setFromObject(ps[id]);return b.isEmpty()?g.localToWorld(vec(0,Y,0)):b.getCenter(vec(0,Y,0));}function pontoConexao(id){if(!portas.includes(id))throw RangeError(id);g.updateMatrixWorld(true);return g.localToWorld(id==='sonda'?local([last.controles.sondaX,last.controles.sondaY,0]).add(ps.bussola.position):vec(-2,.46,.54).add(ps.fonte.position));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const m of mats.keys()){m.geometry.dispose();m.material.dispose();}}if(scene)scene.add(g);atualizar();return {grupo:g,g,partes:ps,pois,portas,atualizar,pontoInteresse,pontoConexao,componente:id=>ps[id],descartar};}
const api={tipos,partes,falhas,defaults,normalizar,calcularEstado,construir,criar:construir,registrar(K){if(K.MPM02127MagnetismoV1&&K.MPM02127MagnetismoV1!==api)throw Error('colisão');K.MPM02127MagnetismoV1=api;return api;}};return Object.freeze(api);});

;
;(function(){const a=window["MPM02127MagnetismoV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02127MagnetismoV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02127MagnetismoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

;

/* Separate stage for standalone models. Does not modify module bytes, scale or animation. */
(function(){'use strict';
const T=window.THREE;
function install(ns,globalExport){
 const api=K[ns];if(!api||typeof api.criar!=='function')throw Error('Factory missing');
 const wrapper=Object.freeze({...api,criar:function(){
   const a=globalExport?api.criar({THREE:T}):api.criar();
   const original=a.g||a.grupo||a.root;
   if(!original?.isObject3D||typeof a.atualizar!=='function')throw Error('Factory incompatible');
   a.atualizar(0);original.updateWorldMatrix(true,true);
   const b=new T.Box3().setFromObject(original),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   if(b.isEmpty()||![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite)||Math.max(...size.toArray())>200)throw Error('Invalid model bounds');
   const stage=new T.Group();stage.name='expanded-model-stage';K.scene.add(stage);
   if(original.parent)original.removeFromParent();stage.add(original);
   const tabletop=Math.max(size.x,size.y,size.z)<1.1;
   const surfaceY=tabletop?.94:0;
   stage.position.set(-center.x,surfaceY-b.min.y,-center.z);
   const mesh=(w,h,d,x,y,z,color,name)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.85}));m.name=name;m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;K.scene.add(m);return m;};
   const floor=mesh(Math.max(8,size.x+6),.12,Math.max(8,size.z+6),0,-.06,0,0x849691,'expanded-physical-floor');
   let stand=null;if(tabletop){stand=mesh(Math.max(.65,size.x+.22),.94,Math.max(.55,size.z+.22),0,.47,0,0x697e7c,'expanded-display-plinth');}
   stage.updateWorldMatrix(true,true);
   // The executor points to the real floor mesh; model bounds never include furniture.
   const out={...a,g:stage,_expandedFloor:floor,_expandedStand:stand,_expandedPresentation:{tabletop,surfaceY,translation:stage.position.toArray(),scaleUnchanged:true},atualizar:t=>a.atualizar(t)};
   // Preserve live state: some M02 modules use a getter, others a method.
   if ('estado' in a) out.estado=(...args)=>typeof a.estado==='function'?a.estado(...args):a.estado;
   if(typeof a.indicadores==='function')out.indicadores=(...args)=>a.indicadores(...args);
   return out;
 }});
 K[ns]=wrapper;if(K[ns]!==wrapper)throw Error('Factory cannot be adapted');
}
window.AutoShortsExpandedStageV1=Object.freeze({install});
})();

;

;window.AutoShortsExpandedStageV1.install("MPM02127MagnetismoV1",true);
