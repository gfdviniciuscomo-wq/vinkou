// O que pode passar pela rede e como conferir. Nada aqui conhece tela nem navegador.
// Tudo o que chega de fora é suspeito: tipo, tamanho e faixa são conferidos; o que não for reconhecido é jogado fora.
import { ESPECIES, FORMAS, NIVEL_MAXIMO, formaPorNivel } from '../luta/dados.js';
import { MAR } from '../regras/terreno.js';

export const VERSAO = 9;                 // mudou mensagem ou regra de luta: aumentar. Versões diferentes não se misturam.
export const LOTACAO = 12, MUNDOS = 8, TAMANHO_MAXIMO = 6000;
/** O que a pessoa está fazendo. Só quem está em livre pode ser chamado para duelar. */
export const ESTADO = { livre: 0, luta: 1, conversa: 2, evolucao: 3, duelo: 4, pausa: 5 };
export const FAZENDO = ['', 'lutando', 'ocupado', 'evoluindo', 'em duelo', 'em pausa'];

// ---------- nome ----------
const LETRAS = /^[A-Za-z0-9À-ÖØ-öø-ÿ]{3,14}$/, sem = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Em qualquer lugar do nome, e só no nome inteiro ou no começo (para não barrar "disputa" ou "Cuba").
const FEIAS = ['caralh', 'karalh', 'porra', 'bucet', 'merda', 'fodase', 'foder', 'fodid', 'viad', 'arromba', 'cuzao', 'cuzona', 'estupr', 'pedofil', 'xoxot', 'xerec', 'punhet', 'boquet', 'piroc', 'putaria', 'putinh', 'nazist', 'hitler', 'fuck', 'bitch', 'nigger', 'nigga', 'pussy', 'porno', 'filhodaput', 'vagabund'];
const COMECO = ['puta', 'puto', 'fdp', 'pqp', 'vsf', 'vtnc', 'penis', 'vagina', 'cuzin', 'shit', 'sexo', 'pinto'], INTEIRAS = ['cu', 'cus', 'pau', 'rola', 'dick', 'cock', 'kkk', 'foda', 'sex', 'anus'];
export function nomeFeio(n) {
  const a = sem(n), b = a.replace(/[0134578]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' })[c]), formas = [a, b, a.replace(/\d/g, '')].flatMap(x => [x, x.replace(/(.)\1+/g, '$1')]);
  return formas.some(x => FEIAS.some(f => x.includes(f) || x.includes(f.replace(/(.)\1+/g, '$1'))) || COMECO.some(f => x.startsWith(f)) || INTEIRAS.includes(x));
}
/** null se serve; senão, o motivo para mostrar à pessoa. */
export function problemaNoNome(n) {
  if (typeof n !== 'string' || !LETRAS.test(n)) return 'Use de 3 a 14 letras ou números, sem espaço.';
  return nomeFeio(n) ? 'Esse nome não pode. Escolha outro.' : null;
}
export const nomeValido = n => problemaNoNome(n) === null;
/** Aproveita um nome antigo: tira espaços e sinais. Vazio se não sobrar nada que sirva. */
export const aproveitar = n => { const s = String(n || '').replace(/[^A-Za-z0-9À-ÖØ-öø-ÿ]/g, '').slice(0, 14); return nomeValido(s) ? s : ''; };
export const nomeSorteado = () => 'Jogador' + (100 + Math.random() * 900 | 0);
/** Nome que ninguém está usando: Nina, Nina2, Nina3... preferido: como a pessoa já aparecia (depois de trocar de anfitrião). */
export function nomeLivre(nome, usados, preferido) {
  const u = new Set([...usados].map(sem)), base = nomeValido(nome) ? nome : 'Jogador'; if (preferido && nomeValido(preferido) && !u.has(sem(preferido)) && sem(preferido).startsWith(sem(base).slice(0, 12)) && /^\d*$/.test(preferido.slice(Math.min(base.length, 12)))) return preferido;
  if (!u.has(sem(base))) return base; for (let i = 2; ; i++) { const n = base.slice(0, 14 - String(i).length) + i; if (!u.has(sem(n))) return n; }
}

// ---------- conferências ----------
export const novoId = (n = 10) => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x & 31]).join(''); };
export const idValido = (s, n = 10) => typeof s === 'string' && s.length === n && /^[a-z0-9]+$/.test(s);
export const objeto = o => !!o && typeof o === 'object' && !Array.isArray(o);
export const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
export const inteiro = (v, a, b) => num(v, a, b) && Number.isInteger(v);
/** Texto recebido -> objeto com t (tipo), ou null. */
export function abrir(x) { if (typeof x !== 'string' || x.length > TAMANHO_MAXIMO) return null; try { const m = JSON.parse(x); return objeto(m) && typeof m.t === 'string' && m.t.length < 8 ? m : null; } catch { return null; } }

/** Quem é a pessoa e qual o Vinkou dela. forma: como ele anda no mundo; liberada: até onde evolui na luta. */
export function lerPerfil(o) {
  if (!objeto(o) || o.visual !== 'menino' && o.visual !== 'menina') return null; const especie = o.especie === null || o.especie === undefined ? null : ESPECIES.includes(o.especie) ? o.especie : undefined; if (especie === undefined) return null;
  const nivel = inteiro(o.nivel, 1, NIVEL_MAXIMO) ? o.nivel : 1, liberada = FORMAS[Math.max(0, Math.min(FORMAS.indexOf(o.liberada), FORMAS.indexOf(formaPorNivel(nivel))))];
  return { visual: o.visual, especie, forma: o.forma === 'filhote' ? 'filhote' : 'bolinha', nivel, liberada, estado: inteiro(o.estado, 0, 5) ? o.estado : 0, ...(o.campeao === 1 && { campeao: 1 }) }; // campeao: opcional, só enfeite (venceu os cinco rivais)
}
export const lerPessoa = o => { const p = lerPerfil(o); return p && idValido(o.id) && nomeValido(o.nome) ? { ...p, id: o.id, nome: o.nome, marca: idValido(o.marca, 8) ? o.marca : '', lento: o.lento === 1 } : null; };
/** Um ponto dentro do mundo: o mar inteiro, com uma sobra. */
export const lugar = (x, z) => num(x, MAR.x0 - 40, MAR.x1 + 40) && num(z, MAR.z0 - 40, MAR.z1 + 40);
/** Posição: [relógio de quem manda, x, y, z, vx, vy, vz, rumo, no chão, (na luta) x, z e rumo do Vinkou]. */
export function lerPosicao(p) {
  if (!Array.isArray(p) || p.length !== 9 && p.length !== 12) return null; const [ts, x, y, z, vx, vy, vz, r, c, bx, bz, br] = p;
  if (!num(ts, 0, 1e10) || !lugar(x, z) || !num(y, -30, 80) || !num(vx, -30, 30) || !num(vy, -40, 40) || !num(vz, -30, 30) || !num(r, -1e4, 1e4) || c !== 0 && c !== 1) return null;
  if (p.length === 12 && (!lugar(bx, bz) || !num(br, -1e4, 1e4))) return null; return p.slice();
}
/** Torneira: deixa passar no máximo tantas mensagens por segundo. */
export class Torneira { constructor(porSegundo, folga = porSegundo * 2) { this.q = porSegundo; this.max = this.n = folga; this.t = 0; } passa(agora) { this.n = Math.min(this.max, this.n + (agora - this.t) / 1000 * this.q); this.t = agora; if (this.n < 1) return false; this.n--; return true; } }
