// Rendu 3D réaliste commun au centre d'usinage et au tour (WebGL 2, sans bibliothèque).
// Éclairage physique simplifié (GGX, Fresnel), reflets d'un atelier imaginaire (bandeaux lumineux au plafond),
// ombres portées de la lumière principale, matières : peinture, fonte, acier rectifié, chrome, carbure revêtu,
// brut, surface usinée (stries de tournage ou de fraisage), caoutchouc, sol.
// Repère : Z vers le haut, l'opérateur regarde vers +Y.
const RENDU = (() => {
// Matières (numéro transmis au shader)
const M = { PEINTURE: 0, FONTE: 1, ACIER: 2, CHROME: 3, CARBURE: 4, BRUT: 5, USINE: 6, CAOUTCHOUC: 7, SOL: 8, LUMIERE: 9 };
const F = (k, s = M.PEINTURE) => ({ k, s });

const VS = `#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec4 a;layout(location=1) in float h;layout(location=2) in vec3 c;layout(location=3) in vec3 nv;layout(location=4) in float s;
uniform mat4 V;uniform vec3 T;uniform vec3 Sc;uniform vec2 rot;uniform int m;
out vec3 w;out vec3 lp;out vec3 N;out vec3 C;out float H;out float K;flat out int S;
vec3 rx(vec3 p,float t){float c=cos(t),s=sin(t);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 rz(vec3 p,float t){float c=cos(t),s=sin(t);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
void main(){vec3 p=a.xyz;if(m==2)p.z=h;lp=p;p=rz(rx(p*Sc,rot.x),rot.y);N=rz(rx(nv,rot.x),rot.y);w=p+T;C=c;H=h;K=a.w;S=int(s+.5);gl_Position=V*vec4(w,1.);}`;

const FS_OMBRE = `#version 300 es
precision highp float;precision highp int;in vec3 w;in vec3 lp;in vec3 N;in vec3 C;in float H;in float K;flat in int S;uniform int m;uniform float fond;out vec4 o;
void main(){if(m==2&&K<.5&&H<=fond+.02)discard;o=vec4(1);}`;

const FS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
in vec3 w;in vec3 lp;in vec3 N;in vec3 C;in float H;in float K;flat in int S;
uniform int m;uniform int axe;uniform float fond;uniform float P;uniform vec3 eye;uniform vec3 ld;uniform mat4 L;uniform sampler2DShadow sh;
uniform vec3 sol;uniform vec2 tex;uniform float expo;
out vec4 o;
const float PI=3.14159265;
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Atelier : sol sombre, murs gris, bandeaux lumineux au plafond, grande fenêtre à gauche
vec3 env(vec3 r,float g){
 vec3 c=mix(vec3(.09,.095,.1),vec3(.42,.44,.47),smoothstep(-.35,.45,r.z))+vec3(.12,.12,.11)*exp(-r.z*r.z*12.);
 if(r.z>0.){vec2 q=r.xy/max(r.z,.08);float b=abs(fract(q.y*.55+.25)-.5),e=.045+g*.3;
  float l=(1.-smoothstep(e,e+.03+g*.35,b))*(1.-smoothstep(1.4,2.6+g*2.,abs(q.x)));c+=vec3(3.4,3.3,3.1)*l*smoothstep(0.,.35,r.z)*clamp(1.-g*1.4,.12,1.);}
 c+=vec3(1.5,1.55,1.6)*smoothstep(.8-g*.4,.97,dot(r,normalize(vec3(-.8,-.35,.45))));
 return c;}
vec2 brdf(float nv,float r){vec4 a=r*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float b=min(a.x*a.x,exp2(-9.28*nv))*a.x+a.y;return vec2(-1.04,1.04)*b+a.zw;}
float ombre(vec3 p,vec3 n){vec4 s=L*vec4(p+n*tex.y*1.5,1.);vec3 u=s.xyz*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||u.z>1.)return 1.;
 float r=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)r+=texture(sh,vec3(u.xy+vec2(i,j)*tex.x*1.2,u.z-tex.x*.5));return r/9.;}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 if(m==2&&K<.5&&H<=fond+.02)discard;
 if(m==4){o=vec4(C,1.);return;}
 vec3 e=normalize(eye-w),fn=normalize(cross(dFdx(w),dFdy(w)));if(dot(fn,e)<0.)fn=-fn;
 vec3 n=dot(N,N)>.01?normalize(N):fn;if(dot(n,fn)<0.)n=-n;
 int id=S;vec3 b=lin(C);float met=0.,ro=.5,al=1.,em=0.;
 if(m==2){id=K>.5||H>-.01?5:6;}
 if(id==0){ro=.36+.1*vn(w*.08);b*=.96+.08*vn(w*.02);}
 else if(id==1){met=.55;ro=.45+.1*vn(w*.3);}
 else if(id==2){met=1.;ro=.36+.08*vn(vec3(w.x*.01,w.y*.35,w.z*.35));b*=.92+.1*vn(w*.05);}
 else if(id==3){met=1.;ro=.1;b=vec3(.62,.63,.65);}
 else if(id==4){met=1.;ro=.3;
  if(P>0.){float g=sin(atan(lp.y,lp.x)*2.+lp.z*.22);float f=smoothstep(.55,.95,g)*P;b*=1.-.75*f;ro+=.25*f;}}
 else if(id==5){met=.45;ro=.62;float t=vn(lp*.12)*.6+vn(lp*.9)*.4;b=lin(vec3(.38,.37,.36))*(.7+.6*t);}
 else if(id==6){met=1.;b=lin(vec3(.78,.79,.81));ro=.17+.1*vn(lp*.05);
  if(axe==1){float f=.25,ph=lp.x/f,fa=1.-clamp(fwidth(ph)*.6,0.,1.);n=normalize(n+vec3(1,0,0)*sin(ph*6.2832)*.07*fa);ro+=.06*vn(vec3(lp.x*.4));}
  else{float so=8.,yr=mod(lp.y,so)-so*.5,ar=lp.x+sqrt(max(so*so*.6-yr*yr,0.)),ph=ar/.6,fa=(1.-clamp(fwidth(ph)*.6,0.,1.))*smoothstep(.85,.97,abs(n.z));
   n=normalize(n+vec3(1,0,0)*sin(ph*6.2832)*.06*fa);}}
 else if(id==7){ro=.75;}
 else if(id==8){ro=.42+.25*vn(w*.01);b*=.85+.3*vn(w*.004)*vn(w*.05);al=1.-smoothstep(sol.z*.45,sol.z,length(w.xy-sol.xy));}
 else if(id==9){em=1.;}
 if(em>0.){o=vec4(pow(aces(b*3.*expo),vec3(1./2.2)),1.);return;}
 float nl=max(dot(n,ld),0.),nv=max(dot(n,e),1e-3);vec3 hv=normalize(ld+e);float nh=max(dot(n,hv),0.),vh=max(dot(e,hv),0.);
 float a2=ro*ro*ro*ro,dd=nh*nh*(a2-1.)+1.,D=a2/(PI*dd*dd),k=(ro+1.)*(ro+1.)/8.,G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);
 vec3 F0=mix(vec3(.04),b,met),Fr=F0+(1.-F0)*pow(1.-vh,5.),kd=(1.-Fr)*(1.-met);
 float s=ombre(w,fn),ao=.55+.45*s;
 vec3 col=(kd*b/PI+D*G*Fr/max(4.*nv*nl,1e-3))*vec3(1.,.96,.9)*3.2*nl*s;
 col+=kd*b/PI*max(dot(n,normalize(vec3(.7,-.55,.3))),0.)*vec3(.55,.62,.75)*.9;
 col+=kd*b*mix(vec3(.05,.05,.055),vec3(.3,.32,.35),n.z*.5+.5)*ao;
 vec2 ab=brdf(nv,ro);col+=env(reflect(-e,n),ro)*(F0*ab.x+ab.y)*(.35+.65*s)*mix(1.,ao,.5);
 o=vec4(pow(aces(col*expo),vec3(1./2.2)),al);}`;

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
// Prépare les programmes et la carte d'ombre ; taille réduite sur petit écran
function init(gl) {
  const ctx = { gl, pr: compile(gl, VS, FS), po: compile(gl, VS, FS_OMBRE), N: Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)) };
  const t = ctx.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, ctx.N, ctx.N, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  ctx.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ctx.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
  gl.enable(gl.DEPTH_TEST); return ctx;
}

/* ---------- Construction des maillages ---------- */
// Triangles : position, normale (nulle = facette), couleur sRGB, matière. tf : déplacement rigide appliqué aux points.
class Maille {
  constructor(tf) { this.p = []; this.n = []; this.c = []; this.s = []; this.tf = tf; }
  v(p, n, f) { const t = this.tf; if (t) { const q = t(p); if (n) { const r = t([p[0] + n[0], p[1] + n[1], p[2] + n[2]]); n = [r[0] - q[0], r[1] - q[1], r[2] - q[2]]; } p = q; } this.p.push(p[0], p[1], p[2]); if (n) this.n.push(n[0], n[1], n[2]); else this.n.push(0, 0, 0); this.c.push(f.k[0], f.k[1], f.k[2]); this.s.push(f.s || 0); }
  tri(a, b, c, f, na, nb, nc) { this.v(a, na, f); this.v(b, nb, f); this.v(c, nc, f); return this; }
  quad(a, b, c, d, f, n) { this.tri(a, b, c, f, n && n[0], n && n[1], n && n[2]); this.tri(a, c, d, f, n && n[0], n && n[2], n && n[3]); return this; }
  ligne(a, b, k) { this.v(a, null, { k }); this.v(b, null, { k }); return this; }
  // Boîte entre les coins a et b, arêtes chanfreinées de e (les reflets soulignent les arêtes)
  boite(a, b, f, e = 0) {
    e = Math.min(e, ...[0, 1, 2].map(k => (b[k] - a[k]) * .45));
    const c = (k, s, i) => s > 0 ? b[k] - (i ? e : 0) : a[k] + (i ? e : 0), P = (s, i) => [0, 1, 2].map(k => c(k, s[k], i[k]));
    const S4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 3; k++) for (const g of [-1, 1]) { const u = (k + 1) % 3, v = (k + 2) % 3, q = S4.map(([x, y]) => { const s = []; s[k] = g; s[u] = x; s[v] = y; const i = [1, 1, 1]; i[k] = 0; return P(s, i); }); this.quad(...q, f); }
    if (e <= 0) return this;
    for (let k1 = 0; k1 < 3; k1++) for (let k2 = k1 + 1; k2 < 3; k2++) { const k3 = 3 - k1 - k2; for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
      const pt = (f1, f2, s3) => { const s = []; s[k1] = s1; s[k2] = s2; s[k3] = s3; const i = []; i[k1] = f1 ? 0 : 1; i[k2] = f2 ? 0 : 1; i[k3] = 1; return P(s, i); };
      this.quad(pt(1, 0, -1), pt(1, 0, 1), pt(0, 1, 1), pt(0, 1, -1), f); } }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z]; this.tri(P(s, [0, 1, 1]), P(s, [1, 0, 1]), P(s, [1, 1, 0]), f); }
    return this;
  }
  // Surface de révolution ; prof : [axial, rayon, finition?]. o.axe 'z' (défaut) ou 'x', o.o centre, o.N secteurs,
  // o.a0 angle de départ, o.q : la finition d'un tronçon est celle de son point d'arrivée (sinon de départ).
  tourne(prof, f, o = {}) {
    const N = o.N || 32, a0 = o.a0 || 0, O = o.o || [0, 0, 0], X = o.axe === 'x', sec = o.sec || 2 * Math.PI;
    const cs = [], sn = []; for (let i = 0; i <= N; i++) { const g = a0 + i / N * sec; cs.push(Math.cos(g)); sn.push(Math.sin(g)); }
    const P = (t, r, i) => X ? [O[0] + t, O[1] + cs[i] * r, O[2] + sn[i] * r] : [O[0] + cs[i] * r, O[1] + sn[i] * r, O[2] + t];
    const Nn = (nt, nr, i) => X ? [nt, cs[i] * nr, sn[i] * nr] : [cs[i] * nr, sn[i] * nr, nt];
    for (let j = 0; j < prof.length - 1; j++) {
      const p = prof[j], q = prof[j + 1]; if (p[1] < 1e-4 && q[1] < 1e-4) continue;
      const dt = q[0] - p[0], dr = q[1] - p[1], l = Math.hypot(dt, dr) || 1, nt = -dr / l, nr = dt / l, fj = (o.q ? q[2] : p[2]) || f;
      for (let i = 0; i < N; i++) { const na = Nn(nt, nr, i), nb = Nn(nt, nr, i + 1);
        this.quad(P(p[0], p[1], i), P(p[0], p[1], i + 1), P(q[0], q[1], i + 1), P(q[0], q[1], i), fj, [na, nb, nb, na]); }
    }
    return this;
  }
  // Prisme droit : polygone convexe pts [u, v] dans le plan XY, de z0 à z1
  prisme(pts, z0, z1, f) { const n = pts.length, lo = pts.map(p => [p[0], p[1], z0]), hi = pts.map(p => [p[0], p[1], z1]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(lo[i], lo[j], hi[j], hi[i], f); if (i > 0 && i < n - 1) { this.tri(lo[0], lo[i], lo[i + 1], f); this.tri(hi[0], hi[i], hi[i + 1], f); } } return this; }
}
// Déplacements rigides utiles pour Maille(tf)
const rotZ = (a, cx = 0, cy = 0, T = [0, 0, 0]) => p => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - cx, y = p[1] - cy; return [cx + c * x - s * y + T[0], cy + s * x + c * y + T[1], p[2] + T[2]]; };
const rotX = (a, T = [0, 0, 0]) => p => { const c = Math.cos(a), s = Math.sin(a); return [p[0] + T[0], c * p[1] - s * p[2] + T[1], s * p[1] + c * p[2] + T[2]]; };

function envoie(gl, m, lignes) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = [];
  for (const [loc, k, d] of [[0, 3, m.p], [2, 3, m.c], [3, 3, m.n], [4, 1, m.s]]) { const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, k, gl.FLOAT, false, 0, 0); b.push(q); }
  gl.bindVertexArray(null); return { vao, b, n: m.p.length / 3, lignes };
}
const libere = (gl, o) => { if (o) { gl.deleteVertexArray(o.vao); o.b.forEach(q => gl.deleteBuffer(q)); } };

// Caméra en orbite : cam {y, p, d}, centre ctr, rayon r de la zone à voir
function camera(cam, ctr, r, W, H) {
  const asp = W / H, f = 1 / Math.tan(.3), dist = r / Math.sin(.3) / Math.min(1, asp * .95) * cam.d;
  const cp = Math.cos(cam.p), sp = Math.sin(cam.p), cy = Math.cos(cam.y), sy = Math.sin(cam.y), X = [cy, sy, 0], Z = [sy * cp, -cy * cp, sp], Y = [-sy * sp, cy * sp, cp], eye = ctr.map((q, i) => q + Z[i] * dist), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], n = dist * .03, Fa = dist * 8;
  const A = f / asp, B = (Fa + n) / (n - Fa), K = 2 * Fa * n / (n - Fa), m = []; for (let i = 0; i < 3; i++) m.push(A * X[i], f * Y[i], B * Z[i], -Z[i]); m.push(-A * dot(X, eye), -f * dot(Y, eye), -B * dot(Z, eye) + K, dot(Z, eye));
  return { V: new Float32Array(m), eye, dist };
}
const nrm = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Dessine une image. s : { W, H, V, eye, ctr, r, ld (vers la lumière), objs, fond, axe, sol [x, y, rayon], expo }
// objs : { o, m (0 solide, 2 matière en hauteurs, 4 lignes), T, rx, rz, Sc, P, ombre (porte une ombre, défaut oui) }
function image(ctx, s) {
  const { gl, pr, po, N } = ctx, ld = nrm(s.ld), S = s.r * 1.6, Dp = Math.max(S * 3, 1600);
  const zx = nrm(cross([0, 0, 1], ld)), zy = cross(ld, zx), c = s.ctr;
  const L = new Float32Array([zx[0] / S, zy[0] / S, -ld[0] / Dp, 0, zx[1] / S, zy[1] / S, -ld[1] / Dp, 0, zx[2] / S, zy[2] / S, -ld[2] / Dp, 0, -dot(zx, c) / S, -dot(zy, c) / S, dot(ld, c) / Dp, 1]);
  const pose = (u, d) => { gl.uniform3fv(u.T, d.T || [0, 0, 0]); gl.uniform3fv(u.Sc, d.Sc || [1, 1, 1]); gl.uniform2f(u.rot, d.rx || 0, d.rz || 0); gl.uniform1i(u.m, d.m || 0); if (u.P) gl.uniform1f(u.P, d.P || 0);
    const o = d.o; gl.bindVertexArray(o.vao); if (o.idx) gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0); else gl.drawArrays(o.lignes ? gl.LINES : gl.TRIANGLES, 0, o.n); };
  gl.vertexAttrib1f(1, 0); gl.vertexAttrib3f(2, .6, .6, .6); gl.vertexAttrib3f(3, 0, 0, 0); gl.vertexAttrib1f(4, 0);
  // 1. Carte d'ombre vue de la lumière
  gl.useProgram(po.p); gl.bindFramebuffer(gl.FRAMEBUFFER, ctx.fb); gl.viewport(0, 0, N, N); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(po.u.V, false, L); gl.uniform1f(po.u.fond, s.fond || 0); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
  for (const d of s.objs) if (d.o && d.m !== 4 && d.ombre !== false) pose(po.u, d);
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  // 2. Image
  const u = pr.u; gl.useProgram(pr.p); gl.viewport(0, 0, s.W, s.H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(u.V, false, s.V); gl.uniformMatrix4fv(u.L, false, L); gl.uniform3fv(u.eye, s.eye); gl.uniform3fv(u.ld, ld); gl.uniform1f(u.fond, s.fond || 0); gl.uniform1i(u.axe, s.axe || 0);
  gl.uniform3fv(u.sol, s.sol || [0, 0, 1e9]); gl.uniform2f(u.tex, 1 / N, 2 * S / N); gl.uniform1f(u.expo, s.expo || 1);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ctx.tex); gl.uniform1i(u.sh, 0);
  for (const d of s.objs) if (d.o) pose(u, d);
  gl.bindTexture(gl.TEXTURE_2D, null); gl.bindVertexArray(null);
}
return { M, F, init, Maille, rotZ, rotX, envoie, libere, camera, image };
})();
