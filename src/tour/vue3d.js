// Tour GSK 980TDc — 3D
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import RENDU from '../rendu.js';
import TOUR from '../tour-core.js';
import { $, C, TUR } from './base.js';
import { D } from './donnees.js';
import { R, loc, piece } from './etat.js';

/* ---------- 3D ---------- */
const cv = $('gl'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
let G = null, sale = true, cam = { y: 0, p: .38, d: 1, m: 'piece' }, voirTraj = true, traj = []; let voirCarter = true, porteA = 0;  // carénage affiché, ouverture des portes (0 à 1)
const { M: MT, F: Fi } = RENDU;
function prepGL() {
  if (!gl) { $('dro').textContent = 'Vue 3D indisponible : WebGL 2 absent.'; return; }
  G = { ctx: RENDU.init(gl), cop: new RENDU.Copeaux(gl), jet: new RENDU.Jet(gl) };
}
const libere = o => RENDU.libere(gl, o), envoie = (m, l) => RENDU.envoie(gl, m, l);
// Finitions : crème des carters, bleu du chariot, acier rectifié des glissières, fonte brunie, carbure revêtu…
// Couleurs relevées sur la photo du tour (docs/photos/tour-vue-ensemble.jpg) : carénage blanc, capot de poupée orange, porte bleu marine, socle noir
const CREME = Fi([.84, .83, .77]), BLEU = Fi([.78, .78, .76]), GRIS = Fi([.34, .37, .4]), SOMBRE = Fi([.13, .14, .15]),
  RECT = Fi([.62, .64, .66], MT.ACIER), TOLE = Fi([.6, .62, .64], MT.ACIER), BRUNI = Fi([.17, .18, .2], MT.FONTE), CHROME = Fi([.7, .7, .72], MT.CHROME),
  NOIR = Fi([.07, .07, .08], MT.CAOUTCHOUC), SOL = Fi([.33, .36, .36], MT.SOL), PLAQUETTE = Fi([.72, .58, .3], MT.CARBURE),
  BRUT = Fi([.5, .5, .5], MT.BRUT), USINE = Fi([.8, .82, .86], MT.USINE);
function scene() {
  if (!G) return; ['fixe', 'dos', 'chariot', 'mors'].forEach(k => { libere(G[k]); G[k] = null; });
  const f = new RENDU.Maille();
  // Socle et sol
  f.boite([-470, -400, -640], [1050, 240, -330], GRIS, 10); f.boite([-450, -380, -665], [1030, 220, -640], SOMBRE, 2);
  f.quad([-4000, -4000, -680], [4000, -4000, -680], [4000, 4000, -680], [-4000, 4000, -680], SOL);
  for (const x of [-420, 1000]) for (const y of [-350, 190]) f.tourne([[-680, 0], [-680, 40], [-670, 40], [-665, 20], [-665, 0]], NOIR, { o: [x, y, 0], N: 14 });
  // Banc et deux glissières rectifiées
  f.boite([-430, -330, -330], [1000, 175, -192], GRIS, 6);
  for (const y of [-300, 60]) f.boite([-430, y, -192], [1000, y + 52, -175], RECT, 2.5);
  // Poupée fixe : carter, capot, nez de broche
  f.boite([-440, -200, -192], [-130, 200, 170], CREME, 14); f.boite([-420, -170, 170], [-150, 180, 205], CREME, 10);
  f.boite([-400, -206, -120], [-170, -199, 120], CREME, 5);
  f.tourne([[-130, 0], [-130, 95], [-120, 95], [-120, 75], [-112, 75], [-112, 0]], RECT, { axe: 'x', N: 48 });
  // Mandrin : corps acier, face avant
  const md = C.mandrin, ma = -C.mors;
  f.tourne([[-112, 0], [-112, md - 6], [-106, md], [ma - 8, md], [ma, md - 6], [ma, 34], [ma + 2, 30], [ma + 2, 0]], Fi([.55, .57, .6], MT.ACIER), { axe: 'x', N: 64 });
  // Contre-pointe : semelle, corps, fourreau, pointe tournante, volant
  f.boite([860, -110, -175], [1000, 110, -130], CREME, 6); f.boite([880, -90, -130], [990, 90, 70], CREME, 10);
  f.tourne([[880, 32], [770, 32], [770, 26], [750, 26], [750, 12], [722, 0]], RECT, { axe: 'x', N: 32 });
  f.tourne([[750, 26], [750, 0]], CHROME, { axe: 'x', N: 32 });
  f.tourne([[990, 0], [990, 20], [1020, 20], [1020, 0]], RECT, { axe: 'x', N: 20 }); f.tourne([[1020, 60], [1020, 70], [1034, 70], [1034, 60], [1020, 60]], NOIR, { axe: 'x', N: 36 });
  G.fixe = envoie(f);
  // Pare-copeaux arrière (masqué quand on regarde de derrière)
  G.dos = envoie(new RENDU.Maille().boite([-130, 190, -175], [1000, 196, 320], TOLE, 1));
  // Chariot longitudinal (suit Z seulement)
  const ch = new RENDU.Maille(); ch.boite([-150, -340, -175], [150, 150, -128], BLEU, 6); ch.boite([-150, -360, -260], [150, -330, -150], BLEU, 6); G.chariot = envoie(ch);
  if (G.carter) G.carter.libere(); G.carter = RENDU.carter(gl, { x: [-600, 1300], y: [-520, 330], z: [-640, 520], ouv: [-150, 850, -230, 420],
    tole: Fi([.9, .9, .88]), bande: Fi([.88, .88, .86]), cadre: Fi([.12, .15, .22]), grille: [5, 4], vitre: Fi([.3, .34, .38], MT.VERRE), poigneeC: Fi([.86, .78, .7], MT.ACIER), facade: facadeTour });
  meshMors(); meshMatiere(); meshTourelle();
}
// Capot de poupée orange à gauche, liseré orange, socle noir et boîtier de la commande à droite (photo du tour)
function facadeTour(f) {
  const y0 = -520, OR = Fi([.9, .4, .13]), BLANC = Fi([.9, .9, .88]), NOIR = Fi([.07, .07, .08]), ECRAN = Fi([.03, .035, .04], MT.VERRE), CLAV = Fi([.82, .82, .8]), ROUGE = Fi([.78, .14, .09], MT.CAOUTCHOUC), VERT = Fi([.05, .55, .45], MT.CAOUTCHOUC);
  f.boite([-600, y0 - 50, -230], [-150, y0 + 2, 520], OR, 10);                     // capot de poupée (cadre orange devant la broche)
  f.boite([-560, y0 - 70, -120], [-330, y0 - 50, 300], NOIR, 6);                    // porte noire du capot
  f.boite([-740, -400, -120], [-600, 0, 160], OR, 10);                             // boîte du moteur, en saillie à gauche
  f.boite([-600, y0 - 30, -392], [1300, y0 + 2, -372], OR, 3);                     // liseré orange
  f.boite([-600, y0 - 8, -640], [1300, y0 + 2, -420], NOIR, 3);                     // bas noir du socle
  f.boite([-620, y0 - 20, -680], [1320, 350, -640], NOIR, 4);                       // socle
  const x0 = 900, x1 = 1280, za = -120, zb = 440, yb = y0 - 90;                     // boîtier de la commande
  f.boite([x0, yb, za], [x1, y0 + 2, zb], BLANC, 12);
  f.boite([x0 + 20, yb - 4, zb - 200], [x0 + 190, yb + 2, zb - 30], ECRAN, 3);       // écran
  f.boite([x0 + 205, yb - 4, zb - 200], [x1 - 20, yb + 2, zb - 30], CLAV, 3);        // clavier
  f.boite([x0 + 20, yb - 4, za + 130], [x1 - 20, yb + 2, zb - 215], CLAV, 3);        // pupitre
  f.boite([x0 + 20, yb - 4, za + 20], [x1 - 20, yb + 2, za + 115], Fi([.2, .22, .24]), 3);
  [[x0 + 55, ROUGE], [x0 + 125, ROUGE], [x0 + 195, VERT], [x0 + 265, ROUGE], [x0 + 320, VERT]].forEach(([x, c]) => f.tourne([[0, 0], [0, 15], [3, 18], [22, 18], [22, 0]], c, { axe: 'y', o: [x, yb - 22, za + 67], N: 18 }));
}
// Mors durs à gradins (tournent avec la broche par l'uniforme rx) et rainures de la face du mandrin
function meshMors() {
  if (!G) return; libere(G.mors); const r0 = D.brut.d / 2, ma = -C.mors, m = new RENDU.Maille();
  const MORS = Fi([.5, .52, .55], MT.ACIER);
  for (let k = 0; k < 3; k++) {
    const a = k * 2 * Math.PI / 3, q = new RENDU.Maille(RENDU.rotX(a)); q.p = m.p; q.n = m.n; q.c = m.c; q.s = m.s;
    q.boite([ma - 2, r0, -11], [0, r0 + 16, 11], MORS, 1.2); q.boite([ma - 2, r0 + 16, -11], [ma + C.mors * .55, r0 + 34, 11], MORS, 1.2);
    q.boite([ma - .5, Math.max(r0 + 34, 40), -12], [ma + 1, C.mandrin - 8, 12], BRUNI);
    for (const u of [-6, 6]) q.tourne([[ma + C.mors * .55, 0], [ma + C.mors * .55, 4], [ma + C.mors * .55 + 1, 0]], BRUNI, { axe: 'x', o: [0, r0 + 25, u], N: 10 });
    const b = new RENDU.Maille(RENDU.rotX(a + Math.PI / 3)); b.p = m.p; b.n = m.n; b.c = m.c; b.s = m.s;
    b.tourne([[ma, 0], [ma, 6], [ma + 1, 6], [ma + 1, 0]], BRUNI, { axe: 'x', o: [0, C.mandrin * .72, 0], N: 12 });
  }
  G.mors = envoie(m); sale = true;
}
function meshMatiere() {
  if (!G || !piece) return; libere(G.mat); const t = new RENDU.Maille(), P = TOUR.profil(piece), l = D.brut.l, d = D.brut.d / 2;
  const ext = P.map(([z, r]) => [z + l, r, Math.abs(r - d) < 1e-3 ? BRUT : USINE]), int = P.filter(p => p[2] > 0).map(([z, , ri]) => [z + l, ri, USINE]);
  t.tourne(ext, USINE, { axe: 'x', N: 48, q: true }); if (int.length > 1) t.tourne(int, USINE, { axe: 'x', N: 48, q: true });
  const e = P[P.length - 1]; if (e[1] > e[2]) t.tourne([[e[0] + l, e[1]], [e[0] + l, e[2]]], BRUT, { axe: 'x', N: 48 });
  G.mat = envoie(t); G.matV = piece.v; G.matT = performance.now(); sale = true;
}
// Tourelle 4 postes, construite à l'angle 0 ; tournée par l'uniforme rz
function meshTourelle() {
  if (!G) return; libere(G.tour); const t = new RENDU.Maille(), H = C.tourelle;
  t.boite([-125, -115, -128], [125, 115, -60], BLEU, 6); t.boite([-92, -92, -60], [92, 92, -47], RECT, 2);
  const TETE = Fi([.3, .32, .35], MT.FONTE); t.boite([-H, -H, -47], [H, H, 28], TETE, 5); t.tourne([[28, 0], [28, 32], [50, 32], [56, 24], [56, 0]], TETE, { N: 28 });
  t.tourne([[56, 0], [56, 14], [64, 14], [64, 0]], RECT, { N: 6 });
  TUR.forEach((o, s) => {
    const q = new RENDU.Maille(RENDU.rotZ(s * Math.PI / 2)); q.p = t.p; q.n = t.n; q.c = t.c; q.s = t.s;
    const r = o.tx / 2, z = o.tz;
    q.boite([z + 2, H - 10, -22], [z + 27, r - 16, -1], BRUNI, 1.2);                     // queue 25 × 25 serrée dans la tourelle
    for (const y of [H - 40, H - 15]) q.tourne([[28, 0], [28, 7], [33, 7], [33, 0]], BRUNI, { o: [z + 14.5, y, 0], N: 6 }); // vis de bridage
    if (o.type === 'gorge') { q.boite([z - 2, r - 34, -22], [z + 14, r - 14, 1], BRUNI, 1); q.boite([z, r - 22, -8], [z + o.w, r, 0], PLAQUETTE, .3); return; }
    q.boite([z - 4, r - 24, -22], [z + 24, r - 12, -4.5], RECT, 1.5);                    // tête du porte-plaquette
    if (o.type === 'filetage') { q.prisme([[z, r], [z - 5.5, r - 9.5], [z + 5.5, r - 9.5]], -4.5, 0, PLAQUETTE); return; }
    const al = (o.type === 'finition' ? 35 : 80) * Math.PI / 180, a = o.type === 'finition' ? 16 : 12.7, bis = -Math.PI / 4 + (o.type === 'finition' ? .45 : 0);
    const u = [Math.cos(bis + al / 2), Math.sin(bis + al / 2)], v = [Math.cos(bis - al / 2), Math.sin(bis - al / 2)];
    q.prisme([[z, r], [z + u[0] * a, r + u[1] * a], [z + (u[0] + v[0]) * a, r + (u[1] + v[1]) * a], [z + v[0] * a, r + v[1] * a]], -4.5, 0, PLAQUETTE);
  });
  G.tour = envoie(t);
  // Flexible d'arrosage fixé sur le chariot transversal, visant l'outil au travail (ne tourne pas avec la tourelle)
  libere(G.buse); const b = new RENDU.Maille(), OR = Fi([.85, .42, .1], MT.CAOUTCHOUC);
  for (let i = 0; i < 22; i++) { const u = i / 21, q = BUSE_CH.map((v, k) => v + (BUSE[k] - v) * u); q[2] += Math.sin(u * Math.PI) * 45; b.tourne([[0, 0], [0, 6], [6, 6], [8, 3.5], [8, 0]], OR, { o: q, N: 10 }); }
  b.boite([BUSE_CH[0] - 14, BUSE_CH[1] - 14, -60], [BUSE_CH[0] + 14, BUSE_CH[1] + 14, BUSE_CH[2]], BRUNI, 2);
  G.buse = envoie(b); sale = true;
}
const BUSE_CH = [105, -95, -35], BUSE = [-50, 75, 70];
function meshTraj() {
  if (!G) return; libere(G.lig); G.lig = null; const t = new RENDU.Maille(); let o = TUR[0];
  for (const e of traj) { if (e.t === 'tool') o = TUR.find(q => q.n === e.n) || o; if (e.t !== 'mv') continue; const k = e.k === 'G0' ? [.95, .65, .2] : e.k === 'TH' ? [.9, .35, .9] : [.25, .85, .95], a = loc(e.a, o), b = loc(e.b, o), l = D.brut.l; t.ligne([a[2] + l, -a[0] / 2, 0], [b[2] + l, -b[0] / 2, 0], k); }
  if (t.p.length) G.lig = envoie(t, true); sale = true;
}
function dessine() {
  if (!G) return; const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  if (piece && G.matV !== piece.v && performance.now() - G.matT > 120) meshMatiere();
  const b = D.brut, q = loc(R.pos), tip = [q[2] + b.l, -q[0] / 2, 0], tc = [R.pos[2] + C.ZR, -(R.pos[0] + C.XR) / 2, 0];
  let ctr, r; if (cam.m === 'machine') { ctr = voirCarter ? [350, -100, -40] : [280, -40, -60]; r = voirCarter ? 1050 : 760; } else if (cam.m === 'outil') { ctr = tip; r = 45; } else { ctr = [(b.l + b.sur) / 2, -20, 0]; r = Math.max(b.l + b.sur, b.d) * .62 + 30; }
  const { V, eye } = RENDU.camera(cam, ctr, r, W, H);
  RENDU.image(G.ctx, { W, H, V, eye, ctr, r, ld: [.45, -.8, 1.05], axe: 1, sol: [280, 0, 2700], expo: 1.05, objs: [
    { o: G.fixe }, eye[1] < 150 ? { o: G.dos } : {}, { o: G.mors, rx: R.bAng }, { o: G.mat, rx: R.bAng }, { o: G.chariot, T: [tc[0], 0, 0] }, { o: G.tour, T: tc, rz: R.tAng }, { o: G.buse, T: tc },
    voirTraj && G.lig ? { o: G.lig, m: 4 } : {}, G.cop.L.length ? { o: G.cop.maille() } : {}, G.jet.actif ? { o: G.jet.maille(), tr: true, ombre: false } : {}, ...RENDU.carterObjs(voirCarter && G.carter, eye, porteA, cam.m !== 'machine')] });
}
{ const pts = new Map(); let ec = 0; cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); ec = 0; });
  cv.addEventListener('pointermove', e => { const q = pts.get(e.pointerId); if (!q) return; if (pts.size === 1) { cam.y -= (e.clientX - q[0]) * .008; cam.p = Math.max(-.3, Math.min(1.57, cam.p + (e.clientY - q[1]) * .008)); } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ec) cam.d = Math.max(.15, Math.min(4, cam.d * ec / n)); ec = n; } sale = true; });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { pts.delete(e.pointerId); ec = 0; }); cv.addEventListener('wheel', e => { e.preventDefault(); cam.d = Math.max(.15, Math.min(4, cam.d * Math.exp(e.deltaY * .001))); sale = true; }, { passive: false }); }

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixeG = v => { G = v; };
const fixeSale = v => { sale = v; };
const fixeVoirTraj = v => { voirTraj = v; };
const fixeTraj = v => { traj = v; };
const fixeVoirCarter = v => { voirCarter = v; };
const fixePorteA = v => { porteA = v; };

export { BUSE, G, cam, cv, dessine, fixeG, fixePorteA, fixeSale, fixeTraj, fixeVoirCarter, fixeVoirTraj, meshTourelle, meshTraj, porteA, prepGL, sale, scene, traj, voirCarter, voirTraj };
