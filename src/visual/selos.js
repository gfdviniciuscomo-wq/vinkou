// O desenho de cada selo, um só para a tela (SVG) e para o mundo (textura). Caixa de 32 por 32.
import { tela } from './materiais.js';
const DESENHO = {
  folha: ['M27 5C14 5 6 10 6 19c0 2.2.6 4 1.6 5.4L5 28.5l2.3 1.2L10 26c8 2 17-4 17-21z', 'M9 24.5C12 18 17 13 22 10.5'],
  onda: ['M2.5 27V20C5 11 12 5.5 19.5 7.5c4 1 6 4 5 7.2-2.2-1.8-6-1.5-6.3 1.6-.3 3.3 4 5.2 7.8 4.2 1.4-.4 2.6-1 3.5-1.9V27z', 'M7.5 22.5c1-4.5 3.5-8 7-9.5'],
  rocha: ['M2 27L11.5 7.5 17 16l4-5.5L30 27z', 'M11.5 7.5L10 15l3 3-2 5'],
  coroa: ['M4.5 25.5L2.5 9.5l7.5 6L16 5l6 10.5 7.5-6-2 16z', 'M8 21.5h16'],
};
const hex = n => '#' + n.toString(16).padStart(6, '0');
/** Medalha redonda. tem: false mostra só o lugar vazio. */
export const medalha = (p, tem = true) => `<span class="selo${tem ? ' tem' : ''}" style="--c:${hex(p.cor)}"><svg viewBox="0 0 32 32"><path d="${DESENHO[p.desenho][0]}"/><path class="r" d="${DESENHO[p.desenho][1]}"/></svg></span>`;
/** A mesma medalha, pintada numa textura para o portão. */
export const texturaDoSelo = p => tela(192, 192, c => {
  const k = hex(p.cor); c.translate(96, 96); c.fillStyle = '#fff6da'; c.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, r = 88 + Math.sin(a * 16) * 4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill();
  c.fillStyle = k; c.beginPath(); c.arc(0, 0, 76, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 66, 0, 7); c.stroke();
  c.scale(3.3, 3.3); c.translate(-16, -16.5); c.fillStyle = '#fff'; c.fill(new Path2D(DESENHO[p.desenho][0])); c.strokeStyle = k; c.lineWidth = 1.9; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(DESENHO[p.desenho][1]));
});
