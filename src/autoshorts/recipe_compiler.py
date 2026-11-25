#!/usr/bin/env python3
"""C9A: produtor local declarativo de polias, pipeline completo sem Codex ou publicação."""
from __future__ import annotations
import argparse, base64, fcntl, hashlib, json, math, os, re, shutil, subprocess, sys, tempfile, time, traceback, urllib.request, zipfile, zlib
from datetime import datetime
from fractions import Fraction
from pathlib import Path
HOME=Path.home(); DESK=HOME/'Desktop'; OUT=DESK/'arquivos_chatgpt'; ASSETS=DESK/'assets'
MACHINE=DESK/'maquina-preguica-3d'; VIDEOS=MACHINE/'videos'; REPO=HOME/'Documents/ChatGPT/Autoshorts'
MOTOR=MACHINE/'motor/render.js'; PRE=REPO/'src/autoshorts/assets/ptbr-v03-render.cjs'
MODEL='chatterbox-ptbr-v03'; FPS=30
KIT_PACK={'sha256': '0e204a139d9a13a1583270b0d5805f46b1127e585f4f305045981088ddf662fd', 'dados': 'c-p;L{chX375~3ap#noJIkY0lA5H8kMc3QjTWq<vNP@c!K~~TbZL^g`Uy4fYd;oihy}+JjZ?Y%ZIix-vXAK5yDC$Uu<oW!a!$az*Z@n#)xL66Pa_imkTkBtc`@8j(D{J_JC0U_(!f)vfORSh#Ymso86YFv%8FRnnmh>l{`@#YqpFYBbD4~)nenY2LBsrD#-Q`c`@86R=Vi|jIh(%RFk)O0#u4pWrnU%3@RixB{DHK_zG=n*s>6wUGA}k&=y(kuK9dedh5j^KqAYaLqutZ@gmI1|zc}7znQRH*<!d?_vq`1gzDTH$FUi6BbSvf3<RB!eo5?QXSU*Df!eEj9-uxBI;zz2iqm=64U#`)VHLeCAx#5#NX=g;RKFW$rJXj~1?MUllU4(%I4$=nG~&!}3tDc#tVm`9%3b8_Q2)rvd?byndfJiXh5<#KyNJmNbu$y6aTYt!HK?cpHkZ=Bh~>_ugW74eLv|NMsn8*Rncf~=)jN|xsW%(E=M(A1Y<*jw-o?O6v0Rz*k!gtO<Ul@#Bs_fiUJ_i(KCu9blYS0WXOSc2Dkps(im^5-I*GwJgD1JAf(b|drtzJ7k~wO&sBuAF+nS_nx|qUXB4kx=@inDdy1m52NFie}1!Dj`EuIjqfj6HI-aQM&D}>l0$Ql9=U*h-k_(B|eEv(W&OuFNa~hW!+GqFIjrVBAS7FKO+3hJOWBb^qeIc<YvG>(nAoNhbB7fgl6muz#J4_@Fh`IP+l6s{r$_gQqnEBQvWUIxlGYD&B2?UcQ;|#QmtMGU0+HTF|Me^vm3~dm_8jR<?KY8r4a6NooIXC2n;*on^7ecO+rJx>gYD`uiXVtTT@X)jcEm#){6%|8@$?;S8@afS#0Owsa|^;<}PR-adB{<39oTNTHC1Cbj_L<l19RamNaSG^;>9i&9?REK(8+OJ4d#81@_&67K0i}Mp-vzhrjj9byTrIMRnRBbX~Wdr)JJhwh~R9mU3gFh}O_xQE^oyVp=W47sN0W*N9f+`kjFLc*LfqH{p$Kepwi)P8XjBF!J0Ws6^i*jFu?4VG>FzRt{4R|4Z=hr=R+PV@z#F(ul-*o)syRx-^+(JE%<<lmniI-pquF$9b5sZ`K7<ww?ePYn!1fPV#F@EUc~?Pzoexx$S84jRW%gd$nCNm<w)<(Q@1?vL%{+^w+Ba9o%|@lk2;H41<T?9k~j2GaILZ@t}dbqPcnP;*-a<_D7PfnX1jOP;r;Wu~{~&HMuh7o0L`V8loB{1%w<XB9NRtWqe=tZad;DI^n8kFb=H2fAAYK_yHvMuAO})B)|H4y(6p)O=XhRJN(*ct~We7*M87~2AI63kp5%q{@&8L{JKu@nlz{=r$f&WWA?g!I`z#Hs96!=5%w4@bq7N{Q%r(ts9_|Sgg`UUvFqSE%qF=yp{|G(QpckfEb6S=SyIy*e0zJ<Q*5I;&TA=#h|a5es`ccj-ob$hIqZ2I1YdD1zBqDl(DHiB279J~yL1pHdv(fbqI9lBR4%E7sZr-$Os$mV*r;i)SZZkrt_M>$K;P37uZt13=DCO=z=_C~$U3Dw?{$i#-WR55vnhr7bYGnyXkb3Qf|6S0cXwJ!*ETd#n=&n~y9G}pUlzP-NvD@pQwmv+c)x_y)|4j3_=Y*Do2Zh}PTQn;S<K9}#9Z<vHUnH38%@5Y;B@GQc^+bgNg0}pHe9-AEMHwHnn5X!&&;gEzJsn-$f>uPOpcG~E20-<uvbjo<A6v}ELY|&IEI!QIK~2k5sPQ>T=>ys6190wMjf6L!*ecVOrOOuI2p|+w9RoeZgU)t4aex&9N8ou(RrK4am52+`79nIN<A91wHme=j!M_fY0jR-&z}z`qqxn_-=`qJ<e7m8M#E^_QP4Z?a2!2AiayjJ0vsa4&|XulWMs(%0bmh0<}k7eJ+g)Wx1k5ej=Q>P5n-c>U9NCu!o@`){=hS26-Q*dIi%EvY{@Ooh-j`ZR)DH+A*2n?)7|C`YZHwsdfO89fd%{YMr|?wQtI#{7`KK!87M}6uQ_+ZvGemMed_AX>a??AW|KsVL_p79dI5)sVf%Zr`H=~5quknodrVyK6>-O7htyf;VvtD>e|yk|4t#esBm>tUH_X=@4zAx}?)pPAL;?P!!yI8vdJL-z*biIvz&#lgOahP*G&1Ilrr*^+0QRsr2-+evMo8}lY6}|RBmXY%rQ~t#W*+~<k~NdI?~%YG0JV5Lgq(*5Zy1j!&J3r!63VWQ`zF-8#;1=*ff=b0aT^ZY(GG1Jx?>$fj1Uf?7Im5Zwqh))Ac|nZNIMN6mpfosK8Bx%)CQm}j4k!HQMqtgI`G{#!A@7!UW8M6-+kqi>aXkjWH{O5(5RRTbSV6D_Pb+`xJx06ye$h5H}(nmdhE4jltmd@Dp?8vWY!%iwyhkRR{nZ2<A;Z)^(+%T<o!y6;jE$O>u^_>Hg>eNCqs}j)IXEG%18<w-ytvcIhmM#BVRY>--fi>(!c9zuzXC+k3S(@&{lcDH?{dE<EPzR7LO$sk2>Y~hQ&L8(X_ID=(~!~x<9TFsmEJeubA_M?eH+f4inQ|*IdjDWMcrWx$4w|l3gyz3&=4pq*0)mYt|zA_D*m21>y#}#y{bzu(Ni6iwCYZsuuHXVPut8H^8C_PPxQbc(GnVpWBMhWK1A3ey|^z&=yO)>42IQ^o_#DuP^~y8J!3kR|#$Q8nXT0CUmFhf&<+l6y0H`qU$~Y5}1PPKkJtoV>^ewT%UCYkf7Jje-z|Rpk{-dll^(a@a6}Q45hiBqa@#RzF!^?^Pp5PA;(yXOT<4>CYB=6X1D<+@W^>8Exs|nT&WMCj*LNOPy4_i(V)i-yas4y#hF=A0;XJI097GwbkZzZLFbaN4|UNolAgesHtz|Tt?{1i^Sap37_`&MK~%k6NoV2nApLw%2Gcvjq*y;;)MYVm<QUQ)dB)xq@`epd!mliX_I_xaO@r(bp(*qnhm0`hWAchDXp*xIa7|Uzf11M4X!e8?{_m<ab*3%^R7Q5RA<>p3;v18pVbI#R)&fr4d3bfL_mu7~7Y>7FpQ|^zG9M0Y&GC&t9r#YQ_w{XlGz`k~uwm`43vf)=uxN9r7epersiOlPZ4D{sSw+IF*RaBUt;#CH)udK)a|=s9fbRO1E?2Emw+eIRnv3FDbHg51H|%X!By6FePnsOA$U-s(kHKIyYl*&FD>%z`P0=}sE48|0&!FB<^dOvqF&<_|+MSD2QLLVNZ5}c8;dJL6t{$rG-Ke@vL)>ZFng;z<`+UAn)z)^gPgyg(P0gSVVX5(;9KiF#V~{>Fu(G;j(w%Rl?6nk28JM(9A9liPE)#4Mdgl%i8UsQbwEBS75^iR$#%+8U8sZhdc4MByu`Xhl!mfw|*j}mwP&{i3EY>l_>obKnFAbP9bTm=lSIoY1+4s~{U-vT9G)Ff)=W}R!I_RvLp54K+@oBEP0si4m4xr}E3@lS!-fwhGo$C74%*)tDg-@2RcT}ZClAMdQEMh3r1*n<A1a(N?%dW9ghh2B<RQKU+xhLbPuRG8ns4JRAE@<K|OMw_J=t&qfCmni-3O=34<u2Pk_-GXoUbAv<d^Csv)ak`Ql@^<`{cKtd;G+rKw3Kr8w3P0b1|2A(>-Rg6t|ixBxuzB3OaD4VZ~T9m)@l&FYnB9^LdMmSrXs&6as_NCUTZx5;8tc=r9}O8cWO{ima<rjDIRvsh5oes#;Wh;3{2jB`WXH){{ktkW#2OUt~-}>zg3Xx(;CrVRw#a0nYKQ%kou<Y0kD9dd)?-q;S)fPZU4Yk2x4b1n)}~W#6`mJq7T1UEr4CzJ2)^@mu=R#*y+9+77tFvVws3JO)ghF@3MK*3``aLfL8wo-)wc-'}
BASE_RECIPE={'versao': 'c8a-1', 'titulo': 'Polia fixa ou móvel: qual ajuda a levantar peso?', 'tema': 'comparacao-polia-fixa-movel', 'fps': 30, 'resolucao': [720, 1280], 'nota': 'Modelo cinemático idealizado; forças são relações ideais sem atrito, massa de corda ou aceleração.', 'etapas': [{'id': 'gancho', 'inicio': 0, 'fim': 6, 'tipo': 'fixa', 'de': 0, 'ate': 0.3, 'titulo': 'POLIA FIXA', 'descricao': 'Ela muda a direção da força, mas não a reduz no modelo ideal.'}, {'id': 'tracao-fixa', 'inicio': 6, 'fim': 12, 'tipo': 'fixa', 'de': 0.3, 'ate': 1, 'titulo': '1 PARA 1', 'descricao': 'Puxar 1 metro de corda eleva a carga 1 metro, idealmente.'}, {'id': 'nova-montagem', 'inicio': 12, 'fim': 18, 'tipo': 'movel', 'de': 0, 'ate': 0.32, 'titulo': 'POLIA MÓVEL', 'descricao': 'Agora dois trechos da corda sustentam a carga.'}, {'id': 'comparacao', 'inicio': 18, 'fim': 24, 'tipo': 'movel', 'de': 0.32, 'ate': 1, 'titulo': 'METADE DA FORÇA', 'descricao': 'Em troca, a ponta da corda percorre o dobro da distância.'}]}
BASE_SCRIPT={'titulo': 'Polia fixa ou móvel: qual ajuda a levantar peso?', 'capa': 'Por que a *polia móvel* facilita?', 'tema': 'polia fixa e polia móvel', 'idioma': 'pt-BR', 'duracaoAlvoSegundos': 24, 'fps': 30, 'alvoPpm': 145, 'voz': {'preferencia': 'Chatterbox PT-BR local', 'status': 'NAO_SINTETIZADA', 'motor_escolhido_pelo_usuario': 'preservar voz local do projeto'}, 'frases': [{'plano': 'polia_fixa_apresentacao', 'camera': 'visao_geral', 'mostra': ['polia_fixa', 'carga', 'corda'], 'texto': 'A polia fixa muda a direção da força, mas não reduz o esforço ideal.'}, {'plano': 'polia_fixa_movimento', 'camera': 'acompanhar_carga', 'mostra': ['polia_fixa', 'carga', 'ponta_corda'], 'texto': 'Se você puxa um metro de corda, a carga sobe um metro também.'}, {'plano': 'polia_movel_estrutura', 'camera': 'detalhe_tramos', 'mostra': ['polia_fixa', 'polia_movel', 'corda', 'carga'], 'texto': 'Com a polia móvel, dois trechos de corda sustentam a mesma carga.'}, {'plano': 'polia_movel_comparacao', 'camera': 'comparar_deslocamentos', 'mostra': ['polia_movel', 'carga', 'ponta_corda'], 'texto': 'O esforço ideal cai pela metade, mas você puxa o dobro de corda.'}], 'observacao': 'Roteiro de integração, ainda não passou pela revisão do motor/render.js.'}
BASE_STORY={'schema': 'autoshorts.c8b.narrative-contract.v1', 'recipe_sha256': '3f78f12c2cdd0e184b40700ab19a32b3da4ea27350476559350a364daff292bb', 'fps': 30, 'duracao_visual_segundos': 24, 'beats': [{'id': 'gancho', 'inicio': 0, 'fim': 6, 'tipo': 'fixa', 'plano': 'polia_fixa_apresentacao', 'camera': 'visao_geral', 'mostra': ['polia_fixa', 'carga', 'corda'], 'texto': 'A polia fixa muda a direção da força, mas não reduz o esforço ideal.'}, {'id': 'tracao-fixa', 'inicio': 6, 'fim': 12, 'tipo': 'fixa', 'plano': 'polia_fixa_movimento', 'camera': 'acompanhar_carga', 'mostra': ['polia_fixa', 'carga', 'ponta_corda'], 'texto': 'Se você puxa um metro de corda, a carga sobe um metro também.'}, {'id': 'nova-montagem', 'inicio': 12, 'fim': 18, 'tipo': 'movel', 'plano': 'polia_movel_estrutura', 'camera': 'detalhe_tramos', 'mostra': ['polia_fixa', 'polia_movel', 'corda', 'carga'], 'texto': 'Com a polia móvel, dois trechos de corda sustentam a mesma carga.'}, {'id': 'comparacao', 'inicio': 18, 'fim': 24, 'tipo': 'movel', 'plano': 'polia_movel_comparacao', 'camera': 'comparar_deslocamentos', 'mostra': ['polia_movel', 'carga', 'ponta_corda'], 'texto': 'O esforço ideal cai pela metade, mas você puxa o dobro de corda.'}], 'status': 'APROVADO_TECNICAMENTE_VOZ_PENDENTE', 'nota_fisica': 'Relação ideal de forças e deslocamentos, desprezando atrito e massa da corda.'}
EXAMPLE={'schema': 'autoshorts.recipe.v1', 'adapter': 'polias-fixa-movel-v1', 'titulo': 'Por que uma polia móvel exige menos força?', 'capa': 'A *metade* da força?', 'falas': ['Uma polia fixa facilita a direção da puxada, mas não diminui a força ideal.', 'Na montagem fixa, a distância que você puxa é igual à subida da carga.', 'Na montagem móvel, dois trechos da mesma corda sustentam o peso.', 'Com metade da força ideal, você precisa puxar o dobro da distância que a carga sobe.']}
VOICE_CODE="import json,sys\nfrom pathlib import Path\nfrom autoshorts.ptbr_v03 import voice\nfrom autoshorts.voice_director_v05 import VERSION, enabled\nrepo,machine=map(Path,sys.argv[1:3])\ncfg=json.loads((repo/'config/production/tts-ptbr-v03.json').read_text())\nif VERSION!='voice-director-ptbr-v0.5' or not enabled(cfg) or not cfg.get('enabled'):raise RuntimeError('Chatterbox/Voice Director nao habilitado')\nvoices=json.loads((machine/'canal/vozes.json').read_text())['narradores']\nkey=next((n for n in ('engenharia-ptbr-direcao-v03','engenharia-expressiva-aprovada-v1') if n in voices),None)\nif key is None:raise RuntimeError('Narrador de engenharia nao encontrado')\nbase=dict(voices[key]);base.pop('avaliacao',None);base.pop('preset',None)\nbase['acelerar']=1;base['limiteAceleracao']=1;base['velocidade']=1;base.setdefault('seed',42)\nif base.get('motor')!='chatterbox':raise RuntimeError('Voz nao e Chatterbox')\nvalue=voice(base,language='pt');value.pop('fallback',None);value.pop('alinhamento',None)\nvalue['acelerar']=1;value['limiteAceleracao']=1;value['velocidade']=1\nif value.get('modelo')!='chatterbox-ptbr-v03' or value.get('voiceDirector')!=VERSION:raise RuntimeError('Versao TTS/VD divergente')\nprint(json.dumps(value,ensure_ascii=False))"
SYNTH_GUARD="// Loaded before the native preloader. Only local HTTP fetch, no remote fallback.\nconst original=globalThis.fetch;\nif(typeof original!=='function')throw Error('C8C: fetch ausente');\n globalThis.fetch=function(input,opts){\n  const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);\n  if(u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.port!=='3910')throw Error('C8C: fetch externo bloqueado');\n  if(u.pathname.endsWith('/v1/audio/speech')){\n    const b=JSON.parse(opts?.body||'{}');\n    if(b.model!=='chatterbox-ptbr-v03')throw Error('C8C: modelo diferente bloqueado');\n  }\n  return original.call(this,input,{...opts,redirect:'error'});\n };\n"
CACHE_GUARD="'use strict';\n// No new synthesis. Block external fetch and local POST; allow only local health/model GET.\nconst old=globalThis.fetch;\nif(typeof old!=='function') throw Error('C8E fetch ausente');\nglobalThis.fetch=function(input,opts){\n const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);\n const method=String(opts?.method||input?.method||'GET').toUpperCase();\n if(u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.port!=='3910'||method!=='GET'||!['/health','/v1/models'].includes(u.pathname))throw Error('C8E: rede/sintese nova bloqueada');\n return old.call(this,input,{...opts,redirect:'error'});\n};\n"
BRIDGE='/* AutoShorts C8E — adaptador declarativo para motor editorial. */\n(function(){\n\'use strict\';\nconst T=window.THREE, kit=window.AutoShortsPulleyKit, recipe=__RECIPE__;\nconst V=(x,y,z)=>new T.Vector3(x,y,z), C={};\nconst shots={"visao_geral":{"p":[0.3,1.9,6.65],"q":[0.07,1.39,0],"end":[0.12,1.78,6.26],"actor":true,"gesture":"explicar","fov":42},"acompanhar_carga":{"p":[-0.62,1.55,5.55],"q":[-0.52,1.42,0],"end":[-0.36,1.66,5.12],"actor":false,"fov":42},"detalhe_tramos":{"p":[0.76,1.94,6.15],"q":[-0.35,1.46,0],"end":[0.53,1.78,5.66],"actor":false,"fov":42},"comparar_deslocamentos":{"p":[-0.72,1.69,6.65],"q":[0.04,1.35,0],"end":[-0.48,1.79,6.28],"actor":true,"gesture":"apontar","fov":42}};\nconst beats=__BEATS__;\nlet model,actor,labels=[],actual,parts,upperF,upperM,lowerM;\nfunction obj(parent,name){const r=parent.getObjectByName(name);if(!r)throw Error(\'C8E objeto ausente \'+name);return r;}\nfunction named(n,o){C[n]=o;K.nomear(n,o);}\nfunction lerp(a,b,p){return a+(b-a)*p;}\nfunction ease(p){p=Math.max(0,Math.min(1,p));return p*p*(3-2*p);}\nfunction montar(tl){\n if(!kit||!K.MPCozyEngenheiroMecanicoV1||!K.etiqueta)throw Error(\'C8E contrato editorial indisponivel\');\n if(tl.frases.length!==beats.length)throw Error(\'C8E frases divergentes\');\n actual=JSON.parse(JSON.stringify(recipe));\n for(let i=0;i<beats.length;i++){\n   const f=tl.frases[i],b=beats[i];if(f.plano!==b.plano||f.texto!==b.texto)throw Error(\'C8E roteiro/timeline mudou\');\n   const start=i===0?0:f.inicio,end=i+1<beats.length?tl.frases[i+1].inicio:tl.total;\n   if(Math.abs(start-recipe.etapas[i].inicio)>.04||Math.abs(end-recipe.etapas[i].fim)>.04)throw Error(\'C8E tempo divergiu da voz aprovada\');\n   Object.assign(actual.etapas[i],{inicio:start,fim:end});\n }\n kit.validarReceita(actual);\n // Oficina local: chão e parede reais, sem a grade de laboratório.\n const floor=new T.Mesh(new T.BoxGeometry(8,.12,6),new T.MeshStandardMaterial({color:0x83979b,roughness:.85}));floor.position.set(0,-.065,0);floor.receiveShadow=true;K.scene.add(floor);\n const wall=new T.Mesh(new T.BoxGeometry(8,4,.12),new T.MeshStandardMaterial({color:0xd6dcd5,roughness:.86}));wall.position.set(0,2,-2.8);K.scene.add(wall);\n model=kit.construir({THREE:T,scene:K.scene});model.grupo.position.set(-.47,1.12,0);model.grupo.scale.setScalar(.76);\n model.grupo.children.filter(o=>o.type===\'GridHelper\'||o.isGridHelper).forEach(o=>{o.visible=false;});\n const fixed=obj(model.grupo,\'polia_fixa\'),mobile=obj(model.grupo,\'polia_movel\');\n upperF=obj(fixed,\'polia_superior_fixa\');upperM=obj(mobile,\'polia_superior\');lowerM=obj(mobile,\'polia_inferior_movel\');\n parts={fixed, mobile, upperF, upperM, lowerM};\n named(\'roldana_fixa_a\',upperF);named(\'roldana_fixa_b\',upperM);named(\'roldana_movel\',lowerM);\n named(\'carga_a\',obj(fixed,\'carga_fixa\'));named(\'carga_b\',obj(mobile,\'carga_movel\'));\n named(\'corda_a\',obj(fixed,\'corda_fixa\'));named(\'corda_b\',obj(mobile,\'corda_movel\'));\n named(\'ponta_a\',obj(fixed,\'ponta_puxada\'));named(\'ponta_b\',obj(mobile,\'ponta_puxada\'));\n actor=K.MPCozyEngenheiroMecanicoV1.criar({figurino:\'oficina\',protetorAuricular:true,cintoFerramentas:true,posicao:[.91,0,.20],rotacaoY:0,escala:.95});\n K.scene.add(actor.g);named(\'apresentador\',actor.g);\n window.CENA.atoresNarrativos={apresentador:actor.g};\n window.CENA.cameraEditing={version:1,plans:{},cuts:[]};window.CENA.espaco={version:1,pairs:[],supports:[]};\n labels=beats.map(b=>K.etiqueta(b.rotulo,\'azul\'));\n}\nfunction cena(t){\n if(!actual)throw Error(\'C8E montar antes de cena\');\n const s=kit.planejar(actual,t), i=s.indice,b=beats[i],shot=shots[b.camera],e=actual.etapas[i];\n if(!shot)throw Error(\'C8E camera fora do contrato\');\n const m=model.atualizar(s),p=ease((s.tempo-e.inicio)/(e.fim-e.inicio));\n // Sem deslizamento idealizado: sentido e angulo derivados do deslocamento absoluto.\n upperF.rotation.z=s.tipo===\'fixa\'?-s.deslocamentoPonta/.25:0;\n upperM.rotation.z=s.tipo===\'movel\'?-s.deslocamentoPonta/.25:0;\n lowerM.rotation.z=s.tipo===\'movel\'?s.subida/.25:0;\n K.camera.position.set(...shot.p.map((x,j)=>lerp(x,shot.end[j],p)));K.camera.lookAt(V(...shot.q));K.camera.fov=shot.fov;K.camera.updateProjectionMatrix();\n actor.restaurarPose();actor.g.visible=shot.actor;actor.g.rotation.y=-.18;\n if(shot.actor)actor.atuar(shot.gesture,Math.min(1.35,Math.max(.15,t-e.inicio)),{duracao:3.0,intensidade:.85});\n labels[i].em({tela:[540,255]},t);\n window.C8E_DEBUG={t,etapa:s.etapa,tipo:s.tipo,subida:s.subida,ponta:s.deslocamentoPonta,corda:m.cordaComprimento,rodas:[upperF.rotation.z,upperM.rotation.z,lowerM.rotation.z]};\n}\nfunction capa(){cena(0);}\nwindow.CENA={montar,cena,capa,objetosNarrativos:C};\n})();\n'
ALIASES=[['roldana_fixa_a', 'carga_a', 'corda_a'], ['roldana_fixa_a', 'carga_a', 'ponta_a'], ['roldana_fixa_b', 'roldana_movel', 'corda_b', 'carga_b'], ['roldana_movel', 'carga_b', 'ponta_b']]
LABELS=['MUDA A DIREÇÃO', 'DESLOCAMENTO 1:1', 'DOIS TRECHOS SUSTENTAM', 'METADE DA FORÇA IDEAL']
RENDER_SHA='fa4fd6dbf525b80d4765ad6289cc4f6c55a48cfbaaecf26ababfdb428437d404'
PRELOAD_SHA='22757908255ab4b7e39a372b8204010c4d651d9bce5cbc3696394496affe7025'

def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()

def load(p):return json.loads(p.read_text(encoding='utf-8'))

def save(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

def require(p,h):
    if not p.is_file() or p.is_symlink() or sha(p)!=h:raise RuntimeError('Fonte ausente ou divergente: '+str(p))

def archive(out,assets):
    for p in (out,assets):
        if p.is_symlink():raise RuntimeError('Pasta simbolica: '+str(p))
        p.mkdir(parents=True,exist_ok=True)
    if out.resolve()==assets.resolve():raise RuntimeError('Pastas iguais')
    rows=[]
    for p in sorted(out.iterdir()):
        d=assets/p.name;i=1
        while d.exists() or d.is_symlink():d=assets/f'{p.stem}__{i:04d}{p.suffix}';i+=1
        shutil.move(str(p),str(d));rows.append({'origem':str(p),'destino':str(d)})
    return rows

def run(cmd,log,cwd,env=None,timeout=360,allowed=(0,)):
    print('ETAPA:',log.name,flush=True)
    with log.open('w',encoding='utf-8') as f:
        f.write('COMANDO: '+json.dumps(list(map(str,cmd)),ensure_ascii=False)+'\n');f.flush()
        p=subprocess.run(list(map(str,cmd)),cwd=cwd,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=timeout)
        f.write('\nEXIT='+str(p.returncode)+'\n')
    if p.returncode not in allowed:raise RuntimeError(log.name+': codigo '+str(p.returncode))
    return p.returncode

def qa_result(text):
    statuses=re.findall(r'^RESULTADO:\s*(APROVADO|CORRIGIR)\b',text,re.M)
    if len(statuses)!=1:raise RuntimeError('Resultado nativo ausente/ambiguo')
    blocks=len(re.findall(r'^\s*\[corrigir\]',text,re.M));warn=len(re.findall(r'^\s*\[conferir\]',text,re.M))
    if (statuses[0]=='APROVADO')!=(blocks==0):raise RuntimeError('Resultado QA inconsistente')
    return {'resultado':statuses[0],'bloqueios':blocks,'avisos':warn}

def check_qa(txt):
    q=qa_result(txt)
    if len(re.findall(r'^\d+\.\s+\S+\s+\(',txt,re.M))!=4:raise RuntimeError('QA sem quatro cenas')
    return q

def check_cache(log):
    m=re.findall(r'chatterbox:\s*(\d+) frases novas,\s*(\d+) do cache',log.read_text(encoding='utf-8',errors='replace'),re.I)
    if not m or any(pair!=('0','4') for pair in m):raise RuntimeError('Cache 0 novas/4 existentes nao comprovado')

def health():
    try:
        opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with opener.open('http://127.0.0.1:3910/health',timeout=4) as r:
            v=json.loads(r.read(8192));return v if r.status==200 and isinstance(v,dict) else None
    except Exception:return None

def start_service(report):
    h=health()
    if h is None:
        ctl=HOME/'tts-lab/ttsctl.py'
        if not ctl.is_file():raise RuntimeError('ttsctl.py ausente')
        run([sys.executable,ctl,'start','--engine','chatterbox','--timeout','300','--threads','4','--backend','ptbr-v03'],report/'TTS_START.log',MACHINE,timeout=500)
        end=time.monotonic()+360
        while time.monotonic()<end:
            h=health()
            if h is not None:break
            time.sleep(3)
    if h is None:raise RuntimeError('Chatterbox nao respondeu /health; conferir ~/tts-lab/run/chatterbox.log')
    # Do not restart a working service or replace its backend.
    for key in ('backend','engine'):
        if key in h and isinstance(h[key],str):
            expected='ptbr-v03' if key=='backend' else 'chatterbox'
            if h[key]!=expected:raise RuntimeError('Servico ativo com '+key+' diferente; nao reiniciado')
    save(report/'HEALTH_LOCAL.json',{k:h[k] for k in ('status','backend','engine','ready','ok') if k in h})

def duration(p):
    r=subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name:format=duration','-of','json',str(p)],capture_output=True,text=True,timeout=35,check=True)
    v=json.loads(r.stdout)
    if not v['streams'] or any(x['codec_type']!='audio' for x in v['streams']):raise ValueError('Faixa nao e audio puro: '+p.name)
    d=float(v['format']['duration'])
    if not math.isfinite(d) or d<=0:raise ValueError('Duracao invalida')
    return d

def map_time(beats,tl,report_rows,wav_d):
    rows=[f for f in tl['frases'] if f.get('texto')]
    if len(rows)!=4 or len(report_rows)!=4 or any(str(r.get('engine','')).lower()!='chatterbox' for r in report_rows):raise ValueError('Esperadas quatro falas Chatterbox sem fallback')
    total=float(tl['total']); prior=0.;starts=[]
    if not math.isfinite(total) or not 8<=total<=90 or abs(total-wav_d)>.25:raise ValueError('Duracao da timeline difere da narracao ou fora do intervalo')
    for b,r in zip(beats,rows):
        if (r['plano'],r['texto'].strip())!=(b['plano'],b['texto'].strip()):raise ValueError('Texto/plano da timeline diverge')
        a,z=float(r['inicio']),float(r['fim'])
        if not all(map(math.isfinite,(a,z))) or a<prior-1e-5 or z<=a or z>total+.01:raise ValueError('Timestamps invalidos')
        starts.append(a);prior=z
    frames=math.ceil(max(total,wav_d)*30-1e-8)
    cuts=[0]+[math.ceil(v*30-1e-8) for v in starts[1:]]+[frames]
    if any(b<=a for a,b in zip(cuts,cuts[1:])):raise ValueError('Fases sem quadros')
    phases=[]
    for i,(b,r) in enumerate(zip(beats,rows)):
        phases.append({'id':b['id'],'tipo':b['tipo'],'plano':b['plano'],'texto':b['texto'],'fala_inicio':r['inicio'],'fala_fim':r['fim'],
          'inicio_frame':cuts[i],'fim_frame_exclusivo':cuts[i+1],'inicio_s':cuts[i]/30,'fim_s':cuts[i+1]/30,
          'visual_origem_s':[6*i,6*(i+1)]})
    return {'schema':'autoshorts.c8c.audio-timing.v1','fps':30,'duracao_audio':wav_d,'duracao_timeline':total,'quadros_planejados':frames,'duracao_visual':frames/30,'fases':phases,'metodo':'mapeamento linear por fase em tempo absoluto; cortes arredondados para cima (atraso menor que um quadro); sem time-stretch de voz','status':'MAPEAMENTO_TECNICO_AGUARDA_REVISAO_AUDIOVISUAL'}

def audio_path(ep,name):
    if not isinstance(name,str) or not name:raise ValueError('WAV nao identificado')
    raw=Path(name);p=(ep/raw).resolve()
    if not p.is_relative_to(ep.resolve()) or not p.is_file():raise ValueError('WAV ausente ou fora do episodio')
    return p

def native_voice(py,report):
    proc=subprocess.run([str(py),'-c',VOICE_CODE,str(REPO),str(MACHINE)],cwd=REPO,env={**os.environ, "PYTHONPATH": str(REPO/"src")},capture_output=True,text=True,timeout=240)
    if proc.returncode:
        (report/'VOICE_ERROR.log').write_text(proc.stderr[-4000:],encoding='utf-8');raise RuntimeError('Configuracao de voz nao confirmada')
    v=json.loads(proc.stdout)
    if v.get('modelo')!=MODEL or v.get('motor')!='chatterbox' or v.get('fallback'):raise RuntimeError('Voz nao homologada')
    return v

def compile_scene(kit,recipe,story,script):
    beats=story['beats'];frases=script['frases']
    if len(beats)!=4 or len(frases)!=4 or len(recipe['etapas'])!=4 or recipe['fps']!=30:raise ValueError('Contrato de quatro fases a 30 FPS requerido')
    for i,(b,f,s) in enumerate(zip(beats,frases,recipe['etapas'])):
        if any(b[k]!=f[k] for k in ('plano','texto','camera')) or b['id']!=s['id'] or b['tipo']!=s['tipo'] or b['texto']!=s['descricao']:raise ValueError('Contrato editorial divergente')
        if b['camera']!=['visao_geral','acompanhar_carga','detalhe_tramos','comparar_deslocamentos'][i]:raise ValueError('Camera nao homologada')
    # Separate aliases for actual named meshes, preserving meaning of all requested objects.
    script=json.loads(json.dumps(script));beats=json.loads(json.dumps(beats))
    for i,(b,f) in enumerate(zip(beats,script['frases'])):
        f['mostra']=ALIASES[i];b['rotulo']=LABELS[i]
    source=kit+'\n'+BRIDGE.replace('__RECIPE__',json.dumps(recipe,ensure_ascii=False)).replace('__BEATS__',json.dumps(beats,ensure_ascii=False))
    return source,script,beats

def retime(recipe,timing,tl,duration):
    if recipe['fps']!=FPS or timing['fps']!=FPS or timing['schema']!='autoshorts.c8c.audio-timing.v1':raise ValueError('Contrato temporal invalido')
    phases=timing['fases']; rows=tl['frases']; stages=recipe['etapas']; count=timing['quadros_planejados']
    if len(phases)!=4 or len(rows)!=4 or len(stages)!=4:raise ValueError('Quatro etapas esperadas')
    if not 0<duration<90 or abs(duration-timing['duracao_audio'])>1e-5 or abs(duration-tl['total'])>.002 or count!=math.ceil(duration*FPS):raise ValueError('Duracao ou contagem divergente')
    if tl['processamento_voz']['fator_atempo']!=1 or tl['processamento_voz']['velocidade_motor']!=1 or tl['roteiro']['voz']['modelo']!='chatterbox-ptbr-v03':raise ValueError('Voz nao corresponde ao perfil aprovado')
    new=json.loads(json.dumps(recipe)); prev=0; ranges=[]
    for i,(s,p,r) in enumerate(zip(stages,phases,rows)):
        a,b=p['inicio_frame'],p['fim_frame_exclusivo']
        if type(a)!=int or type(b)!=int or a!=prev or b<=a or b>count:raise ValueError('Intervalo de quadros invalido')
        if p['id']!=s['id'] or p['tipo']!=s['tipo'] or p['texto']!=r['texto'] or p['plano']!=r['plano'] or r['motor_voz']!='chatterbox':raise ValueError('Cena/fala divergente')
        if p['visual_origem_s']!=[s['inicio'],s['fim']]:raise ValueError('Receita visual divergente')
        if abs(p['fala_inicio']-r['inicio'])>1e-5 or abs(p['fala_fim']-r['fim'])>1e-5:raise ValueError('Tempo da fala divergente')
        if i and not (0<=a/FPS-r['inicio']<1/FPS+1e-6):raise ValueError('Corte visual fora de um quadro do inicio da fala')
        if b/FPS+1e-7<r['fim']:raise ValueError('Fim visual antecede fim da fala')
        new['etapas'][i].update(inicio=a/FPS,fim=b/FPS,descricao=r['texto'])
        ranges.append({'id':s['id'],'tipo':s['tipo'],'inicio_frame':a,'fim_frame_exclusivo':b,'fala_inicio':r['inicio'],'fala_fim':r['fim'],'legenda':r['texto']})
        prev=b
    if prev!=count:raise ValueError('Ultimo quadro divergente')
    return new,ranges,count


def clean_text(x,lo,hi):
    if not isinstance(x,str) or x.strip()!=x or not lo<=len(x)<=hi or any(ord(ch)<32 for ch in x) or any(t in x for t in ('<','>','__RECIPE__','__BEATS__','\u2028','\u2029')):raise ValueError('Texto inválido')
    return x

def prepare(spec):
    if not isinstance(spec,dict) or set(spec)!=set(EXAMPLE) or spec['schema']!=EXAMPLE['schema'] or spec['adapter']!=EXAMPLE['adapter']:raise ValueError('Adaptador/schema não homologado; somente polias-fixa-movel-v1')
    title=clean_text(spec['titulo'],8,100);cover=clean_text(spec['capa'],4,70);fs=spec['falas']
    if not isinstance(fs,list) or len(fs)!=4:raise ValueError('Quatro falas são necessárias')
    for t in fs:clean_text(t,20,180)
    if len(set(fs))!=4:raise ValueError('Falas duplicadas')
    recipe,script,story=[json.loads(json.dumps(v)) for v in (BASE_RECIPE,BASE_SCRIPT,BASE_STORY)]
    script.update(titulo=title,capa=cover,estilo='redondo',cor='#f5c518',alvoPpm=145);recipe['titulo']=title
    for i,t in enumerate(fs):
        script['frases'][i].update(texto=t,intencaoVocal=['contraste','explicacao','explicacao','contraste'][i],mostra=ALIASES[i]);story['beats'][i].update(texto=t,mostra=ALIASES[i]);recipe['etapas'][i]['descricao']=t
    story['recipe_sha256']=hashlib.sha256((json.dumps(recipe,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest();story['status']='VALIDACAO_ESTRUTURAL_REVISAO_EDITORIAL_PENDENTE'
    script['observacao']='Receita C9A; revisão humana pendente.'
    return recipe,script,story

def kit_bytes():
    b=zlib.decompress(base64.b85decode(KIT_PACK['dados']))
    if hashlib.sha256(b).hexdigest()!=KIT_PACK['sha256']:raise RuntimeError('Kit embutido divergente')
    return b

def geometry(ep,recipe,log):
    p=ep/('receita_polias.json' if not (ep/'receita_polias.json').exists() else 'receita_polias_validacao_retimada.json');save(p,recipe)
    js="const k=require(process.argv[1]),r=require(process.argv[2]);const {total}=k.validarReceita(r);for(let i=0;i<Math.ceil(total*30);i++){let s=k.planejar(r,i/30);if(!Number.isFinite(s.subida)||Math.abs(s.deslocamentoPonta-s.subida*s.vantagemMecanicaIdeal)>1e-8)throw Error('cinematica');}console.log('GEOMETRIA OK',total);"
    run(['node','-e',js,ep/'pulley_kit.js',p],log,ep,timeout=60)

def voice_state(ep,beats):
    tl=load(ep/'timeline.json');rr=load(ep/'narracao-relatorio.json')['frases'];wav=ep/'narracao.wav';di=duration(wav);m=map_time(beats,tl,rr,di)
    paths=[audio_path(ep,r['wav']) for r in rr]; hashes={str(p.relative_to(ep)):sha(p) for p in [wav,*paths]}
    return tl,m,hashes

def verify_voice(ep,beats,before):
    old,mp,hashes=before;new,now,h=voice_state(ep,beats)
    if hashes!=h or abs(old['total']-new['total'])>.01 or any(a['texto']!=b['texto'] or abs(a['inicio']-b['inicio'])>.01 or abs(a['fim']-b['fim'])>.01 for a,b in zip(old['frases'],new['frases'])):raise RuntimeError('Voz ou timeline mudou depois da sintese')

def probe_video(p,w,h,total):
    d=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',str(p)],timeout=180));v=[x for x in d['streams'] if x['codec_type']=='video'];a=[x for x in d['streams'] if x['codec_type']=='audio']
    if len(v)!=1 or len(a)!=1:raise RuntimeError('Streams inesperados')
    v,a=v[0],a[0];n=int(v['nb_read_frames']);dur=float(d['format']['duration']);ad=float(a.get('duration',dur));fps=Fraction(v['avg_frame_rate'])
    if (v['width'],v['height'])!=(w,h) or fps!=30 or abs(n-round(total*30))>1 or abs(dur-total)>.15 or abs(ad-total)>.15 or a['codec_name']!='aac':raise RuntimeError('Midia fora do contrato')
    return dict(resolucao=[w,h],fps=30,quadros=n,duracao=dur,audio_s=ad,sha256=sha(p))

def make_scene(ep,recipe,story,script,timing,tl):
    rr,intervals,count=retime(recipe,timing,tl,timing['duracao_audio']);source,script,beats=compile_scene(kit_bytes().decode(),rr,story,script)
    save(ep/'roteiro.json',script);save(ep/'receita_polias_editorial.json',rr);save(ep/'direcao.json',beats);(ep/'cena.js').write_text(source,encoding='utf-8');return rr,intervals,count

def selftest(fixture=None,media=None):
    with tempfile.TemporaryDirectory() as td:
        p=Path(td);(p/'pulley_kit.js').write_bytes(kit_bytes());r,s,b=prepare(EXAMPLE);geometry(p,r,p/'geometry.log')
        for bad in [{**EXAMPLE,'adapter':'inexistente'},{**EXAMPLE,'falas':['x']},{**EXAMPLE,'falas':['<script> texto inválido']*4}]:
            try:prepare(bad)
            except ValueError:pass
            else:raise AssertionError('Receita inválida aceita')
        if fixture:
            with zipfile.ZipFile(fixture) as z:tl=json.loads(z.read(next(n for n in z.namelist() if n.endswith('/TIMELINE_REAL.json'))))
            old={**EXAMPLE,'falas':[f['texto'] for f in tl['frases']]};r,s,b=prepare(old);s['voz']=tl['roteiro']['voz'];di=tl['total']
            m=map_time(b['beats'],tl,[{'engine':'chatterbox'}]*4,di);rr,intervals,n=make_scene(p,r,b,s,m,tl);geometry(p,rr,p/'retime.log');assert n==551
        else:
            # Synthetic timeline exercises changed input, not the local model.
            tl={'total':19.4,'roteiro':{'voz':{'modelo':MODEL}},'processamento_voz':{'fator_atempo':1,'velocidade_motor':1},'frases':[dict(plano=x['plano'],texto=x['texto'],inicio=a,fim=z,motor_voz='chatterbox') for x,(a,z) in zip(b['beats'],[(.15,4.8),(4.9,9.2),(9.3,14),(14.1,19.3)])]}
            m=map_time(b['beats'],tl,[{'engine':'chatterbox'}]*4,19.4);rr,intervals,n=make_scene(p,r,b,s,m,tl);geometry(p,rr,p/'retime.log');assert n==582
        subprocess.run(['node','--check',p/'cena.js'],check=True)
        for i,g in enumerate((SYNTH_GUARD,CACHE_GUARD)):
            path=p/f'guard{i}.cjs';path.write_text(g);subprocess.run(['node','--check',path],check=True)
        out=p/'out';assets=p/'assets';out.mkdir();assets.mkdir();(out/'a.txt').write_text('new');(assets/'a.txt').write_text('old');(out/'.hidden').write_text('x');assert len(archive(out,assets))==2 and (assets/'a__0001.txt').read_text()=='new' and (assets/'a.txt').read_text()=='old'
        assert check_qa('1. a (1)\n2. b (2)\n3. c (3)\n4. d (4)\nRESULTADO: APROVADO\n')['bloqueios']==0
        assert check_qa('1. a (1)\n2. b (2)\n3. c (3)\n4. d (4)\n [corrigir] falha\nRESULTADO: CORRIGIR\n')['bloqueios']==1
        if media:assert probe_video(media,540,960,18.363668)['quadros']==550
    print('C9A AUTOTESTE: OK (contrato, geometria, sintaxe, tempos, QA e arquivo; sem motor/TTS real)')

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--produzir',action='store_true',help='Autoriza sintese local e render apos QA');ap.add_argument('--receita',type=Path);ap.add_argument('--autoteste',action='store_true');ap.add_argument('--fixture',type=Path);ap.add_argument('--midia-teste',type=Path);args=ap.parse_args()
    if args.autoteste:selftest(args.fixture,args.midia_teste);return 0
    if not args.produzir:ap.error('Use --produzir para autorizar voz local e render. --autoteste nao produz.')
    # Read input before archive, including if the input is inside the outgoing folder.
    spec=load(args.receita) if args.receita else EXAMPLE;recipe,script,story=prepare(spec)
    DESK.mkdir(parents=True,exist_ok=True)
    lock=(DESK/'.autoshorts-c9a.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    moved=archive(OUT,ASSETS);stamp=datetime.now().strftime('%Y%m%d_%H%M%S_%f');report=OUT/f'entrega_c9a_produtor_{stamp}';report.mkdir();save(report/'ARQUIVAMENTO.json',moved);save(report/'RECEITA_ENTRADA.json',spec)
    ep=None;protected={};result={'status':'FALHA_CONTROLADA','etapa':'C9A','adapter':spec['adapter'],'publicacao':False,'codex':False,'qa_humana':'PENDENTE','etapas':[]}
    def step(name):result['etapas'].append(name);save(report/'RESULTADO.json',result)
    try:
        for p,h in [(MOTOR,RENDER_SHA),(PRE,PRELOAD_SHA)]:require(p,h);protected[p]=h
        if VIDEOS.is_symlink() or not VIDEOS.is_dir():raise RuntimeError('Diretorio de videos ausente/inseguro')
        py=REPO/'.venv/bin/python'
        if not py.is_file() or any(not shutil.which(t) for t in ('node','ffmpeg','ffprobe')):raise RuntimeError('Dependencias ausentes')
        ps=subprocess.check_output(['ps','-eo','comm=,args='],text=True,timeout=10)
        if any(l.strip().startswith('node ') and 'motor/render.js' in l for l in ps.splitlines()):raise RuntimeError('Outro render ativo')
        ep=VIDEOS/f'c9a_polias_{stamp}';ep.mkdir();result['episodio']=str(ep);(ep/'pulley_kit.js').write_bytes(kit_bytes());save(ep/'storyboard.json',story);save(ep/'receita_entrada.json',spec);geometry(ep,recipe,report/'GEOMETRIA.log');step('GEOMETRIA')
        voice=native_voice(py,report);script['voz']=voice;save(ep/'roteiro.json',script);save(report/'ROTEIRO.json',script)
        g=ep/'c9a_sintese_local.cjs';g.write_text(SYNTH_GUARD);cg=ep/'c9a_cache_local.cjs';cg.write_text(CACHE_GUARD)
        for p in [g,cg]:subprocess.run(['node','--check',p],check=True,timeout=30)
        start_service(report);env=os.environ.copy();env['AUTOSHORTS_PYTHON']=str(py);env['PYTHONPATH']=str(REPO/'src')+os.pathsep+env.get('PYTHONPATH','')
        run(['node','--require',g,'--require',PRE,MOTOR,ep,'--so-narracao','--sem-painel'],report/'NARRACAO.log',MACHINE,env,9000)
        before=voice_state(ep,story['beats']);tl,timing,hashes=before;save(report/'MAPA_TEMPORAL.json',timing);save(report/'HASHES_AUDIO.json',hashes);shutil.copy2(ep/'narracao.wav',report/'NARRACAO.wav');step('NARRACAO')
        rr,intervals,count=make_scene(ep,recipe,story,script,timing,tl);save(report/'RECEITA_RETIMADA.json',rr);geometry(ep,rr,report/'GEOMETRIA_RETIMADA.log');run(['node','--check',ep/'cena.js'],report/'SINTAXE.log',MACHINE,timeout=30);shutil.copy2(ep/'cena.js',report/'CENA_GERADA.js');step('COMPILACAO')
        base=['node','--require',PRE,'--require',cg,MOTOR,ep];qa_log=report/'QA.log';rc=run(base+['--revisar','--sem-painel','--guardar-audio'],qa_log,MACHINE,env,1800,allowed=(0,5))
        check_cache(qa_log);verify_voice(ep,story['beats'],before);q=check_qa((ep/'testes/revisao.txt').read_text());result['qa']=q;step('QA')
        if rc!=0 or q['bloqueios'] or q['resultado']!='APROVADO':result['status']='C9A_BLOQUEADO_QA';raise RuntimeError('QA nao aprovou, render bloqueado')
        render_log=report/'RENDER.log';run(base+['--sem-painel','--guardar-audio'],render_log,MACHINE,env,7200);check_cache(render_log);verify_voice(ep,story['beats'],before);q2=check_qa((ep/'testes/revisao.txt').read_text());result['qa_final']=q2
        if q2['bloqueios']:raise RuntimeError('QA final reprovada')
        raw=ep/'video.mp4';total=timing['duracao_timeline'];result['original']=probe_video(raw,1080,1920,total);target=report/'PREVIA_C9A.mp4'
        run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-n','-i',raw,'-map','0:v:0','-map','0:a:0','-vf','scale=540:960:flags=lanczos','-fps_mode','passthrough','-c:v','libx264','-preset','veryfast','-crf','24','-c:a','copy','-movflags','+faststart',target],report/'PREVIA.log',MACHINE,timeout=600)
        result['previa']=probe_video(target,540,960,total)
        if result['previa']['quadros']!=result['original']['quadros']:raise RuntimeError('Previa perdeu quadros')
        (report/'capturas').mkdir()
        for i in range(8):
            t=total*(i+.5)/8;dest=report/'capturas'/f'{i+1:02d}.jpg';run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-n','-ss',str(t),'-i',target,'-frames:v','1','-q:v','3',dest],report/f'CAPTURA_{i+1:02d}.log',MACHINE,timeout=60)
            if not dest.is_file() or dest.stat().st_size<1000:raise RuntimeError('Captura ausente')
        step('RENDER');result['status']='C9A_VIDEO_GERADO_REVISAO_HUMANA_PENDENTE'
    except Exception as exc:
        result['erro']=str(exc);(report/'ERRO.log').write_text(traceback.format_exc());print('FALHA:',exc,flush=True)
    finally:
        if ep:
            for src,dst in [('revisao.txt','REVISAO_MOTOR.txt'),('folha.jpg','FOLHA_CENAS.jpg')]:
                p=ep/'testes'/src
                if p.is_file() and not p.is_symlink():shutil.copy2(p,report/dst)
        result['motor_e_preload_preservados']=len(protected)==2 and all(p.is_file() and sha(p)==h for p,h in protected.items())
        if not result['motor_e_preload_preservados']:result['status']='FALHA_FONTES_NAO_VERIFICADAS'
        save(report/'RESULTADO.json',result);zp=report.with_suffix('.zip')
        with zipfile.ZipFile(zp,'x',zipfile.ZIP_DEFLATED) as z:
            for p in sorted(report.rglob('*')):
                if p.is_file() and not p.is_symlink():z.write(p,p.relative_to(OUT))
        print('STATUS:',result['status'],'\nZIP:',zp,flush=True);lock.close()
    return 0 if result['status']=='C9A_VIDEO_GERADO_REVISAO_HUMANA_PENDENTE' else 2

def compile_library_plan(plan, *, adapter, channel_name, detailed_sources=(), branding=None):
    """Compile validated direction with the shared native cinematic executor.

    Model output is JSON, never executable source. Extra runtime sources must be
    pinned trusted library code, verified by the caller before reaching this API.
    """
    from autoshorts.library_production import validate, ASSET
    validate(plan)
    if adapter not in {'transmission-differential-v1'}:
        raise ValueError('Unverified library adapter')
    runtime=ASSET.read_text()
    if runtime.count('__LIBRARY_PLAN__')!=1:
        raise ValueError('Cinematic runtime marker changed')
    value=dict(plan,adapter=adapter,channelName=channel_name,
               detailed=bool(detailed_sources))
    if branding:
        value.update(logo=branding['logo'],handle=branding['handle'])
    timing=ASSET.with_name('library-timing.js').read_text()
    return '\n'.join(detailed_sources)+'\n'+timing+'\n'+runtime.replace('__LIBRARY_PLAN__',
        json.dumps(value,ensure_ascii=True,allow_nan=False,separators=(',',':')))

def compile_native_library_plan(plan, descriptor, branding, *, presentation=False, cast=None, didactic=False, demonstration=None, visual_focus=False, cover_portrait=False, presenter_hook=False, background=None, part_motion=False, editorial_format=None, opening_proof=None, assembly_framing=0, writing_version=0):
    from autoshorts import library_part_motion
    from autoshorts.library_operations import validate_native
    from autoshorts.library_production import ASSET
    from autoshorts.library_runtime_policy import episode_length
    validate_native(plan,descriptor,demonstration=demonstration,editorial_format=editorial_format,writing_version=writing_version)
    if descriptor.get('status')!='READY':raise ValueError('Native factory not admitted')
    value=dict(plan,adapter='native-library-v1',native=descriptor,
               channelName=branding['name'],handle=branding['handle'],logo=branding['logo'])
    if assembly_framing == 2:
        value["assemblyFraming"] = 2
    if presentation >= 2:
        value["spokenCuesV1"] = True
    if presentation == 3:
        value["editorialOverlaysV1"] = True
    if background and (cast or background["owner"] == "model"):
        value.pop("expandedScene", None)
    if presenter_hook:
        value["presenterHookV1"] = True
        if presenter_hook in (3, 4, 5) and opening_proof:
            value["openingProof"] = opening_proof
        if presenter_hook in (4, 5):
            from autoshorts.library_cover import questions
            value["openingQuestion"] = questions(plan, demonstration)["cover"]
        if value.get("expandedEffects"):
            opening_id = plan["shots"][0]["id"]
            value["expandedEffects"] = [
                event for event in value["expandedEffects"]
                if not (event["kind"] == "focus" and event["shot_id"] == opening_id)
            ]
    if visual_focus:
        from autoshorts import library_visual_focus as focus
        measurements = focus.measurement_shots(plan["shots"], demonstration)
        value["visualFocusV1"] = True
        if measurements and value.get("expandedEffects"):
            value["expandedEffects"] = [
                event for event in value["expandedEffects"] if event["shot_id"] not in measurements
            ]
    if didactic:value['didacticV2']=True
    motion = library_part_motion.profile(descriptor, demonstration) if part_motion else None
    if motion:
        value["partMotionV1"] = True
    if descriptor.get('expanded_model_id'):
        from autoshorts.library_models_v1 import compile_scene
        baseline = compile_scene(value, ASSET, demonstration=demonstration)
    elif plan.get('expandedEffects'):
        from autoshorts.library_effects_v2 import compile_expanded
        baseline = compile_expanded(value, ASSET)
    else:
        baseline = ASSET.read_text().replace('__LIBRARY_PLAN__',json.dumps(value,ensure_ascii=True,allow_nan=False,separators=(',',':')))
    if writing_version in (4, 5) or editorial_format or (demonstration and demonstration.get("compact")):
        # Adjust only the generated scene. The admitted executor keeps its original bytes.
        anchor = "tl.total<60"
        if baseline.count(anchor) != 1:
            raise ValueError("Cinematic timeline guard changed")
        # The existing preview policy reports editorial duration after timing
        # the narration. An off-target take still needs to mount for review.
        lower_bound = "tl.total<=0" if writing_version in (4, 5) else (
            f"tl.total<{episode_length(demonstration, editorial_format).duration[0]}"
        )
        baseline = baseline.replace(anchor, lower_bound, 1)
    if background is not None:
        from autoshorts import library_background_v2
        baseline = library_background_v2.instrument_subject(baseline)
        if background["place"] == "worksite":
            baseline = library_background_v2.instrument_wide_shot(baseline)
    if visual_focus:
        baseline = focus.instrument(baseline, proof_camera=writing_version == 5)
    if presenter_hook:
        from autoshorts.library_presenter_hook import instrument
        baseline = instrument(baseline, version=int(presenter_hook),
                              staged_preview=bool((opening_proof or {}).get("action")))
    if didactic:
        baseline+='\n;\n'+ASSET.with_name('library-floor-ownership.js').read_text()
        from autoshorts.library_didactic_v2 import attach_mechanism
        baseline=attach_mechanism(value,baseline)
    if cast:
        from autoshorts.library_cast_v1 import attach as attach_cast
        baseline = attach_cast(cast, baseline, mount_scene=not (background and background["owner"] == "model"))
    if didactic:
        from autoshorts.library_didactic_v2 import attach_world
        baseline=attach_world(value,cast,baseline,background=background)
    if motion:
        baseline = library_part_motion.attach(baseline, value["shots"], motion)
    if presentation:
        from autoshorts.library_presentation import attach
        baseline = attach(
            value, baseline, suppress_arrow_shots=measurements if visual_focus else (),
            cover_portrait=cover_portrait, presentation_version=int(presentation),
            assembly_clock=writing_version == 5 and bool((demonstration or {}).get("steps")),
            assembly_steps=[step["id"] for step in (demonstration or {}).get("steps", ())],
        )
    if visual_focus:
        baseline = focus.attach(baseline, value["shots"], measurements)
    if cover_portrait == 4:
        from autoshorts.library_cover import attach_question_cover
        baseline = attach_question_cover(baseline, value, demonstration, branding)
    return baseline

if __name__=='__main__':sys.exit(main())
