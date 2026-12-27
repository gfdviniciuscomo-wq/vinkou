// Liga a luta ao chão do mundo: corpos que não atravessam casa, árvore, pedra, água funda nem barranco, e o caminho da volta.
// Só regras, sem tela. A lógica anda em metros "de luta"; no mundo tudo é K vezes menor (ou maior), contado a partir de centro.
import { altura, inclinacao, nivelAgua } from '../regras/terreno.js';
import { chao, mover, separar, RAMPA_MAXIMA } from '../regras/colisao.js';
import { perto } from '../regras/mundo.js';

/** Pedras grandes em volta da boca da caverna: aparecem na escultura, mas a lista do mundo não as tem. */
export const ROCHAS = [[-27.5, -75.8, 2.3], [-29.6, -77.6, 2.3], [-31.2, -79, 2.6], [-30.3, -82.6, 2.1], [-29, -85.6, 2.6], [-15.8, -75.4, 2.4], [-14.6, -77.2, 2.4], [-13, -78.7, 2.4], [-13.9, -83, 2.1], [-13.4, -86, 2.4]].map(([x, z, r]) => ({ x, z, r }));
const longeDasRochas = (x, z) => z > -70 || z < -92 || x < -37 || x > -7, naRocha = (x, z, f = 0) => !longeDasRochas(x, z) && ROCHAS.some(o => Math.hypot(x - o.x, z - o.z) < o.r + f);
const FUNDO = .2, lista = [], g = { x: 0, z: 0 }, prova = { x: 0, y: 0, z: 0 };
const molha = (x, z, y) => nivelAgua(x, z) - chao(x, z, y);
/** Um corpo redondo cabe neste ponto, vindo da altura y? Não pode ser água funda, sólido nem barranco acima. */
export function pisavel(x, z, y, raio, alto) {
  if (naRocha(x, z, raio * .92)) return false;
  const h = chao(x, z, y); if (nivelAgua(x, z) - h > FUNDO) return false;
  if (h > y + .2 && h - altura(x, z) < .02) { inclinacao(x, z, g); if (Math.hypot(g.x, g.z) > RAMPA_MAXIMA) return false; }
  prova.x = x; prova.z = z; prova.y = h; return !separar(prova, raio * .92, alto);
}
function foraDaRocha(e, raio, alto) { if (longeDasRochas(e.x, e.z)) return; for (let v = 0; v < 3; v++) for (const o of ROCHAS) { const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz) || 1e-6, m = o.r + raio; if (d < m) { e.x = o.x + dx / d * m; e.z = o.z + dz / d * m; separar(e, raio, alto); } } }
/** Espremido dentro de alguma coisa? Um passo que termina assim não vale. */
function apertado(x, z, y, raio, alto) { if (longeDasRochas(x, z)) return false; if (naRocha(x, z, raio * .85)) return true; prova.x = x; prova.z = z; prova.y = y; return separar(prova, raio * .85, alto); }
/** Anda no mundo escorregando em sólidos, barranco e margem. Atualiza e.x, e.z e e.y (o chão debaixo dele). */
export function andar(e, dx, dz, raio, alto) {
  const { x, z } = e, preso = apertado(x, z, e.y, raio, alto), p0 = molha(x, z, e.y), d = Math.hypot(dx, dz);
  if (d > 1e-7) for (const a of [0, .6, -.6, 1.2, -1.2, null]) {
    if (a === null) break; const c = Math.cos(a), s = Math.sin(a), k = a ? c : 1;
    mover(e, (dx * c - dz * s) * k, (dx * s + dz * c) * k, raio, alto); foraDaRocha(e, raio, alto); const h = chao(e.x, e.z, e.y);
    if (h < e.y - .35) { prova.x = e.x; prova.z = e.z; prova.y = h; if (separar(prova, raio, alto)) { e.x = prova.x; e.z = prova.z; } }     // desceu de um degrau: cai já do lado de fora dele
    const p = molha(e.x, e.z, h);
    if ((p <= FUNDO || p <= p0 + 1e-5) && (preso || !apertado(e.x, e.z, h, raio, alto))) break; e.x = x; e.z = z;
  } else { separar(e, raio, alto); foraDaRocha(e, raio, alto); }
  e.y = chao(e.x, e.z, e.y); return e;
}
/** Casa ou paredão neste ponto (árvore, poste e pedra não contam). */
export function parede(x, z) {
  if (naRocha(x, z)) return true;
  for (const c of perto(x, z, .5, lista)) if (c.r === undefined && c.cam === 1) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.cos - dz * c.sen) < c.hx && Math.abs(dx * c.sen + dz * c.cos) < c.hz) return true; }
  return false;
}
/** null: dá para ir reto. Senão { x, z, parede }: para que lado andar agora para dar a volta. */
export function rota(de, ate, raio, alto, celula = .5, lado = 16) {
  const dx = ate.x - de.x, dz = ate.z - de.z, d = Math.hypot(dx, dz); if (d < raio * 2) return null;
  let livre = true, muro = false, y = de.y; const n = Math.ceil(d / .3);
  for (let i = 1; i < n; i++) { const x = de.x + dx * i / n, z = de.z + dz * i / n; if (livre && !pisavel(x, z, y, raio, alto)) livre = false; if (livre) y = chao(x, z, y); if (parede(x, z)) { muro = true; livre = false; break; } }
  if (livre) return null;
  // busca em largura, do alvo até quem anda
  const W = lado * 2 + 1, ox = (de.x + ate.x) / 2, oz = (de.z + ate.z) / 2, pos = v => Math.max(1, Math.min(W - 2, Math.round(v / celula) + lado)), a = pos(de.x - ox) * W + pos(de.z - oz), b = pos(ate.x - ox) * W + pos(ate.z - oz);
  const alt = new Float32Array(W * W).fill(NaN), vem = new Int32Array(W * W).fill(-1), yb = Math.max(de.y, ate.y);
  const h = c => { if (alt[c] === alt[c]) return alt[c]; const x = ox + ((c / W | 0) - lado) * celula, z = oz + (c % W - lado) * celula, t = altura(x, z), q = Math.max(t, chao(x, z, Math.max(t, Math.min(yb, t + .4)))); return alt[c] = c === a ? de.y : c === b ? ate.y : pisavel(x, z, q, raio, alto) ? q : 1e6; };
  const fila = [b]; vem[b] = b;
  for (let i = 0; i < fila.length && vem[a] < 0; i++) {
    const c = fila[i], ci = c / W | 0, cj = c % W; if (ci < 1 || cj < 1 || ci > W - 2 || cj > W - 2) continue; const hc = h(c);
    for (const [s, t] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const m = c + s * W + t; if (vem[m] >= 0) continue; const hm = h(m); if (hm > 1e5) continue;
      if (hc - hm > RAMPA_MAXIMA * celula * (s && t ? 1.414 : 1)) continue;           // subir este degrau não dá
      if (s && t && (h(c + s * W) > 1e5 || h(c + t) > 1e5)) continue;
      vem[m] = c; fila.push(m);
    }
  }
  if (vem[a] < 0) return { x: dx / d, z: dz / d, parede: muro };
  let c = a; for (let i = 0; i < 2 && c !== b; i++) c = vem[c];
  const x = ox + ((c / W | 0) - lado) * celula - de.x, z = oz + (c % W - lado) * celula - de.z, m = Math.hypot(x, z) || 1; return { x: x / m, z: z / m, parede: muro };
}

/** O mundo para criarLuta. tamanhos: [{ raio, alto }] dos dois; gente(): outros corpos parados [{ x, z, r }]. */
export function chaoDaLuta(centro, K, tamanhos, gente = () => [], limite = 0) { // limite: metros do centro que ninguém passa (a roda dos chefes)
  const corpos = tamanhos.map(t => ({ x: NaN, y: 0, z: NaN, ...t })), conta = [0, 6], volta = [null, null];
  const X = x => centro.x + (x - centro.x) * K, Z = z => centro.z + (z - centro.z) * K;
  const passo = l => {
    const e = corpos[l.lado], x = X(l.x), z = Z(l.z), dx = x - e.x, dz = z - e.z;
    if (Math.hypot(dx, dz) < 1.2) andar(e, dx, dz, e.raio, e.alto); else { e.x = x; e.z = z; e.y = chao(x, z, altura(x, z) + .1); separar(e, e.raio, e.alto); e.y = chao(e.x, e.z, e.y); }
    for (const o of gente()) { const ax = e.x - o.x, az = e.z - o.z, d = Math.hypot(ax, az) || 1e-6, m = o.r + e.raio; if (d < m) andar(e, ax / d * (m - d), az / d * (m - d), e.raio, e.alto); }
    if (limite) { const ax = e.x - centro.x, az = e.z - centro.z, d = Math.hypot(ax, az); if (d > limite) andar(e, ax / d * (limite - d), az / d * (limite - d), e.raio, e.alto); }
    l.x = centro.x + (e.x - centro.x) / K; l.z = centro.z + (e.z - centro.z) / K;
  };
  return { corpos, passo, livre: (l, x, z) => { const e = corpos[l.lado]; return (!limite || Math.hypot(X(x) - centro.x, Z(z) - centro.z) < limite) && pisavel(X(x), Z(z), e.y, e.raio, e.alto); }, parede: (x, z) => parede(X(x), Z(z)),
    caminho: (l, ele) => { const i = l.lado, e = corpos[i], t = corpos[ele.lado]; if (conta[i]-- <= 0) { conta[i] = 12; volta[i] = rota(e, t, e.raio, e.alto, K > 1 ? .7 : .5); } return volta[i]; } };
}
