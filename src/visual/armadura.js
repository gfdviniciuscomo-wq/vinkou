// A armadura da forma Lendária (nível 120): peças que encaixam por cima do corpo da Ultra. Nada de modelo novo para baixar: tudo é feito aqui.
// A chapa que veste perna, braço e peito é tirada do próprio corpo (casca), e os frisos dourados seguem o contorno dele (friso): por isso encaixa sem sobrar nem entrar.
// Cada peça tem nome, lugar final e de onde vem voando. A cena (evolucao.js) manda em quanto cada uma já encaixou; na luta ficam todas no lugar.
import * as THREE from 'three';
import { mergeVertices } from '../../lib/utils/BufferGeometryUtils.js';
import { buscarModelo } from './vinkou.js';
import { FICHA, montarGeral } from './armadura-desenhos.js';
const M = THREE.MathUtils, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), COR = h => new THREE.Color(h);

// ---------- ferramentas ----------
/** leve: na luta e no mundo ela é pequena na tela, então aros e placas têm bem menos triângulos. Na cena de evolução vai no capricho. */
let leve = false; const lados = (n, min) => leve ? Math.max(min, Math.round(n * .42)) : n;
export const toro = (r, g, a = 8, b = 44) => new THREE.TorusGeometry(r, g, leve ? 4 : a, lados(b, 12)), meiaBola = r => new THREE.SphereGeometry(r, lados(30, 14), lados(14, 6), 0, TAU, 0, Math.PI * .46);
/** Os triângulos do corpo, uma vez por modelo, com o nome do material. */
const corpos = new Map();
async function corpoDe(id, forma) {
  const k = id + forma; if (corpos.has(k)) return corpos.get(k); const base = await buscarModelo(id, forma), T = []; base.updateMatrixWorld(true);
  base.traverse(o => { if (!o.isMesh) return; const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index, n = (I ? I.count : P.count) / 3, nome = o.material.name; for (let t = 0; t < n; t++) { const p = [], q = []; for (let j = 0; j < 3; j++) { const i = I ? I.getX(t * 3 + j) : t * 3 + j; p.push(V().fromBufferAttribute(P, i)); q.push(V().fromBufferAttribute(N, i)); } T.push({ p, q, nome, c: V().add(p[0]).add(p[1]).add(p[2]).divideScalar(3) }); } });
  corpos.set(k, T); return T;
}
/** Chapa: os triângulos que passam no teste, empurrados para fora. Os pontos no mesmo lugar andam juntos, para não abrir fresta. */
export function casca(T, teste, fora) {
  const L = T.filter(t => teste(t.c, t.nome)), k = p => `${Math.round(p.x * 700)},${Math.round(p.y * 700)},${Math.round(p.z * 700)}`, soma = new Map(); for (const t of L) for (let j = 0; j < 3; j++) { const c = k(t.p[j]); let s = soma.get(c); if (!s) soma.set(c, s = V()); s.add(t.q[j]); }
  const P = [], N = []; for (const t of L) for (let j = 0; j < 3; j++) { const n = soma.get(k(t.p[j])).clone().normalize(), f = typeof fora === 'function' ? fora(t.p[j], n) : fora, p = t.p[j].clone().addScaledVector(n, f); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
/** Friso: corta o corpo num plano e passa um tubo pelo contorno perto do centro dado. */
export function friso(T, centro, normal, alcance, grosso, fora, quem = () => true) {
  const n = normal.clone().normalize(), seg = []; centro = centro.clone(); for (const t of T) { if (!quem(t.nome, t.c) || t.c.distanceTo(centro) > alcance * 1.6) continue; const d = t.p.map(p => p.clone().sub(centro).dot(n)), x = []; for (let j = 0; j < 3; j++) { const a = d[j], b = d[(j + 1) % 3]; if (a * b < 0) x.push(t.p[j].clone().lerp(t.p[(j + 1) % 3], a / (a - b))); } if (x.length === 2) seg.push(x[0], x[1]); }
  { const m = V(); let q = 0; for (const p of seg) if (p.distanceTo(centro) < alcance) { m.add(p); q++; } if (q) centro.lerp(m.divideScalar(q), .9); } // o meio de verdade do contorno
  const u = Math.abs(n.y) > .9 ? V(1, 0, 0) : V(0, 1, 0).cross(n).normalize(), w = n.clone().cross(u), R = new Array(40).fill(0); for (const p of seg) { const q = p.clone().sub(centro), a = Math.atan2(q.dot(w), q.dot(u)), r = q.length(); if (r > alcance) continue; const i = Math.floor((a + Math.PI) / TAU * 40) % 40; R[i] = Math.max(R[i], r); }
  for (let v = 0; v < 6; v++) for (let i = 0; i < 40; i++) if (!R[i]) R[i] = (R[(i + 39) % 40] + R[(i + 1) % 40]) / ((R[(i + 39) % 40] ? 1 : 0) + (R[(i + 1) % 40] ? 1 : 0) || 1); for (let v = 0; v < 3; v++) { const q = [...R]; for (let i = 0; i < 40; i++) R[i] = (q[(i + 39) % 40] + q[i] * 2 + q[(i + 1) % 40]) / 4; }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(R.map((r, i) => { const a = (i + .5) / 40 * TAU - Math.PI; return centro.clone().addScaledVector(u, C(a) * (r + fora)).addScaledVector(w, S(a) * (r + fora)); }), true), lados(72, 26), grosso, leve ? 4 : 8, true);
}
/** Lâmina facetada e curva: chifre, espinho, pena de cristal, ponta do tridente. Nasce na origem e cresce para +Y, entortando para +X. */
export function lamina({ longo, largo, grosso = .3, curva = 0, dobra = 0, cheio = .3, passos = 14 }) {
  const P = [], K = [], I = []; for (let i = 0; i <= passos; i++) { const s = i / passos, w = largo * (s < cheio ? M.lerp(.55, 1, M.smoothstep(s, 0, cheio)) : (1 - ((s - cheio) / (1 - cheio)) ** 1.5)) + 1e-4, x = curva * longo * s * s, z = dobra * longo * s * s, y = longo * s * (1 - .25 * Math.abs(curva) * s); for (const [a, b] of [[-1, 0], [-.15, 1], [1, 0], [-.15, -1]]) { P.push(x + a * w, y, z + b * w * grosso); K.push(s); } }
  for (let i = 0; i < passos; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); } I.push(0, 1, 2, 0, 2, 3);
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
/** Placa curva: contorno (meia volta espelhada), espessura, e quanto ela abraça o corpo. */
export function placa(pontos, { grosso = .012, abraca = 1.2, chanfro = .006, escala = 1 } = {}) {
  const s = new THREE.Shape(), l = [...pontos, ...pontos.slice(0, -1).reverse().slice(0, pontos[0][0] ? undefined : -1).map(([x, y]) => [-x, y])]; const c = new THREE.SplineCurve([]); void c; l.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x * escala, y * escala));
  const g = new THREE.ExtrudeGeometry(s, { depth: grosso, bevelEnabled: true, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: leve ? 1 : 2, curveSegments: 6 }), h = subdivide(g, leve ? 0 : 2), p = h.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - abraca * x * x - .25 * abraca * y * y); } const j = mergeVertices(h, 1e-4); j.computeVertexNormals(); return j; // bordas macias
}
/** Mais triângulos nas placas, para a curva ficar lisa. */
function subdivide(g, vezes = 2) { let P = [...(g.index ? g.toNonIndexed() : g).attributes.position.array]; for (let v = 0; v < vezes; v++) { const Q = []; for (let i = 0; i < P.length; i += 9) { const a = P.slice(i, i + 3), b = P.slice(i + 3, i + 6), c = P.slice(i + 6, i + 9), m = (p, q) => p.map((x, k) => (x + q[k]) / 2), d = m(a, b), e = m(b, c), f = m(c, a); Q.push(...a, ...d, ...f, ...d, ...b, ...e, ...f, ...e, ...c, ...d, ...e, ...f); } P = Q; } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return h; }
export const gota = (w, h, n = leve ? 9 : 14) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n; return [w * S(Math.PI * a ** .72) ** .9 * (1 - .12 * a), h * (.5 - a)]; }); // redonda em cima, ponta embaixo
const junta = l => { const P = [], N = []; for (const [g, m] of l) { const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m); if (!q.attributes.normal) q.computeVertexNormals(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; };
export const mt = (p, r = [0, 0, 0], s = 1) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));

// ---------- materiais ----------
const tempoDaCena = { value: 0 };
/** metal: chapa escura com brilho que passa. ouro: friso. cristal: luz por dentro, mais forte na ponta. energia: asa, transparente e somando luz. */
export function materiais(c, brilho = { value: 0 }, relogio = tempoDaCena) {
  const metal = new THREE.MeshStandardMaterial({ color: c.metal, metalness: .72, roughness: .26, envMapIntensity: 1.5 }), ouro = new THREE.MeshStandardMaterial({ color: c.ouro, metalness: .9, roughness: .2, envMapIntensity: 1.7, emissive: COR(c.ouro).multiplyScalar(.16) });
  const passa = (m, forca) => { m.onBeforeCompile = s => { s.uniforms.uT = relogio; s.uniforms.uB = brilho; s.uniforms.uL = { value: COR(c.luz) }; s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = 'uniform float uT,uB; uniform vec3 uL; varying vec3 vO;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 vv=normalize(vViewPosition), nn=normalize(normal); float f=pow(1.-abs(dot(nn,vv)),3.); float k=fract((vO.y*.9+vO.x*.35)-uT*.32); float r=smoothstep(.05,0.,abs(k-.5)); outgoingLight+=uL*(f*.5+r*.5)*${forca.toFixed(2)}+(uL*1.6+.4)*uB; }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'armadura' + forca; return m; };
  passa(metal, 1); passa(ouro, .45);
  const luz = (op, soma) => new THREE.ShaderMaterial({ transparent: true, depthWrite: !soma, side: THREE.DoubleSide, blending: soma ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uT: relogio, uB: brilho, a: { value: COR(c.funda) }, b: { value: COR(c.luz) }, op: { value: op }, soma: { value: soma ? 1 : 0 }, abre: { value: 1 } }, vertexShader: 'attribute float s; uniform float abre; varying float k; varying vec3 n,v; void main(){ k=s; n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position*vec3(1.,abre,1.),1.); v=-p.xyz; gl_Position=projectionMatrix*p; }',
    fragmentShader: `uniform vec3 a,b; uniform float uT,uB,op,soma; varying float k; varying vec3 n,v; void main(){ float d=abs(dot(normalize(n),normalize(v))), f=pow(1.-d,1.6), o=.5+.5*sin(k*16.-uT*5.); vec3 c=mix(a,b,clamp(k*k*.8+f*.35,0.,1.))*(.6+.5*d)+b*(f*.35+o*.14*k)+vec3(1.)*pow(d,18.)*.35+(b+.4)*uB; gl_FragColor=vec4(c,clamp(op*(soma>.5?.35+.5*f+.3*k:1.),0.,1.)); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` });
  return { metal, ouro, cristal: luz(1, false), asa: luz(.5, true), brilho };
}

// ---------- os desenhos ----------
const DESENHO = { verdade: { cores: { metal: 0x12309a, ouro: 0xffbe3c, funda: 0x0c49c8, luz: 0x8ff4ff }, montar: montarVerdade } };
for (const id in FICHA) DESENHO[id] = { cores: FICHA[id].cores, montar: montarGeral(id) };
export const temArmadura = id => id in DESENHO;

function montarVerdade(T, m, peca) {
  const pele = n => /_pele|_armadura|_metal/.test(n), so = (...l) => n => l.some(x => n.endsWith(x)), Y = V(0, 1, 0);
  // pernas: bota de chapa até o joelho, friso em cima e embaixo, joelheira em gota e barbatana que abre para trás
  for (const L of [{ n: 'pernaE', x: .19, z: .12, j: [.172, .45, .262], v: 1 }, { n: 'pernaD', x: -.2, z: -.05, j: [-.222, .425, .118], v: -1 }]) {
    const g = peca(L.n, [L.v * 1.5, -.5, .6], [L.v * .2, .3, .05]), perto = c => Math.sign(c.x) === L.v && Math.abs(c.x) > .1 && Math.abs(c.x) < .36; g.add(m.malha(casca(T, (c, n) => perto(c) && c.y > .1 && c.y < .5 && pele(n) && (c.z < .3), p => .02 + .012 * M.smoothstep(p.y, .3, .47)), 'metal'));
    for (const [y, gr, f] of [[.16, .013, .026], [.35, .008, .026], [.468, .014, .03]]) { const zc = L.v > 0 ? .12 : M.lerp(-.09, .0, y / .5); g.add(m.malha(friso(T, V(L.x, y, zc), V(0, 1, L.v > 0 ? 0 : -.2), L.v > 0 ? .13 : .14, gr, f, (n, c) => Math.sign(c.x) === L.v && Math.abs(c.x) > .085 && Math.abs(c.z - zc) < .12 && so('_pele', '_agua')(n)), 'ouro')); }
    const J = L.j; g.add(m.malha(placa(gota(.075, .24), { abraca: 3.2 }), 'ouro', mt(J, [-.12, L.v * .12, Math.PI])), m.malha(placa(gota(.055, .185), { abraca: 3.2 }), 'metal', mt([J[0], J[1] - .002, J[2] + .014], [-.12, L.v * .12, Math.PI])), m.malha(lamina({ longo: .1, largo: .02, grosso: .7 }), 'cristal', mt([J[0], J[1] - .05, J[2] + .03], [.12, 0, 0])));
    for (const [y, l, a] of [[.42, .27, -.95], [.32, .2, -1.15], [.24, .14, -1.3]]) g.add(m.malha(lamina({ longo: l, largo: l * .17, grosso: .25, curva: .35 * -L.v, dobra: -.25 }), l > .2 ? 'ouro' : 'cristal', mt([L.x + L.v * .07, y, (L.v > 0 ? .1 : -.05) - .02], [-.5, 0, L.v * a])));
  }
  { // cintura: cinto com pedra e saiote de placas
    const g = peca('cintura', [0, -.4, 1.8], [0, .75, .05]); g.add(m.malha(friso(T, V(0, .835, .0), Y, .2, .02, .02, so('_agua', '_armadura')), 'ouro'), m.malha(friso(T, V(0, .872, .0), Y, .2, .009, .018, so('_agua', '_armadura')), 'metal'));
    g.add(m.malha(placa(gota(.062, .16), { abraca: 2 }), 'ouro', mt([0, .82, .165], [0, 0, 0])), m.malha(new THREE.OctahedronGeometry(.036, 0), 'pedra', mt([0, .84, .19], [0, 0, 0], [1, 1.35, .7])));
    for (const s of [1, -1]) for (const [a, l, w] of [[.62, .34, .085], [1.25, .4, .1], [1.95, .36, .095]]) { const r = .2, p = [S(a) * r * s, .665, C(a) * r * .85 + .01], ro = [-.42, a * s, 0]; g.add(m.malha(placa(gota(w, l), { abraca: 1.6 }), 'ouro', mt(p, ro)), m.malha(placa(gota(w * .76, l * .8), { abraca: 1.6 }), 'metal', mt([p[0] * 1.07, p[1] + .008, p[2] * 1.07 + .004], ro))); }
  }
  { // peito: couraça, gola em V e o coração de água
    const g = peca('peito', [0, .3, 2.2], [0, 1.03, .1]); g.add(m.malha(casca(T, (c, n) => n.endsWith('_armadura') && c.y > .9 && c.y < 1.17 && Math.abs(c.x) < .2 && c.z > -.14, .026), 'metal'));
    for (const s of [1, -1]) { g.add(m.malha(lamina({ longo: .27, largo: .034, grosso: .5, curva: -.42 * s, dobra: -.25 }), 'ouro', mt([.012 * s, .885, .175], [-.1, 0, -.95 * s])), m.malha(lamina({ longo: .2, largo: .026, grosso: .5, curva: -.2 * s, dobra: -.3 }), 'ouro', mt([.03 * s, 1.085, .175], [-.35, 0, -.98 * s])), m.malha(lamina({ longo: .13, largo: .018, grosso: .5, curva: -.3 * s, dobra: -.2 }), 'cristal', mt([.05 * s, .985, .19], [-.1, 0, -1.15 * s]))); }
    g.add(m.malha(placa(gota(.066, .2), { abraca: 1.5 }), 'ouro', mt([0, 1.03, .178], [-.1, 0, Math.PI])), m.malha(new THREE.OctahedronGeometry(.05, 0), 'pedra', mt([0, 1.018, .212], [-.1, 0, 0], [.8, 1.35, .55])));
    g.add(m.malha(friso(T, V(0, 1.185, -.02), V(0, 1, .25), .15, .014, .03, so('_agua')), 'ouro'));
  }
  // ombros: três conchas uma sobre a outra e espinhos de cristal
  for (const s of [1, -1]) {
    const o = [.245 * s, 1.135, .02], g = peca(s > 0 ? 'ombroE' : 'ombroD', [s * 2, .9, .2], [.25 * s, 1.14, 0]), concha = (r, y, x, esc, gi) => { const h = meiaBola(r); return [m.malha(h, 'metal', mt([o[0] + x * s, o[1] + y, o[2]], [0, 0, gi * s], esc)), m.malha(toro(r * .985, .0115, 8, 44).rotateX(Math.PI / 2).translate(0, r * .13, 0), 'ouro', mt([o[0] + x * s, o[1] + y, o[2]], [0, 0, gi * s], esc))]; };
    g.add(m.malha(casca(T, (c, n) => Math.sign(c.x) === s && Math.abs(c.x) > .165 && Math.abs(c.x) < .36 && c.y > 1.0 && c.y < 1.25 && n.endsWith('_armadura'), .012), 'metal'), ...concha(.128, .0, .03, [1.05, .78, 1.1], -.62), ...concha(.108, .062, .0, [1.05, .8, 1.05], -.42));
    for (const [x, y, z, l, a, b] of [[.06, .135, .0, .36, -.42, -.12], [.105, .1, .03, .27, -.85, .1], [.1, .1, -.05, .25, -.75, -.5]]) g.add(m.malha(lamina({ longo: l, largo: l * .125, grosso: .55, curva: .34 * -s }), 'cristal', mt([o[0] + x * s, o[1] + y, o[2] + z], [b, 0, a * s])), m.malha(toro(l * .11, .009, 6, 20).rotateX(Math.PI / 2), 'ouro', mt([o[0] + x * s, o[1] + y + .005, o[2] + z], [b, 0, a * s])));
  }
  // braços: manopla de chapa com barbatana. O da lança (x < 0) está dobrado para a frente; o outro, aberto
  for (const L of [{ n: 'bracoE', a: V(.345, .955, .13), b: V(.33, 1.0, .2), s: 1 }, { n: 'bracoD', a: V(-.4, .97, .1), b: V(-.46, .89, .2), s: -1 }]) {
    const g = peca(L.n, [L.s * 1.9, -.1, 1], [L.a.x, L.a.y, L.a.z]), e = L.b.clone().sub(L.a).normalize(); g.add(m.malha(casca(T, (c, n) => Math.sign(c.x) === L.s && Math.abs(c.x) > .28 && c.y > .84 && c.y < (L.s > 0 ? 1.0 : 1.07) && c.z > -.02 && c.z < (L.s > 0 ? .17 : .19) && pele(n) && !/_metal/.test(n), .017), 'metal'));
    for (const [k, gr] of [[-.055, .013], [.05, .011]]) g.add(m.malha(friso(T, L.a.clone().addScaledVector(e, k), e, .085, gr, .022, so('_pele', '_armadura')), 'ouro')); for (const [k, l] of [[-.02, .24], [.02, .17]]) { const p = L.a.clone().addScaledVector(e, k); g.add(m.malha(lamina({ longo: l, largo: l * .15, grosso: .25, curva: .4 * -L.s, dobra: -.35 }), k < 0 ? 'ouro' : 'cristal', mt([p.x + L.s * .045, p.y + .02, p.z - .01], [-.6, 0, -1.0 * L.s]))); }
  }
  { // coroa: testeira, chifres que varrem para trás e a pedra
    const g = peca('coroa', [0, 1.9, .3], [0, 1.4, .05]), h = V(0, 1.385, .005); g.add(m.malha(friso(T, h, V(0, 1, .22), .2, .017, .012, so('_agua')), 'ouro'));
    g.add(m.malha(placa(gota(.05, .17), { abraca: 2.5 }), 'ouro', mt([0, 1.42, .165], [-.3, 0, Math.PI])), m.malha(new THREE.OctahedronGeometry(.032, 0), 'pedra', mt([0, 1.41, .187], [-.3, 0, 0], [.8, 1.4, .6])), m.malha(lamina({ longo: .3, largo: .034, grosso: .6, dobra: -.25 }), 'cristal', mt([0, 1.47, .13], [-.12, 0, 0])));
    for (const s of [1, -1]) for (const [x, y, z, l, a, b, c, q] of [[.075, 1.44, .125, .2, -.3, -.2, .1, 'ouro'], [.13, 1.42, .07, .4, -.62, -.35, -.5, 'ouro'], [.15, 1.37, .03, .3, -1.02, -.45, -.45, 'cristal'], [.145, 1.3, .06, .17, -2.2, .1, .3, 'ouro']]) g.add(m.malha(lamina({ longo: l, largo: l * .062 + .01, grosso: .85, curva: c * s, dobra: -.32 }), q, mt([x * s, y, z], [b, 0, a * s])));
  }
  { // asas de água: três penas de cristal de cada lado, com luz por dentro, e o anel dourado
    const g = peca('asas', [0, 1, -2.6], [0, 1.15, -.28]); g.add(m.malha(toro(.2, .016, 10, 60), 'ouro', mt([0, 1.12, -.31])), m.malha(toro(.155, .007, 8, 50), 'pedra', mt([0, 1.12, -.31])));
    for (const s of [1, -1]) [[1.12, -.42, .3], [1.2, -.86, .22], [1.02, -1.28, .12], [.8, -1.72, .0], [.58, -2.15, -.1]].forEach(([l, a, c], i) => { const p = [.13 * s, 1.17 - i * .035, -.32 - i * .012], r = [-.22, -.3 * s, a * s]; const asa = new THREE.Group(); asa.userData.pena = { s, i, r }; asa.position.set(...p); asa.rotation.set(...r, 'YXZ'); asa.add(m.malha(lamina({ longo: l, largo: l * .105, grosso: .22, curva: c * s, cheio: .42, passos: 20 }), 'asa'), m.malha(lamina({ longo: l * .93, largo: l * .042, grosso: .5, curva: c * s, cheio: .42, passos: 20 }), 'cristal'), m.malha(lamina({ longo: l * .3, largo: l * .062, grosso: .55, curva: c * s * .3, cheio: .35 }), 'ouro')); g.add(asa); });
  }
  { // a lança vira tridente
    const g = peca('tridente', [-1.6, 1.6, 1.2], [-.5, 1.3, .24]), b = V(-.497, 1.215, .235), i = mt([b.x, b.y, b.z], [.06, 0, .035]), w = new THREE.Group(); w.applyMatrix4(i); g.add(w);
    w.add(m.malha(toro(.034, .013, 8, 24).rotateX(Math.PI / 2), 'ouro', mt([0, 0, 0])), m.malha(new THREE.OctahedronGeometry(.036, 0), 'pedra', mt([0, .03, .035], [0, 0, 0], [.8, 1.2, .7])), m.malha(lamina({ longo: .62, largo: .046, grosso: .4, cheio: .35 }), 'cristal', mt([0, .04, 0])));
    for (const s of [1, -1]) w.add(m.malha(lamina({ longo: .16, largo: .02, grosso: .8, curva: -.25 * s }), 'ouro', mt([.0, .0, 0], [0, 0, -1.05 * s])), m.malha(lamina({ longo: .44, largo: .036, grosso: .45, curva: -.13 * s, cheio: .3 }), 'cristal', mt([.115 * s, .055, 0], [0, 0, -.16 * s])), m.malha(lamina({ longo: .09, largo: .014, grosso: .7, curva: .3 * s }), 'ouro', mt([.115 * s, .06, 0], [0, 0, -2.3 * s])));
  }
}
/** Ordem de encaixe na cena. */
export const ORDEM = ['pernaE', 'pernaD', 'cintura', 'bracoE', 'bracoD', 'peito', 'ombroE', 'ombroD', 'tridente', 'coroa', 'asas'];
/** A Ultra tem 1,80 m; a Lendária, sempre de 15 a 20 cm a mais (dono, 29/12). */
export const TAMANHO = 1.105;

/** Uma armadura pronta. obj: vai dentro do corpo do Vinkou. pecas[nome].k: 0 longe, 1 no lugar. */
export async function armaduraDe(id, forma = 'ultra', poucos = false) {
  const D = DESENHO[id]; if (!D) return null; const T = await corpoDe(id, forma), mats = materiais(D.cores), obj = new THREE.Group(), pecas = {}, pedra = new THREE.MeshStandardMaterial({ color: COR(D.cores.luz), emissive: COR(D.cores.luz), emissiveIntensity: 1.1, metalness: .1, roughness: .12, flatShading: true });
  const m = { malha(g, q, matriz) { if ((q === 'cristal' || q === 'asa') && !g.attributes.s) g.setAttribute('s', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(.5), 1)); const o = new THREE.Mesh(g, q === 'pedra' || q === 'luz' ? pedra : mats[q]); if (matriz) { o.applyMatrix4(matriz); } o.castShadow = q !== 'asa' && q !== 'cristal'; o.renderOrder = q === 'asa' ? 7 : q === 'cristal' ? 6 : 0; o.frustumCulled = false; return o; } };
  leve = poucos; try { D.montar(T, m, (nome, vem, meio) => { const g = new THREE.Group(), fora = new THREE.Group(); fora.position.set(...meio); g.position.set(...meio.map(x => -x)); fora.add(g); obj.add(fora); pecas[nome] = { nome, g: fora, meio: V(...meio), vem: V(...vem), k: 1 }; return g; }); } finally { leve = false; }
  const penas = []; obj.traverse(o => { if (o.userData.pena) penas.push(o); });
  return { obj, pecas, mats, pedra, abre: 1, brilho: 0, atualizar(t, dt) { tempoDaCena.value = t; mats.brilho.value = this.brilho; pedra.emissiveIntensity = 1 + .35 * S(t * 3) + this.brilho * 2; for (const p of penas) { const { s, i, r } = p.userData.pena, a = M.clamp(this.abre * 1.5 - i * .12, 0, 1); p.rotation.set(r[0] + S(t * 1.7 - i * .5) * .05, r[1] + S(t * 1.7 - i * .5) * .07 * s, r[2] * M.lerp(.12, 1, a) + S(t * 1.3 + i) * .025 * s, 'YXZ'); p.scale.setScalar(Math.max(.001, M.lerp(.35, 1, a))); } } };
}

/** A armadura inteira já encaixada, para o jogo: poucas malhas (uma por material), sem peça solta. Cada asa é um grupo que bate devagar. */
export async function armaduraJunta(id) {
  const A = await armaduraDe(id, 'ultra', true); if (!A) return null; const L = { corpo: {}, asaE: {}, asaD: {} }, tipo = new Map([[A.mats.metal, 'metal'], [A.mats.ouro, 'ouro'], [A.mats.cristal, 'cristal'], [A.mats.asa, 'asa'], [A.pedra, 'pedra']]); A.abre = 1; A.atualizar(0, 0); A.obj.updateMatrixWorld(true);
  A.obj.traverse(o => { if (!o.isMesh) return; let onde = 'corpo'; for (let q = o; q; q = q.parent) if (q.userData.pena) onde = q.userData.pena.s > 0 ? 'asaE' : 'asaD'; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), t = tipo.get(o.material); ((L[onde][t] ??= [])).push(g); o.geometry.dispose(); });
  for (const m of [A.mats.metal, A.mats.ouro, A.mats.cristal, A.mats.asa, A.pedra]) m.dispose();
  const G = new THREE.Group(); for (const onde in L) { const g = new THREE.Group(); g.name = onde; g.userData.asa = onde === 'corpo' ? 0 : onde === 'asaE' ? 1 : -1; for (const t in L[onde]) { const P = [], N = [], K = [], l = L[onde][t]; for (const q of l) { for (const v of q.attributes.position.array) P.push(v); for (const v of q.attributes.normal.array) N.push(v); const s = q.attributes.s; for (let i = 0; i < q.attributes.position.count; i++) K.push(s ? s.getX(i) : .5); q.dispose(); } const j = new THREE.BufferGeometry(); j.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); j.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (t === 'cristal' || t === 'asa') j.setAttribute('s', new THREE.Float32BufferAttribute(K, 1)); const m = new THREE.Mesh(j, PROVISORIO); m.name = 'arm_' + t; m.userData.arm = t; m.userData.id = id; m.renderOrder = t === 'asa' ? 7 : t === 'cristal' ? 6 : 0; g.add(m); } if (g.children.length) G.add(g); }
  corpos.clear(); return G;
}
const PROVISORIO = new THREE.MeshBasicMaterial();
/** Os materiais da armadura de um Vinkou: brilham junto quando ele leva pancada ou se transforma. u: os uniformes dele. */
export function vestirArmadura(id, u, tempo) {
  const c = DESENHO[id].cores, brilho = { get value() { return u.uSil.value * 1.1 + u.uFlash.value * .5; } }, m = materiais(c, brilho, tempo); m.pedra = new THREE.MeshStandardMaterial({ color: COR(c.luz), emissive: COR(c.luz), emissiveIntensity: 1.1, metalness: .1, roughness: .12, flatShading: true }); return m;
}
