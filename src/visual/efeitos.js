import * as THREE from 'three';
import { altura, nivelAgua } from '../regras/terreno.js';
import { chao } from '../regras/colisao.js';
import { tela } from './materiais.js';

/** Poeirinha, gotas e brilhos: um punhado de quadradinhos reaproveitados. */
export class Efeitos {
  constructor(cena) {
    const n = this.n = 120, t = tela(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.6, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: .8 }), n); this.m.frustumCulled = false; this.m.renderOrder = 6; this.p = Array.from({ length: n }, () => ({ v: 0 })); this.i = 0; for (let i = 0; i < n; i++) this.m.setColorAt(i, new THREE.Color(1, 1, 1)); cena.add(this.m);
    // sombra redonda sob os pés: ajuda a ler a altura do pulo
    const s = tela(64, 64, c => { const g = c.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(20,24,60,.6)'); g.addColorStop(1, 'rgba(20,24,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    this.sombras = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: s, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 3; cena.add(m); return m; });
  }
  soltar(x, y, z, q, cor, { vel = 1, sobe = .6, tam = .12, vida = .5, peso = 0 } = {}) { for (let k = 0; k < q; k++) { const p = this.p[this.i], a = Math.random() * 6.28, v = vel * (.4 + Math.random() * .6); Object.assign(p, { x, y: y + .04, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: sobe * (.5 + Math.random()), v: 1, d: vida * (.7 + Math.random() * .6), t: tam * (.6 + Math.random() * .8), peso }); this.m.setColorAt(this.i, new THREE.Color(cor)); this.i = (this.i + 1) % this.n; } this.m.instanceColor.needsUpdate = true; }
  evento(ev, e) {
    if (!e) return; const molhado = nivelAgua(e.x, e.z) - altura(e.x, e.z) > .05 && e.y < nivelAgua(e.x, e.z) + .1, ag = nivelAgua(e.x, e.z);
    if (ev.tipo === 'pouso') molhado ? this.soltar(e.x, ag, e.z, 10, 0xe8ffff, { vel: 1.4, sobe: 2, tam: .09, peso: 6 }) : this.soltar(e.x, e.y, e.z, 7, 0xf3e2c0, { vel: 1.3, tam: .22 });
    if (ev.tipo === 'toque') molhado ? this.soltar(e.x, ag, e.z, 4, 0xe8ffff, { vel: .8, sobe: 1.4, tam: .06, peso: 6 }) : this.soltar(e.x, e.y, e.z, 2, 0xf3e2c0, { vel: .5, sobe: .3, tam: .12, vida: .35 });
    if (ev.tipo === 'troca' || ev.tipo === 'surgir') this.soltar(e.x, e.y + .2, e.z, 18, 0xfff2a8, { vel: 1.6, sobe: 1.6, tam: .1, vida: .7, peso: 2 });
  }
  /** corpos: entidades que ganham sombra redonda (as 24 primeiras) */
  atualizar(dt, cam, corpos) {
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(); this.p.forEach((p, i) => { if (p.v > 0) { p.v -= dt / p.d; p.vy -= p.peso * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 2 * dt; p.vz *= 1 - 2 * dt; } const s = p.v > 0 ? p.t * Math.sin(Math.min(1, p.v * 1.15) * Math.PI * .5) * (p.peso ? 1 : 1.5 - p.v * .7) : 0; this.m.setMatrixAt(i, M.compose(P.set(p.x || 0, p.y || -50, p.z || 0), cam.quaternion, S.set(s, s, s))); }); this.m.instanceMatrix.needsUpdate = true;
    this.sombras.forEach((m, i) => { const e = corpos[i]; if (!e) { m.visible = false; return; } const h = chao(e.x, e.z, e.y + .1), d = e.y - h, u = altura(e.x, e.z) < nivelAgua(e.x, e.z) - .1 && h < nivelAgua(e.x, e.z); m.visible = !u; m.position.set(e.x, h + .035, e.z); m.scale.setScalar((e.sombra || (e.tipo === 'jogador' ? .62 : .42)) * Math.max(.4, 1 - d * .35)); m.material.opacity = Math.max(.12, 1 - d * .6); });
  }
}
