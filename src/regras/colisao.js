import { altura, inclinacao, profundidade } from './terreno.js';
import { perto } from './mundo.js';

const DEGRAU = .38, lista = [], g = { x: 0, z: 0 };
export const RAMPA_MAXIMA = 1.05, AGUA_MAXIMA = .72;

/** Chão mais alto em que dá para pisar: terreno, pedra, píer, banco... */
export function chao(x, z, pes, raio = .1) {
  let y = altura(x, z);
  for (const c of perto(x, z, 1, lista)) {
    if (c.cam === 2 || c.y1 > pes + DEGRAU || c.y1 <= y) continue;
    if (c.r !== undefined) { if (Math.hypot(x - c.x, z - c.z) < c.r + raio * .5) y = c.y1; }
    else { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.cos - dz * c.sen) < c.hx + raio * .5 && Math.abs(dx * c.sen + dz * c.cos) < c.hz + raio * .5) y = c.y1; }
  }
  return y;
}

/** Empurra um corpo redondo para fora dos obstáculos. Devolve true se bateu. */
export function separar(e, raio, alto) {
  let bateu = false;
  for (let volta = 0; volta < 3; volta++) {
    let mexeu = false;
    for (const c of perto(e.x, e.z, raio + .1, lista)) {
      if (c.cam === 2 || e.y >= c.y1 - DEGRAU || e.y + alto <= c.y0) continue;
      const dx = e.x - c.x, dz = e.z - c.z;
      if (c.r !== undefined) {
        const s = raio + c.r, d = Math.hypot(dx, dz);
        if (d >= s) continue;
        if (d < 1e-4) e.x += s; else { e.x = c.x + dx / d * s; e.z = c.z + dz / d * s; }
      } else {
        let lx = dx * c.cos - dz * c.sen, lz = dx * c.sen + dz * c.cos;
        const px = Math.max(-c.hx, Math.min(c.hx, lx)), pz = Math.max(-c.hz, Math.min(c.hz, lz));
        const ex = lx - px, ez = lz - pz, d = Math.hypot(ex, ez);
        if (d >= raio) continue;
        if (d > 1e-4) { lx = px + ex / d * raio; lz = pz + ez / d * raio; }
        else if (c.hx - Math.abs(lx) < c.hz - Math.abs(lz)) lx = Math.sign(lx || 1) * (c.hx + raio);
        else lz = Math.sign(lz || 1) * (c.hz + raio);
        e.x = c.x + lx * c.cos + lz * c.sen; e.z = c.z - lx * c.sen + lz * c.cos;
      }
      mexeu = bateu = true;
    }
    if (!mexeu) break;
  }
  return bateu;
}

/** Barra íngreme (1) ou água funda (2) neste ponto? */
function barrado(x, z, y, xa, za, nada) {
  const h = altura(x, z), ha = altura(xa, za);
  if (h > ha + 1e-4 && h > y - .25) { inclinacao(x, z, g); if (Math.hypot(g.x, g.z) > RAMPA_MAXIMA) return 1; }
  if (!nada) { const p = profundidade(x, z); if (p > AGUA_MAXIMA && p > profundidade(xa, za) && chao(x, z, y + .05) < h + p - AGUA_MAXIMA) return 2; }
  return 0;
}

/** Move no plano escorregando em morro e margem, em vez de grudar. */
export function mover(e, dx, dz, raio, alto, nada = false) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12)); dx /= n; dz /= n;
  for (let i = 0; i < n; i++) {
    const xa = e.x, za = e.z;
    let x = xa + dx, z = za + dz;
    if (barrado(x, z, e.y, xa, za, nada)) {
      inclinacao(x, z, g);
      const m = Math.hypot(g.x, g.z) || 1, ux = g.x / m, uz = g.z / m, s = dx * ux + dz * uz;
      x = xa + dx - ux * s; z = za + dz - uz * s;
      if (barrado(x, z, e.y, xa, za, nada)) { x = xa; z = za; }
    }
    e.x = x; e.z = z;
    if (separar(e, raio, alto) && barrado(e.x, e.z, e.y, xa, za, nada)) { e.x = xa; e.z = za; separar(e, raio, alto); }
  }
}
