/* D66 | candidate | no scene creation on load | global IIFE */
(function (host) {
  'use strict';
  const K = host.K || (host.K = {}), NAME = 'MPCozyGirarValvulasV1';
  if (Object.prototype.hasOwnProperty.call(K, NAME)) throw new Error('D66: namespace ocupado');
  const fail = m => { throw new Error('D66: ' + m); };
  const ok = (v,m) => { if(!v) fail(m); };
  const num = (v,n) => {ok(typeof v==='number' && Number.isFinite(v),n+' inválido');return v;};
  const within = (v,a,b,n) => {num(v,n);ok(v>=a && v<=b,n+' fora de ['+a+', '+b+']');return v;};
  const vec = (v,n) => {ok(Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),n+' requer [x,y,z]');return [...v];};
  const qnorm = q => {ok(Array.isArray(q)&&q.length===4&&q.every(Number.isFinite),'quaternion inválido');const l=Math.hypot(...q);ok(l>1e-9,'quaternion nulo');return q.map(x=>x/l);};
  const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,k)=>a.map(x=>x*k), mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
  const unit=(v,n)=>{v=vec(v,n);const d=Math.hypot(...v);ok(d>1e-9,n+' nulo');return mul(v,1/d);};
  const clip=(x)=>Math.min(1,Math.max(0,x));
  const ease=x=>{x=clip(x);return x*x*x*(10+x*(-15+6*x));};
  const qmix=(a,b,u)=>{a=qnorm(a);b=qnorm(b);let d=a.reduce((s,x,i)=>s+x*b[i],0);if(d<0){b=mul(b,-1);d=-d;}d=Math.min(1,d);if(d>.9995)return qnorm(mix(a,b,u));const th=Math.acos(d),s=Math.sin(th);return a.map((x,i)=>(Math.sin((1-u)*th)*x+Math.sin(u*th)*b[i])/s);};
  const pose=(p)=>{ok(p&&typeof p==='object','pose ausente');return {posicao:vec(p.posicao,'posição'),quaternion:qnorm(p.quaternion)};};
  const blend=(a,b,u)=>({posicao:mix(a.posicao,b.posicao,u),quaternion:qmix(a.quaternion,b.quaternion,u)});
  const shift=(p,v,d)=>({posicao:add(p.posicao,mul(v,d)),quaternion:[...p.quaternion]});
  const method=(o,k)=>ok(o&&typeof o[k]==='function','contrato exige '+k+'()');
  const RAD=Math.PI/180;
  function planejar(p={}){
    const tipo=p.tipo??'volante';ok(['volante','alavanca','manivela'].includes(tipo),'tipo desconhecido');
    const inicial=num(p.anguloInicial??0,'anguloInicial'), delta=num(p.graus??90,'graus')*RAD;
    ok(Math.abs(delta)>1e-6 && Math.abs(delta)<=8*Math.PI,'giro deve ser não nulo e até 1440 graus');
    const l=p.limites??(tipo==='alavanca'?[0,Math.PI/2]:[-8*Math.PI,8*Math.PI]);
    ok(Array.isArray(l)&&l.length===2&&l.every(Number.isFinite)&&l[0]<l[1],'limites inválidos');
    const final=inicial+delta;within(inicial,...l,'ângulo inicial');within(final,...l,'ângulo final');
    const duracao=within(p.duracao??5,0.6,120,'duracao');
    const maos=p.maos??(tipo==='volante'?['esquerda','direita']:['direita']);
    ok(Array.isArray(maos)&&maos.length>=1&&maos.length<=2&&new Set(maos).size===maos.length&&maos.every(x=>['esquerda','direita'].includes(x)),'mãos inválidas');
    ok(tipo==='volante'||maos.length===1,'alavanca/manivela exigem uma mão');
    const curso=within(p.cursoGraus??90,25,180,'cursoGraus')*RAD;
    const n=tipo==='volante'?Math.ceil(Math.abs(delta)/curso-1e-10):1;
    ok(n>=1&&n<=24,'máximo de 24 cursos');
    ok(n===1||p.autotravante===true,'reencaixe exige mecanismo autotravante explicitamente confirmado');
    const afastamento=within(p.afastamento??.12,.02,.5,'afastamento');
    // durations weighted by phase, exact end snapped to total; all times are local absolute.
    const seg=[];let a=inicial;const push=(fase,peso,de,ate,offset,nextOffset=offset)=>seg.push({fase,peso,de,ate,offset,nextOffset});
    push('aproximar',1.2,a,a,0);
    for(let i=0;i<n;i++){
      const offset=inicial-a,b=i===n-1?final:inicial+delta*(i+1)/n;
      push('girar',2.6,a,b,offset);
      if(i<n-1){push('reencaixar',1.5,b,b,offset,inicial-b);}else{push('soltar',1,b,b,offset);push('recuperar',1,b,b,offset);}
      a=b;
    }
    const peso=seg.reduce((s,x)=>s+x.peso,0);let t=0;
    const fases=seg.map((s,i)=>{const inicio=t;t+=duracao*s.peso/peso;return Object.freeze({...s,inicio,fim:i===seg.length-1?duracao:t});});
    ok(fases.every(s=>s.fim-s.inicio>=.075),'duração insuficiente para número de cursos');
    return Object.freeze({tipo,inicial,final,delta,limites:Object.freeze([...l]),duracao,maos:Object.freeze([...maos]),afastamento,cursos:n,fases:Object.freeze(fases)});
  }
  function amostrar(plano,t){
    num(t,'tempo');const x=Math.max(0,Math.min(plano.duracao,t));
    const s=plano.fases.find(f=>x<f.fim)||plano.fases[plano.fases.length-1],u=clip((x-s.inicio)/(s.fim-s.inicio));
    const angulo=s.de+(s.ate-s.de)*ease(u);
    return {fase:t<0?'antes':t>=plano.duracao?'depois':s.fase,tempo:x,u,angulo,offset:s.offset,nextOffset:s.nextOffset,progresso:(angulo-plano.inicial)/plano.delta};
  }
  function criar({ator,objetos={},ancoras={},parametros={}}={}){
    const p=planejar(parametros),m=objetos.mecanismo;
    for(const k of ['amostrarPega','normalSaida','definirAngulo','lerAngulo','restaurar'])method(m,k);
    for(const k of ['repousoMao','validarMao','aplicarMaos','restaurarMaos'])method(ator,k);
    ok(Math.abs(num(m.lerAngulo(),'ângulo real')-p.inicial)<1e-6,'ângulo inicial não coincide com mecanismo');
    const ids={};for(const h of p.maos){ids[h]=ancoras[h]??h;ok(typeof ids[h]==='string'&&ids[h].length>0,'id de pega inválido');}
    ok(new Set(Object.values(ids)).size===p.maos.length,'pontos de pega devem ser distintos');
    function frame(t){
      const s=amostrar(p,t),targets={};
      if(s.fase==='antes'||s.fase==='depois')return {...s,targets};
      for(const h of p.maos){
        const rest=pose(ator.repousoMao(h,t));
        const grip=(offset)=>pose(m.amostrarPega(ids[h],s.angulo,offset,t));
        const n=unit(m.normalSaida(t),'normalSaida');const g=grip(s.offset),away=shift(g,n,p.afastamento);let v,contato=false,peso=1;
        const u=s.u;
        if(s.fase==='aproximar'){
          if(u<.65){v=blend(rest,away,ease(u/.65));peso=ease(u/.65);}else{v=blend(away,g,ease((u-.65)/.35));}
        }else if(s.fase==='girar'){v=g;contato=true;}
        else if(s.fase==='reencaixar'){
          const g2=grip(s.nextOffset),a2=shift(g2,n,p.afastamento);
          if(u<.25)v=blend(g,away,ease(u/.25));else if(u<.75)v=blend(away,a2,ease((u-.25)/.5));else v=blend(a2,g2,ease((u-.75)/.25));
        }else if(s.fase==='soltar'){v=blend(g,away,ease(u));}
        else {v=blend(away,rest,ease(u));peso=1-ease(u);}
        targets[h]={...v,contato,peso,pega:ids[h]};
      }
      return {...s,targets};
    }
    function validar(f,t){for(const [h,v] of Object.entries(f.targets)){const r=ator.validarMao(h,v,t);ok(r===true||r?.ok===true,'alvo incompatível '+h+' em '+t.toFixed(3)+'s'+(r?.motivo?': '+r.motivo:''));}}
    // Preflight sampled only; adapter must query base pose without mutating scene.
    const amostras=new Set([0]);for(const f of p.fases)for(let i=0;i<=16;i++)amostras.add(f.inicio+(f.fim-f.inicio)*i/16);
    for(const t of amostras)validar(frame(t),t);
    function aplicar(t,op={}){const f=frame(t);validar(f,t);m.definirAngulo(f.angulo);try{ator.aplicarMaos(t,f.targets,{fase:f.fase,alvo:typeof m.centro==='function'?m.centro(t):null,intensidade:op.intensidade??1});}catch(e){try{ator.restaurarMaos();}finally{m.restaurar();}throw e;}return {...f,anguloGraus:f.angulo/RAD};}
    function restaurar(){try{ator.restaurarMaos();}finally{m.restaurar();}}
    return Object.freeze({aplicar,atualizar:aplicar,amostrar:t=>frame(t),restaurar,duracao:p.duracao,limites:p.limites,plano:p,preCondicoes:['pivô calibrado','adaptador de mãos determinístico','alcance e orientação válidos','mecanismo autotravante para reencaixe'],resultado:Object.freeze({anguloFinal:p.final,anguloInicial:p.inicial}),capacidades:Object.freeze(['giro_positivo','giro_negativo','volante','alavanca','manivela','reencaixe','tempo_absoluto'])});
  }
  // Optional Three adapter: pivot local axis, base transform corresponds to angle inicial.
  function mecanismoThree({pivo,eixo=[0,0,1],pegas,anguloInicial=0,normal=eixo}={}){
    const T=host.THREE;ok(T&&pivo?.isObject3D,'THREE e pivo Object3D necessários');num(anguloInicial,'ângulo inicial');
    const axis=new T.Vector3(...unit(eixo,'eixo')),out=new T.Vector3(...unit(normal,'normal'));
    const base=pivo.quaternion.clone(),pos=pivo.position.clone(),scale=pivo.scale.clone();let atual=anguloInicial;
    const data={};ok(pegas&&typeof pegas==='object','pegas ausentes');for(const [key,v] of Object.entries(pegas)){data[key]={p:new T.Vector3(...vec(v.posicao,'pega '+key)),q:new T.Quaternion(...qnorm(v.quaternion))};}
    function check(){pivo.parent?.updateWorldMatrix(true,false);const m=pivo.parent?.matrixWorld||new T.Matrix4();const e=m.elements;const cols=[new T.Vector3(e[0],e[1],e[2]),new T.Vector3(e[4],e[5],e[6]),new T.Vector3(e[8],e[9],e[10])];const lengths=cols.map(c=>c.length());ok(Math.min(...lengths)>1e-8&&Math.max(...lengths)-Math.min(...lengths)<1e-6&&Math.abs(cols[0].dot(cols[1]))<1e-6&&Math.abs(cols[1].dot(cols[2]))<1e-6&&Math.abs(cols[0].dot(cols[2]))<1e-6&&m.determinant()>0,'pai deve ter escala uniforme positiva sem cisalhamento');ok(Math.min(scale.x,scale.y,scale.z)>0&&Math.max(scale.x,scale.y,scale.z)-Math.min(scale.x,scale.y,scale.z)<1e-6,'escala do pivô deve ser uniforme positiva');return m;}
    const rot=a=>new T.Quaternion().setFromAxisAngle(axis,a-anguloInicial);
    const parentQ=m=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m));
    function amostrarPega(id,a,offset=0){num(a,'angulo');num(offset,'offset');const d=data[id];ok(d,'pega inexistente: '+id);const m=check(),q=base.clone().multiply(rot(a+offset));return {posicao:d.p.clone().multiply(scale).applyQuaternion(q).add(pos).applyMatrix4(m).toArray(),quaternion:parentQ(m).multiply(q).multiply(d.q).normalize().toArray()};}
    function definirAngulo(a){num(a,'angulo');pivo.quaternion.copy(base).multiply(rot(a));pivo.updateMatrixWorld(true);atual=a;}
    function restaurar(){pivo.quaternion.copy(base);pivo.updateMatrixWorld(true);atual=anguloInicial;}
    return {amostrarPega,normalSaida:()=>out.clone().applyQuaternion(base).applyQuaternion(parentQ(check())).toArray(),centro:()=>pos.clone().applyMatrix4(check()).toArray(),definirAngulo,lerAngulo:()=>atual,restaurar};
  }
  K[NAME]=Object.freeze({versao:'1.0.0-rc.1',criar,planejar,amostrar,mecanismoThree});
})(typeof window!=='undefined'?window:globalThis);
