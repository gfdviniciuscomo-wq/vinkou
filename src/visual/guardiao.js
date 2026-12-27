// O guardião da caverna: grande, cinza e rachado enquanto o Vazio o domina; colorido e manso quando é libertado.
import * as THREE from 'three';
import { GLSL, U, tela } from './materiais.js';
import { arte, baixar } from '../carga.js';
const M = THREE.MathUtils, S = Math.sin; let partes = null;
export async function carregarGuardiao() {
  const b = await baixar(arte('guardiao.bin')), n = new DataView(b).getUint32(0, true); partes = {};
  for (const m of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) { let p = 4 + n + m.ini; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, p, m.nv * 3), 3)); p += m.nv * 12; g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, p, m.nv * 4), 4, true)); p += m.nv * 4; const c = new Uint8Array(b, p, m.nv * 4), l = new Float32Array(m.nv * 4), k = new THREE.Color(); p += m.nv * 4; for (let i = 0; i < m.nv; i++) { k.setRGB(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255, THREE.SRGBColorSpace); l.set([k.r, k.g, k.b, c[i * 4 + 3] / 255], i * 4); } g.setAttribute('aCor', new THREE.BufferAttribute(l, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, p, m.ni), 1)); partes[m.nome] = g; }
}
function olhoVivo() { return tela(256, 256, (c, w) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, w); let g = c.createLinearGradient(0, 50, 0, 200); g.addColorStop(0, '#8a4a12'); g.addColorStop(1, '#ffc64a'); c.fillStyle = '#4a2410'; c.beginPath(); c.arc(128, 128, 76, 0, 7); c.fill(); c.fillStyle = g; c.beginPath(); c.arc(128, 128, 69, 0, 7); c.fill(); c.fillStyle = '#1a0f1c'; c.beginPath(); c.ellipse(128, 126, 36, 42, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(104, 98, 21, 0, 7); c.fill(); c.beginPath(); c.arc(152, 156, 10, 0, 7); c.fill(); }); }
const sv = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-v * dt));
export class Guardiao {
  constructor(e) {
    this.obj = new THREE.Group(); const J = this.j = {}, u = this.u = { uVazio: { value: e?.livre ? 0 : 1 }, uFlash: { value: 0 }, uFase: { value: 0 } };
    const mat = this.mat = new THREE.MeshStandardMaterial({ roughness: .82, envMapIntensity: .8 }); mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, u); s.vertexShader = 'attribute vec4 aCor; varying vec4 vC; varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aCor; vL=position;');
      s.fragmentShader = GLSL + 'uniform float uVazio,uFlash,uFase; varying vec4 vC; varying vec3 vL;\nfloat fenda(vec3 p){ float a=abs(rd(p.xy*3.1+p.z*2.3)-.5), b=abs(rd(p.zy*3.4+p.x*2.1+40.)-.5); return smoothstep(.045,.0,min(a,b)); }\n' + s.fragmentShader.replace('#include <color_fragment>', `
        float grao=.86+.28*rdf(vL.xz*9.+vL.y*vec2(7.,11.)); vec3 viva=vC.rgb*grao; float l=dot(vC.rgb,vec3(.25,.62,.13)); float sombra=smoothstep(.2,.8,rdf(vL.xy*2.3+vL.z*1.7)); vec3 morta=mix(vec3(.050,.046,.070),vec3(.22,.21,.27),l*.8+sombra*.35)*grao; float fd=fenda(vL)*(1.-vC.a);
        diffuseColor.rgb=mix(viva,morta*(1.-fd*.8),uVazio);`).replace('#include <emissivemap_fragment>', `
        { vec3 vi=vC.rgb*(.55+.2*sin(uTempo*1.7+vL.y*3.)); float pul=.6+.4*sin(uTempo*(2.3+uFase*4.)+vL.y*4.+vL.x*2.); vec3 mo=mix(vec3(.46,.16,.95),vec3(1.,.16,.42),uFase)*(fd*1.35*pul)+vec3(.10,.03,.2)*vC.a*pul; totalEmissiveRadiance=mix(vi*vC.a,mo,uVazio)+vec3(1.)*uFlash*.7; }`).replace('#include <opaque_fragment>', 'outgoingLight+=mix(vec3(.9,.8,.6)*diffuseColor.rgb,vec3(.30,.14,.6),uVazio)*pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.)*.7;\n#include <opaque_fragment>');
    }; mat.customProgramCacheKey = () => 'guardiao';
    const junta = (n, pai, x, y, z, geo, sx = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); if (geo) { const m = new THREE.Mesh(partes[geo], mat); m.scale.x = sx; m.castShadow = m.receiveShadow = true; g.add(m); } pai.add(g); return J[n] = g; };
    const raiz = junta('raiz', this.obj, 0, 0, 0), c = junta('corpo', raiz, 0, .8, 0, 'g_corpo'); junta('cabeca', c, 0, .82, .55, 'g_cabeca'); junta('queixo', J.cabeca, 0, -.13, .3, 'g_queixo');
    for (const [L, s] of [['E', 1], ['D', -1]]) { junta('braco' + L, c, s * .92, .82, .08, 'g_braco', s); junta('mao' + L, J['braco' + L], s * .06, -.56, .04, 'g_mao', s); junta('perna' + L, raiz, s * .38, .78, 0, 'g_perna', s); }
    const go = new THREE.SphereGeometry(.105, 24, 18, 0, Math.PI), tx = olhoVivo(); this.olhos = [-1, 1].map(s => { const m = new THREE.Mesh(go, new THREE.MeshStandardMaterial({ map: tx, roughness: .2, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .25 })), v = new THREE.Mesh(new THREE.SphereGeometry(.112, 20, 14, 0, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.7, 2.6), transparent: true })), p = new THREE.Mesh(new THREE.SphereGeometry(.128, 20, 10, 0, Math.PI * 2, 0, Math.PI * .5), new THREE.MeshStandardMaterial({ color: 0x1f6f75, roughness: .9 })); m.position.set(s * .2, .25, .47); v.position.copy(m.position); p.position.copy(m.position); m.scale.z = v.scale.z = .9; J.cabeca.add(m, v, p); return { m, v, p, s }; });
    this.t = 0; this.v = 0; this.fase = 0; this.ant = null; this.vz = this.u.uVazio.value; this.livre = !!e?.livre; this.pose = null; this.gesto = null; this.ab = 0;
  }
  gestar(nome, dura = 1.4) { this.gesto = { nome, t: 0, dura }; }
  atualizar(e, dt) {
    const J = this.j, t = this.t += dt, a = this.ant || e, d = Math.hypot(e.x - a.x, e.z - a.z), p = this.pose || {}, q = J.corpo.rotation; this.ant = { x: e.x, z: e.z }; this.v = sv(this.v, dt && d < 1 ? d / dt : 0, 8, dt); this.fase += this.v * 2.1 * dt; const an = Math.min(1, this.v / .8), s = S(this.fase), livre = this.livre;
    this.vz = M.clamp(this.vz + (livre ? -dt * .55 : dt), 0, 1); this.u.uVazio.value = this.vz; this.u.uFlash.value = Math.max(0, this.u.uFlash.value - dt * 6); this.u.uFase.value = sv(this.u.uFase.value, p.furia ? 1 : 0, 3, dt);
    let rug = 0, bra = 0, soco = p.braco || 0, agr = 0; if (this.gesto) { const g = this.gesto, k = g.t / g.dura, arco = S(Math.min(1, k) * Math.PI); g.t += dt; if (k >= 1) this.gesto = null; if (g.nome === 'rugir') { rug = arco; bra = arco * .7; } if (g.nome === 'agradecer') agr = arco; if (g.nome === 'bater') bra = k < .5 ? k * 4 : Math.max(-.6, 2 - (k - .5) * 9); }
    const am = p.amassa || 0, resp = S(t * (livre ? 1.6 : 2.4)); this.am = sv(this.am || 0, am, 20, dt); const Y = 1 + this.am + resp * .012;
    J.raiz.scale.set(1 / Math.sqrt(Y), Y, 1 / Math.sqrt(Y)); J.raiz.rotation.set((p.rx || 0), p.ry || 0, (p.rz || 0) + s * .045 * an); J.raiz.position.y = (p.y || 0) + Math.abs(Math.cos(this.fase)) * .06 * an;
    q.set(.16 + an * .1 - rug * .5 + agr * .35 + resp * .02, s * .1 * an, 0); J.cabeca.rotation.set(-.16 - rug * .3 + agr * .4 + resp * .025 + (livre ? 0 : .1), S(t * .7) * .12 - s * .06 * an, livre ? S(t * 1.1) * .08 : S(t * 9) * .008); this.ab = sv(this.ab, Math.max(rug, p.boca || 0, livre ? .15 + .1 * resp : .12), 14, dt); J.queixo.rotation.x = this.ab * .55;
    for (const [L, k] of [['E', 1], ['D', -1]]) { const f = s * k; J['perna' + L].rotation.x = f * .5 * an; J['braco' + L].rotation.set(-f * .45 * an - .22 - bra * 1.5 - soco * 1.5, 0, k * (.12 + rug * .7 + resp * .015)); J['mao' + L].rotation.set(-.22 - Math.max(0, f) * .2 * an - bra * .4 - soco * .3, 0, 0); if (p.y < -.5) J['braco' + L].rotation.z = k * .9; }
    for (const o of this.olhos) { o.v.material.opacity = this.vz; o.v.visible = this.vz > .02; o.m.visible = this.vz < .99; const pis = p.dorme ? 1 : livre && S(t * 1.3) > .985 ? 1 : 0; o.f = sv(o.f || 0, pis, 25, dt); o.p.rotation.set((this.vz > .5 ? .55 : -.35) + o.f * 1.15, 0, o.s * (this.vz > .5 ? .42 : -.12)); o.p.material.color.set(0x1f6f75).lerp(K.set(p.dorme ? 0x7a748e : 0x2a2733), this.vz); }
    this.obj.position.set(e.x, e.y, e.z); this.obj.rotation.y = e.rumo; this.obj.scale.setScalar(this.mA = sv(this.mA ?? 1, this.maior ?? 1, 9, dt)); // maior: cresce ao se transformar
  }
}
const K = new THREE.Color();
