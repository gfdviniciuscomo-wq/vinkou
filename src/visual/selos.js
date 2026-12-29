// O desenho de cada selo, um só para a tela (SVG) e para o mundo (textura). Caixa de 32 por 32.
import { tela } from './materiais.js';
const DESENHO = {
  folha: ['M27 5C14 5 6 10 6 19c0 2.2.6 4 1.6 5.4L5 28.5l2.3 1.2L10 26c8 2 17-4 17-21z', 'M9 24.5C12 18 17 13 22 10.5'],
  onda: ['M2.5 27V20C5 11 12 5.5 19.5 7.5c4 1 6 4 5 7.2-2.2-1.8-6-1.5-6.3 1.6-.3 3.3 4 5.2 7.8 4.2 1.4-.4 2.6-1 3.5-1.9V27z', 'M7.5 22.5c1-4.5 3.5-8 7-9.5'],
  rocha: ['M2 27L11.5 7.5 17 16l4-5.5L30 27z', 'M11.5 7.5L10 15l3 3-2 5'],
  // Ilha dos Espelhos
  caco: ['M15 2.5L25 12l-4 17-10-3.5L5.5 13z', 'M15 2.5l-1.5 12L5.5 13M13.5 14.5L25 12M13.5 14.5L11 25.5M13.5 14.5L21 29'],
  mare: ['M3 27c0-3 2-5 4.500-5.500C5 13 11 4.500 18 4c-3 4-1 8 3 9.500 3 1.200 5.500 3 6 6 .6 3-1 5.500-3 7.500z', 'M8 24c3-2.500 6-2.500 9 0s6 2 8.500 0'],
  prisma: ['M16 4L29.500 27h-27z', 'M16 4v14M2.500 27L16 18l13.500 9'],
  espelho: ['M16 2.500c6 0 9.500 5 9.500 11S21.500 24 18.200 24.600V30h-4.400v-5.400C10.500 24 6.500 19.500 6.500 13.500s3.500-11 9.500-11z', 'M11.500 15.500L18 7M14.500 19L21.500 10'],
  // Os cinco rivais (regras/rivais.js) e o título de Campeão
  raio: ['M18.5 2L6 18h7.500L11.500 30 26 13h-8z', 'M16.500 8L11.500 15.500'],
  vento: ['M3 10h15.500a3 3 0 1 0-3-3h-3.500a6.500 6.500 0 1 1 6.500 6.500H3zM3 16h21a5 5 0 1 1-5 5h3.300a1.700 1.700 0 1 0 1.700-1.700H3zM3 22h9a4 4 0 1 1-4 4h3', 'M6 11.800h7M6 17.700h9'],
  muralha: ['M3 28V8h5v4h4.500V8h7v4H24V8h5v20z', 'M3 17.500h26M3 22.800h26M10 12v5.500M21 12v5.500M16 17.500v5.300M10 22.800V28M21 22.800V28'],
  lua: ['M20.500 3.500A13 13 0 1 0 28.500 21 10.500 10.500 0 0 1 20.500 3.500z', 'M4 17.500h9M6.500 22.500h11'],
  taca: ['M9 4h14v2.500h5.500c0 6-2.500 9.500-6.500 10.200-1.200 2.200-2.700 3.500-4.300 4V25H22v3.500H10V25h4.300v-4.300c-1.600-.500-3.100-1.800-4.300-4C6 16 3.500 12.500 3.500 6.500H9z', 'M12.500 8c0 4 .7 6.500 2 8'],
  estrela: ['M16 2.500l4.100 8.600 9.400 1.300-6.900 6.500 1.700 9.400L16 23.700l-8.300 4.600 1.700-9.400-6.900-6.500 9.400-1.300z', 'M16 8.500l2 4.500'],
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
