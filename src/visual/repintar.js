// Outra roupa no mesmo modelo: troca os tons da pintura. trocas: [[de, até, novo, força]], tons de 0 a 360. O rosto não muda.
import * as THREE from 'three';
export function repintar(obj, trocas) {
  const prontas = new Map(), pinta = t => {
    if (prontas.has(t)) return prontas.get(t); const im = t.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const r = a[i], g = a[i + 1], b = a[i + 2], mx = Math.max(r, g, b), k = mx - Math.min(r, g, b); if (k < 14 || k < mx * .16) continue; const h = (mx === r ? (g - b) / k + 6 : mx === g ? (b - r) / k + 2 : (r - g) / k + 4) * 60 % 360, q = trocas.find(q => h >= q[0] && h < q[1]); if (!q) continue; const s = Math.min(1, k / mx * (q[3] || 1)), n = f => { const w = (f + q[2] / 60) % 6; return mx * (1 - s * Math.max(0, Math.min(w, 4 - w, 1))); }; a[i] = n(5); a[i + 1] = n(3); a[i + 2] = n(1); }
    x.putImageData(d, 0, 0); const n = new THREE.CanvasTexture(c); for (const k of ['colorSpace', 'flipY', 'wrapS', 'wrapT', 'channel', 'anisotropy', 'minFilter', 'magFilter', 'generateMipmaps']) n[k] = t[k]; n.repeat.copy(t.repeat); n.offset.copy(t.offset); prontas.set(t, n); return n;
  };
  obj.traverse(o => { if (o.isMesh && o.material.map && !o.material.name.endsWith('_rosto')) { o.material = o.material.clone(); o.material.map = pinta(o.material.map); } });
}
