// Câmera em terceira pessoa. Chega perto na hora quando algo atrapalha e se afasta devagar depois.
import { altura, nivelAgua } from './regras/terreno.js';
import { perto } from './regras/mundo.js';
const lista = [], FOLGA = .28;

/** Até onde dá para ir na direção (dx,dy,dz) sem entrar em parede, teto ou chão. */
export function alcance(x, y, z, dx, dy, dz, max) {
  let m = max;
  for (const c of perto(x + dx * max / 2, z + dz * max / 2, max / 2 + 1, lista)) {
    if (!c.cam) continue;
    if (c.r !== undefined) {
      const ox = x - c.x, oz = z - c.z, R = c.r + FOLGA, a = dx * dx + dz * dz, b = ox * dx + oz * dz, k = ox * ox + oz * oz - R * R, D = b * b - a * k; if (D < 0 || a < 1e-6 || k < 0) continue;
      const t = (-b - Math.sqrt(D)) / a, h = y + dy * t; if (t > 0 && t < m && h > c.y0 - FOLGA && h < c.y1 + FOLGA) m = t; continue;
    }
    const ox = x - c.x, oz = z - c.z, o = [ox * c.cos - oz * c.sen, y - (c.y0 + c.y1) / 2, ox * c.sen + oz * c.cos], d = [dx * c.cos - dz * c.sen, dy, dx * c.sen + dz * c.cos], e = [c.hx + FOLGA, (c.y1 - c.y0) / 2 + FOLGA, c.hz + FOLGA];
    let a = -1e9, b = 1e9; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-6) { if (Math.abs(o[i]) > e[i]) a = 1e9; continue; } let p = (-e[i] - o[i]) / d[i], q = (e[i] - o[i]) / d[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); }
    if (a <= b && a > 0 && a < m) m = a;
  }
  for (let i = 1, n = 16; i <= n; i++) { const t = m * i / n, px = x + dx * t, pz = z + dz * t; if (y + dy * t < Math.max(altura(px, pz), nivelAgua(px, pz) - .05) + FOLGA) { let a = m * (i - 1) / n, b = t; for (let k = 0; k < 5; k++) { const q = (a + b) / 2; y + dy * q < Math.max(altura(x + dx * q, z + dz * q), nivelAgua(x + dx * q, z + dz * q) - .05) + FOLGA ? b = q : a = q; } m = a; break; } }
  return Math.max(.35, m);
}
export class Camera {
  constructor(cam) { this.cam = cam; this.giro = Math.PI * .08; this.pitch = .2; this.dist = 4.1; this.atual = 4.1; this.y = null; }
  girar(dx, dy) { if (Math.abs(dx) + Math.abs(dy) > .0005) this.mexeu = 1.8; this.giro -= dx; this.pitch = Math.max(-.55, Math.min(1.25, this.pitch + dy)); }
  zoom(d) { this.dist = Math.max(2, Math.min(6.5, this.dist + d)); }
  atualizar(e, dt) {
    const mar = e.barco; this.extra = (this.extra || 0) + ((mar ? 5 : 0) - (this.extra || 0)) * (1 - Math.exp(-2.5 * dt)); this.mexeu = Math.max(0, (this.mexeu || 0) - dt);
    if (mar) { // de barco: mais longe, e vai para trás da popa sozinha (menos quando a pessoa olha em volta ou pede para dar a volta)
      const g = d => Math.atan2(Math.sin(d), Math.cos(d)), frente = this.giro + Math.PI, volta = mar.quer !== null && Math.abs(g(mar.quer - frente)) > 1.9; if (!this.mexeu && !volta && mar.v > 2) this.giro += g(e.rumo - frente) * (1 - Math.exp(-.85 * dt)); e = { ...e, x: e.meioX ?? e.x, z: e.meioZ ?? e.z, y: .5 };
    }
    const ay = e.y + 1.12; this.y = this.y === null || Math.abs(ay - this.y) > 3 ? ay : this.y + (ay - this.y) * (1 - Math.exp(-14 * dt));
    const cp = Math.cos(this.pitch), dx = Math.sin(this.giro) * cp, dz = Math.cos(this.giro) * cp, dy = Math.sin(this.pitch), m = alcance(e.x, this.y, e.z, dx, dy, dz, this.dist + this.extra);
    this.atual = m < this.atual ? m : this.atual + (m - this.atual) * (1 - Math.exp(-5 * dt));
    this.cam.position.set(e.x + dx * this.atual, this.y + dy * this.atual, e.z + dz * this.atual); this.cam.lookAt(e.x, this.y + .06, e.z);
  }
  /** Passeio lento da tela de abertura. */
  abertura(t) { const a = .95 + Math.sin(t * .05) * .5, r = 15.2; this.cam.position.set(Math.sin(a) * r, 6.6 + Math.sin(t * .11) * .4, Math.cos(a) * r); this.cam.lookAt(-1.5, 4.7, -3); }
}
