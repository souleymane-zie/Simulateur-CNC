// Tour GSK 980TDc — Boucle
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import creeBoucle from '../commun/boucle.js';
import { C } from './base.js';
import { D, garde } from './donnees.js';
import { R, RAP, loc, piece, tr } from './etat.js';
import { BUSE, G, dessine, fixePorteA, fixeSale, porteA, sale } from './vue3d.js';
import { msg, refus } from './alarmes.js';
import { vJog, va } from './manuel.js';
import { avance } from './cycle.js';
import { affiche, tout } from './ecran.js';

/* ---------- Boucle ---------- */
// Copeaux (repère machine) et jet d'arrosage, depuis la pointe de l'outil au travail
let fxV = -1, fxP = null, fxN = 0;
const hasard = (a, b) => a + Math.random() * (b - a), TEINTES = [[.74, .74, .76], [.74, .74, .76], [.72, .6, .38], [.36, .42, .62]];
const solBanc = (x, y, z) => y > -335 && y < 175 && x > -430 && x < 1000 ? (z > -178 ? -175 : -1e9) : y > -400 && y < 240 && x > -470 && x < 1050 && z > -333 ? -330 : z < -700 ? null : -1e9;
function solPiece(x, y, z) {
  if (piece) { const i = Math.round((x - D.brut.l - piece.z0) / piece.res); if (i >= 0 && i < piece.n && Math.hypot(y, z) <= piece.r[i] && Math.hypot(y, z) >= piece.ri[i]) return z; }
  return solBanc(x, y, z);
}
const pointe3D = () => { const q = loc(R.pos); return [q[2] + D.brut.l, -q[0] / 2, 0]; };
function effets(dt) {
  if (!G || !G.cop) return; dt = Math.min(dt, .05);
  if (piece !== fxP) { fxP = piece; G.cop.vide(); fxV = -1; }
  const pv = piece ? piece.v : 0, coupe = fxV !== -1 && pv !== fxV, tip = pointe3D(); fxV = pv;
  if (coupe && R.on && R.broche) {
    const n = Math.floor(fxN += dt * 120 * Math.min(3, Math.max(1, R.vit))); fxN -= n;
    for (let k = 0; k < n; k++) { const g = hasard(.85, 1.05), c = TEINTES[Math.floor(Math.random() * TEINTES.length)];
      G.cop.emet([tip[0] + hasard(-1, 1), tip[1] - 1, tip[2] + hasard(-1, 1)], [hasard(-180, 180), hasard(-600, -150), hasard(-500, 300)], c.map(q => q * g), hasard(1.6, 3.6)); }
  }
  if (R.on && R.arros) { const tc = [R.pos[2] + C.ZR, -(R.pos[0] + C.XR) / 2, 0]; G.jet.emet(dt, [tc[0] + BUSE[0], tc[1] + BUSE[1], BUSE[2]], [tip[0] + 4, tip[1] + 2, tip[2] + 3], 1100, 900); }
  const a = G.cop.pas(dt, solBanc), j = G.jet.pas(dt, solPiece);
  if (a || j) fixeSale(true);
}
const boucle = creeBoucle({ R, C, RAP,
  facteur: k => k === 0 ? 2 : 1,                                           // X est un diamètre
  ecart: (p, q) => Math.hypot((p[0] - q[0]) / 2, p[2] - q[2]),            // le déplacement radial vaut la moitié
  son: () => ({ on: R.on, rpm: R.on && R.broche ? tr() : 0, arros: R.arros, alarmes: R.alarmes.length, outil: R.tool.n, tourne: Math.abs(R.tAng + (R.tool.n - 1) * Math.PI / 2) > 1e-3 }),
  piece: () => piece, avance: dt => avance(dt), affiche: () => affiche(), tout: () => tout(), refus: (k, s) => refus(k, s), va: (b, r) => va(b, r), vJog: () => vJog(), msg: s => msg(s), garde: () => garde(),
  anime: (dt, t) => { // tourelle vers le poste demandé, rotation de la broche, voyant COPEAU
    const cible = -(R.tool.n - 1) * Math.PI / 2; if (Math.abs(R.tAng - cible) > 1e-3) { const d = cible - R.tAng; R.tAng += Math.sign(d) * Math.min(Math.abs(d), dt * 3 * Math.max(1, R.vit)); fixeSale(true); }
    if (R.on && R.broche) { R.bAng += R.broche * Math.min(tr(), 300) / 60 * 2 * Math.PI * dt * .15; fixeSale(true); }
    if (R.copeau && t - R.copeau > 600) { R.copeau = 0; affiche(); }
  },
  effets, porteA: () => porteA, fixePorteA, sale: () => sale, fixeSale, salir: () => fixeSale(true), dessine: () => dessine() });

export { boucle };
