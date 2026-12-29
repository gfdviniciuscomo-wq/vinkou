// Quem é quem na luta: um aro no chão embaixo de cada Vinkou, azul no meu e vermelho no rival, e no duelo com outra pessoa o nome em cima. Só nesta tela: nada vai para a rede.
import * as THREE from 'three';
const N = 32, COR = [0x2f9bff, 0xff4433], v = new THREE.Vector3();
export class Lados {
  constructor(cena, combate) {
    this.k = combate; const I = []; for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) { const a = c * N + i, b = c * N + (i + 1) % N; I.push(a, b, a + N, b, b + N, a + N); }
    this.aros = COR.map(cor => { const g = new THREE.BufferGeometry(), C = new Float32Array(N * 3 * 4), k = new THREE.Color(cor); for (let i = 0; i < N * 3; i++) C.set([k.r, k.g, k.b, i >= N && i < 2 * N ? 1 : 0], i * 4); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 9), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.frustumCulled = m.visible = false; m.renderOrder = 3; cena.add(m); return m; });
    this.caixa = document.body.appendChild(document.createElement('div')); this.caixa.id = 'lados'; this.nomes = [0, 1].map(i => { const e = this.caixa.appendChild(document.createElement('div')); e.className = i ? 'dele' : 'meu'; return e; }); this.on = false;
  }
  quadro(cam) {
    const k = this.k; if (!k.ativo || !k.ents) { if (this.on) { this.on = false; this.aros.forEach(m => { m.visible = false; }); this.nomes.forEach(e => { e.style.display = 'none'; }); } return; }
    this.on = true; const rede = !!k.rede; k.ents.forEach((e, i) => {
      const m = this.aros[i], P = m.geometry.attributes.position, alt = k.alt[i], R = Math.max(.3, k.raioV[i] + .1), aviso = k.preparos.some(p => p && !p.basico); m.visible = !(i && k.tres?.modo); /* as três Mentiras: o aro não entrega qual é a de verdade */ m.material.opacity = aviso ? .4 : .8; // com um golpe marcado no chão, o aro fica fraquinho
      for (let j = 0; j < N; j++) { const a = j / N * 6.2832, s = Math.sin(a), c = Math.cos(a), y = Math.min(e.y + .5, k.piso(e.x + s * R, e.z + c * R)) + .035; for (let q = 0; q < 3; q++) { const r = R + (q - 1) * .055; P.setXYZ(q * N + j, e.x + s * r, y, e.z + c * r); } } P.needsUpdate = true;
      const n = this.nomes[i]; if (!rede) { n.style.display = 'none'; return; } v.set(e.x, e.y + alt + .16 + Math.max(0, k.pose[i]?.y || 0), e.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.05 || v.y > 1 || v.y < -1) { n.style.display = 'none'; return; }
      const t = i ? k.rede.pessoa || 'Rival' : 'Você'; if (n.textContent !== t) n.textContent = t; n.style.display = 'block'; n.style.opacity = k.preparos[i] && !k.preparos[i].basico ? .35 : 1; n.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
    });
  }
}
