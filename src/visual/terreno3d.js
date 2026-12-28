import * as THREE from 'three';
import { GRADE, CELULAS, LADO, PASSO, MEIO, altura, distCaminho, distClareira, LAGO, TREINO, CAVERNA, NIVEL_LAGO } from '../regras/terreno.js';
import { ARVORES, PEDRAS, MOITAS, CASAS, matoAlto, BONECOS, TOCOS, CANTOS, PASTO, pisado } from '../regras/mundo.js';
import { suave } from '../regras/ruido.js';
import { U, remendar, linear, RELEVO } from './materiais.js';

/** Mapa pintado do chão. R caminho, G mato alto, B grama, A luz (sombra fixa sob árvores e casas). */
function pintarMapa() {
  const n = 1024, q = LADO / n, d = new Uint8Array(n * n * 4), luz = new Float32Array(n * n).fill(1);
  const mancha = (x, z, r, f) => {
    const a = Math.max(0, (x - r + MEIO) / q | 0), b = Math.min(n - 1, (x + r + MEIO) / q | 0), c = Math.max(0, (z - r + MEIO) / q | 0), e = Math.min(n - 1, (z + r + MEIO) / q | 0);
    for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) { const t = Math.hypot((i + .5) * q - MEIO - x, (j + .5) * q - MEIO - z) / r; if (t < 1) luz[j * n + i] *= 1 - f * (1 - t * t) ** 2; }
  };
  for (const a of ARVORES) if (a.tipo !== 3) { mancha(a.x - 1, a.z - .8, 3.6 * a.esc, .34); mancha(a.x, a.z, 1.1, .3); }
  for (const p of PEDRAS) mancha(p.x, p.z, p.esc * 1.6, .45);
  for (const p of MOITAS) mancha(p.x, p.z, p.esc * 1.5, .4);
  for (const p of [...BONECOS, ...TOCOS]) mancha(p.x, p.z, .8, .4);
  for (const c of CASAS) mancha(c.x, c.z, 6.4, .5);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + .5) * q - MEIO, z = (j + .5) * q - MEIO, k = j * n + i, y = altura(x, z), r = Math.hypot(x, z);
    if (r > 150) { d[k * 4 + 3] = 255; continue; }
    const dc = distCaminho(x, z), dt = Math.hypot(x - TREINO.x, z - TREINO.z), cav = Math.abs(x - CAVERNA.x) < CAVERNA.meia + 1.2 && z < CAVERNA.boca + 4 && z > CAVERNA.fundo - 2;
    let cam = Math.max(suave(2.0, .9, dc), suave(19, 15.5, r), suave(10.4, 8.4, dt), cav ? 1 : 0, pisado(x, z) * .72);
    const cl = distClareira(x, z); cam = Math.max(cam, .3 * suave(.5, -4, cl));
    const alto = y > 1.5 && y < 9 ? matoAlto(x, z) : 0;
    let gr = suave(1.25, 1.8, y) * suave(.55, .2, cam) * (alto > .3 ? .5 : 1); if (alto < .3 && Math.hypot(x - PASTO.x, z - PASTO.z) < PASTO.r) gr *= .42; // capim baixo, comido pelas ovelhas

    if (Math.hypot(x - LAGO.x, z - LAGO.z) < 38) gr *= suave(NIVEL_LAGO + .1, NIVEL_LAGO + .4, y);
    const e = .8, ing = Math.hypot(altura(x + e, z) - altura(x - e, z), altura(x, z + e) - altura(x, z - e)) / (2 * e); gr *= suave(1.05, .75, ing);
    for (const c of CASAS) { const dx = x - c.x, dz = z - c.z, C = Math.cos(c.rot), S = Math.sin(c.rot); if (Math.abs(dx * C - dz * S) < c.w / 2 + .15 && Math.abs(dx * S + dz * C) < c.d / 2 + .15) gr = 0; }
    let l = luz[k]; if (cav) l *= suave(CAVERNA.fundo + 6, CAVERNA.boca + 1, z) * .82 + .18;
    d[k * 4] = cam * 255; d[k * 4 + 1] = alto * 255; d[k * 4 + 2] = gr * 255; d[k * 4 + 3] = l * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function criarTerreno() {
  U.uMapa.value = pintarMapa();
  const N = CELULAS + 1, P = new Float32Array(N * N * 3), NO = new Float32Array(N * N * 3), I = new Uint32Array(CELULAS * CELULAS * 6), v = new THREE.Vector3();
  const g = (i, j) => GRADE[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k += 3) {
    P[k] = i * PASSO - MEIO; P[k + 1] = GRADE[j * N + i]; P[k + 2] = j * PASSO - MEIO;
    v.set(g(i - 1, j) - g(i + 1, j), 2 * PASSO, g(i, j - 1) - g(i, j + 1)).normalize().toArray(NO, k);
  }
  for (let j = 0, k = 0; j < CELULAS; j++) for (let i = 0; i < CELULAS; i++) { const a = j * N + i; I[k++] = a; I[k++] = a + N; I[k++] = a + 1; I[k++] = a + 1; I[k++] = a + N; I[k++] = a + N + 1; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(NO, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1));
  const mat = remendar(new THREE.MeshLambertMaterial(), {
    chave: 'terreno', cabFrag: RELEVO + 'float rochaV=0., pedraV=0.;\n', frag: {
      normal_fragment_maps: 'if(rochaV>.01) normal=normalize(mix(normal,(viewMatrix*vec4(relevo(inverseTransformDirection(normal,viewMatrix),vPosM,pedraV,.42),0.)).xyz,rochaV));',
      color_fragment: `
      vec2 p=vPosM.xz; vec4 mp=mapaEm(p); float y=vPosM.y+uFundo, n1=rdf(p*.35), n2=rdf(p*1.7+9.);
      vec3 nM=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix));
      vec3 c=corGrama(p); c*=.93+.14*n2;
      vec3 areia=mix(${linear(0xf0d59a)},${linear(0xfbeabb)},n1)*(.95+.09*n2);
      vec3 terra=mix(${linear(0xd3a873)},${linear(0xe8c691)},smoothstep(.3,.7,n1)); terra*=.93+.12*n2; terra=mix(terra,${linear(0xf4dcae)},smoothstep(.55,.85,rd(p*2.3))*.3);
      float bordaC=mp.r+(n2-.5)*.42; c=mix(c,terra,smoothstep(.42,.58,bordaC)); c*=1.-.16*smoothstep(.3,.44,bordaC)*smoothstep(.6,.46,bordaC);
      float lago=smoothstep(39.,35.,distance(p,vec2(${LAGO.x}.,${LAGO.z}.)));
      float praia=smoothstep(1.75,1.2,y+(n1-.5)*.7)*(1.-lago); praia=max(praia,lago*smoothstep(${(NIVEL_LAGO + .36).toFixed(2)},${(NIVEL_LAGO + .16).toFixed(2)},y+(n1-.5)*.3)); c=mix(c,areia,praia);
      float agua=mix(0.,${NIVEL_LAGO.toFixed(2)},step(.01,lago)); c*=mix(1.,.8,smoothstep(agua+.16,agua+.02,y+n1*.08));
      float rocha=smoothstep(.79,.68,nM.y+(n1-.5)*.14); vec2 pr=vec2(p.x+p.y*.6,y*1.15); float k1=rdf(pr*.24), k2=rdf(pr*.9+31.); vec3 pd=mix(${linear(0x837c9a)},${linear(0xb5adbd)},smoothstep(.2,.8,k1*.45+k2*.25+rd(vec2(y*.45+k1*1.5,p.x*.05))*.3)); pd*=.9+.16*smoothstep(.46,.54,rd(vec2(y*.62+k1*2.4,p.x*.03))); pd=mix(pd,${linear(0xd8c6c4)},smoothstep(.6,.8,k1)*.3); vec4 pe=rocha>.01?pedraEm(vPosM*.62,nM):vec4(1.); pd*=pe.rgb*1.12; rochaV=rocha*smoothstep(120.,30.,distance(vPosM,cameraPosition)); pedraV=pe.a; c=mix(c,pd,rocha);
      diffuseColor.rgb=c*mix(vec3(.32,.36,.62),vec3(1.),mp.a);`,
    },
  });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; return m;
}
