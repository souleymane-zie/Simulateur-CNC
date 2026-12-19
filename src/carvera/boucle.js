// Fraiseuse de bureau type Carvera — Boucle
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import SON from '../son.js';
import { $, C } from './base.js';
import { ico } from './icones.js';
import { D, R, garde, piece, tip } from './donnees.js';
import { G, capotA, dessine, fixeCapotA, fixeRotB, fixeSale, rotB, sale } from './vue3d.js';
import { journal, msg } from './messages.js';
import { deplace } from './deplacement.js';
import { avance } from './programmes.js';
import { lancerFichier } from './fenetres.js';
import { AP, SEG, apSale, apercu, fixeApSale } from './fichier.js';
import { tout } from './pages.js';

/* ---------- Boucle ---------- */
let av = performance.now(), sonP = null, fxV = -1, fxN = 0, tB = 0;
function boucle(t) {
  const dt = Math.min(.1, (t - av) / 1000); av = t; const k = Math.max(1, R.vit);
  if (R.etat === 'Run' || R.etat === 'Tool') { avance(R.vit ? dt * R.vit : 1e6); fixeSale(true); if (!R.ev && R.marge) { R.marge = false; if (R.apresMarge) { R.apresMarge = false; lancerFichier(); } } }
  if (R.jog && R.on && R.conn && (R.etat === 'Idle' || R.etat === 'Pause')) { const j = R.jog, d = Math.hypot(...j.b.map((v, i) => v - R.pos[i])), dA = Math.abs(j.A - R.a), s = j.v / 60 * dt * k; if (d < 1e-9 && dA < 1e-9) R.jog = null; else { const u = Math.min(1, s / Math.max(d, dA)); if (!deplace(R.pos.map((v, i) => v + (j.b[i] - v) * u), R.a + (j.A - R.a) * u, false)) R.jog = null; if (u >= 1) { R.jog = null; garde(); } } fixeSale(true); }
  if (R.home && R.on && R.etat === 'Home') { const s = C.ref / 60 * dt * k, b = R.pos.slice(); if (R.home === 1) { b[2] = Math.min(0, b[2] + s); if (b[2] >= 0) R.home = 2; } else { b[0] = Math.min(0, b[0] + s); b[1] = Math.min(0, b[1] + s); if (b[0] >= 0 && b[1] >= 0) { R.home = 0; R.ref = true; R.etat = 'Idle'; msg('Origine faite.'); journal('ok', 'rep'); garde(); } }
    if (!deplace(b, R.a, true)) R.home = 0; fixeSale(true); }
  { const c = R.capot ? 1 : 0; if (capotA !== c) { fixeCapotA(c > capotA ? Math.min(1, capotA + dt * 1.5) : Math.max(0, capotA - dt * 1.5)); fixeSale(true); } }
  if (R.on && R.broche) { fixeRotB(rotB + (Math.min(R.S, 400) / 60 * 2 * Math.PI * dt * .15)); fixeSale(true); }
  R.temp += ((R.on && R.broche ? 38 : 25) - R.temp) * Math.min(1, dt * .02);
  if (AP.jeu) { AP.i = Math.min(SEG.length, AP.i + Math.max(1, Math.round(SEG.length * dt / 8))); $('curseur').value = AP.i; fixeApSale(true); if (AP.i >= SEG.length) { AP.jeu = false; document.querySelector('[data-lec=jouer]').innerHTML = ico('start'); } }
  effets(dt); sonImage(dt);
  if (t - tB > 120) { tB = t; tout(); }
  if (sale) { fixeSale(false); dessine(); } if (apSale && !$('pFichier').hidden) { fixeApSale(false); apercu(); }
  requestAnimationFrame(boucle);
}
function effets(dt) {
  if (!G) return; const pv = piece ? piece.v : 0, coupe = fxV !== -1 && pv !== fxV && R.broche && R.tool; fxV = pv;
  if (coupe) { const t = tip(), r = R.tool.d / 2, n = Math.floor(fxN += Math.min(dt, .05) * 120); fxN -= n; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 200 + Math.random() * 500; G.cop.emet([t[0] + Math.cos(a) * r, t[1] + Math.sin(a) * r, t[2] + 1], [-Math.sin(a) * v, Math.cos(a) * v, 150 + Math.random() * 500], D.mode === 4 ? [.8, .72, .55] : [.75, .76, .78], .6 + Math.random() * .8); } }
  const z = C.lit.z; if (G.cop.pas(Math.min(dt, .05), (x, y, h) => x > C.lit.x - 60 && x < C.lit.x + C.plateau[0] + 60 && y > C.lit.y - 50 && y < C.lit.y + C.plateau[1] + 80 && h > z - 20 ? z : h < z - 200 ? null : -1e9)) fixeSale(true);
}
function sonImage(dt) { const p = R.pos, v = sonP && dt > 0 ? Math.hypot(p[0] - sonP[0], p[1] - sonP[1], p[2] - sonP[2]) / dt * 60 : 0; sonP = p.slice(); SON.maj({ on: R.on, rpm: R.on && R.broche ? R.S * R.ovS / 100 : 0, v, coupe: piece && fxV !== piece.v, arros: false, alarmes: R.etat === 'Alarm' ? 1 : 0, outil: R.tool ? R.tool.n : -1 }); }

export { boucle };
