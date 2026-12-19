// Tour GSK 980TDc — Boucle
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import SON from '../son.js';
import { C } from './base.js';
import { D, garde } from './donnees.js';
import { R, RAP, loc, piece, tr } from './etat.js';
import { BUSE, G, dessine, fixePorteA, fixeSale, porteA, sale } from './vue3d.js';
import { msg, refus } from './alarmes.js';
import { vJog, va } from './manuel.js';
import { avance } from './cycle.js';
import { affiche, tout } from './ecran.js';

/* ---------- Boucle ---------- */
let av = performance.now(), tui = 0;
let sonP = null, sonV = -1;
function sonImage(dt) { // X est un diamètre : le déplacement radial vaut la moitié
  const p = R.pos, v = sonP && dt > 0 ? Math.hypot((p[0] - sonP[0]) / 2, p[2] - sonP[2]) / dt * 60 : 0; sonP = p.slice();
  const pv = piece ? piece.v : 0, coupe = pv !== sonV && sonV !== -1; sonV = pv;
  SON.maj({ on: R.on, rpm: R.on && R.broche ? tr() : 0, v, coupe, arros: R.arros, alarmes: R.alarmes.length, outil: R.tool.n, tourne: Math.abs(R.tAng + (R.tool.n - 1) * Math.PI / 2) > 1e-3 });
}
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
function boucle(t) {
  const dt = Math.min(.1, (t - av) / 1000); av = t;
  if (R.etat === 'marche') { avance(R.vit ? dt * R.vit : 1e6); if (t - tui > 90) { tui = t; affiche(); } fixeSale(true); }
  if (R.jog && !refus(R.axe, R.jog)) { const b = R.pos.slice(); b[R.axe] += R.jog * vJog() / 60 * dt * Math.max(1, R.vit) * (R.axe === 0 ? 2 : 1); if (!va(b, R.rapide)) R.jog = 0; if (t - tui > 90) { tui = t; affiche(); } }
  if (R.retour >= 0) { const k = R.retour, b = R.pos.slice(), v = C.ref * RAP[R.rov] / 60 * dt * Math.max(1, R.vit) * (k === 0 ? 2 : 1); b[k] = Math.min(0, b[k] + v); if (!va(b, true)) R.retour = -1; else if (b[k] >= 0) { R.ref[k] = true; R.retour = -1; msg(`Origine ${'XYZ'[k]} faite.`); garde(); tout(); } if (t - tui > 90) { tui = t; affiche(); } }
  const cible = -(R.tool.n - 1) * Math.PI / 2; if (Math.abs(R.tAng - cible) > 1e-3) { const d = cible - R.tAng; R.tAng += Math.sign(d) * Math.min(Math.abs(d), dt * 3 * Math.max(1, R.vit)); fixeSale(true); }
  if (R.on && R.broche) { R.bAng += R.broche * Math.min(tr(), 300) / 60 * 2 * Math.PI * dt * .15; fixeSale(true); }
  if (R.copeau && t - R.copeau > 600) { R.copeau = 0; affiche(); }
  sonImage(dt); effets(dt);
  { const c = R.porte ? 1 : 0; if (porteA !== c) { fixePorteA(c > porteA ? Math.min(1, porteA + dt * 1.6) : Math.max(0, porteA - dt * 1.6)); fixeSale(true); } }
  if (sale) { fixeSale(false); dessine(); } requestAnimationFrame(boucle);
}

export { boucle };
