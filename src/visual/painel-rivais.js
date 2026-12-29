// As medalhas dos cinco rivais em "Missões e selo": pequenas ao lado das moedas, e um cartão para cada um no botão Rivais.
import { medalha } from './selos.js';
import { som } from '../som.js';
export function painelRivais(ui, { rivais: l, campeao }, fechar) {
  const e = document.querySelector('#selos'), n = l.filter(q => q.tem).length, sai = e.querySelector(':scope>button'), abre = document.createElement('button'), bts = document.createElement('div'); bts.className = 'bts2'; abre.textContent = `Rivais: ${n} de ${l.length} medalhas`; sai.replaceWith(bts); bts.append(abre, sai);
  e.querySelector(':scope>p').insertAdjacentHTML('beforeend', `<span class="mr">${l.map(q => medalha(q.r.medalha, q.tem)).join('')}</span>`); ui.focar([abre, sai], 0, 1);
  abre.onclick = () => {
    som('confirma'); e.innerHTML = `<h2>${campeao ? 'Campeão! Cinco medalhas' : 'Os cinco rivais'}</h2><div class="qr">${l.map(({ r, tem, nivel, trancado, espera }) => `<div class="q${tem ? ' tem' : ''}">${medalha(r.medalha, tem)}<h3>${r.nome}</h3><em>${r.onde}</em><div class="m${tem ? ' ok' : ''}">${tem ? 'Vencido!' : `Nível ${nivel}`}</div><div class="pr">${tem ? espera ? `Prêmio em ${Math.ceil(espera / 60)} min` : `Revanche: nível ${nivel}` : trancado ? 'Vença os outros 4' : r.medalha.nome}</div></div>`).join('')}</div><button>Voltar</button>`;
    const b = e.querySelector('button'); b.onclick = () => { ui.camada('#selos', false); som('volta'); fechar(); }; ui.focar([b], 0, 0);
  };
}
