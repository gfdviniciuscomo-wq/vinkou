// Só no celular: descobre a força do aparelho, diz o que cada degrau do gráfico desenha e escolhe o degrau sozinho.
// Não usa a tela nem o three.js: a conta pode ser testada no Node (testes-luta/ajuste.mjs).

/** pontos: quantos pontos a imagem tem por dentro; mato e mag: quanto da vegetação e das partículas; som: tamanho da sombra; cada: de quantos em quantos quadros ela é refeita.
 *  Em metros da câmera: perto = até onde árvores e casas aparecem completas; miudo = até onde aparecem pedrinhas e pétalas; bicho = até onde pessoas e Vinkous usam a malha completa e a média; sombra = até onde eles fazem sombra; ve = até onde os pequenos são desenhados.
 *  capim: folha de capim com um triângulo só. Os dois primeiros (uns 1080p e 850p) são só para celular forte. */
export const DEGRAUS = [
  { pontos: 2600e3, mato: .32, mag: .85, som: 1024, cada: 1, perto: 24, miudo: 38, bicho: [7, 20], sombra: 30, ve: 48 },
  { pontos: 1600e3, mato: .32, mag: .85, som: 1024, cada: 1, perto: 24, miudo: 38, bicho: [7, 20], sombra: 30, ve: 48 },
  { pontos: 900e3, mato: .32, mag: .85, som: 1024, cada: 1, perto: 22, miudo: 36, bicho: [5, 17], sombra: 24, ve: 48 },
  { pontos: 640e3, mato: .21, mag: .7, som: 1024, cada: 2, perto: 19, miudo: 32, bicho: [0, 14], sombra: 17, ve: 44 },
  { pontos: 440e3, mato: .14, mag: .55, som: 1024, cada: 2, perto: 16, miudo: 28, bicho: [0, 12], sombra: 13, ve: 40, capim: true },
  { pontos: 300e3, mato: .1, mag: .45, som: 512, cada: 3, perto: 13, miudo: 22, bicho: [0, 10], sombra: 10, ve: 34, capim: true },
  { pontos: 200e3, mato: .05, mag: .35, som: 512, cada: 4, perto: 10, miudo: 16, bicho: [0, 7], sombra: 7, ve: 28, capim: true }];
/** PC em Automática. O degrau 0 é a qualidade Alta de sempre, com o acabamento da imagem; os outros funcionam como no celular. */
export const DEGRAUS_PC = [
  { alta: true },
  { pontos: 2100e3, mato: .85, ralo: [18, .55], mag: 1, som: 2048, cada: 1, perto: 40, miudo: 60, bicho: [12, 30], sombra: 40, ve: 75 },
  { pontos: 1400e3, mato: .6, ralo: [12, .45], mag: .85, som: 1024, cada: 1, perto: 28, miudo: 42, bicho: [7, 20], sombra: 30, ve: 60 },
  { pontos: 922e3, mato: .42, ralo: [9, .4], mag: .7, som: 1024, cada: 2, perto: 20, miudo: 32, bicho: [5, 17], sombra: 24, ve: 48 },
  { pontos: 700e3, mato: .32, ralo: [8, .38], mag: .7, som: 1024, cada: 2, perto: 18, miudo: 32, bicho: [0, 14], sombra: 17, ve: 44 },
  { pontos: 520e3, mato: .24, ralo: [7, .34], mag: .55, som: 1024, cada: 2, perto: 15, miudo: 26, bicho: [0, 12], sombra: 13, ve: 40, capim: true },
  { pontos: 360e3, mato: .12, ralo: [6, .34], mag: .45, som: 512, cada: 3, perto: 12, miudo: 20, bicho: [0, 9], sombra: 9, ve: 32, capim: true }];
/** Abaixo disto, em cada degrau, o PC desce. 50 na Alta: entre 42 e 50 já dava para sentir o engasgo e nada mudava (dono, 30/12). ralo: [de quantos metros em diante o capim rareia, quanto sobra longe]. */
export const MINIMO_PC = [50, 48, 44, 36, 33, 28.5, 0], COMECO_PC = { fraco: 4, medio: 2, forte: 0 };
/** Força do computador, pelo nome da placa e pela memória. Vídeo integrado antigo ou até 4 GB de memória = fraco. O que não conhece conta como forte: a medida dos quadros corrige. */
export function classePC(placa = '', memoria = 0) {
  if (memoria && memoria <= 4 || /swiftshader|llvmpipe|basic render|intel.*\bhd graphics|intel.*gma|radeon\S*( \(tm\))? (hd |r[2-7] graphics|(rx )?vega ?([1-9]|1[01])? graphics|(rx )?vega ([1-9]|1[01])\b)|geforce (gt )?[2-7][1-3]0m?\b|mx1[13]0/i.test(placa)) return 'fraco';
  if (/intel.*(uhd|iris|arc.*graphics)|radeon\S*( \(tm\))? (graphics|[67]\d0m)|geforce (gtx? ?(7[45]0|9[45]0m?|1030|1050)|mx\d+)/i.test(placa)) return 'medio'; return 'forte';
}
/** Menos quadros por segundo do que isto, em cada degrau, é hora de descer. */
const MINIMO = [52, 50, 44, 38, 33, 28.5, 0];

/** 'fraco', 'medio' ou 'forte', pelo nome da placa de vídeo e pela memória. É só o ponto de partida: quem manda é a medida dos quadros. */
export function classe(placa = '', memoria = 0) {
  if (memoria && memoria <= 2 || /mali-(4\d\d|t\d+|g31|g51|g52)\b|adreno\D*([2-5]\d\d|60\d|61\d)\b|powervr.*(ge8|sgx|g6|rogue)|videocore|swiftshader|llvmpipe/i.test(placa)) return 'fraco';
  if (/apple|adreno\D*(6[4-9]\d|7[2-9]\d|8\d\d)\b|mali-g(7[6-8]|[679]1\d|[79]2\d)\b|immortalis|xclipse/i.test(placa) && !(memoria && memoria <= 4)) return 'forte'; return 'medio';
}
let achada = null;
/** pc: usa a régua de computador. A primeira pergunta vale para o jogo todo. */
export function aparelho(pc = false) {
  if (achada) return achada; let placa = ''; try { const g = document.createElement('canvas').getContext('webgl'), x = g?.getExtension('WEBGL_debug_renderer_info'); placa = x && g.getParameter(x.UNMASKED_RENDERER_WEBGL) || ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* o navegador esconde: fica no meio */ }
  return achada = (pc ? classePC : classe)(placa, navigator.deviceMemory);
}
export const COMECO = { fraco: 5, medio: 3, forte: 2 };

/** Escolhe o degrau pelos quadros de verdade. Desce rápido, sobe devagar e não volta logo a um degrau que já travou. */
export class Ajuste {
  constructor(n = 3, total = DEGRAUS.length, minimo = MINIMO) { this.total = total; this.minimo = minimo; this.comecar(n); }
  comecar(n) { this.n = n; this.l = []; this.soma = 0; this.pausa = 1500; this.tempo = 0; this.ruim = this.bom = this.semGanho = 0; this.antes = null; this.trava = 0; this.falhas = Array(this.total).fill(0); this.livreEm = Array(this.total).fill(0); this.subiu = -1e9; this.origem = n; this.parou = false; }
  #zerar(pausa = 0) { this.l.length = 0; this.soma = 0; this.pausa = Math.max(this.pausa, pausa); }
  #vai(n, pausa = 700) { this.n = n; this.ruim = this.bom = 0; this.#zerar(pausa); return n; }
  /** ms: tempo desde o quadro anterior. valendo: jogo na tela, sem menu nem cena. sobe: agora é boa hora para tentar uma imagem melhor. Devolve o degrau novo, ou null. */
  quadro(ms, valendo, sobe = true) {
    if (!valendo) { this.#zerar(900); return null; } if (ms > 1500) { this.#zerar(700); return null; } // outra aba, tela apagada ou carregamento: não conta
    if (this.pausa > 0) { this.pausa -= ms; return null; } this.tempo += ms; this.l.push(ms); this.soma += ms; if (this.soma < 1000) return null;
    const l = this.l.sort((a, b) => a - b), c = l.length, pouco = c < 8, usa = pouco ? c : c - Math.max(1, Math.round(c * .08)), fps = this.fps = usa * 1000 / l.slice(0, usa).reduce((a, b) => a + b), firme = l[c * .85 | 0] < l[c * .15 | 0] * 1.25; this.l = []; this.soma = 0; // os piores quadros ficam fora: um engasgo só não derruba a imagem
    const min = this.trava ? this.trava * .85 : this.minimo[this.n]; if (fps < min) { this.ruim++; this.bom = 0; } else { this.ruim = 0; this.bom = !this.trava && fps > 55 ? this.bom + 1 : 0; if (fps > min * 1.15) { this.antes = null; this.semGanho = 0; } }
    if (this.antes !== null) { // desceu e não melhorou? O limite não é o desenho
      if (fps < this.antes * 1.08) this.semGanho++; else this.semGanho = 0; this.antes = null;
      if (this.semGanho >= 2 && firme && Math.abs(fps - 30) < 1.5) { this.trava = 30; this.semGanho = 0; return this.n === this.origem ? null : this.#vai(this.origem); } // aparelho economizando bateria: 30 por segundo é o teto dele, e a imagem boa volta
    }
    if (this.ruim && this.n < this.total - 1) {
      const novo = this.tempo < 12000, provando = this.tempo - this.subiu < 9000, feio = fps < min * .6; if (this.ruim < (pouco ? 2 : novo || provando || feio ? 1 : 2)) return null;
      this.falhas[this.n]++; this.livreEm[this.n] = this.falhas[this.n] > 2 ? Infinity : this.tempo + 90e3 * 2 ** (this.falhas[this.n] - 1); if (!this.semGanho) this.origem = this.n; this.antes = fps; return this.#vai(Math.min(this.total - 1, this.n + (feio && !provando ? 2 : 1)));
    }
    if (sobe && this.n > 0 && this.bom >= (this.falhas[this.n - 1] ? 12 : 5) && this.tempo >= this.livreEm[this.n - 1]) { this.subiu = this.tempo; return this.#vai(this.n - 1); }
    if (!sobe && this.bom > 4) this.bom = 4; return null;
  }
}
