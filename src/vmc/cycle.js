// Centre d'usinage VMC — Cycle automatique
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import VMC from '../vmc-core.js';
import { $, C, MAG } from './base.js';
import { D, garde } from './donnees.js';
import { Lout, R, RAP, decal, ed, loc, mdiEd, piece, reel, reg } from './etat.js';
import { fixeSale, meshOutil } from './vue3d.js';
import { alarme, msg, pret } from './alarmes.js';
import { contact } from './manuel.js';
import { tout } from './ecran.js';
import { eteint } from './pupitre.js';

/* ---------- Cycle automatique ---------- */
const opts = x => ({ machine: 'fraise', home: [0, 0, 0], pos: R.pos.slice(), outils: MAG.map(t => ({ n: t.n, d: t.d, type: t.type === 'palpeur' ? 'plate' : t.type })), outil: R.tool ? R.tool.n : 0, decal: decal(), hofs: h => reg('h', h) + reg('hw', h), dofs: d => reg('d', d) + reg('dw', d), offInit: true, micron: D.micron, saut: R.bdt, etat: { ...R.modal, tool: R.tool ? R.tool.n : 0, sdir: R.broche, s: R.S, cool: R.arros }, ...x });
// Portes du carénage : ouvrir pendant le cycle provoque un arrêt d'avance ; CYCLE START refusé porte ouverte
function porte(o) {
  R.porte = o; $('vPorte').setAttribute('aria-pressed', o); fixeSale(true);
  if (o && R.etat === 'marche') { R.etat = 'pause'; msg('Porte ouverte : arrêt d’avance de sécurité. Fermez la porte puis CYCLE START pour reprendre.'); }
  else msg(o ? 'Porte ouverte.' : 'Porte fermée.');
  tout();
}
function depart() {
  if (R.porte && R.on) return msg('Porte ouverte : fermez la porte (bouton « Porte » sous la vue) avant CYCLE START.');
  if (R.etat === 'pause') { if (R.mode !== 'MEM' && R.mode !== 'MDI') return msg('Remettez le sélecteur sur MEM (ou MDI) pour reprendre le cycle.'); R.etat = 'marche'; msg(''); return tout(); }
  const e = pret(); if (e) return msg(e); if (R.etat === 'marche') return;
  if (R.mode !== 'MEM' && R.mode !== 'MDI') return msg('CYCLE START : sélecteur sur MEM (programme) ou MDI.');
  if (!R.ref.every(Boolean)) return alarme('PS0224', 'Retour à l’origine non effectué : sélecteur sur ZRN, puis +Z, +X, +Y');
  let r; R.mdi = R.mode === 'MDI';
  if (R.mdi) { const t = mdiEd.texte.replace(/^O0000/, ''); if (!t.trim()) return msg('Tapez des blocs en MDI (ex. S1000 M03 EOB) puis INSERT, puis CYCLE START.'); r = CNC.interpret(t, opts({ mdi: true })); }
  else { if (!D.progs[D.cur]) return msg('Aucun programme sélectionné.'); r = CNC.interpret(VMC.aLancer(D.progs, D.cur, ed.l), opts()); }
  Object.assign(R, { ev: r.ev, i: 0, l: 0, dw: 0, warn: r.warn, fin: r.alarm, finEtat: r.etat, etat: 'marche', virt: R.mlk || R.zlk ? R.pos.slice() : null, zl: R.pos[2], eteindre: false });
  if (!R.mdi) R.temps = 0;
  msg(R.mlk ? 'MLK : les axes restent immobiles, seules les positions ABS et REL avancent.' : R.zlk ? 'ZLK : l’axe Z reste immobile.' : !R.mdi && r.warn.length ? r.warn.length + ' avertissement(s) : voir MESSAGE.' : ''); tout();
}
function termine() {
  if (R.fin) { const a = R.fin; R.fin = null; return alarme(a.no, a.msg, a.line); }
  const q = R.finEtat; if (q) { R.modal = { wcs: q.wcs, len: q.len, h: q.h, d: q.d, abs: q.abs, mot: q.mot, plane: q.plane, f: q.f, fpm: q.fpm, inch: q.inch, comp: 40, n: q.n, prg: q.prg, shift: q.shift }; if (!R.mst) { R.broche = q.sdir; R.S = q.s; } if (R.autc && !R.mst) R.arros = q.cool; }
  if (R.mdi) { mdiEd.charge('O0000'); } else ed.debut();
  R.etat = 'repos'; R.ev = null; R.ligne = -1; R.virt = null; garde();
  if (R.eteindre) { R.eteindre = false; eteint(); return msg(''); }
  tout();
}
function avance(dt) {
  const t0 = performance.now(); let reste = dt;
  while (reste > 0 && R.etat === 'marche') {
    if (performance.now() - t0 > 14) break;
    const e = R.ev[R.i]; if (!e) return termine();
    R.ligne = e.line; if (e.st) { if (!R.mst) { R.broche = e.st.sdir; R.S = e.st.s; if (R.autc) R.arros = e.st.cool; } R.F = e.st.f; R.modal.n = e.st.n; }
    const passe = () => { R.i++; R.l = 0; R.dw = 0; const n = R.ev[R.i]; if (R.sbk && R.etat === 'marche' && (!n || n.line !== e.line)) { R.etat = 'pause'; tout(); } };
    if (e.t === 'mv') {
      const L = CNC.dist(e, 'fraise'); if (L < 1e-9) { passe(); continue; }
      if (R.l === 0) { const o = VMC.course(e.b, R.ref); if (o) return alarme(o.no, o.msg, e.line, { k: o.k, s: o.s, ot: true, dur: false }); }
      const v = (e.k === 'G0' ? C.rapide * RAP[R.rov] : R.drn ? VMC.JOG[R.ovr] : CNC.feed(e, 0, 'fraise') * VMC.OVR[R.ovr] / 100) / 60;
      if (v <= 0) break;
      const pas = Math.min(L - R.l, v * reste, 1), t = reel(); R.l += pas; reste -= pas / v; R.temps += pas / v;
      const fin = L - R.l < 1e-7, p = fin ? e.b.slice() : e.a.map((q, k) => q + (e.b[k] - q) * R.l / L), a = R.pos.slice(), b = R.mlk ? a : R.zlk ? [p[0], p[1], R.zl] : p;
      if (!R.mlk) {
        const lp = loc(b), m = VMC.montage(D.brut, t, lp, Lout()); if (m) return alarme('SIM', m, e.line);
        if (t) { if (t.type === 'palpeur') { if (VMC.jeu(piece, t, lp) < 0) return alarme('SIM', 'Palpeur en contact pendant le cycle : ce simulateur ne gère pas les cycles de palpage', e.line); }
          else { const le = { ...e, a: loc(a), b: lp }, d = CNC.dist(le, 'fraise'); if (d > 1e-9) { const c = CNC.usiner(piece, 'fraise', t, le, 0, d, d); if (c) { R.pos = b; return alarme('SIM', c, e.line); } } } }
      }
      R.pos = b.slice(); if (R.virt) R.virt = p; if (fin) passe();
    } else if (e.t === 'dw') { const p = Math.min(reste, e.s - R.dw); R.dw += p; reste -= p; R.temps += p; if (e.s - R.dw < 1e-6) passe(); }
    else if (e.t === 'tool') { if (!R.mst) { R.tool = MAG.find(t => t.n === e.n) || null; R.mag = e.n; meshOutil(); R.temps += 2.5; reste -= 0.5; } passe(); }
    else if (e.t === 'stop') { passe(); if (e.m === 0 || R.ops) { R.etat = 'pause'; msg(e.m ? 'Arrêt optionnel M01 (OPT) : CYCLE START pour continuer.' : 'Arrêt programmé M00 : CYCLE START pour continuer.'); tout(); } }
    else if (e.t === 'end') { passe(); if (!R.mdi) { D.pieces++; if (R.poff) R.eteindre = true; } }
    else passe();
  }
  contact(); fixeSale(true);
}

export { avance, depart, opts, porte };
