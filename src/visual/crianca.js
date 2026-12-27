import * as THREE from 'three';
import { pintura, tela } from './materiais.js';

/** Rosto pintado: olhos grandes, sobrancelha e boca. */
function rosto(olhos) {
  return tela(512, 416, (c, w, h) => {
    const X = x => w / 2 + x * w / .264, Y = y => h - (y - .035) * h / .215, e = w / .264;
    for (const s of [-1, 1]) {
      const x = X(s * .062), y = Y(.148);
      if (olhos === 'aberto') {
        c.fillStyle = '#3a2130'; c.beginPath(); c.ellipse(x, y - 2, .0275 * e, .036 * e, 0, 0, 7); c.fill();
        c.fillStyle = '#fffdf8'; c.beginPath(); c.ellipse(x, y + 1, .0235 * e, .0315 * e, 0, 0, 7); c.fill();
        c.save(); c.clip(); const g = c.createLinearGradient(0, y - 60, 0, y + 60); g.addColorStop(0, '#4a2414'); g.addColorStop(.5, '#8a4a22'); g.addColorStop(1, '#e39a4c'); c.fillStyle = g; c.beginPath(); c.ellipse(x - s * 5, y + 3, .0195 * e, .0275 * e, 0, 0, 7); c.fill();
        c.fillStyle = '#26121a'; c.beginPath(); c.ellipse(x - s * 5, y, .0105 * e, .0155 * e, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(40,16,30,.32)'; c.fillRect(x - 70, y - 80, 140, 34); c.restore();
        c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - s * 5 - 13, y - 21, 12, 15, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x - s * 5 + 13, y + 24, 6.5, 0, 7); c.fill();
        c.strokeStyle = '#3a2130'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + 14, .033 * e, -2.45 + (s < 0 ? -.12 : .12), -.7 + (s < 0 ? -.12 : .12)); c.stroke();
      } else { c.strokeStyle = '#3a2130'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.arc(x, y - 8, .026 * e, .35, Math.PI - .35); c.stroke(); }
      c.strokeStyle = '#5b3324'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s * .02 * e, Y(.2)); c.quadraticCurveTo(x + s * .004 * e, Y(.21), x + s * .026 * e, Y(.198)); c.stroke();
    }
    c.fillStyle = '#7c2f33'; c.beginPath(); c.moveTo(X(-.024), Y(.088)); c.quadraticCurveTo(X(0), Y(.082), X(.024), Y(.088)); c.quadraticCurveTo(X(.014), Y(.062), X(0), Y(.062)); c.quadraticCurveTo(X(-.014), Y(.062), X(-.024), Y(.088)); c.fill();
    c.save(); c.clip(); c.fillStyle = '#f28a86'; c.beginPath(); c.ellipse(X(0), Y(.062), 26, 18, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(X(-.02), Y(.09), .04 * e, 9); c.restore();
    c.strokeStyle = '#6b2c30'; c.lineWidth = 5; c.beginPath(); c.moveTo(X(-.026), Y(.0895)); c.quadraticCurveTo(X(0), Y(.082), X(.026), Y(.0895)); c.stroke();
  });
}
const suaviza = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-v * dt));

export class Crianca {
  constructor(S) {
    this.obj = new THREE.Group(); const mat = pintura({ contorno: .55, vivo: true }), J = this.j = {};
    const junta = (n, pai, x, y, z, geo) => { const g = new THREE.Group(); g.position.set(x, y, z); if (geo) { const m = new THREE.Mesh(S[geo], mat); m.castShadow = m.receiveShadow = true; g.add(m); } pai.add(g); return J[n] = g; };
    const c = junta('corpo', this.obj, 0, .505, 0); junta('tronco', c, 0, 0, 0, 'tronco'); junta('cabeca', J.tronco, 0, .4, 0, 'cabeca');
    for (const [L, s] of [['E', 1], ['D', -1]]) { junta('braco' + L, J.tronco, s * .125, .3, 0, 'braco' + L); junta('mao' + L, J['braco' + L], 0, -.14, 0, 'mao' + L); junta('coxa' + L, c, s * .066, 0, 0, 'coxa'); junta('canela' + L, J['coxa' + L], 0, -.215, 0, 'canela'); }
    junta('l1', J.tronco, .05, .33, -.05, 'ponta'); junta('l2', J.tronco, .1, .335, -.03, 'ponta'); J.l1.scale.setScalar(1.15);
    const cris = new THREE.Mesh(new THREE.OctahedronGeometry(.021).scale(1, 1.3, .8), new THREE.MeshStandardMaterial({ color: 0x5ff0f0, emissive: 0x27c4dd, emissiveIntensity: 1.1, roughness: .15, flatShading: true })); cris.position.set(.05, -.105, 0); cris.rotation.y = Math.PI / 2; J.maoE.add(cris); this.cristal = cris;
    this.tex = { aberto: rosto('aberto'), fechado: rosto('fechado') };
    this.rosto = new THREE.Mesh(S.rosto, new THREE.MeshToonMaterial({ map: this.tex.aberto, gradientMap: mat.gradientMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.rosto.receiveShadow = true; J.cabeca.add(this.rosto);
    this.fase = 0; this.v = 0; this.ar = 0; this.amassa = 0; this.pisca = 2; this.inclina = 0; this.rumoA = 0; this.t = 0;
  }
  pousar(f) { this.amassa = Math.min(1, f / 9); }
  atualizar(e, dt) {
    this.t += dt; const J = this.j, vel = Math.hypot(e.vxr || 0, e.vzr || 0); this.v = suaviza(this.v, vel, 12, dt); this.ar = suaviza(this.ar, e.noChao ? 0 : 1, 16, dt); this.amassa = suaviza(this.amassa, 0, 9, dt);
    const v = this.v, corre = Math.min(1, Math.max(0, (v - 2.6) / 1.9)), anda = Math.min(1, v / 1.4), passada = 1.15 + corre * 1.05; this.fase += v / passada * Math.PI * dt;
    let dr = e.rumo - this.rumoA; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); this.rumoA = e.rumo; this.inclina = suaviza(this.inclina, dt > 0 ? THREE.MathUtils.clamp(-dr / dt * .035 * corre, -.2, .2) : 0, 8, dt);
    const s = Math.sin(this.fase), k = 1 - this.ar, resp = Math.sin(this.t * 2.1), amp = anda * (.5 + corre * .5);
    J.corpo.position.y = .505 + Math.abs(Math.cos(this.fase)) * (.018 + corre * .042) * anda * k - (corre * .025) - this.amassa * .1 + resp * .003; J.corpo.rotation.set(corre * .2 * k + (e.vy < 0 ? .08 : -.05) * this.ar, 0, this.inclina);
    J.tronco.rotation.y = -s * .16 * amp; J.tronco.scale.set(1 + this.amassa * .06, 1 + resp * .008 - this.amassa * .08, 1 + this.amassa * .06);
    J.cabeca.rotation.set(-corre * .14 + resp * .015 - (1 - anda) * .02 + this.ar * (e.vy > 0 ? -.15 : .18), s * .1 * amp + (1 - anda) * Math.sin(this.t * .55) * .22, Math.sin(this.t * .8) * .025 * (1 - anda) - this.inclina * .5);
    for (const [L, q] of [['E', 1], ['D', -1]]) {
      const f = this.fase + (q > 0 ? 0 : Math.PI), p = Math.sin(f), dobra = Math.max(0, -Math.cos(f)); // perna: coxa vai e volta, joelho dobra quando a perna volta para a frente
      const cx = -p * (.42 + corre * .42) * anda, jo = (dobra * (.55 + corre * .95) + .08) * anda;
      J['coxa' + L].rotation.x = cx * k + this.ar * (q > 0 ? -.95 : -.15) - this.amassa * .75; J['canela' + L].rotation.x = jo * k + this.ar * (q > 0 ? 1.15 : .65) + this.amassa * 1.35;
      J['braco' + L].rotation.set(p * (.4 + corre * .6) * anda * k - this.ar * .5 + corre * .1, 0, q * (.2 + corre * .06 + this.ar * 1.05 + resp * .012)); J['mao' + L].rotation.x = -(.12 + corre * 1.25 * k + this.ar * .5) * (anda * .85 + .15) - .06;
    }
    const w = Math.min(1.25, v * .26) + Math.max(0, -e.vy) * .08 * this.ar; J.l1.rotation.set(.62 + w + Math.sin(this.t * 7) * .07 * (.3 + anda), 0, -.12 + Math.sin(this.t * 5.3) * .08 * anda); J.l2.rotation.set(.5 + w * .9 + Math.sin(this.t * 6.3 + 1) * .09 * (.3 + anda), .2, .16 + Math.sin(this.t * 4.7) * .08 * anda);
    this.pisca -= dt; this.rosto.material.map = this.pisca < .12 ? this.tex.fechado : this.tex.aberto; if (this.pisca < 0) this.pisca = 1.8 + Math.random() * 3;
    this.cristal.material.emissiveIntensity = 1 + Math.sin(this.t * 2.4) * .35;
    this.obj.position.set(e.x, e.y, e.z); this.obj.rotation.y = e.rumo;
  }
}
