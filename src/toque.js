// Botões na tela do celular. Aqui não há regra nenhuma: o dedo vira o mesmo controle que src/entrada.js já entende
// (analógico e números dos botões do controle), e o resto do jogo não sabe a diferença.
const $ = s => document.querySelector(s), perto = (v, a, b) => Math.max(a, Math.min(b, v));
/** É aparelho de toque? Vale o tipo de ponteiro principal, não o tamanho da tela. */
export const DE_TOQUE = navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;
// o que cada botão da tela aperta no controle: ✕ 0, ○ 1, □ 2, △ 3, L1 4, R1 5, L2 6, R2 7, Create 8, Options 9
const GOLPE = [0, 2, 3, 5, 4], botaoDe = e => { const b = e.closest?.('[data-b],#luta [data-g],#vinc,#fugir'); if (!b) return -1; const g = b.dataset.g; return b.dataset.b ? +b.dataset.b : g ? g === 'd' ? 0 : g === 'r' ? 1 : GOLPE[+g] : b.id === 'vinc' ? 7 : b.id === 'fugir' ? 8 : -1; };

export class Toque {
  /** aoDeitar(emPe): avisa quando o aparelho fica em pé ou volta. */
  constructor(entrada, tela, { aoDeitar }) {
    this.e = entrada; this.dedos = new Map(); this.livre = false; this.pinca = 0; this.eixo = [0, 0]; const op = { passive: false }, cap = { capture: true, passive: false };
    document.body.insertAdjacentHTML('beforeend', `<div id="toque"><div id="alav"><i></i></div><div id="pulo" class="tb" data-b="0"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18l9-10 9 10M16 9v17"/></svg><span>Pular</span></div><div id="pausa" class="tb" data-b="9" aria-label="Pausa"><svg viewBox="0 0 32 32"><path d="M9 6h5v20H9zM18 6h5v20h-5z" fill="currentColor"/></svg></div></div><div id="vire"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="6" width="20" height="36" rx="4" opacity=".5"/><rect x="22" y="38" width="36" height="20" rx="4"/><path d="M38 12c8 1 13 6 14 14M46 22l6 5 5-6"/></svg><b>Vire o celular de lado</b><span>O Vinkou é jogado com a tela deitada.</span></div>`);
    $('#acao').dataset.b = $('#ovo').dataset.b = $('#chama').dataset.b = 1; this.alav = $('#alav'); this.bola = $('#alav i');
    addEventListener('pointerdown', ev => this.#desce(ev, tela), cap); addEventListener('pointermove', ev => this.#anda(ev), op); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, ev => this.#sobe(ev.pointerId)); addEventListener('blur', () => this.soltar());
    // nada de zoom, rolagem, seleção ou menu do navegador
    addEventListener('touchstart', ev => { if (!ev.target.closest?.('button,input,#pular,#demo')) ev.preventDefault(); }, op); addEventListener('touchmove', ev => { if (!ev.target.closest?.('input,.rola')) ev.preventDefault(); }, op);
    for (const n of ['gesturestart', 'gesturechange', 'selectstart', 'dragstart']) addEventListener(n, ev => { if (ev.target.tagName !== 'INPUT') ev.preventDefault(); }, op);
    addEventListener('focusin', ev => document.body.classList.toggle('digita', ev.target.tagName === 'INPUT')); addEventListener('focusout', () => document.body.classList.remove('digita')); addEventListener('mousedown', ev => { if (document.body.classList.contains('digita') && ev.target.closest?.('button')) ev.preventDefault(); }, true); // o botão não tira o campo de foco antes da hora: senão o cartão muda de lugar e o toque se perde
    addEventListener('click', ev => { if (entrada.modo === 'toque' && ev.target.closest?.('#abre button') && !this.saiu) telaCheia(true); }); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) this.saiu = true; }); // saiu por querer: não insiste
    const pe = matchMedia('(orientation: portrait)'), vira = () => { document.body.classList.toggle('empe', pe.matches); this.soltar(); if (entrada.modo === 'toque') aoDeitar(pe.matches); }; pe.addEventListener('change', vira); document.body.classList.toggle('empe', pe.matches);
    if (DE_TOQUE) entrada.modo = 'toque'; document.body.classList.toggle('toque', entrada.modo === 'toque');
  }
  #desce(ev, tela) {
    if (ev.pointerType === 'mouse') { if (this.e.modo === 'toque') this.e.modo = 'teclado'; return; }
    const antes = this.e.modo; this.e.modo = 'toque'; const b = botaoDe(ev.target), id = ev.pointerId, q = this.e.tq;
    if (b >= 0) { if (antes !== 'toque' && ev.target.closest('#toque')) return; ev.preventDefault(); ev.stopPropagation(); const el = ev.target.closest('[data-b],[data-g],#vinc,#fugir'); el.classList.add('aperta'); this.dedos.set(id, { b, el }); q.b.add(b); q.n.add(b); return; }
    if (ev.target !== tela) return; ev.preventDefault(); const x = ev.clientX, y = ev.clientY;
    if (x < innerWidth * .45 && ![...this.dedos.values()].some(d => d.a)) { // o analógico nasce onde o dedo encostou
      const r = this.r = this.alav.offsetWidth / 2 || 60, cx = perto(x, r * .8, innerWidth * .45), cy = perto(y, r, innerHeight - r * .7); this.dedos.set(id, { a: 1, cx, cy }); this.#mover(this.dedos.get(id), x, y); } else this.dedos.set(id, { c: 1, x, y });
  }
  #mover(d, x, y) { const r = this.r * .72; let dx = (x - d.cx) / r, dy = (y - d.cy) / r; const m = Math.hypot(dx, dy), k = m > 1 ? 1 / m : 1; dx *= k; dy *= k; this.eixo = m < .16 ? [0, 0] : [dx, dy]; this.alav.classList.add('usa'); this.alav.style.left = d.cx + 'px'; this.alav.style.top = d.cy + 'px'; this.bola.style.transform = `translate(${dx * r}px,${dy * r}px)`; }
  #anda(ev) {
    const d = this.dedos.get(ev.pointerId); if (!d) return; ev.preventDefault(); if (d.a) return this.#mover(d, ev.clientX, ev.clientY); if (!d.c) return;
    const cam = [...this.dedos.values()].filter(q => q.c), dx = ev.clientX - d.x, dy = ev.clientY - d.y, t = () => Math.hypot(cam[0].x - cam[1].x, cam[0].y - cam[1].y);
    if (cam.length > 1) { const a = t(); d.x = ev.clientX; d.y = ev.clientY; if (this.livre) this.e.roda -= (t() - a) / 45; return; } // dois dedos: aproxima e afasta
    d.x = ev.clientX; d.y = ev.clientY; if (this.livre) { this.e.mx += dx * 2.3; this.e.my += dy * 2; }
  }
  #sobe(id) { const d = this.dedos.get(id); if (!d) return; this.dedos.delete(id); if (d.a) this.#centro(); if (d.el) { d.el.classList.remove('aperta'); if (![...this.dedos.values()].some(o => o.b === d.b)) this.e.tq.b.delete(d.b); } }
  #centro() { this.eixo = [0, 0]; this.alav.classList.remove('usa'); this.alav.style.left = this.alav.style.top = this.bola.style.transform = ''; }
  soltar() { for (const id of [...this.dedos.keys()]) this.#sobe(id); this.e.tq.n.clear(); }
  /** Uma vez por quadro, antes de ler a entrada. anda: passeando; luta: em combate; pausa: dá para pausar. */
  quadro({ anda, luta, pausa }) {
    const t = this.e.modo === 'toque', c = document.body.classList; this.livre = anda || luta; [this.e.tq.x, this.e.tq.y] = this.livre && t ? this.eixo : [0, 0];
    const k = t + '' + anda + luta + pausa; if (k === this.k) return; this.k = k; c.toggle('toque', t); c.toggle('anda', !!anda); c.toggle('lutando', !!luta); c.toggle('pausavel', !!pausa); if (!t) this.soltar();
  }
}
export const podeTelaCheia = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
/** Só funciona dentro de um toque ou clique. No iPhone o navegador não deixa: lá, "Adicionar à Tela de Início". */
export async function telaCheia(v = !document.fullscreenElement) {
  try { if (v && !document.fullscreenElement) { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } else if (!v && document.fullscreenElement) await document.exitFullscreen(); } catch { /* o navegador não deixou: segue em janela */ }
}
