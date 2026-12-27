import * as THREE from 'three';
import { CASAS, PEDESTAIS, SENTIMENTOS, BARRACA, POCO, LAMPIOES, BANCOS, PIER, BONECOS, ALVOS, PLACA, TOCOS } from '../regras/mundo.js';
import { altura, CAVERNA } from '../regras/terreno.js';
import { sorteio } from '../regras/ruido.js';
import { Obra, RAMPA_FOLHA, pintura, tela, U, remendar, rochosa } from './materiais.js';
import { DE_TOQUE } from '../toque.js'; // celular: cantos e telhas com menos recortes

const M4 = () => new THREE.Matrix4(), V = (x, y, z) => new THREE.Vector3(x, y, z);
const mt = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => M4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
const MAD = 0x9c6b47, MAD2 = 0x7d5138, CLARA = 0xc4935f, PEDRA = 0xc9bfc6;
/** Caixa de cantos macios, feita com chanfro. */
const cache = new Map();
function bloco(w, h, d, c = .04) {
  const k = [w, h, d, c].map(v => v.toFixed(3)).join(); if (cache.has(k)) return cache.get(k);
  c = Math.min(c, w / 2.1, h / 2.1, d / 2.1); const s = new THREE.Shape(), x = w / 2 - c, y = h / 2 - c, q = c * .9;
  s.moveTo(-x - c + q, -y - c); s.lineTo(x + c - q, -y - c); s.quadraticCurveTo(x + c, -y - c, x + c, -y - c + q); s.lineTo(x + c, y + c - q); s.quadraticCurveTo(x + c, y + c, x + c - q, y + c); s.lineTo(-x - c + q, y + c); s.quadraticCurveTo(-x - c, y + c, -x - c, y + c - q); s.lineTo(-x - c, -y - c + q); s.quadraticCurveTo(-x - c, -y - c, -x - c + q, -y - c);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c * .7, bevelOffset: -c * .7, bevelSegments: DE_TOQUE ? 1 : 2, curveSegments: DE_TOQUE ? 1 : 2 }); g.translate(0, 0, -d / 2 + c); cache.set(k, g); return g;
}
const arco = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 14 }); };

function telha() { // escama arredondada
  const s = new THREE.Shape(); s.moveTo(-.2, 0); s.lineTo(.2, 0); s.lineTo(.2, .34); s.absarc(0, .34, .2, 0, Math.PI); s.lineTo(-.2, 0);
  return new THREE.ExtrudeGeometry(s, DE_TOQUE ? { depth: .05, bevelEnabled: false, curveSegments: 4 } : { depth: .035, bevelEnabled: true, bevelSize: .012, bevelThickness: .015, bevelSegments: 1, curveSegments: 6 });
}
function casa(o, luz, c, r) {
  const T = mt(c.x, c.y, c.z, 0, c.rot), p = (g, m, cor, op) => o.por(g, T.clone().multiply(m), cor, op), { w, d, a } = c, H = 2.35;
  const pr = (t) => { const s = Math.abs(t); return [Math.sign(t) * s * (w / 2 + .62), a + H * (1 - s) ** 1.32 * 1 - .1 * s + .16 * s ** 6]; }; // perfil: telhado curvo de ponta empinada
  // corpo: parede com barriga leve e empena que acompanha o telhado
  const s = new THREE.Shape(); s.moveTo(-w / 2 + .1, .2); s.lineTo(w / 2 - .1, .2); s.quadraticCurveTo(w / 2 + .07, a * .5, w / 2 - .02, a + .12);
  for (let i = 0; i <= 16; i++) { const t = .86 - i / 16 * 1.72, [x, y] = pr(t); s.lineTo(x * .99, y - .1); } s.quadraticCurveTo(-w / 2 - .07, a * .5, -w / 2 + .1, .2);
  const corpo = new THREE.ExtrudeGeometry(s, { depth: d - .2, bevelEnabled: true, bevelSize: .07, bevelThickness: .1, bevelSegments: 3, curveSegments: 6 }); corpo.translate(0, 0, -d / 2 + .1);
  p(corpo, M4(), c.parede, { sujo: .3, y0: c.y });
  // pé de pedra
  for (const [L, ax] of [[w, 0], [d, 1]]) for (const k of [-1, 1]) for (let i = 0, n = Math.round(L / .62); i < n; i++) { const u = (i + .5) / n * (L + .12) - L / 2 - .06, v = k * ((ax ? w : d) / 2 + .02); if (!ax && k > 0 && Math.abs(u) < .85) continue; p(bloco(.6, .46, .32, .09), mt(ax ? v : u, .12 + r() * .06, ax ? u : v, 0, ax ? 1.57 : 0, (r() - .5) * .08, 1, .9 + r() * .3), PEDRA, { tinta: .82 + r() * .26 }); }
  // vigas
  for (const x of [-1, 1]) for (const z of [-1, 1]) p(bloco(.24, a, .24, .05), mt(x * (w / 2 - .02), a / 2 + .1, z * (d / 2 - .02)), MAD, { sujo: .3, y0: c.y });
  p(bloco(w + .1, .2, .16, .05), mt(0, a - .02, d / 2 + .06), MAD); p(bloco(w + .1, .2, .16, .05), mt(0, a - .02, -d / 2 - .06), MAD);
  p(bloco(.17, H * .8, .12, .04), mt(0, a + H * .38, d / 2 + .06), MAD); for (const k of [-1, 1]) p(bloco(.14, 1.5, .1, .04), mt(k * .78, a + .56, d / 2 + .06, 0, 0, k * .72), MAD);
  // telhado: forro + telhas em fileiras
  const te = telha(), NF = 9, base = new THREE.Color(c.telhado), hs = {}; base.getHSL(hs);
  const F = [], fn = 14, prof = d + 1.15, sela = z => .3 * (Math.abs(z) / (prof / 2)) ** 2.2;
  for (let i = 0; i < fn * 2; i++) { const t0 = -1 + i / fn, t1 = -1 + (i + 1) / fn, A = pr(t0), B = pr(t1); for (let j = 0; j < 8; j++) { const z0 = (j / 8 - .5) * prof, z1 = ((j + 1) / 8 - .5) * prof, y = [A[1] + sela(z0), B[1] + sela(z0), A[1] + sela(z1), B[1] + sela(z1)]; F.push(A[0], y[0], z0, A[0], y[2], z1, B[0], y[1], z0, B[0], y[1], z0, A[0], y[2], z1, B[0], y[3], z1); for (const e of [-.09]) F.push(A[0], y[0] + e, z0, B[0], y[1] + e, z0, A[0], y[2] + e, z1, B[0], y[1] + e, z0, B[0], y[3] + e, z1, A[0], y[2] + e, z1); } }
  const fo = new THREE.BufferGeometry(); fo.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); fo.computeVertexNormals(); p(fo, M4(), new THREE.Color(c.telhado).multiplyScalar(.45).getHex());
  const nt = Math.round(prof / .39), lz = prof / nt / .4;
  for (const k of [-1, 1]) for (let f = 0; f < NF; f++) for (let j = 0; j < nt; j++) {
    const t = .02 + (f + .1) / NF * .98, A = pr(k * t), B = pr(k * Math.min(1.02, t + .09)), ang = Math.atan2(B[1] - A[1], Math.abs(B[0] - A[0])), z = ((j + (f % 2 ? .75 : .25)) / nt - .5) * prof * .985;
    const q = new THREE.Color().setHSL(hs.h + (r() - .5) * .022, hs.s, Math.min(.86, hs.l * (.86 + r() * .24 + f / NF * .1)));
    const m = M4().makeBasis(V(0, 0, -k), V(Math.cos(ang) * k, Math.sin(ang), 0), V(-Math.sin(ang) * k * -1 * -1, Math.cos(ang), 0).set(-Math.sin(ang) * k, Math.cos(ang), 0));
    m.setPosition(A[0], A[1] + sela(z) + .035, z); m.multiply(mt(0, 0, 0, -.075, 0, 0, lz, 1.12, 1)); p(te, m, q.getHex());
  }
  for (let j = 0; j < 13; j++) { const z = (j / 12 - .5) * prof; p(new THREE.SphereGeometry(.2, 10, 7), mt(0, a + H + .02 + sela(z), z, 0, 0, 0, .95, .72, 1.45), new THREE.Color(c.telhado).multiplyScalar(j % 2 ? .82 : .92).getHex()); }
  for (const z of [-1, 1]) { // tábua da beirada
    const P2 = []; for (let i = 0; i <= 18; i++) { const t = -1 + i / 9, [x, y] = pr(t); P2.push(V(x, y - .09 + sela(prof / 2), z * (prof / 2 + .01))); } for (let i = 0; i < 18; i++) { const A = P2[i], B = P2[i + 1], L = A.distanceTo(B); p(bloco(L + .05, .19, .1, .03), mt((A.x + B.x) / 2, (A.y + B.y) / 2, A.z, 0, 0, Math.atan2(B.y - A.y, B.x - A.x)), CLARA); }
    p(new THREE.SphereGeometry(.13, 12, 8), mt(0, a + H + .32 + sela(prof / 2), z * prof / 2), 0xffd35a);
  }
  // porta em arco, degrau e lanterna
  p(arco(1.32, 2.06, .1), mt(0, .12, d / 2 + .02), MAD2); p(arco(1.04, 1.86, .1), mt(0, .16, d / 2 + .1), c.porta); for (const x of [-.26, 0, .26]) p(bloco(.025, 1.45, .02, .005), mt(x, .92, d / 2 + .225), new THREE.Color(c.porta).multiplyScalar(.62).getHex());
  p(new THREE.SphereGeometry(.055, 10, 8), mt(.36, .95, d / 2 + .26), 0xffd35a); luz.por(new THREE.CircleGeometry(.17, 20), T.clone().multiply(mt(0, 1.6, d / 2 + .226)), 0xffe08a); p(new THREE.TorusGeometry(.18, .03, 6, 18), mt(0, 1.6, d / 2 + .225), MAD2);
  p(bloco(1.7, .16, .8, .06), mt(0, .06, d / 2 + .5), PEDRA); p(new THREE.CylinderGeometry(.62, .7, .1, 18), mt(0, .03, d / 2 + 1.0), PEDRA, { tinta: .94 });
  p(bloco(.05, .05, .4, .01), mt(.86, 2.12, d / 2 + .2), MAD2); luz.por(new THREE.SphereGeometry(.1, 10, 8), T.clone().multiply(mt(.86, 1.93, d / 2 + .36)), 0xffd98a); p(new THREE.ConeGeometry(.16, .13, 8), mt(.86, 2.07, d / 2 + .36), MAD2);
  // janelas com floreira
  const jan = (x, y, z, ry, flor) => { const J = mt(x, y, z, 0, ry), q = (g, m, cor) => p(g, J.clone().multiply(m), cor);
    q(arco(.98, 1.12, .07), mt(0, -.5, 0), MAD); luz.por(arco(.76, .92, .03), T.clone().multiply(J).multiply(mt(0, -.42, .08)), 0xbfe9f5); q(bloco(.05, .92, .05, .01), mt(0, .02, .13), CLARA); q(bloco(.76, .05, .05, .01), mt(0, .02, .13), CLARA);
    for (const k of [-1, 1]) { q(bloco(.34, 1.0, .06, .02), mt(k * .7, -.02, .06, 0, k * .12), c.porta); for (const yy of [-.28, 0, .28]) q(bloco(.24, .05, .03, .01), mt(k * .7, yy, .1, 0, k * .12), new THREE.Color(c.porta).multiplyScalar(.7).getHex()); }
    if (flor) { q(bloco(1.1, .22, .28, .05), mt(0, -.64, .2), CLARA); for (let i = 0; i < 11; i++) { const X = (i / 10 - .5) * .98, cor = [0xff7f9f, 0xffd65a, 0xffffff, 0xff8a5a][i % 4]; q(new THREE.IcosahedronGeometry(.11, 1), mt(X, -.5 + r() * .04, .2 + (r() - .5) * .12), 0x63b14a); q(new THREE.IcosahedronGeometry(.062, 1), mt(X + (r() - .5) * .08, -.39 + r() * .07, .24 + (r() - .5) * .14), cor); } } };
  jan(-w / 2 + 1.12, 1.45, d / 2 + .08, 0, true); jan(w / 2 - 1.12, 1.45, d / 2 + .08, 0, true); jan(w / 2 + .05, 1.45, 0, Math.PI / 2, true); jan(-w / 2 - .05, 1.45, 0, -Math.PI / 2, false);
  p(new THREE.TorusGeometry(.33, .07, 8, 22), mt(0, a + .98, d / 2 + .12), MAD2); luz.por(new THREE.CircleGeometry(.31, 22), T.clone().multiply(mt(0, a + .98, d / 2 + .15)), 0xffe08a);
  // chaminé torta de pedra
  const cx = w * .24 * (c.g % 2 ? 1 : -1), cy = pr(cx / (w / 2 + .62))[1]; for (let i = 0; i < 5; i++) p(bloco(.66 - i * .02, .32, .62 - i * .02, .08), mt(cx + Math.sin(i * .9) * .04, cy - .1 + i * .29, -d * .22, 0, i * .12), PEDRA, { tinta: .85 + (i % 2) * .16 }); p(bloco(.82, .14, .78, .05), mt(cx, cy + 1.36, -d * .22), MAD2);
  // canteiro ao lado da porta (é um colisor baixinho)
  for (const k of [-1, 1]) { const X = k * (w / 2 - .75); p(bloco(.98, .3, .54, .07), mt(X, .17, d / 2 + .46), 0xd98458); for (let i = 0; i < 8; i++) { p(new THREE.IcosahedronGeometry(.15, 1), mt(X + (r() - .5) * .8, .36 + r() * .08, d / 2 + .46 + (r() - .5) * .3), 0x5fae4b, { tinta: .85 + r() * .3 }); p(new THREE.IcosahedronGeometry(.07, 1), mt(X + (r() - .5) * .8, .5 + r() * .08, d / 2 + .48 + (r() - .5) * .34), [0xffffff, 0xffd65a, 0xff86ab, 0xa58af0][i % 4]); } }
}

function piso() { // calçada em anéis de pedra, com o cristal do Elo no meio
  const n = 2048, R = 16.4, e = n / 2 / R, r = sorteio(21);
  const t = tela(n, n, c => {
    c.translate(n / 2, n / 2); c.scale(e, e);
    c.fillStyle = '#b98f69'; c.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * 6.2832, q = 15.45 + Math.sin(a * 9) * .12 + Math.sin(a * 23) * .1; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill();
    const pedra = (a0, a1, r0, r1, cor) => { const f = .065, k = f / ((r0 + r1) / 2); c.beginPath(); c.arc(0, 0, r1 - f, a0 + k, a1 - k); c.arc(0, 0, r0 + f, a1 - k, a0 + k, true); c.closePath(); c.fillStyle = cor; c.lineJoin = 'round'; c.strokeStyle = cor; c.lineWidth = .1; c.fill(); c.stroke(); c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .07; c.beginPath(); c.arc(0, 0, r1 - f - .02, a0 + k, a1 - k); c.stroke(); c.strokeStyle = 'rgba(90,60,80,.16)'; c.lineWidth = .1; c.beginPath(); c.arc(0, 0, r0 + f + .02, a0 + k, a1 - k); c.stroke(); c.restore(); };
    let q = 3.4, f = 0; while (q < 15) { const l = .78 + (f % 3) * .13, m = Math.round(6.283 * (q + l / 2) / (1.05 + (f % 2) * .25)), d = r() * 6; const faixa = f === 4 || f === 5; for (let i = 0; i < m; i++) { const v = r(), a = d + i / m * 6.2832, L = 78 + v * 9; pedra(a, a + 6.2832 / m, q, q + l, faixa ? (i % 2 ? '#e9c98f' : '#f3dcae') : `hsl(${26 + v * 16},${44 + v * 18}%,${L - 1}%)`); } q += l; f++; }
    // círculo central
    c.fillStyle = '#3e6f8f'; c.beginPath(); c.arc(0, 0, 3.32, 0, 7); c.fill(); c.fillStyle = '#5fb7c4'; c.beginPath(); c.arc(0, 0, 3.1, 0, 7); c.fill();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (18 + i * 36) * Math.PI / 180; pedra(a - .3, a + .3, 2.35, 3.02, '#' + SENTIMENTOS[i].cor.toString(16).padStart(6, '0')); }
    c.fillStyle = '#f5e7c4'; c.beginPath(); c.arc(0, 0, 2.28, 0, 7); c.fill();
    for (let i = 0; i < 16; i++) { c.save(); c.rotate(i * Math.PI / 8); c.fillStyle = i % 2 ? '#ffd873' : '#f7bf4f'; c.beginPath(); c.moveTo(-.2, 0); c.lineTo(0, i % 2 ? 1.75 : 2.15); c.lineTo(.2, 0); c.fill(); c.restore(); }
    const P = [[0, -1.35], [.78, -.5], [.5, .75], [0, 1.35], [-.5, .75], [-.78, -.5]], O = [0, -.18], cs = ['#8ff0f0', '#52cfe0', '#2ea9cf', '#2790bf', '#57c8dd', '#c4fbf7'];
    P.forEach((a, i) => { const b = P[(i + 1) % 6]; c.fillStyle = cs[i]; c.strokeStyle = '#f7fffd'; c.lineWidth = .06; c.lineJoin = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(...O); c.closePath(); c.fill(); c.stroke(); });
  });
  t.anisotropy = 16; const m = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), remendar(new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: .4 }), { chave: 'piso', frag: { map_fragment: 'diffuseColor.rgb*=.9+.16*rdf(vPosM.xz*1.3);' } }));
  m.position.y = 3.025; m.receiveShadow = true; return m;
}

function ovos(G) {
  const img = new THREE.TextureLoader().load(new URL('../../arte/simbolos.png', import.meta.url).href), o = new Obra(), pr = [[0, 0], [.72, 0], [.74, .1], [.66, .17], [.5, .22], [.41, .36], [.37, .62], [.42, .8], [.56, .88], [.62, .95], [.62, 1.03], [.52, 1.06], [.4, 1.03], [.3, 1.0], [0, .99]];
  img.colorSpace = THREE.SRGBColorSpace; img.anisotropy = 8;
  const col = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(...p)), 28), ov = []; for (let i = 0; i <= 26; i++) { const t = i / 26 * Math.PI, y = -Math.cos(t); ov.push(new THREE.Vector2(Math.max(.0001, Math.sin(t) * .3 * (1 - y * .15)), .41 + y * .41)); }
  const geo = new THREE.LatheGeometry(ov, 40), aneis = [], lista = G.userData.ovos = [];
  PEDESTAIS.forEach((p, i) => {
    const s = SENTIMENTOS[i], T = mt(p.x, p.y, p.z, 0, p.rot), cor = new THREE.Color(s.cor), st = '#' + cor.getHexString(), lz = '#' + new THREE.Color(s.luz).getHexString();
    o.por(col, T, 0xf2e6d6, { sujo: .22, y0: 3 }); o.por(new THREE.TorusGeometry(.6, .045, 8, 32).rotateX(Math.PI / 2), T.clone().multiply(mt(0, .985, 0)), s.cor); o.por(new THREE.TorusGeometry(.44, .04, 8, 28).rotateX(Math.PI / 2), T.clone().multiply(mt(0, .3, 0)), s.cor);
    for (let k = 0; k < 16; k++) o.por(new THREE.IcosahedronGeometry(.085, 1), T.clone().multiply(mt(Math.cos(k * .3927) * .27, 1.05, Math.sin(k * .3927) * .27, 0, k, 0, 1, .8 + k % 3 * .15, 1)), [0x8fc65a, 0x74b04d, 0xa6d46a][k % 3]); // ninho de musgo
    // casca pintada: a frente do ovo olha para o centro da praça
    const casca = tela(512, 256, (c, w, h) => {
      let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fffdf6'); g.addColorStop(.45, '#fff6e6'); g.addColorStop(1, lz); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = st; const onda = (y, a, f) => { c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 4) c.lineTo(x, y + Math.sin(x / w * 6.2832 * f) * a); c.lineTo(w, h); c.fill(); }; onda(h * .72, 9, 5); c.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 10; k++) { c.beginPath(); c.arc((k + .5) * w / 10, h * .84, 6, 0, 7); c.fill(); }
      c.fillStyle = st; c.beginPath(); c.moveTo(0, 0); for (let x = 0; x <= w; x += 4) c.lineTo(x, h * .15 + Math.sin(x / w * 6.2832 * 6) * 7); c.lineTo(w, 0); c.fill();
      for (let k = 0; k < 18; k++) { c.globalAlpha = .85; c.beginPath(); c.ellipse((k * 97 + 30) % w, h * (.26 + (k * 37 % 10) / 10 * .36), 6 + k % 3 * 3, 5 + k % 3 * 2, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
    });
    const e = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: casca, roughness: .28 })); e.position.set(p.x, p.y + 1.03, p.z); e.rotation.y = p.rot; e.castShadow = e.receiveShadow = true; const ninho = new THREE.Group(); ninho.position.set(p.x, p.y + 1.03, p.z); G.add(ninho); ninho.attach(e); lista.push({ ninho, casca: e, geo, p, sentimento: s.id });
    const simb = (w, m, cor2) => { const g = new THREE.PlaneGeometry(w, w); const u = g.attributes.uv; for (let q = 0; q < 4; q++) u.setX(q, (u.getX(q) + i) / 10); const x = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: img, color: cor2, transparent: true, alphaTest: .05, depthWrite: false })); x.applyMatrix4(T.clone().multiply(m)); G.add(x); return x; };
    // medalha com o símbolo dos dois lados da coluna
    for (const k of [0, 1]) { const D = mt(0, 0, 0, 0, k * Math.PI); o.por(new THREE.CylinderGeometry(.33, .36, .12, 32).rotateX(Math.PI / 2), T.clone().multiply(D).multiply(mt(0, .6, .4)), s.cor); o.por(new THREE.TorusGeometry(.33, .035, 8, 32), T.clone().multiply(D).multiply(mt(0, .6, .46)), 0xffe3a0); simb(.56, D.clone().multiply(mt(0, .6, .472)), new THREE.Color(0xffffff)); }
    // símbolo no próprio ovo, curvado sobre a casca
    for (const k of [0, 1]) { const g = new THREE.PlaneGeometry(.36, .36, 10, 10), P = g.attributes.position, u = g.attributes.uv; for (let q = 0; q < P.count; q++) { const x = P.getX(q), y = P.getY(q) + .43, t = (y - .41) / .41, R = Math.sqrt(Math.max(0, 1 - t * t)) * .3 * (1 - t * .15) + .006; P.setY(q, y); P.setZ(q, Math.sqrt(Math.max(0, R * R - x * x))); u.setX(q, (u.getX(q) + i) / 10); } const x = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: img, color: cor.clone().multiplyScalar(.85), transparent: true, depthWrite: false })); x.applyMatrix4(T.clone().multiply(mt(0, 1.03, 0, 0, k * Math.PI))); ninho.attach(x); }
    const h = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: halo, color: s.luz, transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending })); h.position.set(p.x, p.y + 1.44, p.z); G.add(h); aneis.push(h); lista[i].halo = h;
  });
  G.add(o.malha(pintura())); return aneis;
}
const halo = tela(128, 128, c => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });

function placaTreino() { return tela(512, 256, (c, w, h) => { c.fillStyle = '#d6a56c'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,75,45,.4)'; c.lineWidth = 4; for (const y of [84, 170]) { c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(150, y - 8, 350, y + 8, w, y); c.stroke(); } c.fillStyle = '#6b3f2a'; c.font = '700 124px "Trebuchet MS",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Treino', w / 2, h / 2 + 6); }); }

export function criarVila(S) {
  const G = new THREE.Group(), o = new Obra(), luz = new Obra(), r = sorteio(99);
  for (const c of CASAS) casa(o, luz, c, r);
  G.add(piso());
  // lampiões e varal de bandeirinhas
  const topos = LAMPIOES.map((l, i) => {
    const p = (g, m, c) => o.por(g, mt(l.x, l.y, l.z, 0, Math.atan2(-l.x, -l.z)).multiply(m), c);
    p(new THREE.CylinderGeometry(.2, .26, .3, 12), mt(0, .15, 0), PEDRA); p(new THREE.CylinderGeometry(.06, .085, 2.8, 10), mt(0, 1.6, 0), 0x3f6b72); p(new THREE.TorusGeometry(.09, .03, 6, 14).rotateX(Math.PI / 2), mt(0, 1.2, 0), 0xffd35a); p(new THREE.CylinderGeometry(.19, .1, .1, 8), mt(0, 2.98, 0), 0x3f6b72); p(new THREE.ConeGeometry(.29, .26, 8), mt(0, 3.5, 0), 0x3f6b72); p(new THREE.SphereGeometry(.06, 8, 6), mt(0, 3.66, 0), 0xffd35a);
    luz.por(new THREE.CylinderGeometry(.18, .15, .36, 8), mt(l.x, l.y + 3.2, l.z), 0xffeaa8); return V(l.x, l.y + 3.42, l.z);
  });
  const band = new Obra(), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-.17, 0, 0, 0, -.42, 0, .17, 0, 0], 3)); tri.computeVertexNormals();
  topos.forEach((A, i) => { const B = topos[(i + 1) % topos.length], n = Math.round(A.distanceTo(B) / .52), at = t => A.clone().lerp(B, t).setY(A.y - Math.sin(Math.PI * t) * .75), ry = Math.atan2(-(B.z - A.z), B.x - A.x);
    for (let k = 0; k < n; k++) { const a = at(k / n), b = at((k + 1) / n), m = a.clone().add(b).multiplyScalar(.5), L = a.distanceTo(b); o.por(new THREE.CylinderGeometry(.012, .012, L, 4).rotateZ(Math.PI / 2), M4().compose(m, new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), b.clone().sub(a).normalize()), V(1, 1, 1)), 0xf6ead0); band.por(tri, mt(m.x, m.y, m.z, 0, ry), SENTIMENTOS[(k + i * 3) % 10].cor); } });
  G.add(band.malha(pintura({ lado: THREE.DoubleSide, balanco: .1, contorno: 0 })));
  // bancos
  for (const b of BANCOS) { const p = (g, m, c) => o.por(g, mt(b.x, b.y, b.z, 0, b.rot).multiply(m), c); for (const z of [-.13, .13]) p(bloco(1.7, .07, .22, .03), mt(0, .42, z), CLARA); p(bloco(1.7, .24, .06, .03), mt(0, .78, -.27, -.16), CLARA); for (const x of [-.65, .65]) { p(bloco(.12, .42, .44, .04), mt(x, .2, 0), 0x3f6b72); p(bloco(.08, .55, .06, .02), mt(x, .62, -.26, -.16), 0x3f6b72); } }
  { // barraca de frutas
    const b = BARRACA, p = (g, m, c, op) => o.por(g, mt(b.x, b.y, b.z).multiply(m), c, op); p(bloco(3.2, .9, 1.0, .06), mt(0, .45, 0), CLARA, { sujo: .3, y0: 3 }); p(bloco(3.4, .1, 1.2, .04), mt(0, .95, 0), MAD); for (let i = 0; i < 9; i++) p(bloco(.32, .82, .03, .01), mt(-1.42 + i * .355, .45, .51), i % 2 ? MAD : CLARA, { tinta: .95 });
    for (const x of [-1.55, 1.55]) { p(bloco(.12, 2.5, .12, .03), mt(x, 1.25, -1.2), MAD); p(bloco(.12, 2.1, .12, .03), mt(x, 1.05, .5), MAD); }
    for (let i = 0; i < 8; i++) { const c = i % 2 ? 0xfff4e2 : 0xee6a55, x = -1.54 + i * .44; for (let k = 0; k < 5; k++) p(bloco(.445, .05, .5, .015), mt(x, 2.62 - k * .09 - k * k * .012, -1.25 + k * .48, .2 + k * .045), c); p(new THREE.CylinderGeometry(.222, .222, .05, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), mt(x, 1.98, .93), c); }
    const f = [[0xf2604a, .085], [0xffa53a, .095], [0x9ad04e, .085], [0xf7d13f, .08]]; f.forEach(([c, q], k) => { const X = -1.14 + k * .76; p(bloco(.68, .16, .72, .04), mt(X, 1.05, .1, .16), MAD); for (let i = 0; i < 15; i++) p(new THREE.SphereGeometry(q, 10, 8), mt(X - .22 + (i % 4) * .15 + r() * .02, 1.16 + (i > 11 ? .1 : 0), -.12 + (i / 4 | 0) * .16), c, { tinta: .9 + r() * .15 }); });
    for (const [x, z] of [[-2.2, .2], [2.2, -.2], [2.35, .55]]) { p(new THREE.CylinderGeometry(.27, .24, .62, 14), mt(x, .31, z), MAD, { sujo: .3, y0: 3 }); for (const y of [.12, .5]) p(new THREE.TorusGeometry(.268, .022, 6, 20).rotateX(Math.PI / 2), mt(x, y, z), 0x6b7f8a); p(new THREE.CylinderGeometry(.22, .22, .04, 14), mt(x, .62, z), CLARA); } }
  { // poço
    const c = POCO, p = (g, m, k, op) => o.por(g, mt(c.x, c.y, c.z).multiply(m), k, op); for (let f = 0; f < 3; f++) for (let i = 0; i < 12; i++) { const a = (i + f * .5) / 12 * 6.283; p(bloco(.5, .3, .3, .08), mt(Math.cos(a) * .86, .15 + f * .28, Math.sin(a) * .86, 0, -a + Math.PI / 2), PEDRA, { tinta: .84 + r() * .26 }); }
    p(new THREE.CircleGeometry(.76, 24).rotateX(-Math.PI / 2), mt(0, .55, 0), 0x3aa6c4); for (const x of [-.82, .82]) p(bloco(.13, 1.9, .13, .03), mt(x, 1.3, 0), MAD); p(new THREE.CylinderGeometry(.07, .07, 1.7, 8).rotateZ(Math.PI / 2), mt(0, 1.75, 0), CLARA); p(new THREE.CylinderGeometry(.13, .11, .24, 10), mt(.1, 1.12, 0), CLARA); p(new THREE.CylinderGeometry(.012, .012, .5, 4), mt(.1, 1.48, 0), 0xf6ead0);
    for (const k of [-1, 1]) for (let f = 0; f < 3; f++) for (let i = 0; i < 6; i++) p(telha(), mt(-.95 + i * .38, 2.62 - f * .22, k * (.06 + f * .24), k > 0 ? 0 : 0, 0, 0).multiply(M4().makeBasis(V(-k, 0, 0), V(0, -.68, k * .74), V(0, .74, k * .68))), 0xe2674a, { tinta: .86 + r() * .2 }); }
  { // píer
    const c = PIER, p = (g, m, k) => o.por(g, mt(c.x, 0, c.z, 0, c.rot).multiply(m), k), n = Math.round(c.comp / .34); for (let i = 0; i < n; i++) p(bloco(c.larg + r() * .1, .09, .31, .025), mt((r() - .5) * .05, c.y - .045, (i + .5) * c.comp / n, 0, (r() - .5) * .03), i % 3 ? CLARA : 0xb58658); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const z = .5 + k * (c.comp - .9) / 3; p(new THREE.CylinderGeometry(.11, .13, 4, 9), mt(s * (c.larg / 2 + .02), c.y - 1.55 + (k === 3 ? .15 : 0), z), MAD); p(new THREE.CylinderGeometry(.13, .13, .07, 9), mt(s * (c.larg / 2 + .02), c.y + .46 + (k === 3 ? .15 : 0), z), 0xf6ead0); }
    // barquinho amarrado
    const B = [], L = 3, at = (u, v) => { const t = u * 2 - 1, w = .62 * (1 - Math.abs(t) ** 2.6), a = (v - .5) * Math.PI; return V(Math.sin(a) * w, -.42 * Math.cos(a) * (1 - .35 * t * t) + .22 * t * t, t * L / 2); }; for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) { const A = at(i / 14, j / 8), Q = at((i + 1) / 14, j / 8), C = at(i / 14, (j + 1) / 8), D = at((i + 1) / 14, (j + 1) / 8); for (const v of [A, C, Q, Q, C, D]) B.push(...v); } const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(B, 3)); bg.computeVertexNormals();
    const bo = new Obra(); bo.por(bg, M4(), 0xe9664f); for (const z of [-.6, .5]) bo.por(bloco(1.0, .07, .28, .02), mt(0, -.06, z), CLARA); const bm = bo.malha(pintura({ lado: THREE.DoubleSide })); bm.matrixAutoUpdate = true; bm.rotation.y = c.rot + .15; const q = V(2.0, 0, c.comp - 2.6).applyAxisAngle(V(0, 1, 0), c.rot); bm.position.set(c.x + q.x, 2.42, c.z + q.z); G.add(bm); G.userData.barco = bm; }
  // cercas baixinhas entre as casas
  for (const [g0, g1, R] of [[128, 143, 27], [196, 212, 29], [270, 285, 28], [16, 27, 28], [70, 76, 28]]) { const n = Math.round((g1 - g0) * Math.PI / 180 * R / .42), P = i => { const a = (g0 + (g1 - g0) * i / n) * Math.PI / 180, x = Math.cos(a) * R, z = Math.sin(a) * R; return [x, altura(x, z), z, -a + Math.PI / 2]; }; for (let i = 0; i <= n; i++) { const [x, y, z, a] = P(i); o.por(bloco(.2, .72, .06, .05), mt(x, y + .36, z, 0, a), 0xfff3dc, { sujo: .25, y0: y, tinta: .93 + r() * .08 }); if (i < n) { const b = P(i + 1), L = Math.hypot(b[0] - x, b[2] - z); for (const h of [.22, .52]) o.por(bloco(L + .02, .07, .04, .015), mt((x + b[0]) / 2, (y + b[1]) / 2 + h, (z + b[2]) / 2, 0, a), 0xf1dfc0); } } }
  { // treino: alvos, placa e tocos
    for (const a of ALVOS) { const T = mt(a.x, a.y, a.z, 0, a.rot), p = (g, m, c) => o.por(g, T.clone().multiply(m), c); for (const x of [-.34, .34]) p(bloco(.1, a.alto + .55, .1, .03), mt(x * 1.25, (a.alto + .5) / 2, -.1, -.06, 0, x * .32), MAD); p(bloco(.1, a.alto + .4, .1, .03), mt(0, a.alto / 2, -.42, .32), MAD); p(new THREE.CylinderGeometry(.58, .58, .16, 32).rotateX(Math.PI / 2), mt(0, a.alto, .02), 0xe9bd62); [[.54, 0xfff6e2], [.42, 0x3aa7a0], [.29, 0xfff6e2], [.16, 0xf0604c]].forEach(([q, c], i) => p(new THREE.CylinderGeometry(q, q, .02, 32).rotateX(Math.PI / 2), mt(0, a.alto, .11 + i * .012), c)); }
    const T = mt(PLACA.x, PLACA.y, PLACA.z, 0, PLACA.rot); for (const x of [-.58, .58]) o.por(bloco(.13, 1.75, .13, .04), T.clone().multiply(mt(x, .87, -.06)), MAD); o.por(bloco(1.5, .78, .09, .04), T.clone().multiply(mt(0, 1.3, .02)), 0xb9824f); for (let i = 0; i < 9; i++) o.por(new THREE.IcosahedronGeometry(.11, 1), T.clone().multiply(mt(-.75 + i * .19, 1.72 + Math.sin(i * 2) * .03, .02)), i % 3 ? 0x6cb84d : 0xffd65a);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .7), remendar(new THREE.MeshLambertMaterial({ map: placaTreino() }), { chave: 'placa' })); m.applyMatrix4(T.clone().multiply(mt(0, 1.3, .071))); G.add(m);
    for (const t of TOCOS) { o.por(new THREE.CylinderGeometry(.38, .46, .48, 14), mt(t.x, t.y + .24 * t.esc, t.z, 0, 0, 0, t.esc), MAD2, { sujo: .3, y0: t.y }); [[.36, 0xe5bd86], [.25, 0xcf9d66], [.19, 0xe5bd86], [.09, 0xcf9d66]].forEach(([q, c], i) => o.por(new THREE.CylinderGeometry(q, q, .02, 16), mt(t.x, t.y + (.485 + i * .006) * t.esc, t.z, 0, 0, 0, t.esc), c)); }
    const pb = pintura(), im = new THREE.InstancedMesh(S.boneco, pb, BONECOS.length); BONECOS.forEach((b, i) => im.setMatrixAt(i, mt(b.x, b.y, b.z, (i % 2 - .5) * .05, b.rot, (i % 3 - 1) * .05))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im); }
  // caverna: rocha esculpida e cristais acesos
  const cav = new THREE.Mesh(S.caverna, rochosa()); cav.castShadow = cav.receiveShadow = true; G.add(cav);
  const cris = new Obra(), pt = new THREE.CylinderGeometry(.0, .2, .35, 6).translate(0, .85, 0), co = new THREE.CylinderGeometry(.2, .14, .7, 6).translate(0, .34, 0);
  for (let i = 0; i < 44; i++) { const fundo = i > 26, s = i % 2 ? 1 : -1, z = fundo ? CAVERNA.fundo + 2.6 + r() * .6 : CAVERNA.boca - 3.5 - r() * 12, x = CAVERNA.x + (fundo ? (r() - .5) * 4.4 : s * (CAVERNA.meia - .15 + r() * .2)), e = fundo ? .7 + r() * 1.5 : .3 + r() * .6, T = mt(x, CAVERNA.y - .1, z, .15 + r() * .3 * (fundo ? 1 : 0), r() * 6, fundo ? (r() - .5) * .7 : s * (.35 + r() * .4), e, e * (1 + r() * .5), e), c = [0x54e0f0, 0x8f86ff, 0xc77bff, 0x6af0d0][i % 4]; for (const g of [co, pt]) cris.por(g, T, c); }
  const cm = cris.malha(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, flatShading: true }), false); remendar(cm.material, { chave: 'cristal', vivo: true, frag: { emissivemap_fragment: 'totalEmissiveRadiance=diffuseColor.rgb*(.3+.75*pow(dot(inverseTransformDirection(normal,viewMatrix),vec3(.35,.5,.6))*.5+.5,1.5)+.12*sin(uTempo*1.5+vPosM.z*1.3+vPosM.x))+vec3(.12)*step(.3,normal.y)+pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*.35;' } }); G.add(cm);
  
  const aneis = ovos(G);
  G.add(o.malha(pintura())); const lm = luz.malha(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), false); G.add(lm);
  { // fumaça das chaminés
    const n = 9, P = [], F = []; for (const c of CASAS) { const lx = c.w * .24 * (c.g % 2 ? 1 : -1), lz = -c.d * .22; for (let i = 0; i < n; i++) { P.push(c.x + lx * Math.cos(c.rot) + lz * Math.sin(c.rot), c.y + c.a + 3.0, c.z - lx * Math.sin(c.rot) + lz * Math.cos(c.rot)); F.push(i / n + c.g); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('f', new THREE.Float32BufferAttribute(F, 1));
    const f = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute float f; uniform float uTempo; varying float a; void main(){ float t=fract(f+uTempo*.09); vec3 p=position+vec3(t*t*1.8+sin(t*9.+f)*.12,t*2.6,t*.7); a=smoothstep(0.,.15,t)*(1.-t)*.5; vec4 v=viewMatrix*vec4(p,1.); gl_PointSize=(240.+520.*t)/-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,1.,1.,smoothstep(.5,.05,d)*a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); f.frustumCulled = false; f.renderOrder = 4; G.add(f); }
  // borboletas e pólen no ar
  const nb = 26, asa = new THREE.BufferGeometry(); asa.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .05, .13, 0, .12, .11, 0, -.02, 0, 0, .0, .11, 0, -.02, .07, 0, -.1, 0, 0, .05, -.11, 0, -.02, -.13, 0, .12, 0, 0, .0, -.07, 0, -.1, -.11, 0, -.02], 3)); asa.computeVertexNormals();
  const bor = new THREE.InstancedMesh(asa, remendar(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), { chave: 'borboleta', vert: { begin_vertex: 'float bt=sin(uTempo*17.+instanceMatrix[3].x*3.)*.9; transformed.y+=abs(position.x)*bt; transformed.x*=1.-abs(bt)*.35;' } }), nb), bs = [];
  for (let i = 0; i < nb; i++) { const a = r() * 6.28, d = 14 + r() * 62; bs.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, f: r() * 9, v: .5 + r() * .5 }); bor.setColorAt(i, new THREE.Color([0xffffff, 0xffe066, 0xff9ac0, 0x8fd0ff, 0xffb066][i % 5])); } bor.frustumCulled = false; G.add(bor);
  const np = 260, pp = new Float32Array(np * 3).map(() => r()), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pol = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'uniform float uTempo; uniform vec3 uAlvo; varying float a; void main(){ vec3 L=vec3(34.,9.,34.), q=position*L+vec3(uTempo*.5,sin(uTempo*.6+position.x*40.)*.4,uTempo*.22); q=mod(q-uAlvo+L*.5,L)-L*.5+uAlvo; vec4 v=viewMatrix*vec4(q,1.); a=smoothstep(17.,9.,length(q.xz-uAlvo.xz))*(.4+.6*sin(uTempo*1.7+position.z*60.)); gl_PointSize=clamp(34./-v.z,1.5,7.); gl_Position=projectionMatrix*v; }', fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.98,.8,smoothstep(.5,.1,d)*max(a,0.)*.75); }' })); pol.frustumCulled = false; pol.renderOrder = 5; G.add(pol);
  const mm = M4(), qq = new THREE.Quaternion(), eu = new THREE.Euler();
  G.userData.tick = (t, cam) => {
    for (const h of aneis) h.quaternion.copy(cam.quaternion);
    const b = G.userData.barco; b.position.y = 2.42 + Math.sin(t * 1.1) * .03; b.rotation.z = Math.sin(t * .9) * .04;
    bs.forEach((s, i) => { const u = t * s.v + s.f, x = s.x + Math.sin(u * .7) * 3 + Math.sin(u * 1.9) * .6, z = s.z + Math.cos(u * .53) * 3, dx = Math.cos(u * .7) * 2.1, dz = -Math.sin(u * .53) * 1.6; bor.setMatrixAt(i, mm.compose(V(x, Math.max(altura(x, z), 2.3) + .8 + Math.sin(u * 2.3) * .35, z), qq.setFromEuler(eu.set(0, Math.atan2(dx, dz), 0)), V(1, 1, 1))); }); bor.instanceMatrix.needsUpdate = true;
  };
  return G;
}
