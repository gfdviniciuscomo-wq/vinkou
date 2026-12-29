// A Ilha dos Espelhos vista de fora: a cor do céu, da água e da luz perto dela, e a hora de criar a ilha.
// O desenho em si (espelhos.js) só é buscado e montado quando o barco chega perto. Longe dela, nada disto pesa.
import * as THREE from 'three';
import { ENXUTO } from '../enxuto.js';
import { ESPELHOS, TERRA_ESPELHOS, GRADE_E } from '../regras/espelhos.js';
import { ILHA } from '../regras/terreno.js';
import { U, linear } from './materiais.js';
import { aliviar } from './leve.js';

const M = THREE.MathUtils, NEVOA_E = new THREE.Color(0xf0d3dc), SOL_E = new THREE.Color(0xffe0c4), ALTO_E = new THREE.Color(0xe2dcff), BAIXO_E = new THREE.Color(0xf3d6d0);
/** Céu de alvorada: pêssego no horizonte, lilás no meio, azul-claro no alto, dois halos em volta do sol e fitas de madrepérola. É a mesma conta no céu, na água, nas poças e no salão. */
export const CEU_E = /* glsl */`
vec3 perola(float t){ return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67))); }
vec3 ceuBaseE(vec3 n){ float h=max(n.y,0.); vec3 c=mix(${linear(0xffd2bd)},${linear(0xeeb9dc)},smoothstep(0.,.16,h)); c=mix(c,${linear(0xb3a4ee)},smoothstep(.1,.42,h)); return mix(c,${linear(0x64a9ec)},smoothstep(.35,.95,h)); }
vec3 ceuE(vec3 n){ float h=max(n.y,0.); vec3 c=ceuBaseE(n); float s=max(dot(n,uSol),0.);
  vec2 q=n.xz/(h+.22); float f=rdf(q*vec2(1.1,3.1)+vec2(uTempo*.008,3.)); float fita=smoothstep(.46,.8,f)*smoothstep(.04,.3,h); c=mix(c,mix(vec3(1.02,.96,.98),perola(f*1.7+n.x*.5)*.35+.72,.45),fita*.55);
  c+=vec3(1.,.72,.46)*(pow(s,6.)*.16+pow(s,60.)*.35); float g=acos(min(s,1.)); float a1=smoothstep(.035,0.,abs(g-.38)), a2=smoothstep(.05,0.,abs(g-.7)); c+=perola((g-.38)*9.+.15)*a1*.17+perola((g-.7)*7.+.4)*a2*.08;
  return mix(c,vec3(1.4,1.3,1.15),smoothstep(.9986,.9992,s)); }
/** A água de vidro: quase parada, clara e com o céu inteiro dentro dela. */
vec3 aguaE(vec3 c,vec3 n,vec3 V,float prof){ vec3 m=normalize(mix(vec3(0.,1.,0.),n,.42)), r=reflect(-V,m); r.y=abs(r.y); float f=.22+.78*pow(1.-max(dot(m,V),0.),2.2); vec3 b=mix(${linear(0xa8efe6)},${linear(0x4fb4d8)},smoothstep(.1,2.6,prof)); b=mix(b,${linear(0x5a86d0)},smoothstep(2.,7.,prof)); return mix(mix(c,b,.72),ceuE(r),f*.82); }
`;
let grade = null; // a altura do chão da ilha, para a placa de vídeo. Uma ilha de cada vez: só uma está à vista
export class Praia {
  /** ctx: { R, cam, cena, magia, historia: () => a história }. */
  constructor(ctx) { this.c = ctx; this.obj = new THREE.Group(); this.obj.visible = false; this.ilha = null; this.vindo = null; this.podar = null; this.velha = { t: U.uAlturaI.value, l: U.uIL.value.clone() }; this.brilhou = 0; }
  /** Busca e monta a ilha. Só na primeira vez que alguém chega perto. */
  pronta() {
    return this.vindo ??= (async () => {
      const { criarEspelhos } = await import('./espelhos.js'); this.trocar(true); const { R, cam, cena, magia } = this.c, g = this.ilha = criarEspelhos(magia); if (ENXUTO) this.podar = aliviar(g); g.visible = false; this.obj.add(g); try { await R.compileAsync(g, cam, cena); } catch { /* compila ao aparecer */ } g.visible = true;
    })().catch(e => { console.error('Ilha dos Espelhos:', e); this.vindo = null; });
  }
  trocar(minha) {
    if (this.minha === minha) return; this.minha = minha; if (minha && !grade) { grade = new THREE.DataTexture(GRADE_E, ESPELHOS.nx + 1, ESPELHOS.nz + 1, THREE.RedFormat, THREE.FloatType); grade.needsUpdate = true; }
    U.uAlturaI.value = minha ? grade : this.velha.t; if (minha) U.uIL.value.set(ESPELHOS.x0, ESPELHOS.z0, ESPELHOS.x0 + ESPELHOS.larg, ESPELHOS.z0 + ESPELHOS.comp); else U.uIL.value.copy(this.velha.l);
  }
  /** O véu do cais brilha quando alguém tenta passar antes da hora. */
  piscar() { this.brilhou = 1; }
  /** Antes de desenhar, em todo quadro. noMundo: false no título. */
  quadro(dt, cam, noMundo, { sol, ceuLuz, cena }, corpos, combate) {
    const d = Math.hypot(cam.position.x - ESPELHOS.x, cam.position.z - ESPELHOS.z), k = U.uEspelho.value = noMundo ? 1 - M.smoothstep(d, 90, 300) : 0;
    this.trocar(d < Math.hypot(cam.position.x - ILHA.x, cam.position.z - ILHA.z)); if (noMundo && d < TERRA_ESPELHOS.some[1] + 120) this.pronta();
    if (k > 0) { sol.color.lerp(SOL_E, k); sol.intensity *= 1 - k * .12; ceuLuz.color.lerp(ALTO_E, k); ceuLuz.groundColor.lerp(BAIXO_E, k); cena.fog.color.lerp(NEVOA_E, k); cena.fog.near -= k * 30; cena.fog.far -= k * 340; }
    if (!this.ilha || !this.obj.visible) { this.ilha?.userData.parar(); return; } if (this.podar) this.podar(cam); this.brilhou = Math.max(0, this.brilhou - dt * .7); const h = this.c.historia();
    this.ilha.userData.tick(dt, cam, { h, corpos, combate, veu: h.podeEspelhos ? 0 : .55 + this.brilhou * .45 });
  }
}
