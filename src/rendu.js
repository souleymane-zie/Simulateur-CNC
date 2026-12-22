// Rendu 3D réaliste commun au centre d'usinage et au tour (WebGL 2, sans bibliothèque).
// Éclairage physique simplifié (GGX, Fresnel), reflets d'un atelier imaginaire (bandeaux lumineux au plafond),
// ombres portées de la lumière principale, matières : peinture, fonte, acier rectifié, chrome, carbure revêtu,
// brut, surface usinée (stries de tournage ou de fraisage), caoutchouc, sol, liquide d'arrosage ; copeaux et jet d'arrosage.
// Repère : Z vers le haut, l'opérateur regarde vers +Y.
const RENDU = (() => {
// Matières (numéro transmis au shader)
const M = { PEINTURE: 0, FONTE: 1, ACIER: 2, CHROME: 3, CARBURE: 4, BRUT: 5, USINE: 6, CAOUTCHOUC: 7, SOL: 8, LUMIERE: 9, LIQUIDE: 10, VERRE: 11 };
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
 int id=S;vec3 b=lin(C),tv=vec3(0.);float met=0.,ro=.5,al=1.,em=0.;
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
 else if(id==10){ro=.08;b=lin(C);}   // liquide d'arrosage : émulsion laiteuse, plus opaque sur les bords
 else if(id==11){ro=.04;tv=b;b=vec3(.01,.012,.014);}
 if(em>0.){o=vec4(pow(aces(b*3.*expo),vec3(1./2.2)),1.);return;}
 float nl=max(dot(n,ld),0.),nv=max(dot(n,e),1e-3);vec3 hv=normalize(ld+e);float nh=max(dot(n,hv),0.),vh=max(dot(e,hv),0.);
 float a2=ro*ro*ro*ro,dd=nh*nh*(a2-1.)+1.,D=a2/(PI*dd*dd),k=(ro+1.)*(ro+1.)/8.,G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);
 vec3 F0=mix(vec3(.04),b,met),Fr=F0+(1.-F0)*pow(1.-vh,5.),kd=(1.-Fr)*(1.-met);
 float s=ombre(w,fn),ao=.55+.45*s;
 vec3 col=(kd*b/PI+D*G*Fr/max(4.*nv*nl,1e-3))*vec3(1.,.96,.9)*3.2*nl*s;
 col+=kd*b/PI*max(dot(n,normalize(vec3(.7,-.55,.3))),0.)*vec3(.55,.62,.75)*.9;
 col+=kd*b*mix(vec3(.05,.05,.055),vec3(.3,.32,.35),n.z*.5+.5)*ao;
 vec2 ab=brdf(nv,ro);col+=env(reflect(-e,n),ro)*(F0*ab.x+ab.y)*(.35+.65*s)*mix(1.,ao,.5);
 if(id==10)al=mix(.34,.92,pow(1.-nv,1.6));
 if(id==11){float r=dot(col,vec3(.3,.5,.2)),t=clamp(1.-dot(tv,vec3(.333))*2.2,0.,1.),fr=pow(1.-nv,5.);al=clamp(.1+.5*fr+r*.6,0.,.85);col/=max(al,.1);col=mix(col,tv*1.7,.6*t*(1.-fr));al=max(al,.42*t);}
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
  const ctx = { gl, pr: compile(gl, VS, FS), po: compile(gl, VS, FS_OMBRE), N: Math.min(typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches ? 1536 : 2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)) };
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
  // Surface de révolution ; prof : [axial, rayon, finition?]. o.axe 'z' (défaut), 'x' ou 'y', o.o centre, o.N secteurs,
  // o.a0 angle de départ, o.q : la finition d'un tronçon est celle de son point d'arrivée (sinon de départ).
  tourne(prof, f, o = {}) {
    const N = o.N || 32, a0 = o.a0 || 0, O = o.o || [0, 0, 0], X = o.axe === 'x', Y = o.axe === 'y', sec = o.sec || 2 * Math.PI;
    const cs = [], sn = []; for (let i = 0; i <= N; i++) { const g = a0 + i / N * sec; cs.push(Math.cos(g)); sn.push(Math.sin(g)); }
    // axes permutés circulairement (même orientation des faces) : x = (t, c, s), y = (s, t, c), z = (c, s, t)
    const P = (t, r, i) => X ? [O[0] + t, O[1] + cs[i] * r, O[2] + sn[i] * r] : Y ? [O[0] + sn[i] * r, O[1] + t, O[2] + cs[i] * r] : [O[0] + cs[i] * r, O[1] + sn[i] * r, O[2] + t];
    const Nn = (nt, nr, i) => X ? [nt, cs[i] * nr, sn[i] * nr] : Y ? [sn[i] * nr, nt, cs[i] * nr] : [cs[i] * nr, sn[i] * nr, nt];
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
  for (const d of s.objs) if (d.o && !d.tr) pose(u, d);
  // Objets translucides (jet d'arrosage) après les opaques, sans écrire la profondeur
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  for (const d of s.objs) if (d.o && d.tr) pose(u, d);
  gl.depthMask(true); gl.disable(gl.BLEND);
  gl.bindTexture(gl.TEXTURE_2D, null); gl.bindVertexArray(null);
}

/* ---------- Copeaux et jet d'arrosage ---------- */
// Tampon de sommets réécrit à chaque image (position, couleur, matière ; normales calculées par facette)
class Nuage {
  constructor(gl, max) {
    this.gl = gl; this.max = max; this.P = new Float32Array(max * 3); this.C = new Float32Array(max * 3); this.S = new Float32Array(max); this.N = new Float32Array(max * 3); this.n = 0; this.b = [];
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    for (const [loc, k, d] of /** @type {[number, number, Float32Array][]} */ ([[0, 3, this.P], [2, 3, this.C], [4, 1, this.S], [3, 3, this.N]])) { const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, k, gl.FLOAT, false, 0, 0); this.b.push(q); }
    gl.bindVertexArray(null);
  }
  // m : normale (facultative ; sinon calculée par facette)
  v(x, y, z, k, s, m) { if (this.n >= this.max) return; const i = this.n++, P = this.P, C = this.C, N = this.N; N[i * 3] = m ? m[0] : 0; N[i * 3 + 1] = m ? m[1] : 0; N[i * 3 + 2] = m ? m[2] : 0; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; C[i * 3] = k[0]; C[i * 3 + 1] = k[1]; C[i * 3 + 2] = k[2]; this.S[i] = s; }
  envoie() { const gl = this.gl; [this.P, this.C, this.S, this.N].forEach((d, j) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.b[j]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, this.n * (j === 2 ? 1 : 3)); }); return this; }
}
const G_MM = 9810;                                   // pesanteur (mm/s²)
// Copeau : ruban enroulé en hélice (5 facettes), taille unité
const RUBAN = (() => { const t = []; for (let i = 0; i < 5; i++) { const a = i * 1.15, b = (i + 1) * 1.15, P = (g, w) => [Math.cos(g), Math.sin(g), w + g * .28]; const A = P(a, -.35), B = P(b, -.35), C = P(b, .35), D = P(a, .35); t.push(A, B, C, A, C, D); } return t; })();
const hasard = (a, b) => a + Math.random() * (b - a);
// Copeaux : projetés depuis la pointe, tombent, rebondissent puis restent posés (les plus anciens disparaissent)
class Copeaux {
  constructor(gl, max = 1000) { this.L = []; this.max = max; this.o = new Nuage(gl, max * RUBAN.length); }
  vide() { this.L.length = 0; }
  // p départ, v vitesse (mm/s), k couleur, e taille (mm), s matière
  emet(p, v, k, e, s = M.ACIER) {
    this.L.push({ p: p.slice(), v: v.slice(), a: [hasard(0, 6), hasard(0, 6), hasard(0, 6)], w: [hasard(-25, 25), hasard(-25, 25), hasard(-25, 25)], k, e, s, repos: false });
    if (this.L.length > this.max) { const i = this.L.findIndex(c => c.repos); this.L.splice(i < 0 ? 0 : i, 1); }
  }
  // sol(x, y, z) : hauteur de l'appui sous le point, ou null si le copeau quitte la scène. Renvoie vrai si un copeau bouge.
  pas(dt, sol) {
    let bouge = false;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const c = this.L[i]; if (c.repos) continue; bouge = true;
      const f = Math.max(0, 1 - 1.2 * dt); c.v[2] -= G_MM * dt; for (let k = 0; k < 3; k++) { c.v[k] *= f; c.p[k] += c.v[k] * dt; c.a[k] += c.w[k] * dt; }
      const z = sol(c.p[0], c.p[1], c.p[2]); if (z === null) { this.L.splice(i, 1); continue; }
      if (c.p[2] <= z + .25 * c.e) { c.p[2] = z + .25 * c.e; if (c.v[2] < -500) { c.v[2] *= -.25; c.v[0] *= .4; c.v[1] *= .4; c.w = c.w.map(q => q * .5); } else { c.repos = true; c.a[0] = c.a[1] = Math.PI / 2 * Math.round(c.a[0] / Math.PI * 2) || 0; } }
    }
    return bouge;
  }
  maille() {
    const n = this.o; n.n = 0;
    for (const c of this.L) {
      const [x, y, z] = c.a, cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), e = c.e, p = c.p;
      const m = [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx];
      for (const q of RUBAN) n.v(p[0] + e * (m[0] * q[0] + m[1] * q[1] + m[2] * q[2]), p[1] + e * (m[3] * q[0] + m[4] * q[1] + m[5] * q[2]), p[2] + e * (m[6] * q[0] + m[7] * q[1] + m[8] * q[2]), c.k, c.s);
    }
    return n.envoie();
  }
}
// Jet d'arrosage : un filet continu par buse (tube ondulant le long de la trajectoire), gouttes détachées et éclaboussures
const FILET = 22, COTES = 8, OCTA = (() => { const p = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]], t = []; for (const i of [0, 3]) for (const j of [1, 4]) for (const k of [2, 5]) t.push(p[i], p[j], p[k]); return t; })();
class Jet {
  constructor(gl, max = 420) { this.L = []; this.F = []; this.vus = []; this.max = max; this.o = new Nuage(gl, max * 24 + 4 * FILET * COTES * 6); this.acc = 0; this.t = 0; }
  vide() { this.L.length = 0; this.F.length = this.vus.length = 0; }
  get actif() { return this.L.length > 0 || this.vus.length > 0; }
  // Filet de a vers le point visé b pendant dt ; débit : gouttes détachées par seconde ; vitesse en mm/s
  emet(dt, a, b, debit = 160, vit = 900) {
    const T = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / vit || .01, v = a.map((q, k) => (b[k] - q) / T + (k === 2 ? G_MM * T / 2 : 0));
    this.F.push({ a: a.slice(), v, T }); this.acc += debit * dt;
    while (this.acc >= 1) {
      this.acc--; if (this.L.length >= this.max) continue;
      // une goutte sur trois quitte le filet en route, les autres rejaillissent au point d'impact
      if (Math.random() < .34) this.L.push({ p: a.slice(), v: v.map(q => q * hasard(.93, 1.05) + hasard(-35, 35)), t: 0, vie: T * 1.6 + .1, r: hasard(.35, .7), e: 0 });
      else { const g = hasard(0, 6.283), s = hasard(120, 620); this.L.push({ p: b.map(q => q + hasard(-1.5, 1.5)), v: [Math.cos(g) * s, Math.sin(g) * s, hasard(120, 760)], t: 0, vie: hasard(.12, .4), r: hasard(.22, .65), e: 1 }); }
    }
  }
  // sol(x, y, z) : hauteur de la surface sous la goutte, ou null. Renvoie vrai s'il faut redessiner.
  pas(dt, sol) {
    const avant = this.actif; this.vus = this.F; this.F = []; this.t += dt;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const g = this.L[i]; g.v[2] -= G_MM * dt; for (let k = 0; k < 3; k++) g.p[k] += g.v[k] * dt; g.t += dt;
      const z = sol(g.p[0], g.p[1], g.p[2]); if (z === null || g.p[2] <= z || g.t > g.vie) this.L.splice(i, 1);
    }
    return avant || this.actif;
  }
  maille() {
    const n = this.o, K = [.86, .92, .93], S = M.LIQUIDE; n.n = 0;
    for (const { a, v, T } of this.vus) {
      const X = Math.hypot(v[0], v[1]) > 1 ? nrm([v[1], -v[0], 0]) : [1, 0, 0]; let prec = null;   // la trajectoire reste dans un plan vertical : X lui est perpendiculaire
      for (let i = 0; i <= FILET; i++) {
        const u = i / FILET, t = u * T, c = a.map((q, k) => q + v[k] * t - (k === 2 ? G_MM * t * t / 2 : 0)), d = nrm([v[0], v[1], v[2] - G_MM * t]), Y = cross(d, X);
        // le filet ondule et s'élargit un peu en approchant de la pièce
        const r = 1.5 + .7 * u + (.12 + .35 * u) * Math.sin(u * 23 - this.t * 55) + .2 * u * Math.sin(u * 41 - this.t * 90), an = [];
        for (let k = 0; k <= COTES; k++) { const g = k / COTES * 6.28319, m = X.map((q, j) => q * Math.cos(g) + Y[j] * Math.sin(g)); an.push([c.map((q, j) => q + m[j] * r), m]); }
        if (prec) for (let k = 0; k < COTES; k++) for (const [p, m] of [prec[k], prec[k + 1], an[k + 1], prec[k], an[k + 1], an[k]]) n.v(p[0], p[1], p[2], K, S, m);
        prec = an;
      }
    }
    // Gouttes : petits octaèdres lissés, allongés dans le sens de la vitesse
    for (const g of this.L) {
      const s = Math.hypot(...g.v) || 1, d = g.v.map(q => q / s), X = nrm(cross(d, Math.abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), Y = cross(d, X), l = g.r * (1 + Math.min(2.2, s / 500));
      for (const q of OCTA) { const m = [0, 1, 2].map(k => d[k] * q[0] + X[k] * q[1] + Y[k] * q[2]); n.v(g.p[0] + d[0] * q[0] * l + (X[0] * q[1] + Y[0] * q[2]) * g.r, g.p[1] + d[1] * q[0] * l + (X[1] * q[1] + Y[1] * q[2]) * g.r, g.p[2] + d[2] * q[0] * l + (X[2] * q[1] + Y[2] * q[2]) * g.r, K, S, m); }
    }
    return n.envoie();
  }
}

/* ---------- Éléments communs aux machines ---------- */
// Repère local dont l'axe Z suit la direction d, origine o : pour Maille(tf)
const oriente = (d, o) => { const Z = nrm(d), X = nrm(cross(Math.abs(Z[2]) < .95 ? [0, 0, 1] : [1, 0, 0], Z)), Y = cross(Z, X); return p => [0, 1, 2].map(k => o[k] + X[k] * p[0] + Y[k] * p[1] + Z[k] * p[2]); };
// Maille qui écrit dans les tableaux de m avec un autre déplacement
const dans = (m, tf) => { const q = new Maille(tf); q.p = m.p; q.n = m.n; q.c = m.c; q.s = m.s; return q; };
// Flexible d'arrosage articulé : rotules emboîtées de rayon r le long de la courbe f(u), u de 0 à 1, puis buse conique
function flexible(m, f, r, fin, bout) {
  let long = 0, q0 = f(0); for (let i = 1; i <= 40; i++) { const q = f(i / 40); long += Math.hypot(q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]); q0 = q; }
  const n = Math.max(4, Math.round(long / (r * 1.75)));
  for (let i = 0; i < n; i++) { const a = f(i / n), b = f((i + 1) / n), d = b.map((q, k) => q - a[k]), l = Math.hypot(...d);
    dans(m, oriente(d, a)).tourne([[-.1 * l, r * .62], [.05 * l, r * .86], [.35 * l, r], [.6 * l, r * .96], [.72 * l, r * .74], [l, r * .7]], fin, { N: 14 }); }
  const a = f(1), b = f(1 - 1 / n), d = a.map((q, k) => q - b[k]); dans(m, oriente(d, a)).tourne([[-1, r * .9], [r * .5, r * .9], [r * 2.1, r * .42], [r * 2.6, r * .42], [r * 2.6, 0]], bout || fin, { N: 14 });
}
// Câble ou tuyau lisse de rayon r passant par la courbe f(u)
function tuyau(m, f, r, fin, n = 24, N = 10) { for (let i = 0; i < n; i++) { const a = f(i / n), b = f((i + 1) / n), d = b.map((q, k) => q - a[k]); dans(m, oriente(d, a)).tourne([[0, r], [Math.hypot(...d) + r * .15, r]], fin, { N }); } }
// Courbe de Bézier par ses points de contrôle
const bezier = P => u => { let q = P; while (q.length > 1) q = q.slice(1).map((b, i) => b.map((v, k) => q[i][k] + (v - q[i][k]) * u)); return q[0]; };

/* ---------- Atelier ---------- */
// Décor d'après les photos : sol gris, allée jaune et caniveau, mur clair à panneaux, pilier orange, chemins de câbles.
// zs : niveau du sol. Les murs sont masqués quand on les regarde de l'extérieur.
function atelier(gl, zs) {
  const s = new Maille(), SOL = F([.38, .4, .41], M.SOL), JAUNE = F([.86, .66, .05], M.SOL), GRILLE = F([.2, .21, .22], M.FONTE), X = 5200, Y0 = -7000, Y1 = 3300, H = 4600;
  const dalle = (x0, y0, x1, y1, f, z = 0) => s.quad([x0, y0, zs + z], [x1, y0, zs + z], [x1, y1, zs + z], [x0, y1, zs + z], f);
  dalle(-X, Y0, X, Y1, SOL); dalle(-X, 1900, X, 2900, JAUNE, 4); dalle(-X, -3100, X, -2000, JAUNE, 4);
  s.boite([-X, -2700, zs + 2], [X, -2400, zs + 7], GRILLE); for (let x = -X; x < X; x += 130) s.boite([x, -2690, zs + 7], [x + 95, -2410, zs + 11], F([.34, .35, .36], M.FONTE));
  const m = new Maille(), MUR = F([.72, .71, .66]), BAS = F([.5, .52, .53]), PAN = F([.86, .88, .89]), TXT = F([.55, .58, .61]), PIL = F([.86, .55, .16]), GALVA = F([.55, .57, .58], M.ACIER);
  m.boite([-X, Y1, zs], [X, Y1 + 60, zs + H], MUR).boite([-X, Y1 - 12, zs], [X, Y1, zs + 420], BAS);
  for (const x of [-3900, -2450, -1000, 450]) {   // panneaux d'affichage de l'atelier : image et lignes de texte
    m.boite([x, Y1 - 40, zs + 900], [x + 1200, Y1 - 12, zs + 3100], PAN, 6); m.boite([x + 150, Y1 - 44, zs + 2350], [x + 1050, Y1 - 40, zs + 2900], F([.36, .42, .5]));
    m.boite([x + 150, Y1 - 44, zs + 2130], [x + 850, Y1 - 40, zs + 2200], F([.3, .33, .37])); for (let k = 0; k < 9; k++) m.boite([x + 150, Y1 - 44, zs + 1950 - k * 95], [x + (k % 4 === 3 ? 760 : 1050), Y1 - 40, zs + 1974 - k * 95], TXT);
    m.boite([x, Y1 - 44, zs + 900], [x + 1200, Y1 - 38, zs + 1010], PIL);
  }
  m.boite([2350, Y1 - 700, zs], [3250, Y1, zs + H], PIL, 14); m.boite([2520, Y1 - 706, zs + 900], [3080, Y1 - 700, zs + 2100], F([.8, .5, .14]), 4); m.boite([2600, Y1 - 712, zs + 2250], [3000, Y1 - 706, zs + 2550], PAN, 3);
  for (const z of [3500, 3800]) { m.boite([-X, Y1 - 330, zs + z], [X, Y1 - 60, zs + z + 14], GALVA).boite([-X, Y1 - 336, zs + z], [X, Y1 - 326, zs + z + 95], GALVA).boite([-X, Y1 - 64, zs + z], [X, Y1 - 56, zs + z + 95], GALVA); }
  m.tourne([[-X, 55], [X, 55]], F([.42, .45, .44]), { axe: 'x', o: [0, Y1 - 200, zs + 4150], N: 14 });
  const g = new Maille(), d = new Maille(); g.boite([-X - 60, Y0, zs], [-X, Y1, zs + H], MUR).boite([-X, Y0, zs], [-X + 12, Y1, zs + 420], BAS); d.boite([X, Y0, zs], [X + 60, Y1, zs + H], MUR).boite([X - 12, Y0, zs], [X, Y1, zs + 420], BAS);
  const o = { sol: envoie(gl, s), fond: envoie(gl, m), g: envoie(gl, g), d: envoie(gl, d) };
  return { objs: eye => [{ o: o.sol, ombre: false }, eye[1] < Y1 ? { o: o.fond, ombre: false } : {}, eye[0] > -X ? { o: o.g, ombre: false } : {}, eye[0] < X ? { o: o.d, ombre: false } : {}], libere() { Object.values(o).forEach(q => libere(gl, q)); } };
}

/* ---------- Carénage ---------- */
// Tôles du carénage (masquées en vue rapprochée quand on les regarde de l'extérieur : vue en coupe) et deux portes coulissantes vitrées.
// o : { x, y, z : étendue [min, max] ; ouv : [xa, xb, za, zb] ouverture avant ; tole, bande, cadre : finitions }
// Options : tole (façade, fond), cote (flancs), toit (false : dessus ouvert), bande (bas de façade, rails), cadre (portes),
// vitre (couleur du verre), poignee ('longue' : barre verticale), poigneeC, fen (fenêtre du vantail), grille ([nx, ny] : porte percée),
// unique ({ dx } : une seule porte), saillie (avancée des portes devant la façade), biseau (hauteur du dessus incliné),
// facade(maille) : éléments propres à la machine ajoutés à la façade (capots, pupitre…)
function carter(gl, o) {
  const [x0, x1] = o.x, [y0, y1] = o.y, [z0, z1] = o.z, [xa, xb, za, zb] = o.ouv, e = 4, VITRE = o.vitre || F([.62, .72, .78], M.VERRE), POIGNEE = o.poigneeC || F([.15, .16, .18], M.FONTE), COTE = o.cote || o.tole, BRUN = F([.2, .2, .21], M.FONTE);
  const P = (a, b, f, n, c) => ({ o: envoie(gl, new Maille().boite(a, b, f, 2)), n, c });
  /** @type {any[]} */
  const parois = [P([x0, y1 - e, z0], [x1, y1, z1], o.tole, [0, 1, 0], [0, y1, 0]), P([x0, y0, z0], [x0 + e, y1, z1], COTE, [-1, 0, 0], [x0, 0, 0]),
    P([x1 - e, y0, z0], [x1, y1, z1], COTE, [1, 0, 0], [x1, 0, 0])];
  if (o.toit !== false) parois.push(P([x0, y0, z1 - e], [x1, y1, z1], o.tole, [0, 0, 1], [0, 0, z1]));
  const f = new Maille(); f.boite([x0, y0, z0], [x1, y0 + e, za], o.bande, 2).boite([x0, y0, zb], [x1, y0 + e, z1], o.tole, 2).boite([x0, y0, za], [xa, y0 + e, zb], o.tole, 2).boite([xb, y0, za], [x1, y0 + e, zb], o.tole, 2);
  f.boite([x0, y0 - 35, zb], [x1, y0, zb + 30], o.bande, 4).boite([x0, y0 - 35, za - 30], [x1, y0, za], o.bande, 4);       // rails des portes
  if (o.facade) o.facade(f);
  parois.push({ o: envoie(gl, f), toujours: true, facade: true });
  // Vantaux : deux portes symétriques, ou une seule (o.unique : { dx : course d'ouverture }). `fen` : fenêtre [bord extérieur, bord intérieur, bas, haut] en fractions du vantail.
  const w = o.unique ? xb - xa + 40 : (xb - xa) / 2 + 20, h = zb - za, portes = [], av = o.saillie || 0, JOINT = F([.05, .05, .055], M.CAOUTCHOUC);
  for (const g of o.unique ? [-1] : [-1, 1]) {
    const c = new Maille(), v = new Maille(), yy = [y0 - 30 - av, y0 - 8 - av], [u0, u1, v0, v1] = o.fen || [.07, .93, .07, .93], fx = g < 0 ? [w * u0, w * u1] : [w * (1 - u1), w * (1 - u0)], fz = [za + h * v0, za + h * v1], C = o.cadre;
    const haut = o.biseau ? zb - o.biseau : zb;   // porte à dessus incliné (tour)
    c.boite([0, yy[0], za], [fx[0], yy[1], haut], C, 3).boite([fx[1], yy[0], za], [w, yy[1], haut], C, 3).boite([fx[0], yy[0], za], [fx[1], yy[1], fz[0]], C, 0).boite([fx[0], yy[0], fz[1]], [fx[1], yy[1], haut], C, 0);
    if (o.biseau) { const q = [[0, yy[0], haut], [w, yy[0], haut], [w, y0 + 60, zb + 40], [0, y0 + 60, zb + 40]]; c.quad(q[0], q[1], q[2], q[3], C); for (const x of [0, w]) c.tri([x, yy[0], haut], [x, y0 + 60, zb + 40], [x, y0 + 60, haut], C); }
    if (o.fen && !o.grille) for (const [a, b] of [[[fx[0] - 14, fz[0] - 14], [fx[1] + 14, fz[0]]], [[fx[0] - 14, fz[1]], [fx[1] + 14, fz[1] + 14]], [[fx[0] - 14, fz[0]], [fx[0], fz[1]]], [[fx[1], fz[0]], [fx[1] + 14, fz[1]]]]) c.boite([a[0], yy[0] - 5, a[1]], [b[0], yy[0] + 4, b[1]], JOINT, 2);   // joint noir de la vitre
    const xp = g < 0 ? w - 46 : 46, [p0, p1] = o.poignee === 'longue' ? [.24, .76] : [.38, .62];
    if (o.unique) {   // poignée en D, horizontale, à bouts cuivrés
      const xq = w * .5, zq = za + h * .13; tuyau(c, bezier([[xq - 130, yy[0], zq], [xq - 120, yy[0] - 75, zq], [xq + 120, yy[0] - 75, zq + 40], [xq + 130, yy[0], zq + 40]]), 9, F([.08, .08, .09], M.CAOUTCHOUC), 14);
      for (const [x, z] of [[xq - 130, zq], [xq + 130, zq + 40]]) c.tourne([[0, 0], [0, 15], [16, 15], [16, 0]], POIGNEE, { axe: 'y', o: [x, yy[0] - 16, z], N: 16 });
    } else c.boite([xp - 12, yy[0] - 40, za + h * p0], [xp + 12, yy[0] - 20, za + h * p1], POIGNEE, 5).boite([xp - 9, yy[0] - 24, za + h * (p0 + .06)], [xp + 9, yy[0], za + h * (p0 + .06) + 26], BRUN, 2).boite([xp - 9, yy[0] - 24, za + h * (p1 - .06) - 26], [xp + 9, yy[0], za + h * (p1 - .06)], BRUN, 2);
    if (o.grille) {   // panneau percé de fenêtres : montants et traverses dans la couleur du cadre
      const [nx, ny] = o.grille, lx = (fx[1] - fx[0]) / nx, lz = (fz[1] - fz[0]) / ny, m = 9;
      for (let i = 1; i < nx; i++) c.boite([fx[0] + i * lx - m, yy[0], fz[0]], [fx[0] + i * lx + m, yy[1], fz[1]], C, 2);
      for (let j = 1; j < ny; j++) c.boite([fx[0], yy[0], fz[0] + j * lz - m], [fx[1], yy[1], fz[0] + j * lz + m], C, 2);
    }
    v.boite([fx[0] - 2, yy[0] + 8, fz[0] - 2], [fx[1] + 2, yy[0] + 14, fz[1] + 2], VITRE);
    portes.push({ cadre: envoie(gl, c), verre: envoie(gl, v), x: g < 0 ? xa - 20 : xb - w + 20, dx: o.unique ? o.unique.dx : g * (w - 60) });
  }
  return { parois, portes, y0, za, zb, xa, xb, libere() { for (const q of parois) libere(gl, q.o); for (const q of portes) { libere(gl, q.cadre); libere(gl, q.verre); } } };
}
// Objets du carénage pour image() ; ouv : ouverture des portes de 0 à 1 ; proche : vue rapprochée (pièce, outil, dessus)
// En vue rapprochée, la façade et les portes sont masquées dès que l'œil est devant elles : la pièce reste toujours visible.
function carterObjs(c, eye, ouv, proche = false) {
  if (!c) return []; const r = [], cache = proche && eye[1] < c.y0;
  for (const q of c.parois) if (q.facade ? !cache : q.toujours || !proche || (eye[0] - q.c[0]) * q.n[0] + (eye[1] - q.c[1]) * q.n[1] + (eye[2] - q.c[2]) * q.n[2] < 0) r.push({ o: q.o, ombre: false });
  if (!cache) for (const q of c.portes) { const T = [q.x + q.dx * ouv, 0, 0]; r.push({ o: q.cadre, T, ombre: false }, { o: q.verre, T, ombre: false, tr: true }); }
  return r;
}

return { M, F, init, Maille, rotZ, rotX, envoie: (gl, m, l) => envoie(gl, m, l), libere, camera, image, Copeaux, Jet, carter, carterObjs, atelier, flexible, tuyau, bezier, dans };
})();
export default RENDU;
