// Tour GSK 980TDc — Cycle automatique
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import TOUR from '../tour-core.js';
import VMC from '../vmc-core.js';
import { $, C, TUR } from './base.js';
import { D, garde } from './donnees.js';
import { R, RAP, loc, mdiTx, ofs, piece, tofs, tx } from './etat.js';
import { fixeSale } from './vue3d.js';
import { alarme, msg, pret } from './alarmes.js';
import { tout } from './ecran.js';

/* ---------- Cycle automatique ---------- */
const opts = x => ({ machine: 'tour', profil: 'gsk', home: [0, 0, 0], pos: R.pos.slice(), outils: TUR.map(t => ({ n: t.n, type: t.type, w: t.w })), outil: R.tool.n, tofs, tnr: n => [+(ofs('g', n)[2] || 0), +(ofs('g', n)[3] || 0)], offInit: true, micron: D.micron, saut: R.bdt, etat: { ...R.modal, tool: R.tool.n, sdir: R.broche, s: R.S, cool: R.arros }, ...x });
// Portes du carénage : ouvrir pendant le cycle provoque un arrêt d'avance ; CYCLE START refusé porte ouverte
function porte(o) {
  R.porte = o; $('vPorte').setAttribute('aria-pressed', o); fixeSale(true);
  if (o && R.etat === 'marche') { R.etat = 'pause'; msg('Porte ouverte : arrêt d’avance de sécurité. Fermez la porte puis CYCLE START pour reprendre.'); }
  else msg(o ? 'Porte ouverte.' : 'Porte fermée.');
  tout();
}
function depart() {
  if (R.porte && R.on) return msg('Porte ouverte : fermez la porte (bouton « Porte » sous la vue) avant CYCLE START.');
  if (R.etat === 'pause') { if (R.mode !== 'AUTO' && R.mode !== 'MDI') return msg('Remettez le mode AUTO (ou MDI) pour reprendre le cycle.'); R.etat = 'marche'; msg(''); return tout(); }
  const e = pret(); if (e) return msg(e); if (R.etat === 'marche') return;
  if (R.mode !== 'AUTO' && R.mode !== 'MDI') return msg('CYCLE START : mode AUTO (programme) ou MDI.');
  if (!R.ref[0] || !R.ref[2]) return alarme('ZRN', 'Retour à l’origine machine non effectué : mode MACHINE ZERO, puis +X et +Z');
  let r; R.mdi = R.mode === 'MDI';
  if (R.mdi) { const t = mdiTx.texte; if (!t.trim()) return msg('Écran PROGRAM en MDI : tapez par exemple M03 S600, puis CYCLE START.'); r = CNC.interpret(t, opts({ mdi: true })); }
  else { if (!D.progs[D.cur]) return msg('Aucun programme sélectionné.'); r = CNC.interpret(VMC.aLancer(D.progs, D.cur, tx.l), opts()); }
  Object.assign(R, { ev: r.ev, i: 0, l: 0, dw: 0, idx: 0, warn: r.warn, fin: r.alarm, finEtat: r.etat, etat: 'marche', virt: R.mlk ? R.pos.slice() : null, eteindre: false });
  if (!R.mdi) R.temps = 0;
  msg(R.mlk ? 'MACHINE LOCK : les axes restent immobiles, seules les positions affichées avancent.' : !R.mdi && r.warn.length ? r.warn.length + ' avertissement(s) : voir ALARM.' : ''); R.page = R.page === 'GRA' ? 'GRA' : R.mdi ? 'PRG' : R.page; tout();
}
function termine() {
  if (R.fin) { const a = R.fin; R.fin = null; return alarme(a.no, a.msg, a.line); }
  const q = R.finEtat; if (q) { R.modal = { mot: q.mot, f: q.f, fpm: q.fpm, css: q.css, smax: q.smax, d: q.d, n: q.n, prg: q.prg, inch: q.inch, shift: q.shift, wcs: q.wcs }; if (!R.mst) { R.broche = q.sdir; R.S = q.s; R.arros = q.cool; } }
  if (R.mdi) mdiTx.charge(''); else tx.debut();
  R.etat = 'repos'; R.ev = null; R.ligne = -1; R.virt = null; garde(); tout();
}
function indexe(n) { const o = TUR.find(t => t.n === n); if (!o) return 0; const k = ((n - R.tool.n) % 4 + 4) % 4; R.tool = o; return k; }
function avance(dt) {
  const t0 = performance.now(); let reste = dt;
  while (reste > 0 && R.etat === 'marche') {
    if (performance.now() - t0 > 14) break;
    const e = R.ev[R.i]; if (!e) return termine();
    R.ligne = e.line; if (e.st) { if (!R.mst) { R.broche = e.st.sdir; R.S = e.st.s; R.arros = e.st.cool; } R.F = e.st.f; R.modal.n = e.st.n; R.modal.d = e.st.d; R.modal.css = e.st.css; R.modal.smax = e.st.smax; R.modal.fpm = e.st.fpm; R.modal.shift = e.st.shift || R.modal.shift; }
    const passe = () => { R.i++; R.l = 0; R.dw = 0; R.idx = 0; const n = R.ev[R.i]; if (R.sbk && R.etat === 'marche' && (!n || n.line !== e.line)) { R.etat = 'pause'; tout(); } };
    if (e.t === 'mv') {
      const L = CNC.dist(e, 'tour'); if (L < 1e-9) { passe(); continue; }
      if (R.l === 0) { const o = TOUR.course(e.b, R.ref); if (o) return alarme(o.no, o.msg, e.line, { k: o.k, s: o.s, ot: true }); }
      const x = Math.abs(loc(R.pos)[0]), vb = e.k === 'G0' ? C.rapide * RAP[R.rov] : R.drn ? TOUR.JOG[R.ovr] : e.k === 'TH' ? CNC.feed(e, x, 'tour') : CNC.feed(e, x, 'tour') * TOUR.OVR[R.ovr] / 100;
      const v = Math.min(vb, e.k === 'G0' ? 1e9 : 20000) / 60; if (v <= 0) break;
      const pas = Math.min(L - R.l, v * reste, 1); R.l += pas; reste -= pas / v; R.temps += pas / v;
      const fin = L - R.l < 1e-7, p = fin ? e.b.slice() : e.a.map((q, k) => q + (e.b[k] - q) * R.l / L), a = R.pos.slice(), b = R.mlk ? a : p;
      if (!R.mlk) {
        const m = TOUR.montage(b, R.tool, D.brut); if (m) return alarme('SIM', m, e.line);
        const le = { ...e, a: loc(a), b: loc(b), ph: e.ph === undefined ? undefined : e.ph + C.ZR + R.tool.tz - D.brut.l }, d = CNC.dist(le, 'tour');
        if (d > 1e-9) { const st = R.mst ? { ...e.st, sdir: R.broche } : e.st, c = CNC.usiner(piece, 'tour', R.tool, { ...le, st }, 0, d, d); if (c) { R.pos = b; return alarme('SIM', c, e.line); } }
      }
      R.pos = b.slice(); if (R.virt) R.virt = p; if (fin) passe();
    } else if (e.t === 'dw') { const p = Math.min(reste, e.s - R.dw); R.dw += p; reste -= p; R.temps += p; if (e.s - R.dw < 1e-6) passe(); }
    else if (e.t === 'tool') {
      if (R.mst) { passe(); continue; }
      if (!R.idx) { R.idx = indexe(e.n) * 0.7 + 0.3; R.dw = 0; }
      const p = Math.min(reste, R.idx - R.dw); R.dw += p; reste -= p; R.temps += p; if (R.idx - R.dw < 1e-6) { R.idx = 0; passe(); }
    }
    else if (e.t === 'stop') { passe(); if (e.m === 0 || R.ops) { R.etat = 'pause'; msg(e.m ? 'Arrêt optionnel M01 (OPTIONAL STOP) : CYCLE START pour continuer.' : 'Arrêt programmé M00 : CYCLE START pour continuer.'); tout(); } }
    else if (e.t === 'end') { passe(); if (!R.mdi) D.pieces++; }
    else passe();
  }
  fixeSale(true);
}

export { avance, depart, indexe, opts, porte };
