// Tour GSK 980TDc — Déplacements manuels
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import TOUR from '../tour-core.js';
import { C } from './base.js';
import { D } from './donnees.js';
import { R, RAP, loc, piece } from './etat.js';
import { fixeSale } from './vue3d.js';
import { alarme, msg, refus } from './alarmes.js';
import { affiche } from './ecran.js';

/* ---------- Déplacements manuels ---------- */
function va(b, rapide) {
  const a = R.pos.slice(), d = Math.hypot((b[0] - a[0]) / 2, b[2] - a[2]); if (d < 1e-9) return true;
  const o = TOUR.course(b, R.ref); if (o) { const q = b.slice(); q[o.k] = o.s > 0 ? C.max[o.k] : C.min[o.k]; if (Math.abs(q[o.k] - a[o.k]) > 1e-6) va(q, rapide); alarme(o.no, o.msg, -1, { k: o.k, s: o.s, ot: true, dur: !R.ref[o.k] }); return false; }
  const n = Math.max(1, Math.ceil(d / 0.1)), v0 = piece.v; let prec = a;
  for (let i = 1; i <= n; i++) {
    const p = a.map((v, k) => v + (b[k] - v) * i / n), m = TOUR.montage(p, R.tool, D.brut);
    if (m) { R.pos = prec; alarme('SIM', m); return false; }
    const e = { t: 'mv', k: rapide ? 'G0' : 'G1', a: loc(prec), b: loc(p), st: { sdir: R.broche, s: R.S } }, L = CNC.dist(e, 'tour');
    const c = CNC.usiner(piece, 'tour', R.tool, e, 0, L, L); if (c) { R.pos = prec; alarme('SIM', c); return false; }
    prec = p;
  }
  if (piece.v !== v0) R.copeau = performance.now();
  R.pos = b.slice(); fixeSale(true); return true;
}
function manuel(k, d, rapide) { const e = refus(k, Math.sign(d)); if (e) return msg(e); const b = R.pos.slice(); b[k] += d; va(b, rapide); affiche(); }
const vJog = () => R.rapide ? C.rapide * RAP[R.rov] : TOUR.JOG[R.ovr];

export { manuel, vJog, va };
