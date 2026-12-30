// Teclado, mouse e controle viram uma ação simples. As regras só conhecem a ação.
const ZONA = .18;
export class Entrada {
  constructor(alvo) {
    this.t = new Set(); this.novas = new Set(); this.mx = this.my = this.roda = 0; this.alvo = alvo; this.arrasta = false; this.antes = []; this.modo = 'teclado'; this.sensi = 1; this.semPulo = false; // semPulo: o botão de pular fechou uma tela e ainda não foi solto
    this.tq = { x: 0, y: 0, b: new Set(), n: new Set() }; // dedos na tela (src/toque.js): analógico e botões do controle
    addEventListener('keydown', e => { if (e.target?.tagName === 'INPUT') { if (!e.code && e.key === 'Enter') { e.preventDefault(); this.novas.add('Enter'); } if (['Enter', 'NumpadEnter', 'Escape', 'Tab'].includes(e.code)) { e.preventDefault(); this.novas.add(e.code); } return; } if (['Space', 'Enter', 'NumpadEnter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (!e.repeat) this.novas.add(e.code); this.t.add(e.code); this.modo = 'teclado'; });
    addEventListener('keyup', e => this.t.delete(e.code)); addEventListener('blur', () => this.t.clear());
    alvo.addEventListener('mousedown', () => { this.arrasta = true; }); addEventListener('mouseup', e => { this.arrasta = false; if (e.button === 2) this.t.delete('Mouse2'); });
    addEventListener('mousedown', e => { if (e.button === 2) { this.novas.add('Mouse2'); this.t.add('Mouse2'); this.modo = 'teclado'; } }); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (document.pointerLockElement === alvo || this.arrasta) { this.mx += Math.max(-250, Math.min(250, e.movementX)); this.my += Math.max(-250, Math.min(250, e.movementY)); } });
    addEventListener('wheel', e => { this.roda += Math.sign(e.deltaY); }, { passive: true });
  }
  get controle() { return this.modo === 'controle'; }
  prender() { if (this.modo === 'toque') return; try { this.alvo.requestPointerLock?.()?.catch?.(() => {}); } catch { /* sem trava do mouse: dá para arrastar */ } }
  #pad(dt) {
    const p = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.axes.length >= 4), r = { x: 0, y: 0, cx: 0, cy: 0, b: [], n: [] }; if (!p) { this.antes = []; return this.#dedos(r); }
    const eixo = (x, y) => { const m = Math.hypot(x, y); if (m < ZONA) return [0, 0]; const k = Math.min(1, (m - ZONA) / (.95 - ZONA)) / m; return [x * k, y * k]; }; // zona morta redonda
    [r.x, r.y] = eixo(p.axes[0], p.axes[1]); [r.cx, r.cy] = eixo(p.axes[2], p.axes[3]); r.b = p.buttons.map(b => b.pressed || b.value > .4); r.n = r.b.map((b, i) => b && !this.antes[i]); this.antes = r.b; this.xbox = /xbox|xinput|045e/i.test(p.id || ''); if (r.x || r.y || r.cx || r.cy || r.n.some(Boolean)) this.modo = 'controle'; return this.#dedos(r);
  }
  /** Soma os botões da tela do celular aos do controle. */
  #dedos(r) { const q = this.tq; if (q.x || q.y) { r.x = q.x; r.y = q.y; } for (const i of q.b) r.b[i] = true; for (const i of q.n) r.b[i] = r.n[i] = true; q.n.clear(); return r; }
  /** Lê tudo de uma vez por quadro. giro: para onde a câmera olha, para a direção sair igual à da tela. */
  ler(dt, giro) {
    const T = this.t, N = this.novas, p = this.#pad(dt), k = (...c) => c.some(x => T.has(x)), n = (...c) => c.some(x => N.has(x));
    let x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0) + p.x + (p.b[15] ? 1 : 0) - (p.b[14] ? 1 : 0), y = (k('KeyS', 'ArrowDown') ? 1 : 0) - (k('KeyW', 'ArrowUp') ? 1 : 0) + p.y + (p.b[13] ? 1 : 0) - (p.b[12] ? 1 : 0); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    const s = Math.sin(giro), c = Math.cos(giro), forca = Math.hypot(p.x, p.y), pulo = k('Space') || !!p.b[0]; if (!pulo) this.semPulo = false;
    const r = {
      acao: { mx: x * c + y * s, mz: -x * s + y * c, correr: k('ShiftLeft', 'ShiftRight') || p.b[7] || forca > .92 && !k('KeyW'), pular: pulo && !this.semPulo, ataque: k('Digit1') || p.b[2] ? 1 : k('Digit2') || p.b[3] ? 2 : k('Digit3') || p.b[5] ? 3 : k('Digit4') || p.b[4] ? 4 : 0, interagir: k('KeyF') || !!p.b[1] },
      camX: this.mx * .0024 * this.sensi + p.cx * Math.abs(p.cx) * 3.1 * dt, camY: this.my * .0021 * this.sensi + p.cy * Math.abs(p.cy) * 2.1 * dt, zoom: this.roda * .4,
      luta: { golpe: k('Digit1', 'Numpad1') || p.b[2] ? 1 : k('Digit2', 'Numpad2') || p.b[3] ? 2 : k('Digit3', 'Numpad3') || p.b[5] ? 3 : k('Digit4', 'Numpad4') || p.b[4] ? 4 : 0, mx: x * c + y * s, mz: -x * s + y * c, desviar: n('Space') || !!p.n[0], defender: n('KeyQ', 'Mouse2') || !!p.n[1], segurar: k('KeyQ', 'Mouse2') || !!p.b[1], especial: n('KeyE') || !!p.n[7], evoluir: n('KeyR') || !!p.n[6], fugir: n('KeyX') || !!p.n[8] }, agir: n('KeyF') || !!p.n[1], pula: n('Enter', 'Space', 'KeyF') || !!p.n[0], menu: n('Escape') || !!p.n[9],
      ui: { cima: n('ArrowUp', 'KeyW') || p.n[12] || p.y < -.6 && !this.uy, baixo: n('ArrowDown', 'KeyS') || p.n[13] || p.y > .6 && !this.uy, esquerda: n('ArrowLeft', 'KeyA') || p.n[14] || p.x < -.6 && !this.ux, direita: n('ArrowRight', 'KeyD', 'Tab') || p.n[15] || p.x > .6 && !this.ux, ok: n('Enter', 'NumpadEnter', 'Space') || !!p.n[0], voltar: n('Escape') || !!p.n[1] },
    };
    this.uy = Math.abs(p.y) > .4; this.ux = Math.abs(p.x) > .4; this.mx = this.my = this.roda = 0; N.clear(); return r;
  }
}
