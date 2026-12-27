// A folha de símbolos: os dez sentimentos (arte/simbolos.png) e, nas colunas seguintes, os dos chefes, desenhados a partir
// dos contornos em src/chefes/<id>-simbolo.json. Chefe sem arquivo de símbolo fica com a coluna vazia, sem erro.
import * as THREE from 'three';
import { ARTE } from '../onde.js';
import { IDS_CHEFES } from '../luta/chefes.js';
export const COLUNAS = 10 + IDS_CHEFES.length;
const Q = 256, folha = document.createElement('canvas'), urls = {}; folha.width = COLUNAS * Q; folha.height = Q; const c = folha.getContext('2d');
const T = new THREE.CanvasTexture(folha); T.colorSpace = THREE.SRGBColorSpace; export const folhaDeSimbolos = T;
/** Coluna do símbolo de um chefe na folha. */
export const colunaDe = id => 10 + IDS_CHEFES.indexOf(id);
/** Imagem do símbolo de um chefe, para a tela (null enquanto não existe). */
export const imagemDoSimbolo = id => urls[id] || null;
{ const img = new Image(); img.onload = () => { c.drawImage(img, 0, 0, Q * 10, Q); T.needsUpdate = true; }; img.src = ARTE + 'simbolos.png'; }
export const simbolosProntos = Promise.all(IDS_CHEFES.map(async id => {
  try {
    const r = await fetch(new URL(`../chefes/${id}-simbolo.json`, import.meta.url)); if (!r.ok) return; const { lacos } = await r.json(), m = Math.max(...lacos.flat(2).map(Math.abs)), e = document.createElement('canvas'), k = e.getContext('2d'); e.width = e.height = Q;
    k.translate(Q / 2, Q / 2); k.scale(112 / m, -112 / m); k.beginPath(); for (const l of lacos) { l.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.closePath(); } k.fillStyle = '#fff'; k.fill('evenodd'); c.drawImage(e, colunaDe(id) * Q, 0); T.needsUpdate = true; urls[id] = e.toDataURL();
  } catch (x) { console.warn('símbolo de chefe:', id, x.message); }
}));
