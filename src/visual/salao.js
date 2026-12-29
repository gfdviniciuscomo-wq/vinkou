// O reflexo de quem pisa no salão de espelho. Cada corpo é desenhado outra vez de cabeça para baixo, só dentro da roda, e grudado no chão para nada o esconder.
// É por este reflexo que se descobre a Mentira de verdade: as cópias dela não têm (src/mentira.js).
import * as THREE from 'three';
import { ARENA_E } from '../regras/espelhos.js';
import { U } from './materiais.js';
const PLANO = ARENA_E.y + .015, VIRA = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, PLANO * 2, 0), feitos = new WeakMap();
class PeleVirada extends THREE.SkinnedMesh { updateMatrixWorld(f) { super.updateMatrixWorld(f); if (this.de) this.bindMatrixInverse.copy(this.de.bindMatrixInverse); } }
function virado(m) {
  if (feitos.has(m)) return feitos.get(m); const n = m.clone(), faz = m.onBeforeCompile, chave = m.customProgramCacheKey?.() ?? ''; n.transparent = true; n.depthWrite = true; n.onBeforeCompile = (s, R) => {
    faz.call(m, s, R); s.uniforms.uTempo ??= U.uTempo; s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{ vec3 Pv=(modelMatrix*vec4(transformed,1.)).xyz; vFu=${PLANO.toFixed(3)}-Pv.y; float t=(${PLANO.toFixed(3)}-cameraPosition.y)/(min(Pv.y,${(PLANO - .001).toFixed(3)})-cameraPosition.y); vec3 Qv=cameraPosition+(Pv-cameraPosition)*t; vQu=Qv.xz; vec4 cq=projectionMatrix*viewMatrix*vec4(Qv,1.); float zq=cq.z/cq.w, zp=gl_Position.z/gl_Position.w; gl_Position.z=(zq-3e-4+(zp-zq)*.02)*gl_Position.w; }`).replace('void main() {', 'varying vec2 vQu; varying float vFu;\nvoid main() {');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec2 vQu; varying float vFu;\nvoid main() {\nif(vFu<-.02||distance(vQu,vec2(${ARENA_E.x.toFixed(1)},${ARENA_E.z.toFixed(1)}))>8.65) discard;`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.80,.80,.95),.16); gl_FragColor.a=.8*exp(-max(vFu,0.)*.28);');
  }; n.customProgramCacheKey = () => chave + '|virado'; n.colorWrite = m.colorWrite; feitos.set(m, n); return n;
}
export class Salao {
  constructor(pai) { this.g = new THREE.Group(); this.g.matrixAutoUpdate = false; pai.add(this.g); this.pares = new Map(); this.n = 0; }
  /** corpos: entidades no salão; desenhos: o desenho de cada uma. */
  quadro(corpos, desenhos) {
    this.n++; for (const e of corpos) { const d = desenhos.get(e.id); if (d?.obj.visible) { d.obj.updateWorldMatrix(true, true); this.olhar(d.obj); } }
    for (const [o, p] of this.pares) if (p.n !== this.n) { p.m.visible = false; if (this.n - p.n > 600 || !o.parent) { p.m.removeFromParent(); this.pares.delete(o); } }
  }
  olhar(o) {
    if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.material.colorWrite && !o.material.isShaderMaterial && !(o.userData.aquece > 0)) {
      let p = this.pares.get(o); if (!p) { const m = o.isSkinnedMesh ? new PeleVirada(o.geometry, virado(o.material)) : new THREE.Mesh(o.geometry, virado(o.material)); if (o.isSkinnedMesh) { m.bind(o.skeleton, o.bindMatrix); m.de = o; } m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 2; this.g.add(m); this.pares.set(o, p = { m, n: 0 }); }
      p.n = this.n; p.m.visible = true; const w = virado(o.material); if (p.m.material !== w) p.m.material = w; if (p.m.geometry !== o.geometry) p.m.geometry = o.geometry; w.opacity = o.material.opacity; p.m.matrix.multiplyMatrices(VIRA, o.matrixWorld); if (o.morphTargetInfluences) p.m.morphTargetInfluences = o.morphTargetInfluences;
    }
    for (const f of o.children) if (!f.userData.aquece) this.olhar(f);
  }
}
