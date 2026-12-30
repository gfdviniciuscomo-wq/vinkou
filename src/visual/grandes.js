// Os selvagens de forma grande (super, suprema e ultra) no mundo: cada modelo só baixa quando vai aparecer, aparece já pronto na placa de vídeo e sai da memória quando o último dele vai embora.
import * as THREE from 'three';
import { ENXUTO } from '../enxuto.js';
import { Vinkou, buscarModelo, soltarModelo } from './vinkou.js';
const PESAM = new Set(['super', 'suprema', 'ultra', 'lendaria']);
export class Grandes {
  /** quantos: selvagens grandes ao mesmo tempo. tipos: modelos diferentes guardados. */
  constructor(c) { this.c = c; this.quantos = ENXUTO ? 4 : 6; this.tipos = ENXUTO ? 3 : 5; this.prontos = new Map(); this.vindo = null; }
  static pesa(forma) { return PESAM.has(forma); }
  pesa(forma) { return PESAM.has(forma); }
  novo() { return new Vinkou(); }
  /** Um tipo que já está pronto, para nascer agora; senão começa a preparar outro e devolve null. */
  escolher(especies, forma) {
    const ja = [...this.prontos.values()].filter(q => q.forma === forma && especies.includes(q.especie)); if (this.prontos.size < this.tipos && !this.vindo) { const faltam = especies.filter(e => !this.prontos.has(e + '_' + forma)); if (faltam.length) this.trazer(faltam[Math.random() * faltam.length | 0], forma); }
    return ja.length ? ja[Math.random() * ja.length | 0].especie : null;
  }
  async trazer(especie, forma) {
    const k = this.vindo = especie + '_' + forma, v = this.novo(), { R, cam, cena } = this.c; try {
      const base = await buscarModelo(especie, forma); await v.trocar(especie, forma, false); base.traverse(o => { if (o.isMesh) for (const n of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (o.material[n]) R.initTexture(o.material[n]); }); await R.compileAsync(v.obj, cam, cena); this.prontos.set(k, { especie, forma, v, t: performance.now() });
    } finally { this.vindo = null; }
  }
  /** Solta os que ninguém usa há 12 s: os do jogador e os que estão em cena ficam. */
  arrumar(sel, meu) {
    const agora = performance.now(), longe = !sel.some(s => PESAM.has(s.forma)); for (const [k, q] of this.prontos) { if (sel.some(s => s.especie === q.especie && s.forma === q.forma)) { q.t = agora; continue; } if (agora - q.t < 12e3 && !(longe && agora - q.t > 5e3)) continue; this.prontos.delete(k); q.v.sumir(); if (q.especie !== meu && ![...this.c.desenhos.values()].some(d => d.especie === q.especie && (d.forma === q.forma || d.guardados?.has(q.forma)))) soltarModelo(q.especie, q.forma); }
  }
}
