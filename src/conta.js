// Conta com nome e senha: o mesmo jogo em qualquer aparelho. Guarda no Supabase (funções vinkou_*, ver banco/conta.sql na pasta do projeto).
// A senha nunca fica guardada aqui: depois de entrar, o aparelho guarda um passe, que só serve para este jogo.
// Regra de ouro: nunca trocar um jogo por outro sem saber. Se dois aparelhos jogaram separados, a pessoa escolhe.
import { NUVEM } from './online/nuvem-config.js';
import * as L from './luta/index.js';
import { nomeForma } from './evolucao.js';
import { problemaNoNome } from './online/mensagens.js';
const CHAVE = 'vinkou-conta', JOGO = 'vinkou', A_CADA = 20000, FICHA = globalThis.VINKOU_CONTA; // FICHA: só nos testes
export const TEM_CONTA = !!(FICHA?.url || NUVEM.url && NUVEM.chave) && FICHA !== false;
/** O que é do aparelho, e não do jogo: não vai para a conta. */
export const DO_APARELHO = ['qualidade', 'degrau', 'degrauPC', 'automaticaPC', 'volume', 'online', 'aparelho'];
export const soJogo = g => { const j = {}; for (const k of Object.keys(g)) if (!DO_APARELHO.includes(k)) j[k] = g[k]; return j; };
/** Põe o jogo j em g, no lugar do que havia, sem mexer nos ajustes do aparelho. */
export function trocarJogo(g, j) { for (const k of Object.keys(g)) if (!DO_APARELHO.includes(k)) delete g[k]; for (const k of Object.keys(j)) if (!DO_APARELHO.includes(k)) g[k] = j[k]; return g; }
export const resumo = g => { const p = g?.progresso; if (!p || !L.ESPECIES.includes(p.especie)) return 'jogo no começo'; return `${g.apelido || nomeForma(L, p.especie, L.FORMAS.includes(p.forma) ? p.forma : 'bolinha')}, nível ${Math.round(+p.nivel) || 1}${g.moedas > 0 ? `, ${Math.round(g.moedas).toLocaleString('pt-BR')} moedas` : ''}`; };
const ERROS = { nome: 'Use de 3 a 14 letras ou números no nome, sem espaço.', senha: 'A senha precisa ter pelo menos 6 letras ou números.', usado: 'Esse nome já tem dono. Escolha outro.', errado: 'Nome ou senha não conferem. Tente de novo.', travada: 'Muitas tentativas erradas. Espere 10 minutos e tente de novo.', espere: 'Muita gente criando conta agora. Tente daqui a pouco.', jogo: 'Este jogo não coube na conta. Avise quem fez o Vinkou.', rede: 'Não consegui falar com a internet. Tente de novo.', passe: 'Entre na sua conta de novo.' };
export const explica = e => ERROS[e] || ERROS.rede;

async function chama(f, corpo, { tempo = 9000, saindo = false } = {}) {
  const url = FICHA?.url || NUVEM.url, chave = FICHA?.chave || NUVEM.chave, texto = JSON.stringify(corpo), c = new AbortController(), t = setTimeout(() => c.abort(), tempo);
  try { const r = await fetch(`${url}/rest/v1/rpc/vinkou_${f}`, { method: 'POST', headers: { apikey: chave, 'Content-Type': 'application/json' }, body: texto, signal: c.signal, keepalive: saindo && texto.length < 60000, cache: 'no-store' }); if (!r.ok) return { erro: 'rede' }; const j = await r.json(); return j && typeof j === 'object' ? j : { erro: 'rede' }; } catch { return { erro: 'rede' }; } finally { clearTimeout(t); }
}

export class Conta {
  /** g: o jogo na memória. gravar(): põe g no navegador. */
  constructor(g, gravar) { this.g = g; this.gravar = gravar; this.outro = null; this.caiu = false; this.enviando = null; this.parada = false; this.ficha = this.#ler(); }
  #ler() { try { const f = JSON.parse(localStorage.getItem(CHAVE) || 'null'); return f && typeof f === 'object' && /^[0-9a-f]{64}$/.test(f.passe) && Number.isInteger(f.versao) ? f : null; } catch { return null; } }
  #por(f) { this.ficha = f; try { if (f) localStorage.setItem(CHAVE, JSON.stringify(f)); else localStorage.removeItem(CHAVE); } catch { /* sem lugar para guardar */ } }
  get dentro() { return !!this.ficha; } get nome() { return this.ficha?.nome || ''; }
  /** Mudou desde a última vez que a conta recebeu? O lugar onde a pessoa está sozinho não conta. */
  #marca() { const { pos, tempo, ...j } = soJogo(this.g), s = JSON.stringify(j); let h = 5381; for (let i = 0; i < s.length; i++) h = h * 33 ^ s.charCodeAt(i); return (h >>> 0) + '-' + s.length; }
  get mudou() { return !!this.ficha && this.ficha.marca !== this.#marca(); }
  #certo(versao) { this.#por({ ...this.ficha, versao, marca: this.#marca() }); }
  #adotar(jogo, versao) { trocarJogo(this.g, jogo); this.gravar(); this.#certo(versao); }

  /** Antes de o jogo abrir: se outro aparelho jogou depois, traz o jogo dele. Sem internet, segue com o que há aqui. */
  async abrir() {
    if (!this.dentro) return; const r = await chama('ler', { p_passe: this.ficha.passe, p_versao: this.ficha.versao }, { tempo: 6000 }); if (r.erro === 'passe') { this.#por(null); this.caiu = true; return; } if (r.erro || !r.jogo) return;
    if (!this.mudou || !this.g.progresso) this.#adotar(r.jogo, r.versao); else if (!r.jogo.progresso) this.#por({ ...this.ficha, versao: r.versao }); else this.outro = { jogo: r.jogo, versao: r.versao };
  }
  async criar(nome, senha) {
    const p = problemaNoNome(nome); if (p) return p; if (senha.length < 6) return ERROS.senha; if (new TextEncoder().encode(senha).length > 64) return 'Essa senha é comprida demais.';
    const r = await chama('criar', { p_nome: nome, p_senha: senha, p_jogo: soJogo(this.g) }); if (r.erro) return explica(r.erro); this.#por({ passe: r.passe, nome: r.nome, versao: r.versao, marca: this.#marca() }); return null;
  }
  /** Devolve null se deu certo. Se já havia outro jogo aqui, this.outro fica com o da conta, e a pessoa escolhe. */
  async entrar(nome, senha) {
    if (!nome || !senha) return 'Escreva o nome e a senha.'; const r = await chama('entrar', { p_nome: nome, p_senha: senha }); if (r.erro) return explica(r.erro); if (!r.jogo) return ERROS.rede;
    this.#por({ passe: r.passe, nome: r.nome, versao: r.versao, marca: '' }); if (this.g.progresso && r.jogo.progresso && JSON.stringify(soJogo(this.g).progresso) !== JSON.stringify(r.jogo.progresso)) this.outro = { jogo: r.jogo, versao: r.versao }; else if (this.g.progresso && !r.jogo.progresso) this.#por({ ...this.ficha, marca: '' }); else this.#adotar(r.jogo, r.versao); return null;
  }
  /** Dois jogos diferentes: fica o daqui (e vai para a conta) ou o da conta (e a página precisa recomeçar: devolve true). */
  async escolher(daqui) {
    const o = this.outro; if (!o) return false; this.outro = null; if (!daqui) { this.parada = true; this.#adotar(o.jogo, o.versao); return true; }
    this.#por({ ...this.ficha, versao: o.versao, marca: '' }); await this.enviar(); return false;
  }
  /** Manda o jogo para a conta, se mudou. Devolve true se a conta está em dia. */
  async enviar({ saindo = false, sempre = false } = {}) {
    if (!this.dentro || this.outro || this.parada || !this.g.progresso) return false; if (!sempre && !this.mudou) return true; if (this.enviando && !saindo) return this.enviando;
    const marca = this.#marca(), f = this.ficha; const vai = (async () => { const r = await chama('salvar', { p_passe: f.passe, p_versao: f.versao, p_jogo: soJogo(this.g) }, { saindo }); if (this.ficha?.passe !== f.passe) return false; if (r.erro === 'passe') { this.#por(null); this.caiu = true; return false; } if (r.erro === 'outro') { if (r.jogo && JSON.stringify(r.jogo.progresso) !== JSON.stringify(this.g.progresso)) this.outro = { jogo: r.jogo, versao: r.versao }; else this.#por({ ...this.ficha, versao: r.versao }); return false; } if (r.erro) return false; this.#por({ ...this.ficha, versao: r.versao, marca }); return true; })();
    this.enviando = vai; try { return await vai; } finally { this.enviando = null; }
  }
  /** Sai da conta e tira o jogo deste aparelho. Só depois de a conta ter recebido tudo. */
  async sair() { if (this.enviando) await this.enviando; if (!await this.enviar({ sempre: this.mudou })) return false; const p = this.ficha.passe; this.parada = true; await chama('sair', { p_passe: p }); this.#por(null); trocarJogo(this.g, {}); this.gravar(); return true; }
  vigiar(pode) { setInterval(() => { if (pode()) this.enviar(); }, FICHA?.aCada || A_CADA); addEventListener('visibilitychange', () => { if (document.hidden) this.enviar({ saindo: true }); }); addEventListener('pagehide', () => { this.enviar({ saindo: true }); }); }
}

/** As telas. h: historia. recomecar(): abre a página de novo, com o jogo que está guardado. */
export class TelasDaConta {
  constructor(conta, ui, recomecar) { this.c = conta; this.ui = ui; this.recomecar = recomecar; }
  async #pede(titulo, texto, botao, nome = '') { let t = texto, n = nome; for (;;) { const r = await this.ui.perguntar({ nome: titulo, texto: t, campo: 'Nome', valor: n, max: 14, senha: 'Senha', botoes: [botao, 'Voltar'], voltar: 1 }); if (r === 1) return false; n = this.ui.texto; const s = this.ui.senha; this.ui.dica('Um instante...', 12); const e = await (titulo === 'Criar conta' ? this.c.criar(n, s) : this.c.entrar(n, s)); this.ui.dica(null); if (!e) return true; t = e; } }
  /** Na tela de título ou na pausa. Devolve true se a página vai recomeçar. */
  async entrar() { if (!await this.#pede('Já tenho conta', 'Escreva o nome e a senha da sua conta para continuar de onde parou.', 'Entrar', '')) return false; if (this.c.outro) { if (!await this.decidir()) return false; } this.recomecar(); return true; }
  async criar() {
    if (!await this.#pede('Criar conta', 'Escolha um nome e uma senha só do Vinkou. Com eles você continua este jogo em qualquer aparelho. Anote a senha: não dá para recuperar!', 'Criar', this.c.g.usuario || '')) return false;
    await this.ui.perguntar({ nome: 'Conta criada!', texto: `${this.c.nome}, seu jogo está guardado na conta. Em outro aparelho, abra o Vinkou, escolha "Já tenho conta" e use o mesmo nome e senha.`, botoes: ['Entendi'] }); return true;
  }
  /** Dois jogos separados. Devolve true se ficou o da conta. */
  async decidir() { const o = this.c.outro; if (!o) return false; const r = await this.ui.perguntar({ nome: 'Qual jogo você quer?', texto: `Neste aparelho: ${resumo(this.c.g)}. Na conta: ${resumo(o.jogo)}. O que você não escolher será trocado.`, botoes: ['Ficar com o da conta', 'Ficar com o deste aparelho'] }); this.ui.dica('Um instante...', 12); const v = await this.c.escolher(r === 1); this.ui.dica(null); return v; }
  async menu() {
    const r = await this.ui.perguntar({ nome: `Conta: ${this.c.nome}`, texto: 'Seu jogo é guardado sozinho na conta. Para outra pessoa jogar neste aparelho com a conta dela, use "Trocar de conta".', botoes: ['Continuar jogando', 'Trocar de conta'], voltar: 0 }); if (r !== 1) return false; this.ui.dica('Guardando seu jogo...', 12); const foi = await this.c.sair(); this.ui.dica(null);
    if (!foi) { if (this.c.outro) { if (await this.decidir()) this.recomecar(); return false; } await this.ui.perguntar({ nome: 'Ainda não', texto: 'Não consegui guardar seu jogo na conta agora. Confira a internet e tente de novo. Nada foi apagado.', botoes: ['Entendi'] }); return false; } this.recomecar(); return true;
  }
}
