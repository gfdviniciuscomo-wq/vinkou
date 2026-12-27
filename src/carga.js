// Baixa os arquivos grandes: tenta de novo quando a internet falha, conta os bytes e descompacta.
import { ARTE, MODELOS, PESOS, ZIP } from './onde.js';
export const modelo = n => MODELOS + n + '.glb', arte = n => ARTE + n;
const indo = new Map(), espera = ms => new Promise(r => setTimeout(r, ms)), curto = u => u.slice(u.lastIndexOf('/') + 1);
export const conta = { lido: 0 };
async function puxar(url) {
  for (let vez = 0; ; vez++) {
    let meu = 0; try {
      const r = await fetch(url + ZIP); if (!r.ok) throw Error(r.status + ' em ' + curto(url)); if (!ZIP) return await r.arrayBuffer();
      const partes = [], l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; partes.push(value); meu += value.length; conta.lido += value.length; }
      const b = new Blob(partes), c = new Uint8Array(await b.slice(0, 2).arrayBuffer()); // há servidor que já entrega descompactado
      return c[0] === 0x1f && c[1] === 0x8b ? await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : await b.arrayBuffer();
    } catch (e) { conta.lido -= meu; if (vez >= (ZIP ? 4 : 0)) throw e; await espera(500 * 2 ** vez); }
  }
}
/** Conteúdo do arquivo (ArrayBuffer). Se já foi pedido em adiantar(), aproveita. */
export function baixar(url) { const p = indo.get(url) || puxar(url); indo.delete(url); return p; }
/** Começa a baixar vários de uma vez. aoAndar(lido, total) em bytes. Termina quando todos chegaram. */
export async function adiantar(urls, aoAndar) {
  const total = urls.reduce((s, u) => s + (PESOS[curto(u)] || 0), 0), t = setInterval(() => aoAndar(Math.min(total, conta.lido), total), 120);
  try { await Promise.all(urls.map(u => { const p = puxar(u); indo.set(u, p); return p; })); } finally { clearInterval(t); }
}
