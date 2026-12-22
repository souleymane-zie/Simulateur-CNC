// Centre d'usinage VMC — 3D
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import RENDU from '../rendu.js';
import { contexte, gestes, prepare, taille } from '../commun/vue3d.js';
import VMC from '../vmc-core.js';
import { $, C, MAG } from './base.js';
import { D } from './donnees.js';
import { Lout, R, piece } from './etat.js';

/* ---------- 3D ---------- */
const cv = $('gl'), gl = contexte(cv);
let G = null, sale = true, cam = { y: -.55, p: .42, d: 1, m: 'piece' }, voirTraj = true, traj = [], rotB = 0, magA = 0; let voirCarter = true, porteA = 0;  // carénage affiché, ouverture des portes (0 à 1)
const { M: MT, F: Fi } = RENDU;
function prepGL() { const g = prepare(gl, $('dro')); if (g) G = g; }
const buf = (loc, n, data, dyn) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); return b; };
const libere = o => RENDU.libere(gl, o), envoie = (m, l) => RENDU.envoie(gl, m, l);
// Finitions : peinture de la machine (vert d'après la photo), crème de la tête, acier rectifié, fonte brunie…
// Couleurs relevées sur la photo de la machine (docs/photos/vmc-850-vue-ensemble.jpg) : fonderie crème, flancs gris, portes crème à vitres ambrées
const PEINT = Fi([.78, .78, .74]), CREME = Fi([.85, .84, .78]), GRIS = Fi([.36, .39, .41]), SOMBRE = Fi([.13, .14, .15]),
  RECT = Fi([.62, .64, .66], MT.ACIER), TOLE = Fi([.58, .6, .62], MT.ACIER), BRUNI = Fi([.16, .17, .19], MT.FONTE),
  NOIR = Fi([.07, .07, .08], MT.CAOUTCHOUC), ORANGE = Fi([.85, .42, .1], MT.CAOUTCHOUC);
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
  // Armoire électrique derrière la colonne, chemin de câbles et gaines montant vers la tête
  f.boite([380, 760, tz - 400], [900, 1100, 420], Fi([.8, .8, .76]), 10).boite([410, 752, tz - 340], [870, 762, 370], Fi([.76, .76, .72]), 5).boite([840, 742, -120], [856, 754, 0], NOIR, 3);
  for (let i = 0; i < 16; i++) f.boite([K[1] + 4, K[2] + 60, -260 + i * 46], [K[1] + 44, K[2] + 130, -260 + i * 46 + 38], NOIR, 5);
  [ORANGE, NOIR, NOIR].forEach((k, i) => RENDU.tuyau(f, RENDU.bezier([[K[1] + 10 + i * 14, K[2] + 95, 470], [K[1] + 40, K[2] + 95, 720], [120, 640, 800], [70 + i * 16, 700, 575]]), 8, k));
  // Bras et carter du magasin, fixés sur le côté gauche de la colonne
  f.boite([-470, 560, 160], [K[0], 760, 420], PEINT, 8).tourne([[-500, 0], [-500, 70], [-430, 70], [-430, 0]], SOMBRE, { axe: 'x', o: [0, MAGASIN[1], MAGASIN[2]], N: 28 });
  G.fixe = envoie(f); if (G.atelier) G.atelier.libere(); G.atelier = RENDU.atelier(gl, tz - 540);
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
  for (const sx of [-1, 1]) { h.boite([sx * 108 - 14, -112, 64], [sx * 108 + 14, -84, 92], BRUNI, 3); RENDU.flexible(h, RENDU.bezier([[sx * 108, -98, 66], [sx * 118, -104, 10], [sx * 96, -92, -22], [sx * 64, -69, -40]]), 6.5, ORANGE, NOIR); }
  // Trappe de visite, vis et plaque d'avertissement de la tête
  h.boite([-80, -123, 200], [80, -119, 350], Fi([.8, .79, .73]), 2); for (const x of [-70, 70]) for (const z of [210, 340]) h.tourne([[0, 0], [0, 5], [3, 5], [3, 0]], RECT, { axe: 'y', o: [x, -126, z], N: 10 });
  h.boite([-34, -124, 120], [34, -119, 165], Fi([.93, .75, .1]), 1).boite([-26, -125, 128], [26, -123, 137], SOMBRE);
  G.tete = envoie(h);
  if (G.carter) G.carter.libere(); G.carter = RENDU.carter(gl, { x: [-1300, 1300], y: [-900, 1150], z: [tz - 480, 760], ouv: [-700, 700, tz - 60, 640], toit: false,
    tole: Fi([.86, .84, .76]), cote: Fi([.47, .49, .51]), bande: Fi([.47, .46, .43]), cadre: Fi([.88, .86, .77]),
    vitre: Fi([.2, .16, .05], MT.VERRE), fen: [.12, .74, .3, .76], poignee: 'longue', poigneeC: Fi([.88, .72, .36], MT.ACIER), facade: pupitreBras });
  meshMatiere(); meshOutil();
}
// Socle gris-bleu, montant gris à gauche et pupitre sur bras à droite (photo de la machine), ajoutés à la façade du carénage
function pupitreBras(f) {
  const tz = Z0(), y0 = -900, BOITIER = Fi([.88, .87, .82]), BRAS = Fi([.86, .85, .8]), ECRAN = Fi([.03, .035, .04], MT.VERRE), FACE = Fi([.13, .17, .3]), ROUGE = Fi([.8, .12, .08], MT.CAOUTCHOUC);
  f.boite([-1320, y0 - 25, tz - 545], [1320, 1170, tz - 480], Fi([.55, .6, .66]), 6);           // socle
  const FLANC = Fi([.44, .46, .48]), ROUGEP = Fi([.8, .16, .1]), BLEUP = Fi([.12, .16, .42]);
  f.boite([-1320, y0 - 46, tz - 480], [-745, y0 + 2, 765], FLANC, 8);                          // montant gauche
  f.boite([745, y0 - 46, tz - 480], [1320, y0 + 2, 765], FLANC, 8);                            // montant droit
  f.boite([-330, y0 - 27, tz - 546], [330, y0 - 23, tz - 505], Fi([.05, .055, .06]));          // évidement du socle
  // Modèle de la machine écrit de haut en bas sur le montant gauche, filet bleu à côté
  modele(f, 'VMC-850', -1040, 560, y0 - 47, 118, ROUGEP); f.boite([-1150, y0 - 48, -430], [-1115, y0 - 45, 560], BLEUP); for (let k = 0; k < 3; k++) f.boite([-1150, y0 - 48, 585 + k * 32], [-1115, y0 - 45, 603 + k * 32], ROUGEP);
  // Étiquettes de sécurité et plaque signalétique, vis des tôles
  for (let k = 0; k < 6; k++) f.boite([850 + k * 62, y0 - 48, 470], [902 + k * 62, y0 - 45, 522], k % 2 ? Fi([.93, .93, .9]) : Fi([.93, .74, .1]), 1).boite([864 + k * 62, y0 - 49, 484], [888 + k * 62, y0 - 47, 508], k % 3 ? ROUGE : Fi([.1, .1, .1]));
  f.boite([-900, y0 - 48, 150], [-800, y0 - 45, 320], Fi([.75, .82, .74]), 1); for (let k = 0; k < 6; k++) f.boite([-888, y0 - 49, 170 + k * 22], [-812, y0 - 47, 178 + k * 22], Fi([.4, .48, .42]));
  for (const x of [-1300, -765, 765, 1300]) for (let z = tz - 440; z < 760; z += 230) f.tourne([[0, 0], [0, 7], [4, 7], [4, 0]], Fi([.6, .62, .63], MT.ACIER), { axe: 'y', o: [x, y0 - 50, z], N: 10 });
  // Colonne lumineuse
  f.tourne([[765, 0], [765, 14], [900, 14], [900, 0]], BRAS, { o: [1120, -700, 0], N: 14 }); [[.1, .55, .2], [.9, .6, .1], [.8, .12, .1]].forEach((k, i) => f.tourne([[900 + i * 62, 0], [900 + i * 62, 34], [958 + i * 62, 34], [958 + i * 62, 0]], Fi(k, MT.CAOUTCHOUC), { o: [1120, -700, 0], N: 20 }));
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
// Lettres en traits épais, une sous l'autre, couchées comme sur la machine (haut des lettres vers la droite)
const TRAITS = { V: [[0, 1, .5, 0], [.5, 0, 1, 1]], M: [[0, 0, 0, 1], [0, 1, .5, .35], [.5, .35, 1, 1], [1, 1, 1, 0]], C: [[1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0]], '-': [[.15, .5, .85, .5]],
  8: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 1, 1, 1], [0, .5, 1, .5]], 5: [[1, 1, 0, 1], [0, 1, 0, .5], [0, .5, 1, .5], [1, .5, 1, 0], [1, 0, 0, 0]], 0: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 1, 1, 1]] };
function modele(f, texte, x, z, y, h, k) {
  const l = h * .72, e = h * .1; // u : le long du texte (vers le bas), v : hauteur de lettre (vers la droite)
  [...texte].forEach((c, i) => { for (const [u0, v0, u1, v1] of TRAITS[c]) { const a = [u0 * l, v0 * h], b = [u1 * l, v1 * h], n = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / n * e, (b[1] - a[1]) / n * e], P = (p, s, t) => [x + p[1] + d[1] * s + d[0] * t, y, z - i * l * 1.38 - (p[0] + d[0] * s - d[1] * t)];
    f.quad(P(a, -1, -1), P(b, 1, -1), P(b, 1, 1), P(a, -1, 1), k); } });
}
// Magasin à disque de 24 poches : tourne autour de X (uniforme rx) ; la poche de l'outil monté est vide
const MAGASIN = [-560, 600, 290], RMAG = 235; let magVu = '';
function meshMagasin() {
  const vu = MAG.map(t => [t.n, t.d, t.type].join()).join(';') + '|' + (R.tool ? R.tool.n : 0); if (G.magasin && vu === magVu) return; magVu = vu;
  libere(G.magasin); const m = new RENDU.Maille(), N = C.poches, GRISM = Fi([.5, .52, .54]);
  m.tourne([[-6, 0], [-6, RMAG - 34], [10, RMAG - 34], [10, 0]], GRISM, { axe: 'x', N: 48 }).tourne([[-22, 0], [-22, 60], [-6, 60]], RECT, { axe: 'x', N: 28 });
  for (let i = 0; i < N; i++) {
    const a = i / N * 2 * Math.PI, q = RENDU.dans(m, RENDU.rotX(a)), o = [0, 0, RMAG], t = MAG.find(k => k.n === i + 1);
    q.tourne([[-14, 20], [-14, 27], [44, 27], [44, 20], [-14, 20]], NOIR, { axe: 'x', o, N: 14 });
    if (!t || R.tool && R.tool.n === t.n) continue; const r = Math.min(26, Math.max(3, t.d / 2)), l = Math.min(110, t.L * .6);
    q.tourne([[-20, 0], [-20, 27], [-26, 31], [-36, 31], [-40, 24], [-52, 24], [-54, Math.min(20, r + 8)], [-78, Math.min(20, r + 8)], [-78, r]], RECT, { axe: 'x', o, N: 14 }).tourne([[-78, r], [-78 - l * .5, r], [-78 - l * .5, 0]], t.type === 'palpeur' ? CREME : BRUNI, { axe: 'x', o, N: 12 });
  }
  G.magasin = envoie(m);
}
// Outil et porte-outil BT40 ; profil depuis la pointe (0) jusqu'au nez de broche (L)
function meshOutil() {
  if (!G) return; meshMagasin(); libere(G.outil); G.outil = null; const t = R.tool; if (!t) { sale = true; return; }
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
  if (!G) return; const wh = taille(cv); if (!wh) return; const [W, H] = wh;
  const b = D.brut, c = VMC.coin(b), dep = [-R.pos[0], -R.pos[1], 0], tip = [0, 0, R.pos[2] - Lout()], tz = Z0();
  let ctr, r; if (cam.m === 'machine') { ctr = voirCarter ? [250, 0, tz + 520] : [0, 100, tz + 560]; r = voirCarter ? 1900 : 980; } /* avec le carénage : machine et pupitre sur son bras */ else if (cam.m === 'outil') { ctr = tip; r = Math.max(45, (R.tool ? R.tool.d : 20) * 2.2); } else { ctr = [c[0] + b.x / 2 + dep[0], c[1] + b.y / 2 + dep[1], c[2] - b.z / 2 + 10]; r = Math.hypot(b.x, b.y) * .62 + 30; }
  const { V, eye } = RENDU.camera(cam, ctr, r, W, H); majMatiere();
  // Capots télescopiques devant et derrière la selle : trois tôles qui coulissent l'une dans l'autre
  const sy = [C.table.y[0] + 20 + dep[1], C.table.y[1] - 20 + dep[1]], caches = [];
  const tele = (a, z, s) => { const l = Math.abs(z - a), e = l / 3 + 40; for (let k = 0; k < 3; k++) { const y = a + s * k * (l - e) / 2; caches.push({ o: G.cache, T: [k * 0, Math.min(y, y + s * e), tz - 190 + 3 * k], Sc: [1 - k * .015, e, 24 + 4 * k] }); } };
  tele(COTE.base[2] + 30, sy[0], 1); tele(COTE.col[2] - 25, sy[1], -1);
  const vit = R.on && R.broche ? R.S * R.sov / 100 : 0;
  RENDU.image(G.ctx, { W, H, V, eye, ctr, r, ld: [-.5, -.75, 1.1], fond: -b.z, axe: 0, sol: [0, 0, 16000], expo: 1.05, objs: [
    ...G.atelier.objs(eye), { o: G.fixe }, { o: G.magasin, T: MAGASIN, rx: magA }, ...caches, { o: G.selle, T: [0, dep[1], 0] }, { o: G.table, T: dep }, { o: G.mat, m: 2, T: [c[0] + dep[0], c[1] + dep[1], c[2]] },
    { o: G.tete, T: [0, 0, R.pos[2]] }, { o: G.outil, T: tip, rz: rotB, P: vit ? .5 : 1 }, voirTraj && G.lig ? { o: G.lig, m: 4, T: dep } : {},
    G.cop.L.length ? { o: G.cop.maille(), T: dep } : {}, G.jet.actif ? { o: G.jet.maille(), tr: true, ombre: false } : {}, ...RENDU.carterObjs(voirCarter && G.carter, eye, porteA, cam.m !== 'machine')] });
}
gestes(cv, cam, -.1, () => { sale = true; });

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixeG = v => { G = v; };
const fixeSale = v => { sale = v; };
const fixeVoirTraj = v => { voirTraj = v; };
const fixeTraj = v => { traj = v; };
const fixeRotB = v => { rotB = v; };
// Magasin : tourne par le plus court chemin vers la poche appelée ; vrai tant qu'il bouge
function tourneMagasin(dt) {
  const cible = -((R.mag || 1) - 1) / C.poches * 2 * Math.PI; let d = (cible - magA) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
  if (Math.abs(d) < 1e-3) return false; magA += Math.sign(d) * Math.min(Math.abs(d), dt * 3 * Math.max(1, R.vit || 20)); return true;
}
const fixeVoirCarter = v => { voirCarter = v; };
const fixePorteA = v => { porteA = v; };

export { G, Z0, cam, cv, dessine, fixeG, fixePorteA, fixeRotB, fixeSale, fixeTraj, fixeVoirCarter, fixeVoirTraj, meshMatiere, meshOutil, meshTraj, porteA, prepGL, rotB, sale, scene, tourneMagasin, traj, voirCarter, voirTraj };
