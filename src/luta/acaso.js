// Sorteio com o estado guardado num objeto: { r }. Assim a luta inteira cabe em JSON.
export function sortear(o) {
  o.r = (o.r + 0x6D2B79F5) | 0;
  let t = Math.imul(o.r ^ o.r >>> 15, 1 | o.r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
export const entre = (o, a, b) => a + (b - a) * sortear(o);
