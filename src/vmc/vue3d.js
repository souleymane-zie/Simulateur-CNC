// Centre d'usinage VMC — 3D
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import RENDU from '../rendu.js';
import VMC from '../vmc-core.js';
import { $, C, MAG } from './base.js';
import { D } from './donnees.js';
import { Lout, R, piece } from './etat.js';

/* ---------- 3D ---------- */
const cv = $('gl'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
let G = null, sale = true, cam = { y: -.55, p: .42, d: 1, m: 'piece' }, voirTraj = true, traj = [], rotB = 0; let voirCarter = true, porteA = 0;  // carénage affiché, ouverture des portes (0 à 1)
const { M: MT, F: Fi } = RENDU;
function prepGL() {
  if (!gl) { $('dro').textContent = 'Vue 3D indisponible : WebGL 2 absent.'; return; }
  G = { ctx: RENDU.init(gl), cop: new RENDU.Copeaux(gl), jet: new RENDU.Jet(gl) };
}
const buf = (loc, n, data, dyn) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); return b; };
const libere = o => RENDU.libere(gl, o), envoie = (m, l) => RENDU.envoie(gl, m, l);
// Finitions : peinture de la machine (vert d'après la photo), crème de la tête, acier rectifié, fonte brunie…
// Couleurs relevées sur la photo de la machine (docs/photos/vmc-850-vue-ensemble.jpg) : fonderie crème, flancs gris, portes crème à vitres ambrées
const PEINT = Fi([.78, .78, .74]), CREME = Fi([.85, .84, .78]), GRIS = Fi([.36, .39, .41]), SOMBRE = Fi([.13, .14, .15]),
  RECT = Fi([.62, .64, .66], MT.ACIER), TOLE = Fi([.58, .6, .62], MT.ACIER), BRUNI = Fi([.16, .17, .19], MT.FONTE),
  NOIR = Fi([.07, .07, .08], MT.CAOUTCHOUC), SOL = Fi([.33, .36, .36], MT.SOL), ORANGE = Fi([.85, .42, .1], MT.CAOUTCHOUC);
const Z0 = () => C.table.z;                 // dessus de table
const COTE = { base: [-560, 560, -720, 940], selle: [-340, 340], col: [-320, 320, 600, 1040], tete: 560 };
function scene() {
  if (!G) return; ['table', 'fixe', 'selle', 'tete', 'cache', 'mat'].forEach(k => { libere(G[k]); G[k] = null; });
  const tz = Z0(), b = D.brut, c = VMC.coin(b), T = C.table, B = COTE.base, K = COTE.col;
  // Table : corps peint, dessus rectifié coupé par les rainures en T
  const t = new RENDU.Maille(); t.boite([T.x[0], T.y[0], tz - 75], [T.x[1], T.y[1], tz - 20], GRIS, 4);
  const rain = []; for (let y = T.y[0] + 50; y < T.y[1] - 20; y += 75) rain.push(y);
  let y0 = T.y[0]; for (const y of rain.concat([T.y[1]])) { t.boite([T.x[0], y0, tz - 20], [T.x[1], y, tz], RECT, 1.2); if (y < T.y[1]) t.boite([T.x[0] + 2, y, tz - 20.5], [T.x[1] - 2, y + 14, tz - 19.5], BRUNI); y0 = y + 14; }
  // Cales rectifiées et brides (fer, goujon, écrou, rondelle)
  t.boite([c[0], c[1], tz], [c[0] + b.x, c[1] + 6, tz + C.cales], RECT, .5).boite([c[0], c[1] + b.y - 6, tz], [c[0] + b.x, c[1] + b.y, tz + C.cales], RECT, .5);
  for (const q of VMC.brides(b)) {
    const x0 = c[0] + q[0], x1 = c[0] + q[3], y0b = c[1] + q[1], y1b = c[1] + q[4], z0 = c[2] + q[2], z1 = c[2] + q[5], g = q[0] < 0, xo = g ? x0 - 40 : x1 + 40, cx = g ? x0 - 18 : x1 + 18, cy = (y0b + y1b) / 2;
    t.boite([Math.min(x0, xo), y0b, z0], [Math.max(x1, xo), y1b, z1], BRUNI, 1.5);
    t.boite([Math.min(xo, xo + (g ? 25 : -25)), y0b + 3, tz], [Math.max(xo, xo + (g ? 25 : -25)), y1b - 3, z0], BRUNI, 1);
    t.tourne([[tz - 10, 0], [tz - 10, 6], [z1 + 22, 6], [z1 + 22, 0]], RECT, { o: [cx, cy, 0], N: 14 });
    t.tourne([[z1, 0], [z1, 11], [z1 + 2.5, 11], [z1 + 2.5, 0]], RECT, { o: [cx, cy, 0], N: 18 });
    t.prisme([...Array(6)].map((_, i) => [cx + 9.5 * Math.cos(i * Math.PI / 3), cy + 9.5 * Math.sin(i * Math.PI / 3)]), z1 + 2.5, z1 + 12, BRUNI);
  }
  G.table = envoie(t);
  // Socle, glissières Y, colonne, glissières Z, sol
  const f = new RENDU.Maille();
  f.boite([B[0], B[2], tz - 480], [B[1], B[3], tz - 190], PEINT, 10);
  f.boite([B[0] + 20, B[2] + 20, tz - 505], [B[1] - 20, B[3] - 20, tz - 480], SOMBRE, 2);
  for (const x of [-250, 250]) f.boite([x - 18, B[2] + 40, tz - 190], [x + 18, K[2], tz - 168], RECT, 2);
  f.boite([K[0], K[2], tz - 190], [K[1], K[3], 560], PEINT, 12); f.boite([K[0] + 30, K[2] + 40, 560], [K[1] - 30, K[3] - 40, 580], PEINT, 6);
  for (const x of [-235, 235]) f.boite([x - 20, K[2] - 22, tz - 100], [x + 20, K[2], 540], RECT, 2);
  f.tourne([[580, 0], [580, 70], [720, 70], [740, 55], [740, 0]], SOMBRE, { o: [0, 820, 0], N: 28 }); // moteur Z
  for (const x of [B[0] + 60, B[1] - 60]) for (const y of [B[2] + 60, B[3] - 60]) f.tourne([[tz - 540, 0], [tz - 540, 45], [tz - 520, 45], [tz - 505, 22], [tz - 505, 0]], NOIR, { o: [x, y, 0], N: 16 });
  f.quad([-3500, -3500, tz - 540], [3500, -3500, tz - 540], [3500, 3500, tz - 540], [-3500, 3500, tz - 540], SOL);
  G.fixe = envoie(f);
  // Selle (axe Y) avec ses glissières X
  const s = new RENDU.Maille(), sy = [T.y[0] + 20, T.y[1] - 20];
  s.boite([COTE.selle[0], sy[0], tz - 168], [COTE.selle[1], sy[1], tz - 95], GRIS, 8);
  for (const y of [sy[0] + 90, sy[1] - 90]) s.boite([COTE.selle[0] - 60, y - 16, tz - 95], [COTE.selle[1] + 60, y + 16, tz - 75], RECT, 2);
  G.selle = envoie(s);
  // Capot télescopique : boîte unité étirée en Y par Sc
  G.cache = envoie(new RENDU.Maille().boite([-300, 0, 0], [300, 1, 1], TOLE));
  // Tête de broche (monte et descend avec Z) : coulisseau, corps, moteur, nez, deux flexibles d'arrosage
  const h = new RENDU.Maille(), Y = COTE.tete;
  h.boite([-270, Y - 70, 60], [270, Y - 22, 520], CREME, 8);
  h.boite([-120, -120, 70], [120, Y - 60, 390], CREME, 14);
  h.tourne([[30, 0], [30, 92], [36, 100], [300, 100], [300, 0]], CREME, { N: 40 });
  h.boite([-95, 40, 390], [95, 240, 410], CREME, 4);
  h.tourne([[410, 0], [410, 88], [600, 88], [615, 70], [615, 0]], SOMBRE, { o: [0, 140, 0], N: 32 });
  h.tourne([[0, 0], [0, 27], [5, 27], [5, C.nez], [28, C.nez], [30, 64], [30, 0]], RECT, { N: 40 });
  for (const x of [-38, 38]) h.boite([x - 7, -8, -6], [x + 7, 8, 0.5], RECT, 1);
  for (const sx of [-1, 1]) { for (let i = 0; i < 18; i++) { const u = i / 17, q = [sx * (105 - 45 * u), -95 + 30 * u, 80 - 110 * u * u - 15 * u]; h.tourne([[0, 0], [0, 6.5], [7, 6.5], [9, 4], [9, 0]], ORANGE, { o: q, N: 10 }); } }
  G.tete = envoie(h);
  if (G.carter) G.carter.libere(); G.carter = RENDU.carter(gl, { x: [-1300, 1300], y: [-900, 1150], z: [tz - 480, 760], ouv: [-700, 700, tz - 60, 640], toit: false,
    tole: Fi([.87, .85, .78]), cote: Fi([.66, .68, .7]), bande: Fi([.6, .62, .65], MT.ACIER), cadre: Fi([.89, .87, .8]),
    vitre: Fi([.5, .4, .16], MT.VERRE), poignee: 'longue', poigneeC: Fi([.88, .72, .36], MT.ACIER), facade: pupitreBras });
  meshMatiere(); meshOutil();
}
// Socle gris-bleu, montant gris à gauche et pupitre sur bras à droite (photo de la machine), ajoutés à la façade du carénage
function pupitreBras(f) {
  const tz = Z0(), y0 = -900, BOITIER = Fi([.88, .87, .82]), BRAS = Fi([.86, .85, .8]), ECRAN = Fi([.03, .035, .04], MT.VERRE), FACE = Fi([.13, .17, .3]), ROUGE = Fi([.8, .12, .08], MT.CAOUTCHOUC);
  f.boite([-1320, y0 - 25, tz - 545], [1320, 1170, tz - 480], Fi([.55, .6, .66]), 6);           // socle
  f.boite([-1320, y0 - 12, tz - 480], [-760, y0 + 2, 760], Fi([.66, .68, .7]), 4);             // montant gauche
  f.boite([760, y0 - 12, tz - 480], [1320, y0 + 2, 760], Fi([.66, .68, .7]), 4);               // montant droit
  f.boite([1240, -520, 760], [1310, -450, 1010], BRAS, 10).boite([1240, -1010, 940], [1310, -450, 1010], BRAS, 10);   // bras
  f.boite([1240, -1010, 800], [1310, -940, 1010], BRAS, 10);
  const x0 = 1330, x1 = 1830, yb = -1060, za = 260, zb = 800;                                    // boîtier du pupitre
  f.boite([1250, -1020, 790], [1330, -950, 830], BRAS, 6);
  f.boite([x0, yb, za], [x1, yb + 140, zb], BOITIER, 16);
  f.boite([x0 + 40, yb - 4, zb - 240], [x1 - 140, yb + 2, zb - 40], ECRAN, 3);                // écran
  f.boite([x1 - 120, yb - 4, zb - 240], [x1 - 40, yb + 2, zb - 40], Fi([.1, .1, .11]), 3);    // clavier MDI
  f.boite([x0 + 30, yb - 4, za + 40], [x1 - 30, yb + 2, zb - 270], FACE, 4);                   // pupitre opérateur
  f.tourne([[0, 0], [0, 22], [4, 26], [30, 26], [30, 0]], ROUGE, { axe: 'y', o: [x0 + 90, yb - 30, za + 150], N: 20 });   // arrêt d'urgence
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) f.boite([x0 + 180 + i * 46, yb - 6, za + 70 + j * 46], [x0 + 214 + i * 46, yb + 2, za + 104 + j * 46], Fi([.06, .06, .07]), 3);
}
// Outil et porte-outil BT40 ; profil depuis la pointe (0) jusqu'au nez de broche (L)
function meshOutil() {
  if (!G) return; libere(G.outil); G.outil = null; const t = R.tool; if (!t) { sale = true; return; }
  const m = new RENDU.Maille(), r = VMC.reel(t).d / 2, L = VMC.reel(t).L, lc = Math.min(L * .45, Math.max(t.d * 2.5, 18));
  const COUPE = t.type === 'foret' || t.type === 'pointe' ? Fi([.86, .68, .3], MT.CARBURE) : Fi([.36, .34, .4], MT.CARBURE), QUEUE = Fi([.6, .61, .63], MT.ACIER), CORPS = Fi([.5, .52, .55], MT.ACIER);
  let p, rs = Math.max(3, Math.min(r, 10)), ln = Math.max(lc + 8, L - 78);
  if (t.type === 'palpeur') { const k = Fi(R.contact ? [.95, .2, .15] : [.2, .8, .4], MT.CHROME); p = [...Array(9)].map((_, i) => [r - r * Math.cos(i * Math.PI / 8), r * Math.sin(i * Math.PI / 8), k]); p.push([r * 2.2, 2.5, QUEUE], [L - 62, 2.5, QUEUE], [L - 62, 19, Fi([.75, .76, .78], MT.ACIER)], [L - 40, 19]); rs = 19; ln = L - 40; }
  else if (t.d >= 30) { p = [[0, 0, COUPE], [0, r, COUPE], [7, r, BRUNI], [7, r - 2, BRUNI], [36, r * .75, BRUNI], [36, 20, CORPS]]; rs = 20; ln = Math.max(40, L - 60); }
  else { p = t.type === 'boule' ? [...Array(7)].map((_, i) => [r - r * Math.cos(i * Math.PI / 12), r * Math.sin(i * Math.PI / 12), COUPE]) : t.type === 'foret' ? [[0, 0, COUPE], [r * .6, r, COUPE]] : t.type === 'pointe' ? [[0, 0, COUPE], [r, r, COUPE]] : [[0, 0, COUPE], [0, r, COUPE]];
    p.push([lc, r, QUEUE], [lc + 1.5, rs, QUEUE]); }
  const rn = Math.max(rs + 9, 17);
  p.push([ln, rs, CORPS], [ln, rn - 2, CORPS], [ln + 2, rn, CORPS], [ln + 17, rn, CORPS], [ln + 19, rn - 2, CORPS], [ln + 19, Math.min(rn - 2, 22), CORPS], [L - 24, 25, CORPS], [L - 24, 31.75, CORPS], [L - 18, 31.75, CORPS], [L - 15, 27, CORPS], [L - 12, 31.75, CORPS], [L - 4, 31.75, CORPS], [L - 4, 22, CORPS], [L, 22], [L, 0]);
  m.tourne(p, CORPS, { N: 36 }); G.outil = envoie(m); sale = true;
}
function meshMatiere() {
  if (!G || !piece) return; libere(G.mat); const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const P = [], S = [], I = [];
  const { nx, ny, rx, ry } = piece; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { P.push(i * rx, j * ry, 0, 0); S.push(j * nx + i); }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = j * nx + i; I.push(q, q + 1, q + nx, q + 1, q + nx + 1, q + nx); }
  const mur = (n, f) => { const b0 = P.length / 4; for (let k = 0; k < n; k++) { const q = f(k), x = q % nx * rx, y = Math.floor(q / nx) * ry; P.push(x, y, 0, 1, x, y, 0, 1); S.push(q, -1); } for (let k = 0; k < n - 1; k++) { const q = b0 + 2 * k; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } };
  mur(nx, k => k); mur(nx, k => (ny - 1) * nx + k); mur(ny, k => k * nx); mur(ny, k => k * nx + nx - 1);
  const h = new Float32Array(S.length), b = [buf(0, 4, new Float32Array(P)), buf(1, 1, h, true)], ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW); b.push(ib);
  gl.bindVertexArray(null); G.mat = { vao, b, n: I.length, S: new Int32Array(S), h, v: -1, idx: true }; sale = true;
}
function majMatiere() { const m = G.mat; if (!m || m.v === piece.v) return; m.v = piece.v; const { S, h } = m, H = piece.h, z = -piece.z; for (let i = 0; i < S.length; i++) h[i] = S[i] < 0 ? z : H[S[i]]; gl.bindBuffer(gl.ARRAY_BUFFER, m.b[1]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, h); }
function meshTraj() { if (!G) return; libere(G.lig); G.lig = null; const t = new RENDU.Maille(); let L = Lout(); for (const e of traj) { if (e.t === 'tool') L = (VMC.reel(MAG.find(q => q.n === e.n)) || { L: 0 }).L; if (e.t !== 'mv') continue; const k = e.k === 'G0' ? [.95, .65, .2] : [.25, .85, .95]; t.ligne([e.a[0], e.a[1], e.a[2] - L], [e.b[0], e.b[1], e.b[2] - L], k); } if (t.p.length) G.lig = envoie(t, true); sale = true; }
function dessine() {
  if (!G) return; const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const b = D.brut, c = VMC.coin(b), dep = [-R.pos[0], -R.pos[1], 0], tip = [0, 0, R.pos[2] - Lout()], tz = Z0();
  let ctr, r; if (cam.m === 'machine') { ctr = voirCarter ? [250, 0, tz + 560] : [0, 100, tz + 560]; r = voirCarter ? 1850 : 980; } /* avec le carénage : machine et pupitre sur son bras */ else if (cam.m === 'outil') { ctr = tip; r = Math.max(45, (R.tool ? R.tool.d : 20) * 2.2); } else { ctr = [c[0] + b.x / 2 + dep[0], c[1] + b.y / 2 + dep[1], c[2] - b.z / 2 + 10]; r = Math.hypot(b.x, b.y) * .62 + 30; }
  const { V, eye } = RENDU.camera(cam, ctr, r, W, H); majMatiere();
  // Capots télescopiques devant et derrière la selle : trois tôles qui coulissent l'une dans l'autre
  const sy = [C.table.y[0] + 20 + dep[1], C.table.y[1] - 20 + dep[1]], caches = [];
  const tele = (a, z, s) => { const l = Math.abs(z - a), e = l / 3 + 40; for (let k = 0; k < 3; k++) { const y = a + s * k * (l - e) / 2; caches.push({ o: G.cache, T: [k * 0, Math.min(y, y + s * e), tz - 190 + 3 * k], Sc: [1 - k * .015, e, 24 + 4 * k] }); } };
  tele(COTE.base[2] + 30, sy[0], 1); tele(COTE.col[2] - 25, sy[1], -1);
  const vit = R.on && R.broche ? R.S * R.sov / 100 : 0;
  RENDU.image(G.ctx, { W, H, V, eye, ctr, r, ld: [-.5, -.75, 1.1], fond: -b.z, axe: 0, sol: [0, 150, 2600], expo: 1.05, objs: [
    { o: G.fixe }, ...caches, { o: G.selle, T: [0, dep[1], 0] }, { o: G.table, T: dep }, { o: G.mat, m: 2, T: [c[0] + dep[0], c[1] + dep[1], c[2]] },
    { o: G.tete, T: [0, 0, R.pos[2]] }, { o: G.outil, T: tip, rz: rotB, P: vit ? .5 : 1 }, voirTraj && G.lig ? { o: G.lig, m: 4, T: dep } : {},
    G.cop.L.length ? { o: G.cop.maille(), T: dep } : {}, G.jet.actif ? { o: G.jet.maille(), tr: true, ombre: false } : {}, ...RENDU.carterObjs(voirCarter && G.carter, eye, porteA, cam.m !== 'machine')] });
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
const fixeVoirCarter = v => { voirCarter = v; };
const fixePorteA = v => { porteA = v; };

export { G, Z0, cam, cv, dessine, fixeG, fixePorteA, fixeRotB, fixeSale, fixeTraj, fixeVoirCarter, fixeVoirTraj, meshMatiere, meshOutil, meshTraj, porteA, prepGL, rotB, sale, scene, traj, voirCarter, voirTraj };
