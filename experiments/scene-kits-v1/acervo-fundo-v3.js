/* Fundos do acervo 3D como kits de cenário, com hora do dia. Igual ao acervo-fundo-v2.js (que fica como está,
   porque episódios já montados apontam para ele), mais a luz do fim de tarde:
   - luz: o sol baixo e quente e a luz ambiente rosada. A Máquina põe o céu de dia no começo de cada quadro e o kit
     roda depois da cena, então o ajuste vale para o quadro inteiro e nunca se acumula. Se a cena apagou o sol (as
     máquinas nativas acendem as próprias luzes), ele continua apagado e só a cor da luz ambiente muda.
   - brilho: multiplica as luzes quentes que o fundo já tem (lâmpadas, janelas acesas).
   - tingir: troca a cor de grupos do fundo pelo nome (nuvens rosadas).
   - acender: faz brilhar as peças de uma cor dentro de um grupo (janelas com a luz de dentro acesa).
   - lampadas: lâmpadas pequenas com um halo, em coordenadas do fundo: [x, y, z, tamanho]. */
;(function () {
  'use strict';
  const T = window.THREE;

  // Horas do dia prontas. Um kit pode trocar o céu ou a luz passando ceu/luz.
  const HORAS = {
    dia: {},
    'fim-de-tarde': {
      ceu: { top: '#7d88b9', horizon: '#f2b07e', cloudColor: '#ffc8a4', clouds: .5, fogNear: 60, fogFar: 180 },
      // Sol quente e luz ambiente fria (lilás): o que está ao sol fica dourado e as sombras ficam azuladas,
      // em vez de tudo puxar para o laranja.
      luz: { sol: 0xffe0bf, solFator: 1, solPos: [-17, 8.5, 9], hemiCeu: 0xc6cff2, hemiChao: 0x7d8a6c, hemiFator: .95 },
      brilho: 1.7,
    },
  };

  function halo() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,226,170,1)');
    r.addColorStop(.25, 'rgba(255,190,110,.55)');
    r.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }

  function quente(color) {
    return color.r + color.g + color.b > .05 && color.r >= color.b;
  }

  function horaDoDia(host, fundo, raiz, opts) {
    const extra = new T.Group();
    extra.name = 'fim-de-tarde';
    extra.position.copy(raiz.position);
    extra.rotation.copy(raiz.rotation);
    extra.scale.copy(raiz.scale);
    const proprios = { materiais: [], geometrias: [], texturas: [] };

    if (opts.brilho) {
      const vistos = new Set();
      raiz.traverse(no => {
        for (const m of [].concat(no.material || [])) {
          if (vistos.has(m) || !m.emissive || !quente(m.emissive)) continue;
          vistos.add(m);
          m.emissiveIntensity = Math.min(2.4, m.emissiveIntensity * opts.brilho);
        }
      });
    }
    const trocar = (no, mudar) => {
      const copia = no.material.clone();
      mudar(copia);
      proprios.materiais.push(copia);
      no.material = copia;
    };
    const grupos = nome => {
      const achados = [];
      raiz.traverse(no => { if (no.name === nome) achados.push(no); });
      if (!achados.length) throw Error('Grupo do fundo não encontrado: ' + nome);
      return achados;
    };
    for (const { nome, cor } of opts.tingir || []) {
      const cache = new Map();
      for (const g of grupos(nome)) g.traverse(no => {
        if (!no.isMesh) return;
        if (!cache.has(no.material)) {
          const antes = no.material;
          trocar(no, m => m.color.setHex(cor));
          cache.set(antes, no.material);
        } else no.material = cache.get(no.material);
      });
    }
    for (const { nome, cor, emissive, intensidade } of opts.acender || []) {
      let acesas = 0;
      for (const g of grupos(nome)) g.traverse(no => {
        if (!no.isMesh || no.material.color.getHex() !== cor) return;
        trocar(no, m => { m.emissive.setHex(emissive); m.emissiveIntensity = intensidade; });
        acesas++;
      });
      if (!acesas) throw Error('Nada para acender em ' + nome);
    }
    if ((opts.lampadas || []).length) {
      const textura = halo();
      proprios.texturas.push(textura);
      const corpo = new T.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffc27a, emissiveIntensity: 2.2, roughness: .5 });
      const luz = new T.SpriteMaterial({ map: textura, color: 0xffc98e, transparent: true, depthWrite: false,
        blending: T.AdditiveBlending, opacity: .85 });
      const bulbo = new T.SphereGeometry(1, 12, 8);
      proprios.materiais.push(corpo, luz);
      proprios.geometrias.push(bulbo);
      for (const [x, y, z, tamanho = .12] of opts.lampadas) {
        const b = new T.Mesh(bulbo, corpo);
        b.name = 'lampada-fim-de-tarde';
        b.scale.setScalar(tamanho);
        b.position.set(x, y, z);
        const h = new T.Sprite(luz);
        h.name = 'halo-fim-de-tarde';
        h.scale.setScalar(tamanho * 9);
        h.position.set(x, y, z);
        extra.add(b, h);
      }
    }
    host.use(host.layer('fim-de-tarde'), {
      g: extra,
      descartar() {
        proprios.materiais.forEach(m => m.dispose());
        proprios.geometrias.forEach(g => g.dispose());
        proprios.texturas.forEach(t => t.dispose());
      },
    });

    const L = opts.luz;
    if (!L) return;
    const escalar = (fonte, fator) => {
      // Uma segunda chamada no mesmo quadro encontra o valor já ajustado e não multiplica de novo.
      if (fonte.intensity !== fonte.__fimDeTardeOut) fonte.__fimDeTardeBase = fonte.intensity;
      fonte.intensity = fonte.__fimDeTardeBase * fator;
      fonte.__fimDeTardeOut = fonte.intensity;
    };
    host.updates.push(() => {
      if (K.sol) {
        K.sol.color.setHex(L.sol);
        escalar(K.sol, L.solFator);
        K.solPos = L.solPos.slice();
        K.focoSombra(K.sombraEm[0], K.sombraEm[1]);
      }
      if (K.hemi) {
        K.hemi.color.setHex(L.hemiCeu);
        K.hemi.groundColor.setHex(L.hemiChao);
        escalar(K.hemi, L.hemiFator);
      }
    });
  }

  window.AutoShortsAcervoFundoV3 = function (host, opts) {
    const api = window[opts.namespace];
    if (typeof api?.criar !== 'function') throw Error('Fundo do acervo indisponível: ' + opts.namespace);
    const hora = HORAS[opts.hora || 'dia'];
    if (!hora) throw Error('Hora do dia desconhecida: ' + opts.hora);
    opts = { ...hora, ...opts };
    if (opts.ceu) host.sky(opts.ceu);
    const raio = opts.raio || 3, maximo = opts.escalaMax || 1.3;
    const box = new T.Box3().setFromObject(CENA.scenerySubject);
    const reach = box.isEmpty() ? 0 : Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z));
    const escala = Math.min(maximo, Math.max(1, reach / raio));
    const fundo = api.criar({ THREE: T, escala, posicao: [0, host.floorY, 0] });
    host.use(host.layer('acervo'), fundo, opts.namespace);
    host.updates.push(t => fundo.atualizar(t));
    horaDoDia(host, fundo, fundo.g || fundo.root || fundo.grupo, opts);
    const ancoras = Object.entries(fundo.ancoras || {}).map(([nome, [x, y, z]]) => [nome, [x * escala, host.floorY + y * escala, z * escala]]);
    host.anchors = { ...host.anchors, ...Object.fromEntries(ancoras) };
    window.AUTOSHORTS_ACERVO_FUNDO = { namespace: opts.namespace, escala: +escala.toFixed(3), alcance: +reach.toFixed(2), raio,
      hora: opts.hora || 'dia' };
  };
})();
