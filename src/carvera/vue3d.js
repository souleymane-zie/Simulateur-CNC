// Fraiseuse de bureau type Carvera — 3D
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import RENDU from '../rendu.js';
import { $, C, K, RAD } from './base.js';
import { D, Lout, R, brut, outilN, piece, tip } from './donnees.js';

/* ---------- 3D ---------- */
const cv = $('gl'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
let G = null, sale = true, cam = { y: -.5, p: .5, d: 1, m: 'machine' }, voirTraj = true, traj = [], rotB = 0, capotA = 0;
const { M: MT, F: Fi } = RENDU;
const buf = (l, n, data, dyn) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); return b; };
const libere = o => RENDU.libere(gl, o), envoie = (m, l) => RENDU.envoie(gl, m, l);
const ANTH = Fi([.2, .21, .23]), NOIR = Fi([.07, .07, .08], MT.CAOUTCHOUC), BLANC = Fi([.86, .87, .86]), ALU = Fi([.7, .72, .74], MT.ACIER), RECT = Fi([.62, .64, .66], MT.ACIER),
  BRUNI = Fi([.16, .17, .19], MT.FONTE), CHROME = Fi([.72, .72, .74], MT.CHROME), BOIS = Fi([.42, .3, .2], MT.SOL), VITRE = Fi([.55, .62, .66], MT.VERRE), BLEU = Fi([.15, .45, .7]), ORANGE = Fi([.85, .45, .12]);
function prepGL() { if (!gl) { $('dro').textContent = 'Vue 3D indisponible : WebGL 2 absent.'; return; } G = { ctx: RENDU.init(gl), cop: new RENDU.Copeaux(gl, 800) }; }
// Géométrie en partie imaginée : socle, plateau, ancres (position relevée), portique mobile en Y, chariot X, broche Z, capot vitré, changeur d'outils
function scene() {
  if (!G) return; ['fixe', 'portique', 'chariot', 'broche', 'vitres', 'capot', 'poignee', 'mandrin', 'm4'].forEach(k => { libere(G[k]); G[k] = null; });
  const z = C.lit.z, x0 = C.lit.x, y0 = C.lit.y, [px, py] = C.plateau, f = new RENDU.Maille();
  f.quad([-2500, -2500, z - 130], [2500, -2500, z - 130], [2500, 2500, z - 130], [-2500, 2500, z - 130], BOIS);
  f.boite([x0 - 70, y0 - 60, z - 128], [x0 + px + 70, y0 + py + 90, z - 14], ANTH, 6);
  f.boite([x0 - 5, y0 - 5, z - 14], [x0 + px + 5, y0 + py + 5, z], ALU, 1.5);
  for (let x = x0 + 30; x < x0 + px; x += 30) for (let y = y0 + 30; y < y0 + py; y += 30) f.tourne([[z + .05, 0], [z + .05, 2.5]], BRUNI, { o: [x, y, 0], N: 8 });
  // Ancre 1 : équerre d'appui de 15 mm, branches de 100 mm ; le coin intérieur est le point (ancre1_x, ancre1_y) du logiciel
  const [ax, ay] = C.ancre1, w = C.ancreL, lg = C.ancreLong;
  if (D.mode === 3) { f.boite([ax - w, ay - w, z], [ax + lg, ay, z + 8], ALU, 1); f.boite([ax - w, ay, z], [ax, ay + lg, z + 8], ALU, 1); }
  // Changeur : 6 postes et le palpeur le long du bord arrière, capteur de longueur d'outil
  for (let k = 0; k <= 6; k++) { const x = x0 + 25 + k * 26, y = y0 + py + 45; f.tourne([[z - 14, 0], [z - 14, 11], [z + 22, 11], [z + 22, 0]], BRUNI, { o: [x, y, 0], N: 16 }); const t = outilN(k); if (t && !(R.tool && R.tool.n === k)) f.tourne([[z + 22, 0], [z + 22, 8], [z + 40, 8], [z + 40, 1.6], [z + 40 + Math.min(t.L - 20, 25), Math.max(.3, t.d / 2)], [z + 40 + Math.min(t.L - 20, 25), 0]], k ? RECT : BLEU, { o: [x, y, 0], N: 12 }); }
  f.tourne([[z - 14, 0], [z - 14, 14], [z + 18, 14], [z + 18, 6], [z + 20, 6], [z + 20, 0]], CHROME, { o: [x0 + px + 40, y0 + py + 45, 0], N: 20 });
  // Cadre du carénage
  const e = 14, X = [x0 - 70, x0 + px + 70], Y = [y0 - 60, y0 + py + 90], Zc = [z - 14, z + 360];
  for (const xx of X) for (const yy of Y) f.boite([xx - e / 2, yy - e / 2, Zc[0]], [xx + e / 2, yy + e / 2, Zc[1]], ANTH, 2);
  for (const yy of Y) f.boite([X[0], yy - e / 2, Zc[1] - e], [X[1], yy + e / 2, Zc[1]], ANTH, 2);
  for (const xx of X) f.boite([xx - e / 2, Y[0], Zc[1] - e], [xx + e / 2, Y[1], Zc[1]], ANTH, 2);
  f.boite([X[0] + 20, Y[0] - 8, z - 110], [X[0] + 110, Y[0] - 2, z - 60], NOIR, 2);
  G.fixe = envoie(f);
  const v = new RENDU.Maille(); v.boite([X[0] - 2, Y[0], Zc[0]], [X[0] + 2, Y[1], Zc[1]], VITRE).boite([X[1] - 2, Y[0], Zc[0]], [X[1] + 2, Y[1], Zc[1]], VITRE).boite([X[0], Y[1] - 2, Zc[0]], [X[1], Y[1] + 2, Zc[1]], VITRE); G.vitres = envoie(v);
  const c = new RENDU.Maille(); c.boite([X[0], Y[0] - 3, Zc[0] + 20], [X[1], Y[0] + 1, Zc[1]], VITRE).boite([X[0], Y[0], Zc[1]], [X[1], Y[1], Zc[1] + 3], VITRE); G.capot = envoie(c);
  const cc = new RENDU.Maille(); cc.boite([X[0] + 150, Y[0] - 22, Zc[0] + 40], [X[1] - 150, Y[0] - 3, Zc[0] + 52], ANTH, 4); G.poignee = envoie(cc);
  const p = new RENDU.Maille(); for (const xx of [X[0] + 20, X[1] - 20]) p.boite([xx - 14, 30, z - 10], [xx + 14, 90, z + 250], ANTH, 4); p.boite([X[0] + 6, 44, z + 160], [X[1] - 6, 88, z + 240], ANTH, 6); p.boite([X[0] + 6, 42, z + 200], [X[1] - 6, 44, z + 206], BLANC);  /* poutre derrière la broche */  G.portique = envoie(p);
  const h = new RENDU.Maille(); h.boite([-48, 22, z + 146], [48, 44, z + 270], ANTH, 6); for (const x of [-34, 34]) h.boite([x - 5, 14, z + 150], [x + 5, 22, z + 266], RECT, 1);  /* platine et glissières Z */ G.chariot = envoie(h);
  const b = new RENDU.Maille(); b.tourne([[0, 0], [0, 8], [-0.1, 9.5], [12, 9.5], [12, 14], [16, 14], [16, 0]], CHROME, { N: 24 }); b.tourne([[16, 0], [16, 26], [150, 26], [150, 0]], BLANC, { N: 32 }); b.tourne([[150, 0], [150, 22], [175, 22], [175, 0]], NOIR, { N: 24 }); G.broche = envoie(b);
  // Module 4e axe (cotes du logiciel) : socle de 330 mm depuis l'origine 4 axes, tête de 7 mm, mandrin Ø50 × 40 à 4 mm, contre-pointe de 70 mm au bout
  if (D.mode === 4) { const A = C.axe4, [ox] = C.origine4, m = new RENDU.Maille();
    m.boite([ox, A.y - 51, z], [ox + 330, A.y + 51, z + 10], BRUNI, 2);
    m.boite([ox - 30, A.y - 45, z + 10], [ox + 7, A.y + 45, A.z + 45], ORANGE, 5);
    m.boite([A.cp[0], A.y - 15, z + 10], [A.cp[1], A.y + 15, A.z + 18], ORANGE, 4);
    m.tourne([[0, 0], [0, 9], [-14, 9], [-26, 0]], CHROME, { axe: 'x', o: [A.cp[0], A.y, A.z], N: 20 });
    G.m4 = envoie(m); meshMandrin(); }
  meshMatiere(); meshOutil(); meshTraj();
}
function meshMandrin() {
  libere(G.mandrin); const m = new RENDU.Maille(), b = D.b4, r = b.forme === 'carre' ? b.c / Math.SQRT2 : b.d / 2;
  m.tourne([[-47, 0], [-47, 25], [-7, 25], [-7, 0]], RECT, { axe: 'x', N: 40 });
  for (let k = 0; k < 3; k++) { const q = new RENDU.Maille(RENDU.rotX(k * 2 * Math.PI / 3)); q.p = m.p; q.n = m.n; q.c = m.c; q.s = m.s; q.boite([-12, -6, Math.min(r, 40)], [0, 6, Math.max(Math.min(r, 40) + 8, 27)], BRUNI, 1); }
  G.mandrin = envoie(m);
}
function meshOutil() {
  if (!G) return; libere(G.outil); G.outil = null; const t = R.tool; if (!t) { sale = true; return; }
  const u = K.reel(t), r = u.d / 2, L = u.L, F = t.type === 'palpeur' ? Fi([.85, .2, .15], MT.CHROME) : Fi([.36, .34, .4], MT.CARBURE), Q = Fi([.6, .61, .63], MT.ACIER), m = new RENDU.Maille();
  if (t.type === 'palpeur') m.tourne([[0, 0], [r * .3, r * .95], [r, r], [r * 1.7, r * .95], [r * 2, 1.5], [L - 25, 1.5], [L - 25, 9], [L, 9], [L, 0]], Q, { N: 20 }), m.tourne([[0, 0], [r * .3, r * .95], [r, r], [r * 1.7, r * .95], [r * 2, 0]], F, { N: 20 });
  else { const lc = Math.min(L - 14, Math.max(4, r * 5)), p = t.type === 'boule' ? [...Array(7)].map((_, i) => [r - r * Math.cos(i * Math.PI / 12), r * Math.sin(i * Math.PI / 12)]) : t.type === 'foret' ? [[0, 0], [r * .6, r]] : t.type === 'pointe' ? [[0, 0], [r, r]] : [[0, 0], [0, r]];
    m.tourne([...p, [lc, r], [lc, 0]], F, { N: 16 }); m.tourne([[lc, 0], [lc, Math.max(r, 1.6)], [lc + 1, 1.6], [L, 1.6], [L, 0]], Q, { N: 16 }); }
  G.outil = envoie(m); sale = true;
}
function meshMatiere() {
  if (!G || !piece) return; libere(G.mat); G.mat = null;
  if (D.mode === 4) return barre(true);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const P = [], S = [], I = [];
  const { nx, ny, rx, ry } = piece; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { P.push(i * rx, j * ry, 0, 0); S.push(j * nx + i); }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = j * nx + i; I.push(q, q + 1, q + nx, q + 1, q + nx + 1, q + nx); }
  const mur = (n, fn) => { const b0 = P.length / 4; for (let k = 0; k < n; k++) { const q = fn(k), x = q % nx * rx, y = Math.floor(q / nx) * ry; P.push(x, y, 0, 1, x, y, 0, 1); S.push(q, -1); } for (let k = 0; k < n - 1; k++) { const q = b0 + 2 * k; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } };
  mur(nx, k => k); mur(nx, k => (ny - 1) * nx + k); mur(ny, k => k * nx); mur(ny, k => k * nx + nx - 1);
  const h = new Float32Array(S.length), b = [buf(0, 4, new Float32Array(P)), buf(1, 1, h, true)], ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW); b.push(ib);
  gl.bindVertexArray(null); G.mat = { vao, b, n: I.length, S: new Int32Array(S), h, v: -1, idx: true }; sale = true;
}
let barreT = 0, barreV = -1; const USI = Fi([.78, .79, .8], MT.USINE), BRU = Fi([.55, .5, .45], MT.BRUT);
function barre(force) {
  if (!force && (piece.v === barreV || performance.now() - barreT < 180)) return; barreT = performance.now(); barreV = piece.v; libere(G.mat);
  const p = piece, m = new RENDU.Maille(), nx = p.nx, na = p.na, si = Math.max(1, Math.round(nx / 160)), sa = 2, b = D.b4, r0 = j => b.forme === 'carre' ? b.c / 2 / Math.max(Math.abs(Math.cos(j * 2 * Math.PI / na)), Math.abs(Math.sin(j * 2 * Math.PI / na))) : b.d / 2;
  const xs = []; for (let i = 0; i < nx; i += si) xs.push(i); if (xs[xs.length - 1] !== nx - 1) xs.push(nx - 1);
  const pt = (i, j) => { const jj = j % na, r = p.r[jj * nx + i], t = jj * 2 * Math.PI / na; return [i * p.rx, r * Math.sin(t), r * Math.cos(t)]; };
  const fin = (i, j) => p.r[(j % na) * nx + i] < r0(j % na) - .02 ? USI : BRU;
  for (let a = 0; a < xs.length - 1; a++) for (let j = 0; j < na; j += sa) { const i = xs[a], k = xs[a + 1]; m.quad(pt(i, j), pt(k, j), pt(k, j + sa), pt(i, j + sa), fin(k, j)); }
  const ic = nx - 1, c = [p.l, 0, 0]; for (let j = 0; j < na; j += sa) m.tri(c, pt(ic, j + sa), pt(ic, j), USI);
  G.mat = envoie(m); sale = true;
}
function majMatiere() {
  if (D.mode === 4) return barre(false);
  const m = G.mat; if (!m || m.v === piece.v) return; m.v = piece.v; const { S, h } = m, H = piece.h, z = -piece.z; for (let i = 0; i < S.length; i++) h[i] = S[i] < 0 ? z : H[S[i]]; gl.bindBuffer(gl.ARRAY_BUFFER, m.b[1]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, h);
}
function meshTraj() { if (!G) return; libere(G.lig); G.lig = null; const t = new RENDU.Maille(); let L = Lout(); for (const e of traj) { if (e.t === 'tool') L = (K.reel(outilN(e.n)) || { L: 0 }).L; if (e.t !== 'mv') continue; t.ligne([e.a[0], e.a[1], e.a[2] - L], [e.b[0], e.b[1], e.b[2] - L], e.k === 'G0' ? [.95, .3, .2] : [.3, .9, .35]); } if (t.p.length) G.lig = envoie(t, true); sale = true; }
function dessine() {
  if (!G) return; const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  majMatiere(); const t = tip(), b = brut(), A = C.axe4, z = C.lit.z;
  let ctr, r; if (cam.m === 'machine') { ctr = [C.lit.x + 190, C.lit.y + 140, z + 120]; r = 430; } else if (cam.m === 'outil') { ctr = t; r = R.tool ? Math.max(38, R.tool.d * 6) : 70; }
  else if (D.mode === 4) { ctr = [A.x + b.l / 2, A.y, A.z]; r = b.l * .6 + 40; } else { const c = K.coin(b); ctr = [c[0] + b.x / 2, c[1] + b.y / 2, c[2] - b.z / 2]; r = Math.hypot(b.x, b.y) * .6 + 25; }
  const { V, eye } = RENDU.camera(cam, ctr, r, W, H), c3 = K.coin(D.b3), vit = R.on && R.broche ? R.S * R.ovS / 100 : 0, ca = capotA;
  RENDU.image(G.ctx, { W, H, V, eye, ctr, r, ld: [-.45, -.7, 1.2], fond: -D.b3.z, axe: 0, sol: [C.lit.x + 180, C.lit.y + 120, 1400], expo: 1.08, objs: [
    { o: G.fixe }, { o: G.portique, T: [0, R.pos[1], 0] }, { o: G.chariot, T: [R.pos[0], R.pos[1], 0] }, { o: G.broche, T: [R.pos[0], R.pos[1], R.pos[2]] },
    { o: G.outil, T: t, rz: rotB, P: vit ? .5 : 1 },
    D.mode === 4 ? { o: G.m4 } : {}, D.mode === 4 ? { o: G.mandrin, T: [A.x, A.y, A.z], rx: R.a * RAD } : {},
    D.mode === 4 ? { o: G.mat, T: [A.x, A.y, A.z], rx: R.a * RAD } : { o: G.mat, m: 2, T: c3 },
    voirTraj && G.lig ? { o: G.lig, m: 4 } : {}, G.cop.L.length ? { o: G.cop.maille() } : {},
    { o: G.poignee, T: [0, ca * 120, ca * 260], ombre: false },
    { o: G.vitres, tr: true, ombre: false }, { o: G.capot, T: [0, ca * 120, ca * 260], tr: true, ombre: false }] });
}
{ const pts = new Map(); let ec = 0; cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); ec = 0; });
  cv.addEventListener('pointermove', e => { const q = pts.get(e.pointerId); if (!q) return; if (pts.size === 1) { cam.y -= (e.clientX - q[0]) * .008; cam.p = Math.max(-.1, Math.min(1.57, cam.p + (e.clientY - q[1]) * .008)); } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ec) cam.d = Math.max(.15, Math.min(4, cam.d * ec / n)); ec = n; } sale = true; });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { pts.delete(e.pointerId); ec = 0; }); cv.addEventListener('wheel', e => { e.preventDefault(); cam.d = Math.max(.15, Math.min(4, cam.d * Math.exp(e.deltaY * .001))); sale = true; }, { passive: false }); }

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixeG = v => { G = v; };
const fixeSale = v => { sale = v; };
const fixeVoirTraj = v => { voirTraj = v; };
const fixeTraj = v => { traj = v; };
const fixeRotB = v => { rotB = v; };
const fixeCapotA = v => { capotA = v; };

export { G, cam, capotA, cv, dessine, fixeCapotA, fixeG, fixeRotB, fixeSale, fixeTraj, fixeVoirTraj, meshMatiere, meshOutil, meshTraj, prepGL, rotB, sale, scene, traj, voirTraj };
