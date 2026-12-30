import * as THREE from 'three';
import { ARVORES, PEDRAS, MOITAS } from '../regras/mundo.js';
import { DE_TOQUE } from '../toque.js';
import { sorteio } from '../regras/ruido.js';
import { LAGO, distCaminho, altura, NIVEL_LAGO } from '../regras/terreno.js';
import { U, remendar, linear, pintura, RAMPA_FOLHA, tela, FURO, Obra } from './materiais.js';

// ---------- grama, mato alto e flores: um tapete que acompanha a câmera ----------
function lamina(folhas, r, fina = 1) { // tufo: cada folha é uma fita curva que afina
  const P = [], T = [], I = [];
  for (let f = 0; f < folhas; f++) {
    const a = f / folhas * 6.28 + r() * .8, bx = Math.cos(a) * .16 * r(), bz = Math.sin(a) * .16 * r(), dx = Math.cos(a), dz = Math.sin(a), l = (.024 + r() * .012) * fina, h = .62 + r() * .4, c = .22 + r() * .3, s = P.length / 3;
    for (const [t, w] of [[0, .8], [.45, 1], [1, 0]]) {
      const q = c * t * t, x = bx + dx * q, z = bz + dz * q, y = h * t * (1 - .12 * t);
      if (w) { P.push(x - dz * l * w, y, z + dx * l * w, x + dz * l * w, y, z - dx * l * w); T.push(t, t); } else { P.push(x, y, z); T.push(t); }
    }
    I.push(s, s + 1, s + 2, s + 1, s + 3, s + 2, s + 2, s + 3, s + 4);
  }
  return { P, T, I };
}
function tapete({ n, lado, meio = 0, geo, vert, frag, chave, sombra = true, pos = '' }) {
  const g = new THREE.InstancedBufferGeometry(), r = sorteio(n + 3), b = new Float32Array(n * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute(geo.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(geo.P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(geo.T, 1)); g.setIndex(geo.I);
  const q = Math.ceil(Math.sqrt(n)), ordem = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
  for (let i = 0; i < n; i++) { const k = ordem[i]; b.set([(k % q + r()) / q * lado, ((k / q | 0) + r()) / q * lado, r(), r()], i * 4); }
  g.setAttribute('aBase', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
  const mat = remendar(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
    chave, cabVert: 'attribute vec4 aBase; attribute float aT; varying float vT; varying vec4 vAl; varying vec2 vRaiz; varying vec3 vCorG; varying float vBrisa;\n', cabFrag: 'varying float vT; varying vec4 vAl; varying vec2 vRaiz; varying vec3 vCorG; varying float vBrisa;\n', // vCorG e vBrisa: iguais na folha toda, então a conta é feita nos pontos da folha e não em cada ponto da tela
    vert: {
      begin_vertex: `=vec3 transformed; { const float L=${lado.toFixed(1)};
        vec2 cc=${meio ? `uAlvo.xz+normalize(uCentro-cameraPosition.xz)*${(meio - 4).toFixed(1)}` : 'uCentro'}; vec2 w=mod(aBase.xy-cc+L*.5,L)-L*.5+cc; vec4 mp=mapaEm(w); vec2 e=abs(w-cc)/(L*.5); float some=1.-smoothstep(.78,1.,max(e.x,e.y));
        float ca=cos(aBase.z*40.), sa=sin(aBase.z*40.); vec3 q=position; q.xz*=1.+uRalo.y*smoothstep(uRalo.x,uRalo.x+30.,distance(w,cameraPosition.xz)); q.xz=mat2(ca,sa,-sa,ca)*q.xz; float h=1., v=aT*aT; vT=aT; vRaiz=w; vAl=vec4(aBase.zw,mp.a,0.);
        ${vert}
        { float baixa=1.; if(uArena.w>0.) baixa=1.-uArena.w*mix(.9,.5,step(h,.5))*smoothstep(uArena.z+1.2,uArena.z,distance(w,uArena.xy)); ${pos} q.y*=baixa; h*=baixa; q.xz*=mix(.42,1.,baixa); }
        if(uRalo.z<1.){ float k=1.-(1.-uRalo.z)*smoothstep(uRalo.x,uRalo.x+26.,distance(w,cameraPosition.xz)), quem=float(gl_InstanceID)/(${(n / QUAD(lado) ** 2).toFixed(1)}*uRalo.w*k); h*=step(quem,1.); q*=1.-smoothstep(.85,1.,quem); }
        vec2 vv=vento(w)*v; q.xz+=vv*h*.42; q.y-=dot(vv,vv)*h*.12;
        float solo=alturaEm(w); for(int i=0;i<2;i++){ vec3 o=i==0?uJog:uBola; float raio=i==0?.75:.42; vec2 dl=w-o.xz; float ds=length(dl); float f=smoothstep(raio,raio*.25,ds)*step(abs(o.y-solo),.8); q.xz+=dl/max(ds,.05)*f*v*h*.55; q.y*=1.-f*.5; }
        transformed=vec3(w.x,solo-.03,w.y)+q; vCorG=vec3(0.); vBrisa=0.; if(h<=0.) transformed=vec3(0.,-90.,0.); else if(${chave === 'flores' ? 'false' : 'true'}){ vCorG=corGrama(w); vBrisa=smoothstep(.35,.9,rd(w*.07-vec2(uTempo*.42,uTempo*.2))); } }`,
    },
    frag: { normal_fragment_begin: '=vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;', color_fragment: frag },
  });
  return emQuadrados({ n, lado, meio, g, b, mat, sombra });
}
/** O tapete cortado em quadrados: só vai para a placa de vídeo o quadrado que a câmera vê, e o que está longe leva menos folhas, um pouco mais largas (uLargo) para o chão continuar cheio.
 *  Cada folha tem lugar fixo no tapete, que se repete a cada `lado` metros em volta da câmera: o quadrado também. */
const QUAD = lado => lado < 40 ? 3 : DE_TOQUE ? 5 : 7, FR = new THREE.Frustum(), KM = new THREE.Matrix4(), CX = new THREE.Box3();
function emQuadrados({ n, lado, meio, g, b, mat, sombra }) {
  const G = new THREE.Group(), K = QUAD(lado), c = lado / K, L = Array.from({ length: K * K }, () => []); for (let i = 0; i < n; i++) L[Math.min(K - 1, b[i * 4] / c | 0) + Math.min(K - 1, b[i * 4 + 1] / c | 0) * K].push(i); // a ordem dentro do quadrado continua sorteada: desenhar só o começo da lista rareia por igual
  const Q = L.map((l, k) => { const q = new THREE.InstancedBufferGeometry(), d = new Float32Array(l.length * 4); l.forEach((i, j) => { for (let e = 0; e < 4; e++) d[j * 4 + e] = b[i * 4 + e]; }); for (const a in g.attributes) if (a !== 'aBase') q.setAttribute(a, g.attributes[a]); q.setIndex(g.index); q.setAttribute('aBase', new THREE.InstancedBufferAttribute(d, 4)); q.instanceCount = l.length;
    const m = new THREE.Mesh(q, mat); m.frustumCulled = false; m.receiveShadow = sombra; m.matrixAutoUpdate = false; G.add(m); return { m, q, n: l.length, x: (k % K + .5) * c, z: ((k / K | 0) + .5) * c }; });
  const volta = v => ((v % lado) + lado) % lado; G.matrixAutoUpdate = false;
  Object.assign(G.userData, { total: n, geo: g, quanto: 1, indice(i) { for (const q of Q) q.q.setIndex(i); }, ver(cam, cx, cz, ralo) { // ralo: [a partir de quantos metros rareia, quanto sobra no fim]
    if (meio) { const u = cx - cam.position.x, w = cz - cam.position.z, h = Math.hypot(u, w) || 1; cx = U.uAlvo.value.x + u / h * (meio - 4); cz = U.uAlvo.value.z + w / h * (meio - 4); }
    for (const q of Q) { const X = volta(q.x - cx + lado / 2) - lado / 2, Z = volta(q.z - cz + lado / 2) - lado / 2; let ve = false, perto = 1e9;
      for (const dx of X > lado / 2 - c / 2 ? [0, -lado] : X < c / 2 - lado / 2 ? [0, lado] : [0]) for (const dz of Z > lado / 2 - c / 2 ? [0, -lado] : Z < c / 2 - lado / 2 ? [0, lado] : [0]) { // na emenda ele aparece dos dois lados
        const x = cx + X + dx, z = cz + Z + dz, r = c / 2; CX.min.set(Math.max(x - r, cx - lado / 2) - 1, -14, Math.max(z - r, cz - lado / 2) - 1); CX.max.set(Math.min(x + r, cx + lado / 2) + 1, 60, Math.min(z + r, cz + lado / 2) + 1); if (!FR.intersectsBox(CX)) continue; ve = true; perto = Math.min(perto, Math.hypot(Math.max(0, Math.abs(cam.position.x - x) - r), Math.max(0, Math.abs(cam.position.z - z) - r))); }
      if (!(q.m.visible = ve)) continue; const k = 1 - (1 - ralo[1]) * THREE.MathUtils.smoothstep(perto, ralo[0], ralo[0] + 26); q.q.instanceCount = Math.max(1, Math.round(q.n * this.quanto * k)); } } });
  return G;
}
function florGeo() { // caule, cinco pétalas e miolo; aT: 0..1 caule, 2 pétala, 3 miolo
  const P = [], T = [], I = []; const v = (x, y, z, t) => (P.push(x, y, z), T.push(t), P.length / 3 - 1);
  let a = v(-.008, 0, 0, 0), b = v(.008, 0, 0, 0), c = v(-.006, .3, .02, 1), d = v(.006, .3, .02, 1); I.push(a, b, c, b, d, c);
  for (let i = 0; i < 5; i++) { const g = i * 1.2566, p = (r, da, y) => v(Math.cos(g + da) * r, .3 + y, .02 + Math.sin(g + da) * r, 2); const o = v(0, .3, .02, 2), e = p(.062, -.5, .022), f = p(.092, 0, .02), h = p(.062, .5, .022); I.push(o, e, f, o, f, h); }
  const o = v(0, .335, .02, 3), an = []; for (let i = 0; i < 6; i++) an.push(v(Math.cos(i * 1.047) * .027, .308, .02 + Math.sin(i * 1.047) * .027, 3)); for (let i = 0; i < 6; i++) I.push(o, an[i], an[(i + 1) % 6]);
  return { P, T, I };
}

// ---------- árvores ----------
const folhas = () => tela(256, 256, (c, w) => {
  const r = sorteio(4); c.translate(w / 2, w / 2);
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 92 * (1 - i / 150), t = 1 - i / 46, l = 190 + (1 - t) * 65;
    c.save(); c.rotate(a); c.translate(d, 0); c.rotate((r() - .5) * 1.4); c.fillStyle = `rgb(${l},${l},${l})`; c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(2, -19, 30, 0); c.quadraticCurveTo(2, 19, -20, 0); c.fill(); c.restore();
  }
});
function copa(blocos, porBloco, tam, r) { // cartões de folhas espalhados sobre bolas; normais de bola = luz macia
  const P = [], N = [], UV = [], C = [], I = [], v = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const ys = blocos.map(b => [b[1] - b[4], b[1] + b[4]]), y0 = Math.min(...ys.map(y => y[0])), y1 = Math.max(...ys.map(y => y[1]));
  for (const [cx, cy, cz, rx, ry] of blocos) for (let i = 0; i < porBloco; i++) {
    const t = i + .5, fi = Math.acos(1 - 2 * t / porBloco), te = 2.39996 * i + r();
    n.set(Math.sin(fi) * Math.cos(te), Math.cos(fi), Math.sin(fi) * Math.sin(te));
    const px = cx + n.x * rx * .8, py = cy + n.y * ry * .8, pz = cz + n.z * rx * .8;
    q.setFromUnitVectors(Z, v.copy(n).add(new THREE.Vector3(r() - .5, r() - .5, r() - .5).multiplyScalar(1.3)).normalize()); q2.setFromAxisAngle(Z, r() * 6.28); q.multiply(q2);
    const s = tam * (.8 + r() * .5), b = P.length / 3;
    for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      v.set((u - .5) * s, (w - .5) * s, 0).applyQuaternion(q); const y = py + v.y;
      P.push(px + v.x, y, pz + v.z); UV.push(u, w); const m = new THREE.Vector3(n.x * rx + v.x, n.y * ry + v.y + .25, n.z * rx + v.z).normalize(); N.push(m.x, m.y, m.z);
      const f = (y - y0) / (y1 - y0), dentro = Math.min(1, Math.hypot(px / 2, pz / 2)); C.push(Math.max(0, Math.min(1, f)), dentro, 0);
    }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [k, l, m] of [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['aFol', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, m)); g.setIndex(I); return g;
}
function matFolha(mapa, chave, mexe = 1) {
  return remendar(new THREE.MeshToonMaterial({ map: mapa, alphaTest: .5, side: THREE.DoubleSide, gradientMap: RAMPA_FOLHA }), {
    chave, cabVert: 'attribute vec3 aFol; varying vec3 vFol;\n', cabFrag: 'varying vec3 vFol;\n',
    vert: { begin_vertex: `vFol=aFol; { vec2 b=(instanceMatrix*vec4(0.,0.,0.,1.)).xz; vec2 v=vento(b+position.xz*.6); transformed.xz+=v*(.05+.13*aFol.x)*${mexe.toFixed(2)}; transformed+=normal*sin(uTempo*2.3+position.x*4.+position.y*5.+b.x)*.025*${mexe.toFixed(2)}; }` },
    frag: {
      alphatest_fragment: FURO,
      normal_fragment_begin: '=vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;',
      color_fragment: `diffuseColor.rgb*=mix(vec3(.8,.86,1.),vec3(1.38,1.32,1.16),smoothstep(.05,.9,vFol.x))*mix(.86,1.,vFol.y);`,
      opaque_fragment: '=outgoingLight+=diffuseColor.rgb*vec3(1.,.95,.6)*.22*smoothstep(.2,1.,dot(normalize(cameraPosition-vPosM),-uSol)*.5+.5);\n#include <opaque_fragment>',
    },
  });
}
function palmeira(r) {
  const o = new Obra(), M = new THREE.Matrix4(), g = new THREE.CylinderGeometry(.13, .2, 1, 7), pts = []; const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= 7; i++) pts.push(new THREE.Vector3((i / 7) ** 2 * 1.1, i * .62 - .3, 0));
  for (let i = 0; i < 7; i++) { const a = pts[i], b = pts[i + 1], d = b.clone().sub(a); q.setFromUnitVectors(Y, d.clone().normalize()); const s = 1 - i * .06; o.por(g, M.compose(a.clone().add(b).multiplyScalar(.5), q, new THREE.Vector3(s, d.length() * 1.04, s)), i % 2 ? 0xb58a60 : 0xa57a52); }
  const topo = pts[7];
  for (let f = 0; f < 11; f++) {
    const a = f * .571 + r() * .2, cai = .5 + (f % 3) * .35, P = [], N = [], n = 9;
    const at = (t, s) => { const L = 2.1, x = t * L, y = .45 * Math.sin(t * 2.2) - cai * t * t * 1.5, w = .36 * Math.sin(Math.PI * Math.min(1, t * .93 + .07)) ** .7 * (1 - .1 * (Math.round(t * n * 2) % 2)); return new THREE.Vector3(x * Math.cos(a) - s * w * Math.sin(a), y - Math.abs(s) * w * .55, x * Math.sin(a) + s * w * Math.cos(a)); };
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const A = at(i / n, 0), B = at((i + 1) / n, 0), C = at(i / n, s), D = at((i + 1) / n - .03, s), t = s > 0 ? [A, C, B, B, C, D] : [A, B, C, B, D, C]; for (const v of t) { P.push(...v); N.push(0, .9, 0); } }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.computeVertexNormals(); { const no = gg.attributes.normal; for (let i = 0; i < no.count; i++) if (no.getY(i) < 0) no.setXYZ(i, -no.getX(i), -no.getY(i), -no.getZ(i)); }
    o.por(gg, new THREE.Matrix4().makeTranslation(topo), f % 2 ? 0x5fb04a : 0x7cc553);
  }
  for (let i = 0; i < 3; i++) o.por(new THREE.SphereGeometry(.14, 10, 8), new THREE.Matrix4().makeTranslation(topo.x + Math.cos(i * 2.1) * .17, topo.y - .16, Math.sin(i * 2.1) * .17), 0x8a5b38);
  return o.malha(null).geometry;
}

export function criarVegetacao(S) {
  const G = new THREE.Group(), r = sorteio(31), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), k = new THREE.Color();
  const corLamina = (ponta, f) => `{ vec3 g=vCorG; g=mix(g*.7,mix(g*1.08,${linear(ponta)},${f}),smoothstep(0.,.9,vT)); g*=.93+.13*vAl.x; g*=1.+.16*vBrisa*vT; diffuseColor.rgb=g*mix(vec3(.4,.45,.68),vec3(1.),vAl.z); }`;
  const grama = tapete({ n: 74000, lado: 92, geo: lamina(4, r), chave: 'grama', vert: 'h=step(aBase.w,mp.b)*some*(.2+.15*aBase.z+.1*rd(w*.3)); q*=vec3(.85,h,.85); q.xz*=smoothstep(0.,.12,h);', frag: corLamina(0xcfe47a, '.14') });
  const perto = tapete({ n: 46000, lado: 27, meio: 11, geo: lamina(4, r), chave: 'perto', vert: 'h=step(aBase.w,mp.b)*some*(.17+.17*aBase.z+.09*rd(w*.3)); q*=vec3(.62,h,.62); q.xz*=smoothstep(0.,.12,h);', frag: corLamina(0xcfe47a, '.14') });
  const alto = tapete({ n: 42000, lado: 112, geo: lamina(9, r, .62), chave: 'alto', pos: 'for(int i=0;i<6;i++) baixa*=1.-.86*smoothstep(1.05,.35,distance(w,uSelv[i].xz))*step(-50.,uSelv[i].y); baixa*=mix(.22,1.,smoothstep(.7,3.4,distance(w,cameraPosition.xz))); q.xz*=mix(.45,1.,smoothstep(.8,4.,distance(w,cameraPosition.xz)));', vert: 'h=step(aBase.w*.9+.08,mp.g)*some*(.78+.34*aBase.z); q*=vec3(1.15,h,1.15); q.xz*=smoothstep(0.,.12,h);', frag: corLamina(0xf2e58a, '.42*vT') });
  const flores = tapete({ n: 15000, lado: 96, geo: florGeo(), chave: 'flores', vert: 'float mc=rd(w*.16+70.); h=step(.5,mp.b)*step(aBase.w,.06+smoothstep(.5,.68,mc)*.9)*some*(.85+.5*aBase.z); q*=h; v=min(aT,1.)*.5; vAl.w=rd(w*.09+20.)*.7+aBase.z*.3;',
    frag: `{ vec3 pt=vAl.w<.36?${linear(0xffffff)}:vAl.w<.47?${linear(0xffd23e)}:vAl.w<.56?${linear(0xff7fa8)}:vAl.w<.66?${linear(0x9f82f0)}:${linear(0xff6a4d)}; vec3 mi=vAl.w<.36||vAl.w>.47?${linear(0xffc52e)}:${linear(0xe07a28)}; diffuseColor.rgb=(vT<1.5?${linear(0x4f9a3f)}:vT<2.5?pt:mi)*mix(.6,1.,vAl.z); }` });
  G.add(grama, perto, alto, flores);

  const mapa = folhas(), porTipo = t => ARVORES.filter(a => a.tipo === t);
  const inst = (geo, mat, lista, cor, esc = 1, sombra = true) => {
    const m = new THREE.InstancedMesh(geo, mat, lista.length);
    lista.forEach((a, i) => { q.setFromAxisAngle(Y, a.rot); const e = a.esc * (typeof esc === 'function' ? esc(a) : esc); m.setMatrixAt(i, M.compose(new THREE.Vector3(a.x, a.y, a.z), q, new THREE.Vector3(e, e, e))); if (cor) m.setColorAt(i, k.set(cor(a))); });
    m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false; G.add(m); return m;
  };
  const pedraMat = pintura({ contorno: .25, fura: true, rampa: RAMPA_FOLHA });
  const paleta = l => a => k.set(l[Math.floor(a.tom * l.length) % l.length]).getHex();
  const casca = pintura({ contorno: .3, fura: true });
  // miolo escuro por trás das folhas, para a copa não ficar vazada
  const miolo = b => { const o = new Obra(); for (const [x, y, z, rx, ry] of b) o.por(new THREE.IcosahedronGeometry(1, 2), new THREE.Matrix4().makeScale(rx * .74, ry * .74, rx * .74).setPosition(x, y, z), 0xffffff); return o.malha(null).geometry; };
  const redonda = [[0, 4.05, 0, 1.55, 1.25], [1.15, 3.35, .25, 1.1, .9], [-1.05, 3.45, -.3, 1.15, .95], [.05, 3.45, 1.05, 1.05, .85], [-.1, 3.3, -1.1, 1.0, .85], [.35, 4.85, -.1, .95, .8]];
  const pinho = [[0, 1.75, 0, 1.5, .62], [0, 2.65, 0, 1.22, .62], [0, 3.55, 0, .95, .6], [0, 4.4, 0, .66, .58], [0, 5.15, 0, .36, .55]];
  const fMio = l => a => k.set(paleta(l)(a)).multiplyScalar(.6).getHex();
  const verdes = [0x7cc64a, 0x68b84a, 0x93cf52, 0x55aa4e, 0xa6d458], pinhos = [0x3f9a63, 0x4aa86a, 0x34895f, 0x59b077], floridas = [0xffa9c6, 0xffc2d4, 0xff9dbf, 0xffd3e2];
  const fol = matFolha(mapa, 'folha'), mio = pintura({ contorno: 0, fura: true });
  inst(S.arvore, casca, [...porTipo(0), ...porTipo(2)]);
  inst(S.arvore, casca, porTipo(1), null, a => .8);
  for (const [t, b, cor, n, tam] of [[0, redonda, verdes, 38, 1.15], [2, redonda, floridas, 38, 1.1], [1, pinho, pinhos, 34, .85]]) { const l = porTipo(t); inst(copa(b, n, tam, r), fol, l, paleta(cor)); inst(miolo(b), mio, l, fMio(cor), 1, false).userData.miolo = true; }
  const moitas = [[0, .42, 0, .72, .5], [.5, .32, .1, .5, .4], [-.42, .3, -.2, .5, .38]];
  inst(copa(moitas, 24, .62, r), fol, MOITAS, paleta([0x6cba48, 0x8acb50, 0x58ab52, 0x7cc85c]), 1); inst(miolo(moitas), mio, MOITAS, fMio([0x6cba48]), 1, false).userData.miolo = true;
  inst(palmeira(r), pintura({ lado: THREE.DoubleSide, contorno: .2 }), porTipo(3), null, 1.05).userData.fino = true; // tronco fino: a versão de longe junta menos, senão ele some
  for (let f = 0; f < 3; f++) inst(S['pedra' + f], casca, PEDRAS.filter(p => p.forma === f), null, 1, true).material = pedraMat;

  { // pedrinhas na beira dos caminhos e pétalas caídas sob as árvores floridas
    const l = [], pe = []; for (let i = 0; i < 9000 && l.length < 260; i++) { const x = (r() - .5) * 200, z = (r() - .5) * 220, d = distCaminho(x, z), y = altura(x, z); if (d > 1.55 && d < 2.25 && y > .9 && Math.hypot(x, z) > 16.5 && z > -72) l.push({ x, y: y - .02, z, rot: r() * 6, esc: .06 + r() * r() * .17, tom: r() }); }
    const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = .84 + .22 * Math.sin(x * 3 + z * 2) * Math.cos(y * 2.6 + x); P.setXYZ(i, x * k * 1.2, y * k * .72, z * k); } g.computeVertexNormals(); inst(g, pintura({ cores: false, contorno: .3, rampa: RAMPA_FOLHA }), l, paleta([0xc9c0cc, 0xb3a9bb, 0xd8cbbf]));
    for (const a of ARVORES) if (a.tipo === 2) for (let i = 0; i < 22; i++) { const q = r() * 6.28, d = Math.sqrt(r()) * 3 * a.esc, x = a.x + Math.cos(q) * d, z = a.z + Math.sin(q) * d; pe.push({ x, y: altura(x, z) + .14 + r() * .12, z, rot: r() * 6, esc: .07 + r() * .05, tom: r() }); }
    inst(new THREE.CircleGeometry(1, 6).rotateX(-1.3).scale(1, 1, .7), pintura({ cores: false, contorno: 0, lado: THREE.DoubleSide }), pe, paleta([0xffb3cd, 0xffd0e0, 0xff9dc0]), 1, false); }

  // margem do lago: juncos e vitórias-régias
  const o = new Obra(), junco = new THREE.CylinderGeometry(.012, .022, 1.3, 4), bico = new THREE.CapsuleGeometry(.045, .2, 3, 7);
  const lirio = new THREE.Shape(); lirio.absarc(0, 0, 1, .25, 6.03, false); lirio.lineTo(0, 0); const fl = new THREE.ShapeGeometry(lirio, 20).rotateX(-Math.PI / 2);
  for (let i = 0, a = 0; i < 26; i++) {
    a += .24; let d = 27; while (d > 12 && altura(LAGO.x + Math.cos(a) * d, LAGO.z + Math.sin(a) * d) > NIVEL_LAGO - .22) d -= .4; const x = LAGO.x + Math.cos(a) * d, z = LAGO.z + Math.sin(a) * d;
    if (Math.hypot(x - 43, z + 19) < 5) continue;
    if (i % 3) for (let j = 0; j < 7; j++) { const X = x + (r() - .5) * 1.5, Z = z + (r() - .5) * 1.5, h = .8 + r() * .5; M.makeRotationFromEuler(new THREE.Euler((r() - .5) * .25, 0, (r() - .5) * .25)).setPosition(X, NIVEL_LAGO + h * .45, Z); o.por(junco, M.clone().scale(new THREE.Vector3(1, h, 1)), 0x6fae4a); if (j % 2) o.por(bico, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, h * .6, 0)), 0x8a5434); }
    else for (let j = 0; j < 5; j++) { const X = x - Math.cos(a) * (1 + r() * 3) + (r() - .5) * 2, Z = z - Math.sin(a) * (1 + r() * 3) + (r() - .5) * 2, s = .3 + r() * .4; if (altura(X, Z) > NIVEL_LAGO - .3) continue; M.makeRotationY(r() * 6).scale(new THREE.Vector3(s, 1, s)).setPosition(X, NIVEL_LAGO + .045 + j * .004, Z); o.por(fl, M, j % 2 ? 0x55a955 : 0x74bf58);
      if (j === 1) for (let p = 0; p < 12; p++) { const e = p < 7 ? .55 : .3; o.por(new THREE.SphereGeometry(1, 6, 5), new THREE.Matrix4().makeRotationY(p * .897).multiply(new THREE.Matrix4().makeRotationZ(p < 7 ? .5 : 1)).multiply(new THREE.Matrix4().makeScale(.17, .035, .07)).setPosition(X + Math.cos(-p * .897) * .11 * e * 2, NIVEL_LAGO + .1 + (p < 7 ? 0 : .06), Z + Math.sin(-p * .897) * .11 * e * 2), p < 7 ? 0xffa9cc : 0xffd9e6); } }
  }
  G.add(o.malha(pintura({ lado: THREE.DoubleSide, contorno: .2 })));
  /** q: true é a Alta, com tudo; número de 0 a 1 é quanto do mato desenhar perto. ralo: [a partir de quantos metros rareia, quanto sobra longe]. */
  const T = [grama, perto, alto, flores]; let RALO = [0, 1]; G.userData.qualidade = (q, ralo = [0, 1]) => { RALO = ralo; U.uRalo.value.set(ralo[0], (1 / ralo[1] - 1) * .55, ralo[1], q === true ? 1 : q); for (const m of T) m.userData.quanto = q === true ? 1 : q; };
  /** Aparelho fraco: cada folha de capim com um triângulo só, no lugar de três. */
  G.userData.capimSimples = v => { for (const m of [grama, perto, alto]) { const u = m.userData, g = u.geo; if (u.simplesAgora === v) continue; u.simplesAgora = v; if (!u.simples) { u.cheio = g.index; const I = []; for (let s = 0; s < g.attributes.position.count; s += 5) I.push(s, s + 1, s + 4); u.simples = new THREE.Uint16BufferAttribute(I, 1); } u.indice(v ? u.simples : u.cheio); } };
  /** A cada quadro: escolhe os quadrados de mato que a câmera vê. */
  G.userData.olhar = cam => { FR.setFromProjectionMatrix(KM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const c = U.uCentro.value; for (const m of T) m.userData.ver(cam, c.x, c.y, RALO); };
  return G;
}
