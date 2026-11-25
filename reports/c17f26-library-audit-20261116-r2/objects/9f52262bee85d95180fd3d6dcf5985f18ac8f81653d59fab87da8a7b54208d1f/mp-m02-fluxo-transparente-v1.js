/* M02.022 – visualização cinemática de escoamento incompressível. SI, Y up. */
(function(root){'use strict';
const TAU=2*Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mod=(x,m)=>((x%m)+m)%m;
function num(v,d,a,b,n){v=v??d;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(n+' inválido');return v;}
function modelo(d,o={}){
 if(!['reta','cotovelo','reducao','te'].includes(d?.tipo))throw RangeError('tipo de fluxo inválido');
 const Q=num(o.vazao,0.0001,-.1,.1,'vazão'),frac=num(o.fracaoRamal,.35,0,1,'fração'),estado=o.estado??'normal';if(!['normal','parado','obstruido','desmontado'].includes(estado))throw RangeError('estado inválido');
 const ex=num(o.explodir,estado==='desmontado'?1:0,0,1,'explodir'),q=estado==='normal'&&ex===0?Q:0;
 const split=d.tipo==='te',qa=split?q*(1-frac):q,qb=split?q*frac:0;
 return {estado,explodir:ex,vazao:q,solicitada:Q,fracaoRamal:frac,entrada:q,saida:qa,ramal:qb,velocidadeEntrada:q/d.areaEntrada,velocidadeSaida:qa/d.areaSaida,velocidadeRamal:split?qb/d.areaEntrada:0};
}
// Segmento: volume integrado no eixo e vazão relativa à entrada. A inversão de V(s) dá ds/dt=Q/A(s).
function segmento(L,r0,r1,f,frame){const dr=r1-r0;const vol=u=>Math.PI*L*(r0*r0*u+r0*dr*u*u+dr*dr*u*u*u/3);return {L,r0,r1,f,frame,vol,weight:vol(1)/f};}
function rotas(d,frac=.35){num(frac,.35,0,1,'fração');const line=(x,y,dx,dy,L)=>(u)=>({c:[x+dx*L*u,y+dy*L*u,0],n:[-dy,dx,0]});
 const {r,L,r2,curva,a,tipo}=d;
 if(tipo==='te'){const h=L/2,first=segmento(h,r,r,1,line(0,0,1,0,h));return [[1-frac,line(h,0,1,0,h),'saida'],[frac,line(h,0,0,1,h),'ramal']].filter(x=>x[0]>0).map(([f,frame,id])=>({id,f,segments:[first,segmento(h,r,r,f,frame)]}));}
 const frame=tipo==='cotovelo'?(u)=>({c:[curva*Math.sin(a*u),curva*(1-Math.cos(a*u)),0],n:[-Math.sin(a*u),Math.cos(a*u),0]}):line(0,0,1,0,L);
 return [{id:'saida',f:1,segments:[segmento(tipo==='cotovelo'?curva*a:L,r,tipo==='reducao'?r2:r,1,frame)]}];
}
function pose(route,phase,radial=0,az=0){let w=clamp(phase,0,1)*route.segments.reduce((s,x)=>s+x.weight,0),i=0;while(i<route.segments.length-1&&w>route.segments[i].weight){w-=route.segments[i++].weight;}const seg=route.segments[i],v=clamp(w*seg.f,0,seg.vol(1));let u;if(seg.r0===seg.r1)u=v/seg.vol(1);else{let lo=0,hi=1;for(let n=0;n<30;n++){const mid=(lo+hi)/2;if(seg.vol(mid)<v)lo=mid;else hi=mid;}u=(lo+hi)/2;}
 const {c,n}=seg.frame(u),r=seg.r0+(seg.r1-seg.r0)*u,near=route.segments.length===2?clamp((i===0?1-u:u)*seg.L/r,0,1):1,k=r*clamp(radial,0,.65)*near;return {pos:[c[0]+n[0]*k*Math.cos(az),c[1]+n[1]*k*Math.cos(az),k*Math.sin(az)],u,segmento:i,raio:r,velocidadeRelativa:seg.f/(Math.PI*r*r)};
}
function amostras(d,m,t,count=80,vel=1){if(!Number.isFinite(t))throw RangeError('tempo inválido');num(t,0,-1e8,1e8,'tempo');num(count,80,8,400,'partículas');if(!Number.isInteger(count))throw RangeError('partículas inteiras');num(vel,1,0,10,'velocidade visual');const rr=rotas(d,m.fracaoRamal),out=[];let used=0;
 rr.forEach((route,j)=>{const n=j===rr.length-1?count-used:clamp(Math.round(count*route.f),1,count-1);used+=n;const w=route.segments.reduce((s,x)=>s+x.weight,0);for(let i=0;i<n;i++){const phase=mod((i+.5)/n+t*m.vazao*vel/w,1),rad=.15+.38*mod((i+1)*.61803398875,1),az=TAU*mod((i+1)*.754877666,1);out.push({...pose(route,phase,rad,az),rota:route.id,phase});}});return out;
}
const api={modelo,rotas,pose,amostras};if(typeof module==='object'&&module.exports)module.exports=api;if(!root?.THREE||!root.K)return;const T=root.THREE,K=root.K;if(K.MPM02FluxoV1)return;
function criar(o={}){const A=K.MPM02TubulacoesV1;if(!A)throw Error('Carregue M02.021 antes');const tipo=o.tipo??'reta';if(!['reta','cotovelo','reducao','te'].includes(tipo))throw RangeError('tipo inválido');const count=num(o.particulas,80,8,400,'partículas');if(!Number.isInteger(count))throw RangeError('partículas inteiras');const tube=A.criar({...o,tipo}),d=tube.dimensoes,g=tube.g;
 const particulas=new T.Group();particulas.name='particulas';g.add(particulas);const geom=new T.SphereGeometry(d.r2*.052,8,6),mat=new T.MeshBasicMaterial({color:0x55cff0}),cloud=new T.InstancedMesh(geom,mat,count);cloud.frustumCulled=false;cloud.instanceMatrix.setUsage(T.DynamicDrawUsage);particulas.add(cloud);const dummy=new T.Object3D();
 const bloqueio=new T.Group();bloqueio.name='bloqueio';g.add(bloqueio);const bgeo=new T.CylinderGeometry(d.r*.96,d.r*.96,d.r*.25,32),bmat=new T.MeshStandardMaterial({color:0xc66b49,roughness:.75}),plug=new T.Mesh(bgeo,bmat);bloqueio.add(plug);let p,n;if(tipo==='cotovelo'){const a=d.a*.45;p=[d.curva*Math.sin(a),d.curva*(1-Math.cos(a)),0];n=[Math.cos(a),Math.sin(a),0];}else{p=[d.L*.25,0,0];n=[1,0,0];if(tipo==='reducao')plug.scale.setScalar((d.r+(d.r2-d.r)*.25)/d.r);}plug.position.fromArray(p);plug.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...n));
 const pecas={...tube.pecas,particulas,bloqueio};const pontos={...tube.pontos,bloqueio:p};let last,disposed=false;
 function atualizar(t,f={}){if(disposed)throw Error('descartado');const m=modelo(d,{...o,...f}),vista=f.vista??o.vista??'transparente',as=amostras(d,m,t,count,f.velocidadeVisual??o.velocidadeVisual??1),select=v=>new Set(typeof v==='string'?[v]:Array.isArray(v)?v:[]),iso=select(f.isolar),hi=select(f.destaque);tube.atualizar(t,{...f,vista,explodir:m.explodir,estado:m.estado==='desmontado'?'desmontado':m.estado==='obstruido'?'obstruido':'normal',vazao:m.vazao});
  particulas.visible=f.fluxo!==false&&m.explodir===0&&m.estado!=='desmontado'&&(!iso.size||iso.has('particulas'));bloqueio.visible=m.estado==='obstruido'&&m.explodir===0&&(!iso.size||iso.has('bloqueio'));mat.color.set(hi.has('particulas')?0xffd16a:m.vazao<0?0xf6ad57:0x55cff0);bmat.color.set(hi.has('bloqueio')?0xffc45d:0xc66b49);
  for(let i=0;i<count;i++){dummy.position.fromArray(as[i].pos);const dx=as[i].pos.map((v,j)=>v-p[j]);const hidden=m.estado==='obstruido'&&Math.abs(dx.reduce((sum,v,j)=>sum+v*n[j],0))<d.r*.22&&Math.hypot(...dx)<d.r*1.5;dummy.scale.setScalar(hidden?0:1);dummy.updateMatrix();cloud.setMatrixAt(i,dummy.matrix);}cloud.instanceMatrix.needsUpdate=true;last={...m,vista,particulas:count};return last;}
 function ponto(id){if(!pontos[id])throw RangeError('ponto inválido');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
 function descartar(){if(disposed)return;disposed=true;particulas.removeFromParent();bloqueio.removeFromParent();geom.dispose();mat.dispose();bgeo.dispose();bmat.dispose();cloud.dispose();tube.descartar();}
 try{atualizar(0);}catch(e){descartar();throw e;}return {g,pecas,dimensoes:d,pontos,ponto,porta:tube.porta,atualizar,estado:()=>last,descartar};}
Object.assign(api,{criar,conectar:(...args)=>K.MPM02TubulacoesV1.conectar(...args),criarReta:o=>criar({...o,tipo:'reta'}),criarCotovelo:o=>criar({...o,tipo:'cotovelo'}),criarReducao:o=>criar({...o,tipo:'reducao'}),criarTe:o=>criar({...o,tipo:'te'})});K.MPM02FluxoV1=Object.freeze(api);
})(typeof window!=='undefined'?window:globalThis);
