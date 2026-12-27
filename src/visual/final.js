import * as THREE from 'three';
/** Acabamento da imagem na qualidade Alta: sombrinha nos cantos, brilho macio e cor viva. */
export class Final {
  constructor(R) {
    this.R = R; const hf = { type: THREE.HalfFloatType, depthBuffer: false };
    this.cena = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.cena.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    [this.ao, this.ao2] = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })); [this.b1, this.b2, this.c1, this.c2] = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, hf));
    const v = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', S = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: 'varying vec2 u;\n' + fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const t = () => ({ value: null }), d2 = () => ({ value: new THREE.Vector2() });
    this.mAO = S(`uniform sampler2D dp; uniform mat4 ip; uniform vec2 px; uniform float esc;
      vec3 pos(vec2 q){ vec4 p=ip*vec4(vec3(q,textureLod(dp,q,0.).r)*2.-1.,1.); return p.xyz/p.w; }
      void main(){ vec3 P=pos(u); if(P.z<-70.){ gl_FragColor=vec4(1.); return; }
        vec3 a=pos(u+vec2(px.x,0.))-P,b=P-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-P,d=P-pos(u-vec2(0.,px.y)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283, R=.62, s=0.; for(int i=0;i<9;i++){ float r=(float(i)+.6)/9., t=g+float(i)*2.4; vec2 o=vec2(cos(t),sin(t))*r*R*esc/max(-P.z,.8); o=clamp(o,-.12,.12); vec3 D=pos(u+o)-P; float l=length(D); s+=max(dot(D/max(l,1e-4),N)-.12,0.)*smoothstep(R*1.7,R*.35,l); }
        gl_FragColor=vec4(vec3(mix(1.-min(s/9.*1.75,.72),1.,smoothstep(35.,70.,-P.z))),1.); }`, { dp: t(), ip: { value: new THREE.Matrix4() }, px: d2(), esc: { value: 1 } });
    this.mSuave = S(`uniform sampler2D m, dp; uniform vec2 px; float z(vec2 q){ float d=textureLod(dp,q,0.).r; return .2/(1.0001-d); } void main(){ float c=z(u),s=0.,w=0.; for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec2 q=u+(vec2(x,y)-.5)*px; float k=exp(-abs(z(q)-c)/c*22.); s+=textureLod(m,q,0.).r*k; w+=k; } gl_FragColor=vec4(vec3(s/max(w,1e-3)),1.); }`, { m: t(), dp: t(), px: d2() });
    this.mBr = S(`uniform sampler2D m; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec3 c=min(texture2D(m,u+vec2(i&1,i>>1)*px*2.-px).rgb,vec3(5.)); if(!(c.r+c.g+c.b<99.)) c=vec3(0.); float l=max(c.r,max(c.g,c.b)); s+=c*smoothstep(.95,1.8,l); } gl_FragColor=vec4(s*.25,1.); }`, { m: t(), px: d2() });
    this.mBl = S(`uniform sampler2D m; uniform vec2 d; void main(){ vec3 s=texture2D(m,u).rgb*.2; for(int i=1;i<=5;i++){ float w=.16*exp(-float(i*i)*.075); s+=(texture2D(m,u+d*float(i)*1.4).rgb+texture2D(m,u-d*float(i)*1.4).rgb)*w; } gl_FragColor=vec4(s/1.17,1.); }`, { m: t(), d: d2() });
    this.mF = S(`uniform sampler2D m,ao,b,c; void main(){ vec3 q=texture2D(m,u).rgb; float a=texture2D(ao,u).r; q*=mix(vec3(.30,.27,.46),vec3(1.),a); q+=texture2D(b,u).rgb*.2+texture2D(c,u).rgb*.22; float l=dot(q,vec3(.25,.62,.13)); q=mix(vec3(l),q,1.05); vec2 v=u-.5; q*=1.-dot(v,v)*.28; gl_FragColor=vec4(q,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }`, { m: t(), ao: t(), b: t(), c: t() });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mF); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.k = new THREE.Camera();
  }
  medir(w, h) { this.w = w = Math.max(8, w | 0); this.h = h = Math.max(8, h | 0); this.cena.setSize(w, h); for (const t of [this.ao, this.ao2]) t.setSize(w >> 1, h >> 1); for (const t of [this.b1, this.b2]) t.setSize(w >> 2, h >> 2); for (const t of [this.c1, this.c2]) t.setSize(w >> 4, h >> 4); }
  passo(mat, alvo) { this.q.material = mat; this.R.setRenderTarget(alvo); this.R.render(this.s, this.k); }
  desenhar(cena, cam) {
    const R = this.R, { w, h } = this, I = R.info.render; R.setRenderTarget(this.cena); R.render(cena, cam); this.conta = { calls: I.calls, triangles: I.triangles }; const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; const A = this.mAO.uniforms, S = this.mSuave.uniforms, B = this.mBl.uniforms;
    A.dp.value = S.dp.value = this.cena.depthTexture; A.ip.value.copy(cam.projectionMatrixInverse); A.px.value.set(1 / w, 1 / h); A.esc.value = cam.projectionMatrix.elements[5] * .5; this.passo(this.mAO, this.ao); S.m.value = this.ao.texture; S.px.value.set(2 / w, 2 / h); this.passo(this.mSuave, this.ao2);
    this.mBr.uniforms.m.value = this.cena.texture; this.mBr.uniforms.px.value.set(1 / w, 1 / h); this.passo(this.mBr, this.b1); const bl = (de, para, x, y) => { B.m.value = de.texture; B.d.value.set(x, y); this.passo(this.mBl, para); };
    bl(this.b1, this.b2, 4 / w, 0); bl(this.b2, this.b1, 0, 4 / h); bl(this.b1, this.c2, 16 / w, 0); bl(this.c2, this.c1, 0, 16 / h);
    const F = this.mF.uniforms; F.m.value = this.cena.texture; F.ao.value = this.ao2.texture; F.b.value = this.b1.texture; F.c.value = this.c1.texture; this.passo(this.mF, null); R.shadowMap.autoUpdate = auto;
  }
}
