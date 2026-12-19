// Fraiseuse de bureau type Carvera — Programmes
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import { C, K, f3 } from './base.js';
import { D, MAG, R, garde, outilN } from './donnees.js';
import { fixeTraj, meshOutil, meshTraj, scene } from './vue3d.js';
import { alarme, journal, msg, refus } from './messages.js';
import { deplace } from './deplacement.js';
import { segments } from './fichier.js';
import { page, tout } from './pages.js';

/* ---------- Programmes ---------- */
function opts(x) {
  return { machine: 'fraise', home: [0, 0, 0], pos: R.pos.slice(), a: R.a - D.wcs[3], decal: { 54: D.wcs.slice(0, 3) }, offInit: true, axeA: D.mode === 4,
    tlo: (n, frais) => { const t = outilN(n); if (!t) return 0; return frais || D.tlo[n] === undefined ? K.reel(t).L : D.tlo[n]; },
    outils: MAG().map(t => ({ n: t.n, d: t.d, type: t.type === 'palpeur' ? 'plate' : t.type })), outil: R.tool ? R.tool.n : -1, etat: { tool: R.tool ? R.tool.n : -1, sdir: R.broche, s: R.S }, ...x };
}
const fichier = () => D.cur && D.sd[D.cur] !== undefined ? D.sd[D.cur] : null;
function prevoir() { const t = fichier(); if (t === null) { fixeTraj([]); } else { const r = CNC.interpret(t, opts({ pos: [0, 0, 0], a: 0, outil: -1, etat: {} })); fixeTraj(r.ev); } meshTraj(); segments(); }
function lancer(texte, mdi) {
  const e = refus(); if (e) return msg(e);
  if (!R.ref) return msg('Faites d’abord « Origine » (page Commande).');
  if (R.capot) return msg('Capot ouvert : fermez-le avant de lancer.');
  const r = CNC.interpret(texte, opts({ mdi }));
  R.ev = r.ev; R.alarmeProg = r.alarm; R.depuis = false; R.i = 0; R.l = 0; R.dw = 0; R.mdi = mdi; R.texte = texte.split(/\r?\n/); R.ligne = undefined; R.temps = 0; R.etat = 'Run';
  for (const w of r.warn) journal(`ligne ${w.line + 1} : ${w.msg}`, 'err');
  if (!mdi) { msg('Tâche lancée.'); R.page = 'File'; page(); }
  tout();
}
const passe = () => { R.i++; R.l = 0; R.dw = 0; };
function avance(dt) {
  let reste = dt, garde1 = 0;
  while ((R.etat === 'Run' || R.etat === 'Tool') && R.ev && reste > 0 && garde1++ < 5000) {
    if (R.i >= R.ev.length) { if (R.alarmeProg) { const a = R.alarmeProg; R.alarmeProg = null; return alarme(`${a.no} ${a.msg}`, a.line); } return finTache(); }
    const e = R.ev[R.i]; if (e.st) { R.broche = e.st.sdir ? 1 : 0; if (e.st.s) R.S = Math.max(0, Math.min(C.smax, e.st.s)); R.cible = e.st.f || R.cible; }
    R.ligne = e.line;
    if (e.t === 'mv') {
      // Après un changement d'outil (broche remontée en Z0) ou un déplacement pendant la pause, le mouvement repart de la position réelle
      if (R.depuis && R.l === 0) { R.depuis = false; R.ev[R.i] = { ...e, a: R.pos.slice() }; continue; }
      const L = CNC.dist(e, 'fraise'); if (L < 1e-9) { passe(); continue; }
      const v = (e.k === 'G0' ? C.rapide : CNC.feed(e, 0, 'fraise') * R.ovF / 100) / 60; if (v <= 0) break;
      const pas = Math.min(L - R.l, v * reste, 0.5); R.l += pas; reste -= pas / v; R.temps += pas / v; R.avReel = v * 60;
      const u = R.l / L, fin = L - R.l < 1e-7, p = fin ? e.b.slice() : e.a.map((q, k) => q + (e.b[k] - q) * u), A = e.aa === undefined ? R.a : e.aa + ((e.ab ?? e.aa) - e.aa) * (fin ? 1 : u) + D.wcs[3];
      if (!deplace(p, A, e.k === 'G0', e.line)) return;
      if (R.contact && R.tool && R.tool.type === 'palpeur') return alarme('Palpeur en contact pendant la tâche (pas de cycle de palpage simulé)', e.line);
      if (fin) passe();
    } else if (e.t === 'dw') { R.avReel = 0; R.dw += reste; R.temps += reste; if (R.dw >= e.s) { reste = R.dw - e.s; passe(); } else reste = 0; }
    else if (e.t === 'tool') {
      R.avReel = 0;
      if (!R.chg && R.pos[2] < 0) { const v = C.rapide / 60, d = Math.min(-R.pos[2], v * reste); reste -= d / v; if (!deplace([R.pos[0], R.pos[1], R.pos[2] + d], R.a, true, e.line)) return; continue; }
      if (!R.chg) R.chg = 6; R.etat = 'Tool'; R.chgN = e.n; R.chg -= reste; reste = 0;
      if (R.chg <= 0) { R.chg = 0; R.chgN = undefined; R.depuis = true; changeOutil(e.n); R.etat = 'Run'; passe(); } else if (R.chg < 3 && R.tool) { R.tool = null; meshOutil(); }
    }
    else if (e.t === 'stop') { passe(); R.etat = 'Pause'; msg('Arrêt programmé (M0/M1) : bouton Démarrer pour reprendre.'); tout(); return; }
    else if (e.t === 'end') { passe(); return finTache(true); }
    else passe();
  }
}
function finTache(m30) {
  R.broche = 0; R.etat = 'Idle'; R.avReel = 0; const mdi = R.mdi; R.ev = null;
  if (!mdi && m30) { D.mode === 4 ? D.pieces4++ : D.pieces++; }
  if (mdi) journal('ok', 'rep'); else msg(`Tâche terminée en ${Math.floor(R.temps / 60)} min ${Math.round(R.temps % 60)} s.`);
  garde(); tout();
}
// Changement d'outil : l'outil réel est mesuré par le capteur (longueur gardée jusqu'à la mesure suivante)
function changeOutil(n) { R.tool = n >= 0 ? outilN(n) : null; if (R.tool) D.tlo[n] = K.reel(R.tool).L; R.broche = 0; R.contact = false; journal(n >= 0 ? `T${n} en broche, TLO ${f3(K.reel(R.tool).L)}` : 'Broche vide (T-1)', 'rep'); garde(); scene(); tout(); }

export { avance, fichier, lancer, opts, prevoir };
