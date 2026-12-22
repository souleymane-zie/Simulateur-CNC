// Centre d'usinage VMC — Boucle
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import creeBoucle from '../commun/boucle.js';
import VMC from '../vmc-core.js';
import { C } from './base.js';
import { D, garde } from './donnees.js';
import { Lout, R, RAP, piece } from './etat.js';
import { G, Z0, dessine, fixePorteA, fixeRotB, fixeSale, porteA, rotB, sale, tourneMagasin } from './vue3d.js';
import { msg, refus } from './alarmes.js';
import { vJog, va } from './manuel.js';
import { avance } from './cycle.js';
import { affiche, tout } from './ecran.js';

/* ---------- Boucle ---------- */
// Copeaux (repère de la table : ils suivent ses déplacements) et jet d'arrosage (repère machine)
let fxV = -1, fxP = null, fxN = 0;
const hasard = (a, b) => a + Math.random() * (b - a), BUSES = [[-53, -61, -51], [53, -61, -51]];
function solTable(x, y, z) {
  const tz = Z0(), b = D.brut, c = VMC.coin(b), T = C.table;
  if (piece && x >= c[0] && x < c[0] + b.x && y >= c[1] && y < c[1] + b.y) { const i = Math.min(piece.nx - 1, Math.round((x - c[0]) / piece.rx)), j = Math.min(piece.ny - 1, Math.round((y - c[1]) / piece.ry)), h = piece.h[j * piece.nx + i]; if (h > -b.z + .02 && z > c[2] + h - 3) return c[2] + h; }
  if (x >= T.x[0] && x <= T.x[1] && y >= T.y[0] && y <= T.y[1] && z > tz - 3) return tz;
  return z < tz - 120 ? null : -1e9;
}
function effets(dt) {
  if (!G || !G.cop) return; dt = Math.min(dt, .05);
  if (piece !== fxP) { fxP = piece; G.cop.vide(); fxV = -1; }
  const pv = piece ? piece.v : 0, coupe = fxV !== -1 && pv !== fxV, t = R.tool, tipz = R.pos[2] - Lout(), rpm = R.on && R.broche ? R.S * R.sov / 100 : 0; fxV = pv;
  if (coupe && t && t.type !== 'palpeur' && rpm > 0) {
    const r = t.d / 2, e = Math.max(1, Math.min(3.2, t.d / 5)), n = Math.floor(fxN += dt * 160 * Math.min(3, Math.max(1, R.vit))); fxN -= n;
    for (let k = 0; k < n; k++) { const a = hasard(0, 6.283), s = R.broche >= 0 ? 1 : -1, ca = Math.cos(a), sa = Math.sin(a), vt = hasard(300, 900), g = hasard(.85, 1.05);
      G.cop.emet([R.pos[0] + ca * r, R.pos[1] + sa * r, tipz + hasard(.2, 2)], [-sa * vt * s + ca * 250, ca * vt * s + sa * 250, hasard(250, 1000)], [.74 * g, .75 * g, .77 * g], e * hasard(.7, 1.3)); }
  }
  if (R.on && R.arros) { const cible = [0, 0, t ? tipz + Math.min(12, Lout() * .15) : R.pos[2] - 60]; for (const q of BUSES) G.jet.emet(dt, [q[0], q[1], q[2] + R.pos[2]], cible, 170, 900); }
  const a = G.cop.pas(dt, solTable), j = G.jet.pas(dt, (x, y, z) => solTable(x + R.pos[0], y + R.pos[1], z));
  if (a || j) fixeSale(true);
}
const boucle = creeBoucle({ R, C, RAP,
  facteur: () => 1,
  ecart: (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]),
  son: () => ({ on: R.on, rpm: R.on && R.broche ? R.S * R.sov / 100 : 0, arros: R.arros, alarmes: R.alarmes.length, outil: R.tool ? R.tool.n : 0 }),
  piece: () => piece, avance: dt => avance(dt), affiche: () => affiche(), tout: () => tout(), refus: (k, s) => refus(k, s), va: (b, r) => va(b, r), vJog: () => vJog(), msg: s => msg(s), garde: () => garde(),
  anime: dt => { if (tourneMagasin(dt)) fixeSale(true); if (R.on && R.broche) { fixeRotB(rotB + (R.broche * Math.min(R.S * R.sov / 100, 300) / 60 * 2 * Math.PI * dt * .15)); fixeSale(true); } }, // l'outil tourne avec la broche
  effets, porteA: () => porteA, fixePorteA, sale: () => sale, fixeSale, salir: () => fixeSale(true), dessine: () => dessine() });

export { boucle };
