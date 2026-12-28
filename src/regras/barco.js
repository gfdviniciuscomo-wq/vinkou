// O barco à vela: navegar, não subir em terra, e a volta suave no limite do mar. Só regras, nada de tela.
import { MAR, TERRAS, altura, caisEm, inclinacao, nivelAgua, profundidade } from './terreno.js';
import { separar } from './colisao.js';

/** VELOCIDADE em metros por segundo. CONVES: altura do piso do barco sobre a água. CALADO: a água mais rasa em que ele boia. */
export const VELOCIDADE = 16, CONVES = .34, CALADO = .85;
/** Onde cada um fica dentro do barco, em metros do meio para a proa. */
export const LEME = -1.05, PROA = .95;
const RAIO = .95, BORDA = 70, PROVAS = [[0, 2.1], [.8, .9], [-.8, .9], [.8, -.9], [-.8, -.9], [0, -1.8]], g = { x: 0, z: 0 }, corpo = { x: 0, y: -.6, z: 0 };
const volta = d => Math.atan2(Math.sin(d), Math.cos(d)), entre = (v, a, b) => Math.max(a, Math.min(b, v));
export const novoBarco = () => ({ v: 0, giro: 0, bateu: 0, fora: 0, quer: null });
/** Água funda, sem cais embaixo: quem está aqui só pode estar de barco. É assim que se sabe que uma pessoa da rede está navegando. */
export const noMar = (x, z) => altura(x, z) < -CALADO && nivelAgua(x, z) < 1 && !caisEm(x, z, .15);
/** Quanto falta de mar aqui: 0 longe da borda, 1 em cima dela. */
export const naBorda = (x, z) => entre(1 - Math.min(x - MAR.x0, MAR.x1 - x, z - MAR.z0, MAR.z1 - z) / BORDA, 0, 1);
/** O cais em que dá para descer daqui, ou null. */
export const caisPerto = (x, z, longe = 13) => { for (const { cais: c } of TERRAS) if (Math.hypot(x - c.vaga.x, z - c.vaga.z) < longe) return c; return null; };

/** Sai de cima do raso e de dentro do que é sólido. true se encostou em alguma coisa. */
function encostar(e) {
  let bateu = false; for (let n = 0; n < 6; n++) {
    let mexeu = false; const s = Math.sin(e.rumo), c = Math.cos(e.rumo);
    for (const [l, f] of PROVAS) { const x = e.x + s * f + c * l, z = e.z + c * f - s * l, falta = CALADO - profundidade(x, z); if (falta <= 0) continue; inclinacao(x, z, g); const m = Math.hypot(g.x, g.z); if (m < .02) { const t = Math.hypot(e.x, e.z) || 1; e.x += e.x / t * .2; e.z += e.z / t * .2; } else { const k = Math.min(.35, falta / m + .02); e.x -= g.x / m * k; e.z -= g.z / m * k; } mexeu = true; }
    for (const f of [1.1, -.9]) { corpo.x = e.x + s * f; corpo.z = e.z + c * f; const x = corpo.x, z = corpo.z; if (separar(corpo, RAIO, 2.6)) { e.x += corpo.x - x; e.z += corpo.z - z; mexeu = true; } }
    if (!mexeu) break; bateu = true;
  } return bateu;
}
/** Um passo do barco de e. a: a mesma ação de andar (mx, mz: para onde ir). */
export function navegar(e, a, dt) {
  const b = e.barco; let mx = a.mx, mz = a.mz, forca = Math.min(1, Math.hypot(mx, mz)); const q = b.fora = naBorda(e.x, e.z);
  if (q > 0) { // perto do fim do mar a correnteza vira a proa para dentro, cada vez mais forte
    const X = e.x - MAR.x0 < BORDA ? 1 : MAR.x1 - e.x < BORDA ? -1 : 0, Z = e.z - MAR.z0 < BORDA ? 1 : MAR.z1 - e.z < BORDA ? -1 : 0, k = Math.min(1, q * 1.6); mx = mx * (1 - k) + X * k; mz = mz * (1 - k) + Z * k; forca = Math.max(forca, k * .7);
  }
  const quer = forca > .06; b.quer = quer ? Math.atan2(mx, mz) : null; const d = quer ? volta(Math.atan2(mx, mz) - e.rumo) : 0, alvo = quer ? forca * VELOCIDADE * (.22 + .78 * Math.max(0, Math.cos(d))) : 0;
  b.giro += (entre(d * 1.9, -1.25, 1.25) * (.45 + .55 * Math.min(1, b.v / 6)) - b.giro) * (1 - Math.exp(-3.4 * dt)); e.rumo = volta(e.rumo + b.giro * dt);
  b.v += entre(alvo - b.v, -(quer && Math.cos(d) < 0 ? 9 : 4.6) * dt, 5.2 * dt);
  const x0 = e.x, z0 = e.z, s = Math.sin(e.rumo), c = Math.cos(e.rumo), n = Math.max(1, Math.ceil(b.v * dt / .15)); let bateu = false; for (let i = 0; i < n; i++) { e.x += s * b.v * dt / n; e.z += c * b.v * dt / n; if (encostar(e)) bateu = true; }
  e.x = entre(e.x, MAR.x0, MAR.x1); e.z = entre(e.z, MAR.z0, MAR.z1); e.vxr = (e.x - x0) / dt; e.vzr = (e.z - z0) / dt;
  if (bateu) { b.bateu = Math.max(b.bateu, b.v / VELOCIDADE); const real = e.vxr * s + e.vzr * c; b.v += (entre(real, 0, b.v) - b.v) * .25; } else b.bateu = Math.max(0, b.bateu - dt);
  e.vx = e.vxr; e.vz = e.vzr; e.vy = 0; e.y = CONVES; e.noChao = true; e.agua = 0; e.ar = 0; e.espera = 0; e.apertado = false; e.seguro = null;
}
/** O Vinkou de quem navega vai sentado na proa. */
export function naProa(b, d) { const s = Math.sin(d.rumo), c = Math.cos(d.rumo); b.x = d.x + s * PROA; b.z = d.z + c * PROA; b.y = CONVES + .06; b.rumo = d.rumo; b.vx = b.vz = b.vy = 0; b.noChao = true; b.trilha.length = 0; b.preso = 0; b.ultima = 99; b.travou = 0; }
