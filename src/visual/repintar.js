// Outra roupa no mesmo modelo: troca os tons da pintura. trocas: [[de, até, novo, força]], tons de 0 a 360. O rosto não muda.
// A pintura demora (2048 x 2048 pontos): cada roupa é feita uma vez só e fica guardada, com a textura, para quando a pessoa voltar à tela.
import * as THREE from 'three';
const prontas = new WeakMap(), guardar = (de, roupa, faz) => { let m = prontas.get(de); if (!m) prontas.set(de, m = new Map()); if (!m.has(roupa)) m.set(roupa, faz()); return m.get(roupa); };
export function repintar(obj, trocas, lado = 4096) { // lado: tamanho máximo da pintura nova, em pontos
  const roupa = JSON.stringify(trocas), pinta = t => {
    const im = t.image, c = document.createElement('canvas'); c.width = Math.min(lado, im.width); c.height = Math.min(lado, im.height); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const r = a[i], g = a[i + 1], b = a[i + 2], mx = Math.max(r, g, b), k = mx - Math.min(r, g, b); if (k < 14 || k < mx * .16) continue; const h = (mx === r ? (g - b) / k + 6 : mx === g ? (b - r) / k + 2 : (r - g) / k + 4) * 60 % 360, q = trocas.find(q => h >= q[0] && h < q[1]); if (!q) continue; const s = Math.min(1, k / mx * (q[3] || 1)), n = f => { const w = (f + q[2] / 60) % 6; return mx * (1 - s * Math.max(0, Math.min(w, 4 - w, 1))); }; a[i] = n(5); a[i + 1] = n(3); a[i + 2] = n(1); }
    x.putImageData(d, 0, 0); const n = new THREE.CanvasTexture(c); for (const k of ['colorSpace', 'flipY', 'wrapS', 'wrapT', 'channel', 'anisotropy', 'minFilter', 'magFilter', 'generateMipmaps']) n[k] = t[k]; n.repeat.copy(t.repeat); n.offset.copy(t.offset); return n;
  };
  obj.traverse(o => { if (o.isMesh && o.material.map && !o.material.name.endsWith('_rosto')) o.material = guardar(o.material, roupa, () => { const m = o.material.clone(); m.map = guardar(m.map, roupa, () => pinta(m.map)); return m; }); });
}
