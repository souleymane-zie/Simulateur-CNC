// Centre d'usinage VMC — Déplacements manuels
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import VMC from '../vmc-core.js';
import { C } from './base.js';
import { D } from './donnees.js';
import { Lout, R, RAP, loc, piece, reel } from './etat.js';
import { fixeSale, meshOutil } from './vue3d.js';
import { alarme, msg, refus } from './alarmes.js';
import { affiche } from './ecran.js';

/* ---------- Déplacements manuels ---------- */
// Déplace la machine vers b (ligne de jauge) en contrôlant courses, montage et matière. Renvoie vrai si arrivé.
function va(b, rapide) {
  const a = R.pos.slice(), d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (d < 1e-9) return true;
  const o = VMC.course(b, R.ref); if (o) { const q = b.slice(); q[o.k] = o.s > 0 ? C.max[o.k] : C.min[o.k]; if (Math.abs(q[o.k] - a[o.k]) > 1e-6) va(q, rapide); alarme(o.no, o.msg, -1, { k: o.k, s: o.s, ot: true, dur: !R.ref[o.k] }); return false; }
  const t = reel(), n = Math.max(1, Math.ceil(d / 0.25)); let prec = a;
  for (let i = 1; i <= n; i++) {
    const p = a.map((v, k) => v + (b[k] - v) * i / n), lp = loc(p), m = VMC.montage(D.brut, t, lp, Lout());
    if (m) { R.pos = prec; alarme('SIM', m); return false; }
    if (t) {
      const g = VMC.jeu(piece, t, lp);
      if (t.type === 'palpeur') { if (g < -0.5) { R.pos = prec; alarme('SIM', 'Palpeur écrasé : déplacement trop loin après le contact'); return false; } }
      else if (g < -0.02) { const e = { t: 'mv', k: rapide ? 'G0' : 'G1', a: loc(prec), b: lp, st: { sdir: R.broche, s: R.S } }, L = CNC.dist(e, 'fraise'), c = CNC.usiner(piece, 'fraise', t, e, 0, L, L); if (c) { R.pos = prec; alarme('SIM', c); return false; } }
    }
    prec = p;
  }
  R.pos = b.slice(); contact(); fixeSale(true); return true;
}
function contact() { const t = reel(), g = t && piece ? VMC.jeu(piece, t, loc(R.pos)) : Infinity, c = g <= 0.005 && g > -1; if (c !== R.contact) { R.contact = c; if (t && t.type === 'palpeur') meshOutil(); } }
function manuel(k, d, rapide) { const e = refus(k, Math.sign(d)); if (e) return msg(e); const b = R.pos.slice(); b[k] += d; va(b, rapide); affiche(); }
const vJog = () => R.rapide ? C.rapide * RAP[R.rov] : VMC.JOG[R.ovr];

export { contact, manuel, vJog, va };
