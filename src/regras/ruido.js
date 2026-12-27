// Acaso repetível: a mesma semente sempre cria o mesmo mundo, em qualquer computador.
export function sorteio(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function h(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function ruido(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = h(ix, iz), b = h(ix + 1, iz), c = h(ix, iz + 1), d = h(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
export const fractal = (x, z, n = 4) => {
  let v = 0, a = .5, s = 0;
  for (let i = 0; i < n; i++) { v += a * ruido(x, z); s += a; a *= .5; x = x * 2.03 + 17.3; z = z * 2.03 - 9.1; }
  return v / s;
};
export const limitar = (v, a, b) => v < a ? a : v > b ? b : v;
export const mistura = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
