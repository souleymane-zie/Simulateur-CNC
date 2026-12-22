// Tour GSK 980TDc — 3D
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import RENDU from '../rendu.js';
import { contexte, gestes, prepare, taille } from '../commun/vue3d.js';
import TOUR from '../tour-core.js';
import { $, C, TUR } from './base.js';
import { D } from './donnees.js';
import { R, loc, piece } from './etat.js';

/* ---------- 3D ---------- */
const cv = $('gl'), gl = contexte(cv);
let G = null, sale = true, cam = { y: 0, p: .38, d: 1, m: 'piece' }, voirTraj = true, traj = []; let voirCarter = true, porteA = 0;  // carénage affiché, ouverture des portes (0 à 1)
const { M: MT, F: Fi } = RENDU;
function prepGL() { const g = prepare(gl, $('dro')); if (g) G = g; }
const libere = o => RENDU.libere(gl, o), envoie = (m, l) => RENDU.envoie(gl, m, l);
// Finitions : crème des carters, bleu du chariot, acier rectifié des glissières, fonte brunie, carbure revêtu…
// Couleurs relevées sur la photo du tour (docs/photos/tour-vue-ensemble.jpg) : carénage blanc, capot de poupée orange, porte bleu marine, socle noir
const CREME = Fi([.84, .83, .77]), BLEU = Fi([.78, .78, .76]), GRIS = Fi([.34, .37, .4]), SOMBRE = Fi([.13, .14, .15]),
  RECT = Fi([.62, .64, .66], MT.ACIER), TOLE = Fi([.6, .62, .64], MT.ACIER), BRUNI = Fi([.17, .18, .2], MT.FONTE), CHROME = Fi([.7, .7, .72], MT.CHROME),
  NOIR = Fi([.07, .07, .08], MT.CAOUTCHOUC), PLAQUETTE = Fi([.72, .58, .3], MT.CARBURE),
  BRUT = Fi([.5, .5, .5], MT.BRUT), USINE = Fi([.8, .82, .86], MT.USINE);
function scene() {
  if (!G) return; ['fixe', 'dos', 'chariot', 'mors'].forEach(k => { libere(G[k]); G[k] = null; });
  const f = new RENDU.Maille();
  // Socle et sol
  f.boite([-470, -400, -640], [1050, 240, -330], GRIS, 10); f.boite([-450, -380, -665], [1030, 220, -640], SOMBRE, 2);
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
  G.fixe = envoie(f); if (G.atelier) G.atelier.libere(); G.atelier = RENDU.atelier(gl, -680);
  // Pare-copeaux arrière (masqué quand on regarde de derrière)
  G.dos = envoie(new RENDU.Maille().boite([-130, 190, -175], [1000, 196, 320], TOLE, 1));
  // Chariot longitudinal (suit Z seulement)
  const ch = new RENDU.Maille(); ch.boite([-150, -340, -175], [150, 150, -128], BLEU, 6); ch.boite([-150, -360, -260], [150, -330, -150], BLEU, 6); G.chariot = envoie(ch);
  if (G.carter) G.carter.libere(); G.carter = RENDU.carter(gl, { x: [-600, 1300], y: [-520, 330], z: [-640, 520], ouv: [-150, 720, -230, 440], toit: false,
    tole: Fi([.9, .9, .88]), bande: Fi([.88, .88, .86]), cadre: Fi([.13, .16, .24]), fen: [.22, .9, .3, .74], grille: [6, 5], vitre: Fi([.55, .6, .63], MT.VERRE), poigneeC: Fi([.8, .5, .36], MT.ACIER), unique: { dx: -480 }, saillie: 62, biseau: 95, facade: facadeTour });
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
  // Panneau blanc fixe à droite de la porte, percé d'une grille d'aération ; plaques d'avertissement
  f.boite([745, y0 - 30, -230], [900, y0 + 2, 440], BLANC, 8);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) f.boite([762 + i * 44, y0 - 33, 60 + j * 44], [796 + i * 44, y0 - 28, 94 + j * 44], Fi([.1, .11, .12]), 7);
  f.boite([-595, y0 - 54, 330], [-545, y0 - 50, 380], Fi([.93, .74, .1]), 1).boite([-300, y0 - 54, -60], [-190, y0 - 50, 130], Fi([.9, .9, .86]), 1); for (let k = 0; k < 8; k++) f.boite([-288, y0 - 56, 105 - k * 20], [-202, y0 - 53, 110 - k * 20], Fi([.45, .46, .47]));
  // Groupe hydraulique posé au sol à gauche : bac, moteur, manomètre et flexibles ; pédale jaune du mandrin
  const HY = Fi([.1, .105, .115]), MO = Fi([.2, .21, .22], MT.FONTE), hx = -1050, hy = -620;
  f.boite([hx, hy, -680], [hx + 330, hy + 260, -430], HY, 10).tourne([[0, 0], [0, 70], [10, 76], [170, 76], [180, 60], [180, 0]], MO, { axe: 'x', o: [hx + 20, hy + 150, -345], N: 26 });
  for (let k = 0; k < 9; k++) f.tourne([[0, 76], [0, 82], [6, 82], [6, 76]], MO, { axe: 'x', o: [hx + 45 + k * 15, hy + 150, -345], N: 26 });
  f.boite([hx + 210, hy + 60, -430], [hx + 300, hy + 200, -330], MO, 5).tourne([[0, 0], [0, 28], [14, 28], [14, 0]], RECT, { axe: 'y', o: [hx + 255, hy + 40, -300], N: 22 }).tourne([[0, 0], [0, 24]], Fi([.95, .95, .93]), { axe: 'y', o: [hx + 255, hy + 39, -300], N: 22 });
  f.tourne([[-430, 0], [-430, 26], [-410, 26], [-410, 0]], CHROME, { o: [hx + 90, hy + 45, 0], N: 18 });
  RENDU.tuyau(f, RENDU.bezier([[hx + 290, hy + 110, -350], [hx + 520, hy + 60, -250], [-640, -300, -560], [-680, -230, -120]]), 11, Fi([.09, .09, .1], MT.CAOUTCHOUC)); RENDU.tuyau(f, RENDU.bezier([[hx + 290, hy + 160, -370], [hx + 430, hy + 210, -660], [-560, -420, -700], [-640, -180, -120]]), 11, Fi([.3, .3, .31], MT.ACIER));
  f.boite([-420, -980, -676], [-290, -830, -630], Fi([.88, .62, .05]), 12).boite([-405, -965, -630], [-305, -880, -600], Fi([.95, .7, .08]), 8); RENDU.tuyau(f, RENDU.bezier([[-355, -830, -650], [-355, -650, -670], [-520, -900, -672], [-600, -560, -660]]), 7, Fi([.08, .08, .08], MT.CAOUTCHOUC));
  // Colonne lumineuse sur le boîtier de la commande
  f.tourne([[520, 0], [520, 12], [620, 12], [620, 0]], BLANC, { o: [1090, y0 - 40, 0], N: 14 }); [[.1, .55, .25], [.8, .12, .1]].forEach((k, i) => f.tourne([[620 + i * 52, 0], [620 + i * 52, 28], [668 + i * 52, 28], [668 + i * 52, 0]], Fi(k, MT.CAOUTCHOUC), { o: [1090, y0 - 40, 0], N: 18 }));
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
  libere(G.buse); const b = new RENDU.Maille();   // bleu à embout jaune, comme sur la photo
  RENDU.flexible(b, RENDU.bezier([BUSE_CH, [BUSE_CH[0] + 10, BUSE_CH[1] + 10, 110], [40, 20, 165], [BUSE[0] + 16, BUSE[1] - 12, BUSE[2] + 16]]), 7, Fi([.1, .22, .72], MT.CAOUTCHOUC), Fi([.9, .72, .1], MT.CAOUTCHOUC));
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
  if (!G) return; const wh = taille(cv); if (!wh) return; const [W, H] = wh;
  if (piece && G.matV !== piece.v && performance.now() - G.matT > 120) meshMatiere();
  const b = D.brut, q = loc(R.pos), tip = [q[2] + b.l, -q[0] / 2, 0], tc = [R.pos[2] + C.ZR, -(R.pos[0] + C.XR) / 2, 0];
  let ctr, r; if (cam.m === 'machine') { ctr = voirCarter ? [180, -100, -60] : [280, -40, -60]; r = voirCarter ? 1230 : 760; } else if (cam.m === 'outil') { ctr = tip; r = 45; } else { ctr = [(b.l + b.sur) / 2, -20, 0]; r = Math.max(b.l + b.sur, b.d) * .62 + 30; }
  const { V, eye } = RENDU.camera(cam, ctr, r, W, H);
  RENDU.image(G.ctx, { W, H, V, eye, ctr, r, ld: [.45, -.8, 1.05], axe: 1, sol: [0, 0, 16000], expo: 1.05, objs: [
    ...G.atelier.objs(eye), { o: G.fixe }, eye[1] < 150 ? { o: G.dos } : {}, { o: G.mors, rx: R.bAng }, { o: G.mat, rx: R.bAng }, { o: G.chariot, T: [tc[0], 0, 0] }, { o: G.tour, T: tc, rz: R.tAng }, { o: G.buse, T: tc },
    voirTraj && G.lig ? { o: G.lig, m: 4 } : {}, G.cop.L.length ? { o: G.cop.maille() } : {}, G.jet.actif ? { o: G.jet.maille(), tr: true, ombre: false } : {}, ...RENDU.carterObjs(voirCarter && G.carter, eye, porteA, cam.m !== 'machine')] });
}
gestes(cv, cam, -.3, () => { sale = true; });

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixeG = v => { G = v; };
const fixeSale = v => { sale = v; };
const fixeVoirTraj = v => { voirTraj = v; };
const fixeTraj = v => { traj = v; };
const fixeVoirCarter = v => { voirCarter = v; };
const fixePorteA = v => { porteA = v; };

export { BUSE, G, cam, cv, dessine, fixeG, fixePorteA, fixeSale, fixeTraj, fixeVoirCarter, fixeVoirTraj, meshTourelle, meshTraj, porteA, prepGL, sale, scene, traj, voirCarter, voirTraj };
