// A aura dourada do Vinkou de quem venceu os cinco rivais. Só enfeite: um brilho atrás dele, um anel no chão e uma faísca de vez em quando.
import * as THREE from 'three';
import { F } from './magia.js';
// Pinta por cima em vez de somar luz: somando, o dourado sumia no chão claro da Praia de Vidro.
const OURO = 0xffb92e, CLARO = 0xfff0b0;
export class Aura {
  constructor(magia, cena) { this.m = magia; this.c = cena; this.l = []; this.t = 0; }
  #nova() {
    const luz = this.m.sprite(this.m.halo, OURO, .7), anel = new THREE.Mesh(Aura.geo ??= new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), Aura.mat ??= new THREE.MeshBasicMaterial({ color: OURO, transparent: true, opacity: .85, depthWrite: false }));
    luz.material.blending = THREE.NormalBlending; luz.renderOrder = 1; anel.renderOrder = 1; this.c.add(luz, anel); return { luz, anel };
  }
  /** lista: [[entidade, altura], ...]. */
  quadro(dt, lista) {
    this.t += dt; while (this.l.length < lista.length) this.l.push(this.#nova());
    this.l.forEach((a, i) => {
      const q = lista[i]; a.luz.visible = a.anel.visible = !!q; if (!q) return; const [e, alto] = q, x = e.x + (e.ox || 0), z = e.z + (e.oz || 0), p = 1 + Math.sin(this.t * 2.4 + i) * .06;
      a.luz.position.set(x, e.y + alto * .5, z); a.luz.scale.setScalar((alto * 1.9 + .35) * p); a.anel.position.set(x, e.y + .03, z); a.anel.scale.setScalar((alto * .45 + .16) * p);
      if (Math.random() < dt * 5) this.m.p.solta({ x, y: e.y + alto * .3, z, esp: alto * .5 + .08, espY: alto * .3, sobe: .5, tam: .08 + alto * .04, vida: .9, cor: [OURO, CLARO], frame: F.faisca, gira: 2 });
    });
  }
}
