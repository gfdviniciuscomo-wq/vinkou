import * as THREE from 'three';
import { GLTFLoader } from '../../lib/loaders/GLTFLoader.js';
import { clone } from '../../lib/utils/SkeletonUtils.js';
import { Crianca } from './crianca.js';
import { baixar, modelo } from '../carga.js';
import { passada } from '../som.js';
import { emagrecer } from './enxuto.js';
import { altura, caisEm, distCaminho, naIlha, nivelAgua, CAVERNA, TREINO } from '../regras/terreno.js';

/** Do que é feito o chão debaixo do pé, para o som do passo. */
function piso(e) {
  const { x, y, z } = e, h = altura(x, z); if (y > h + .14) return caisEm(x, z, .3) || h < nivelAgua(x, z) + .3 ? 'madeira' : 'pedra'; // em cima de algo: cais, píer ou pedra
  if (nivelAgua(x, z) - y > .04) return 'agua'; if (z < CAVERNA.boca + 1 && Math.abs(x - CAVERNA.x) < 5 || Math.hypot(x, z) < 15) return 'pedra'; if (y < 1.4) return 'areia'; return naIlha(x, z) || distCaminho(x, z) < 1.4 || Math.hypot(x - TREINO.x, z - TREINO.z) < 9 ? 'terra' : 'grama';
}

// Nomes aceitos para cada animação (sem acento, minúsculo, por começo de palavra).
const NOMES = { parado: ['parado', 'idle'], andar: ['andar', 'walk'], correr: ['correr', 'run'], pular: ['pular', 'pulo', 'jump'], cair: ['cair', 'queda', 'fall'], comemorar: ['comemorar', 'cheer'], levantar: ['levantar', 'braco', 'vinkar'], chamar: ['chamar'] };
const guardados = new Map(), limpo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Baixa menino.glb / menina.glb se existirem. Chamar uma vez ao abrir. */
export async function prepararPessoas(S, arquivos) {
  for (const n of ['menino', 'menina', 'duelista_1', 'duelista_2', 'duelista_3', 'duelista_4']) if (arquivos.has(n + '.glb')) await baixar(modelo(n)).then(b => new GLTFLoader().parseAsync(b, '')).then(async g => { await emagrecer(g.scene, true); g.scene.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); guardados.set(n, g); }, e => console.warn('modelo', n, 'não abriu:', e.message));
  Pessoa.S = S;
}
/** Desenho de uma criança. e.visual = 'menino' | 'menina'. Sem o arquivo, usa a criança esculpida em código. */
export class Pessoa {
  constructor(e) {
    this.obj = new THREE.Group(); const g = guardados.get(e.visual) || (e.visual ? guardados.get('menino') : null) || guardados.values().next().value;
    if (!g) { this.reserva = new Crianca(Pessoa.S); this.obj = this.reserva.obj; return; }
    const m = clone(g.scene); this.obj.add(m); m.traverse(o => { if (o.isMesh && o.material.name === 'cristal') { o.material = o.material.clone(); this.cris = o.material; } if (o.isBone && /mao/i.test(o.name) && /(esq|_e|\.e|e$|l$)/i.test(o.name)) this.mao ??= o; }); this.mix = new THREE.AnimationMixer(m); this.acoes = {}; this.ar = 0; this.v = 0; this.peso = {};
    for (const [k, l] of Object.entries(NOMES)) { const c = l.map(p => g.animations.find(a => limpo(a.name).split(/[^a-z]+/).some(w => w.startsWith(p)))).find(Boolean); if (!c) continue; const a = this.acoes[k] = this.mix.clipAction(c); this.peso[k] = 0; if (['pular', 'comemorar', 'levantar', 'chamar'].includes(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } a.play(); a.setEffectiveWeight(0); }
  }
  pousar(f) { this.reserva?.pousar(f); }
  /** Saiu da tela: solta o que é só desta pessoa. Malha, pinturas e roupas são de todas e ficam. */
  sumir() { if (this.reserva) return; this.obj.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); this.cris?.dispose(); }
  /** Cor do cristal da pulseira. */
  cristal(cor, luz, f) { const c = this.cris || this.reserva?.cristal.material; if (!c) return; c.color.set(cor); c.emissive.set(luz); c.emissiveIntensity = f; }
  /** Onde está a mão da pulseira, no mundo. */
  maoPos() { if (!this.mao) return null; this.obj.updateWorldMatrix(true, true); return this.mao.getWorldPosition(new THREE.Vector3()); }
  /** Gesto único: 'comemorar' ou 'levantar' (braço da pulseira). */
  gesto(n) { if (!this.acoes?.[n]) return; this.g = n; this.gt = this.acoes[n].getClip().duration; this.acoes[n].reset().play(); }
  atualizar(e, dt) {
    if (this.reserva) return this.reserva.atualizar(e, dt);
    this.v += (Math.hypot(e.vxr || 0, e.vzr || 0) - this.v) * (1 - Math.exp(-12 * dt)); this.ar = e.noChao ? 0 : this.ar + dt; if (this.gt > 0) this.gt -= dt; else this.g = null;
    { const l = this.acoes.levantar; if (l) { if (this.segura && this.g === 'levantar') { this.gt = 1; if (l.time > .95) l.paused = true; } else if (l.paused && this.g === 'levantar') l.paused = false; } } // braço no alto enquanto durar a luz
    const A = this.acoes, v = this.v; let q = v < .25 ? 'parado' : v < 3.6 ? 'andar' : 'correr'; if (this.ar > .06) q = e.vy > -1 && A.pular ? 'pular' : A.cair ? 'cair' : 'pular'; else if (this.g && v < .5) q = this.g; if (!A[q]) q = A.parado ? 'parado' : Object.keys(A)[0];
    if (q === 'pular' && this.antes !== 'pular' && A.pular) A.pular.reset().play(); this.antes = q;
    for (const k in A) { this.peso[k] += ((k === q ? 1 : 0) - this.peso[k]) * (1 - Math.exp(-14 * dt)); A[k].setEffectiveWeight(this.peso[k] < .002 ? 0 : this.peso[k]); }
    A.andar?.setEffectiveTimeScale(Math.max(.5, v / 2.5 * 1.55)); A.correr?.setEffectiveTimeScale(Math.max(.8, v / 4.9 * 1.35)); this.mix.update(dt);
    if (e.tipo === 'jogador' && dt) { const a = q === 'correr' ? A.correr : q === 'andar' ? A.andar : null, n = a && v > .6 ? Math.floor(a.time / a.getClip().duration * 2 + .4) : null; if (n !== null && this.pe !== undefined && this.pe !== null && n % 2 !== this.pe % 2) passada(piso(e), q === 'correr' ? 1 : .7, n % 2); this.pe = n; } // o pé encosta no chão em 3/10 e 8/10 do ciclo
    if (!this.mix_) { this.mix_ = 1; this.sem = !Object.keys(A).length; } let salto = 0; if (this.sem) { this.f = (this.f || 0) + v * dt * 2.6; salto = e.noChao ? Math.abs(Math.sin(this.f)) * Math.min(.05, v * .015) : 0; this.obj.children[0].rotation.set(Math.min(.14, v * .025), 0, Math.sin(this.f) * Math.min(.06, v * .02)); } // modelo ainda sem animação: balança o corpo
    this.obj.position.set(e.x, e.y + salto, e.z); this.obj.rotation.y = e.rumo;
  }
}
