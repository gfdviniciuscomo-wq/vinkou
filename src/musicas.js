// Músicas gravadas dos chefes (CC0, créditos em arte/musicas/CREDITOS.txt). Baixam só quando a luta vai começar e saem da memória no fim.
// Para trocar uma: ponha outro mp3 em arte/musicas/, mude a linha dela aqui (ini e volta em segundos: ferramentas/musicas.py mostra os números). Sem o arquivo, toca a música feita por código em som.js.
import { arte } from './carga.js';
/** ini: onde a volta começa (antes dela, a abertura toca uma vez só). volta: quanto dura o pedaço que se repete. v: volume. escuro: quanto o som fica abafado enquanto a luta está calma, em Hz. */
export const GRAVADAS = {
  raiva: { arquivo: 'musicas/raiva.mp3', ini: 39.72416, volta: 26.48278, v: 1, escuro: 2600 },
  medo: { arquivo: 'musicas/medo.mp3', ini: 0, volta: 81.12678, v: 1.05, escuro: 3200 },
  pesadelo: { arquivo: 'musicas/pesadelo.mp3', ini: 0, volta: 92.90325, v: 1, escuro: 3000 },
  guardiao: { arquivo: 'musicas/guardiao.mp3', ini: 0, volta: 123.42862, v: 1, escuro: 2600 },
};
GRAVADAS.mentira = GRAVADAS.pesadelo;
const prontas = new Map(), indo = new Map();
export const gravada = nome => prontas.get(nome);
export const baixando = nome => indo.get(nome);
/** Começa a baixar e abrir. Devolve o som pronto, ou null se não deu. C: o AudioContext do jogo. */
export function prepararMusica(nome, C) {
  const q = GRAVADAS[nome]; if (!q || !C) return Promise.resolve(null); if (prontas.has(nome)) return Promise.resolve(prontas.get(nome)); if (indo.has(nome)) return indo.get(nome);
  const p = (async () => {
    try {
      const r = await fetch(arte(q.arquivo)); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(); let s;
      try { s = await new OfflineAudioContext(2, 1, 32000).decodeAudioData(b.slice(0)); } catch { s = await C.decodeAudioData(b); } // 32 mil amostras por segundo, como o arquivo: um terço de memória a menos
      if (s.duration < q.ini + q.volta + .3) throw Error('arquivo curto'); prontas.set(nome, s); return s;
    } catch (e) { console.info('música', nome, 'não abriu, toca a de reserva:', e.message); return null; } finally { indo.delete(nome); }
  })(); indo.set(nome, p); return p;
}
export const soltarMusica = nome => { prontas.delete(nome); };
export const naMemoria = () => [...prontas.keys()];
