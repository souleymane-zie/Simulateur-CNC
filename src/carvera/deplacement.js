// Fraiseuse de bureau type Carvera — Déplacement contrôlé
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import { K } from './base.js';
import { D, Lout, R, brut, loc, piece, reel, tip } from './donnees.js';
import { alarme, msg } from './messages.js';
import { tout } from './pages.js';

/* ---------- Déplacement contrôlé ---------- */
// Va de la position actuelle (nez R.pos, angle R.a) à b, A : courses, chocs de montage, contact du palpeur, enlèvement de matière
function deplace(b, A, rapide, ligne = -1) {
  const a0 = R.pos.slice(), A0 = R.a, d = Math.hypot(b[0] - a0[0], b[1] - a0[1], b[2] - a0[2]), dA = Math.abs(A - A0); if (d < 1e-9 && dA < 1e-9) return true;
  const o = R.ref ? K.course(b) : null; if (o) { alarme(o.msg, ligne); return false; }
  const t = reel(), n = Math.max(1, Math.ceil(Math.max(d / 0.5, dA / 2)));
  for (let i = 1; i <= n; i++) {
    const p = a0.map((v, k) => v + (b[k] - v) * i / n), Ai = A0 + (A - A0) * i / n, q = [p[0], p[1], p[2] - (t ? t.L : 0)];
    const m = K.montage(D.mode, brut(), t, q); if (m) { alarme(m, ligne); return false; }
    if (t && piece) {
      if (t.type === 'palpeur') { if (touche(q, Ai)) { contactEntre(R.pos.slice(), R.a, p, Ai); return false; } }
      else { const e = { t: 'mv', k: rapide ? 'G0' : 'G1', a: loc(tip(R.pos)), b: loc(q), aa: R.a, ab: Ai, st: { sdir: R.broche } }, L = CNC.dist(e, 'fraise'); if (L > 1e-9) { const c = CNC.usiner(piece, 'fraise', t, e, 0, L, L); if (c) { alarme(c, ligne); return false; } } }
    }
    R.pos = p; R.a = Ai;
  }
  if (t && t.type === 'palpeur') R.contact = false;
  return true;
}
// Palpeur : bille de Ø d à la pointe ; un petit disque plat d'une case sous la bille rend le contact sur un dessus plat indépendant de la grille
const touche = (q, A) => { const t = reel(), l = loc(q), c = s => (D.mode === 4 ? piece.coupe(s, l[0], l[1], l[2], true, A) : piece.coupe(s, l[0], l[1], l[2], true)) > 1e-4;
  const g = D.mode === 4 ? Math.hypot(piece.rx, 2 * Math.PI * piece.rmax / piece.na) : Math.hypot(piece.rx, piece.ry); return c({ type: 'boule', d: t.d }) || c({ type: 'plate', d: Math.min(t.d, g + .01) }); };
function contactEntre(a, Aa, b, Ab) { let lo = 0, hi = 1; const P = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2, p = P(m); if (touche([p[0], p[1], p[2] - Lout()], Aa + (Ab - Aa) * m)) hi = m; else lo = m; } R.pos = P(lo); R.a = Aa + (Ab - Aa) * lo; R.contact = true; R.jog = null; msg('Contact du palpeur : déplacement arrêté.'); tout(); }

export { deplace };
