// O nível em cima de cada Vinkou selvagem. Um texto na tela por bicho (no máximo seis ou sete), só mexido quando muda.
import * as THREE from 'three';
import * as L from './luta/index.js';
import { ajudamNoMato } from './regras/missoes.js';
const VE = 21, FIRME = 14; // metros da câmera: até onde aparece, e até onde fica bem nítido
/** Vermelho: perigoso. Cinza: dá pouca experiência. Verde: bom para treinar. */
export const corDoNivel = (nivel, p) => L.perigoso(nivel, p) ? 'perigo' : nivel < p.nivel - 4 ? 'fraco' : 'bom';
export class Placas {
  constructor(historia) { this.h = historia; this.caixa = document.body.appendChild(document.createElement('div')); this.caixa.id = 'niveis'; this.usos = new Map(); this.livres = []; this.v = new THREE.Vector3(); this.rem = 16; const mede = () => { this.rem = parseFloat(getComputedStyle(document.documentElement).fontSize); this.w = innerWidth; this.hh = innerHeight; }; mede(); addEventListener('resize', mede); }
  #nova() { const el = document.createElement('div'); el.className = 'nivelS'; el.append(document.createElement('b')); this.caixa.append(el); return { el, chave: '', x: 0, y: 0 }; }
  quadro(cam) {
    const h = this.h, some = h.fase !== 'mundo' || h.camera || h.k.ativo || h.ocupado || !h.p; if (some && !this.usos.size) return;
    const vistos = new Set(), W = this.w, H = this.hh, postas = [], ajudam = s => ajudamNoMato(h.g.fases, s.zona, h.p.especie); if (!some) {
      const perto = h.sel.filter(s => !s.solto).map(s => [Math.hypot(s.x - cam.position.x, s.z - cam.position.z), s]).filter(q => q[0] < VE).sort((a, b) => a[0] - b[0]);
      for (const [d, s] of perto) {
        const v = this.v.set(s.x, s.y + (s.forma === 'filhote' ? .92 : .62), s.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1) continue; const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, k = Math.max(.72, Math.min(1.15, 6 / d)), rem = this.rem;
        if (postas.some(q => Math.abs(q[0] - x) < 6.4 * rem * k && Math.abs(q[1] - y) < 2.2 * rem * k)) continue; postas.push([x, y]); // a mais perto ganha o lugar
        let p = this.usos.get(s.id); if (!p) { p = this.livres.pop() || this.#nova(); this.usos.set(s.id, p); p.el.style.display = 'block'; } vistos.add(s.id);
        const chave = `${s.nivel} ${corDoNivel(s.nivel, h.p)}${ajudam(s).includes(s.especie) ? ' novo' : ''}`; if (p.chave !== chave) { p.chave = chave; p.el.className = 'nivelS ' + chave.replace(/^\d+ /, ''); p.el.firstChild.textContent = 'Nível ' + s.nivel; }
        p.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`; p.el.style.opacity = d > FIRME ? ((VE - d) / (VE - FIRME)).toFixed(2) : 1;
      } }
    for (const [id, p] of this.usos) if (!vistos.has(id)) { p.el.style.display = 'none'; this.usos.delete(id); this.livres.push(p); }
  }
}
