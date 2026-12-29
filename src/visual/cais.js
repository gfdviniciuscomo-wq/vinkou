// Os cais (um em cada terra, da lista TERRAS): tablado, estacas, corda e a placa. A colisão fica em regras/mundo.js.
import * as THREE from 'three';
import { altura } from '../regras/terreno.js';
import { CORRIMAO, PLACA_ILHA } from '../regras/mundo.js';
import { sorteio } from '../regras/ruido.js';
import { Obra, pintura, tela } from './materiais.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), Y = V(0, 1, 0);
const JEITO = { campo: { tabua: [0xc8955f, 0xb58658, 0xd2a26c], estaca: 0x8a6248, corda: 0xe8d6ae, topo: 0xf6ead0 }, sombria: { tabua: [0x6e5a66, 0x7d6874, 0x685462], estaca: 0x54444f, corda: 0x9a8878, topo: 0x8a7a8c }, espelhos: { tabua: [0xd9cfe6, 0xcbbfe0, 0xe6dcec], estaca: 0x9a8fc0, corda: 0xf2e6d2, topo: 0xffe2a0 } };

/** Põe o cais na obra. luzes: recebe onde vão as chamas (só na Ilha Sombria). */
export function desenharCais(obra, terra, luzes = null) {
  const c = terra.cais, j = JEITO[terra.id] || JEITO.campo, r = sorteio(41), b = new THREE.BoxGeometry(1, 1, 1), q = new THREE.Quaternion(), E = new THREE.Euler(), base = M4().makeRotationY(c.rot).setPosition(c.x, 0, c.z), em = (l, y, f) => V(l, y, f).applyMatrix4(base);
  const por = (g, x, y, z, sx, sy, sz, rx, ry, rz, cor) => obra.por(g, base.clone().multiply(M4().compose(V(x, y, z), q.setFromEuler(E.set(rx, ry, rz)), V(sx, sy, sz))), cor, { tinta: .86 + r() * .26 });
  const n = Math.round(c.comp / .4); for (let i = 0; i < n; i++) por(b, (r() - .5) * .08, c.y - .05, (i + .5) * c.comp / n, c.larg * 2 + .08 + r() * .14, .1, .36, (r() - .5) * .03, (r() - .5) * .04, 0, j.tabua[r() * 3 | 0]);
  for (const s of [-1, 1]) por(b, s * (c.larg - .25), c.y - .19, c.comp / 2, .16, .18, c.comp - .1, 0, 0, 0, j.estaca);
  // estacas dos dois lados; a corda só onde há corrimão, para o lado do barco ficar livre
  const cil = new THREE.CylinderGeometry(1, 1.12, 1, 9), topo = new THREE.CylinderGeometry(1, 1, 1, 9), k = Math.round(c.comp / 2.9), corda = terra.id === 'campo'; let ant = null;
  for (let i = 0; i <= k; i++) { const f = .25 + i * (c.comp - .5) / k, agora = []; for (const s of [-1, 1]) {
    const x = s * (c.larg + .1), p = em(x, 0, f), h = Math.max(-4.6, altura(p.x, p.z)) - .5, alto = c.y + (corda && f < CORRIMAO + 1 ? 1.02 : .5) + r() * .06; por(cil, x, (h + alto) / 2, f, .12, alto - h, .12, 0, r(), 0, j.estaca); por(topo, x, alto, f, .145, .09, .145, 0, 0, 0, j.topo); agora.push(V(x, alto - .16, f));
    if (luzes && (i === 0 || i === k || i === 2)) luzes.push(em(x, alto + .3, f)); }
    if (ant && corda && f < CORRIMAO + 1) for (const s of [0, 1]) for (const baixo of [0, .42]) { const a = ant[s].clone(), z = agora[s].clone(); a.y -= baixo; z.y -= baixo; const m = a.clone().lerp(z, .5); m.y -= .14; for (const [u, w] of [[a, m], [m, z]]) { const d = w.clone().sub(u); obra.por(new THREE.CylinderGeometry(.03, .03, d.length() * 1.03, 5), base.clone().multiply(M4().compose(u.clone().lerp(w, .5), new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()), V(1, 1, 1))), j.corda); } }
    ant = agora; }
  // cabeços onde o barco se amarra e um rolo de corda
  for (const f of [c.comp - 1.2, c.comp - 5]) { por(cil, c.lado * (c.larg - .28), c.y + .16, f, .1, .34, .1, 0, 0, 0, 0x4d4a58); por(topo, c.lado * (c.larg - .28), c.y + .35, f, .16, .08, .16, 0, 0, 0, 0x5d5a6a); }
  for (let i = 0; i < 3; i++) por(new THREE.TorusGeometry(.24 - i * .02, .045, 6, 16), -c.lado * (c.larg - .55), c.y + .05 + i * .08, c.comp - 2, 1, 1, 1, Math.PI / 2, 0, 0, j.corda);
}
/** O cais da praia, com a placa "Ilha Sombria". O da ilha é desenhado junto com ela. */
export function criarCais(terra) {
  const G = new THREE.Group(), o = new Obra(), cil = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 7); desenharCais(o, terra);
  const p = PLACA_ILHA, y = altura(p.x, p.z), m = M4().makeRotationY(p.rot).setPosition(p.x, y, p.z); for (const s of [-.62, .62]) o.por(cil(.07, .09, 1.7), M4().makeTranslation(s, .8, 0).premultiply(m), 0x5a4a63); o.por(new THREE.BoxGeometry(1.75, .86, .1), M4().makeTranslation(0, 1.35, .02).premultiply(m), 0x6e5a66);
  const t = tela(512, 252, (c, w, h) => { c.fillStyle = '#74606c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#4c3c48'; c.lineWidth = 5; for (const y of [84, 168]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 4); c.stroke(); } c.textAlign = 'center'; c.fillStyle = '#f3e6ff'; c.font = '900 66px "Baloo 2","Trebuchet MS",sans-serif'; c.fillText('Barco para a', w / 2, 74); c.fillText('Ilha Sombria', w / 2, 146); c.font = '800 44px "Baloo 2","Trebuchet MS",sans-serif'; c.fillStyle = '#d8ff7a'; c.fillText('Nível 18 ou mais', w / 2, 214); }), f = new THREE.Mesh(new THREE.PlaneGeometry(1.66, .8), pintura({ vivo: true, contorno: 0, cores: false })); f.material.map = t; f.position.set(0, 1.35, .08).applyMatrix4(m); f.rotation.y = p.rot; G.add(f);
  G.add(o.malha(pintura({ contorno: .4 }))); return G;
}
