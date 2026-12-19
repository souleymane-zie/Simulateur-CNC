// Centre d'usinage VMC — Touches de l'écran
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import VMC from '../vmc-core.js';
import { EXEMPLES } from '../data.js';
import { $, AX, WCS, nb } from './base.js';
import { D, garde } from './donnees.js';
import { R, decal, ed, enMarche, machAff, mdiEd, modalVide, reg } from './etat.js';
import { fixeTraj, meshTraj } from './vue3d.js';
import { msg, reset } from './alarmes.js';
import { opts } from './cycle.js';
import { ecran, softs, tout } from './ecran.js';

/* ---------- Touches de l'écran ---------- */
const lit = () => $('buf').value.toUpperCase().trim(), vide = () => { $('buf').value = ''; };
const progOuvert = k => { D.cur = k; ed.charge(D.progs[k]); R.texte = false; prevoir(); garde(); };
function prevoir() { const t = D.progs[D.cur]; if (!t) { fixeTraj([]); meshTraj(); return; } const r = CNC.interpret(VMC.aLancer(D.progs, D.cur), opts({ pos: [0, 0, 0], outil: 0, etat: modalVide() })); fixeTraj(r.ev); meshTraj(); }
let tSauve = 0;
const sauveProg = () => { D.progs[D.cur] = ed.texte; garde(); clearTimeout(tSauve); tSauve = setTimeout(prevoir, 400); };
function touche(k) {
  if (!R.on) return;
  if (k === 'SHIFT') { R.shift = !R.shift; return tout(); }
  const v = lit(), E = R.mode === 'MDI' ? mdiEd : ed;
  switch (k) {
    case 'CAN': $('buf').value = $('buf').value.slice(0, -1); return;
    case 'RESET': return reset();
    case 'POS': case 'PROG': case 'OFS': case 'SYS': case 'MSG': case 'GRAPH': case 'HELP': R.page = k; R.texte = R.texte && k === 'PROG'; if (k === 'PROG' && R.sous.PROG !== 'DIR') R.sous.PROG = 'PROG'; return tout();
  }
  if (R.page === 'PROG' && R.sous.PROG !== 'DIR' && !R.texte) return toucheProg(k, v, E);
  if (R.page === 'PROG' && R.sous.PROG === 'DIR') { if (k === 'BAS' && /^O\d+$/.test(v)) return ouvre(v); }
  if (R.page === 'OFS') return toucheOfs(k, v);
  if (R.page === 'POS' && k === 'INPUT') return msg('En POS : tapez X puis ORIGIN, ou X12.5 puis PRESET (écran REL).');
  if (['INSERT', 'ALTER', 'DELETE'].includes(k)) msg('Pour éditer, affichez l’écran programme : touche PROG.');
}
function tape(k, k2) { if (!R.on) return; const c = R.shift ? k2 : k === 'EOB' ? ';' : k, b = $('buf'); R.shift = false; if (b.value.length < 48) b.value += c; tout(); }
function ouvre(v) { const n = String(+v.slice(1)).padStart(4, '0'); if (!D.progs[n]) return msg(`Programme O${n} introuvable.`); if (enMarche()) return msg('Impossible pendant un cycle.'); progOuvert(n); R.sous.PROG = 'PROG'; vide(); msg(`O${n} ouvert.`); tout(); }
function toucheProg(k, v, E) {
  const edit = R.mode === 'EDIT' || R.mode === 'MDI' && E === mdiEd, bouge = { BAS: () => E.bas(), HAUT: () => E.haut(), DROITE: () => E.droite(), GAUCHE: () => E.gauche(), PGBAS: () => E.bas(10), PGHAUT: () => E.haut(10) };
  if (enMarche() && k !== 'BAS' && k !== 'HAUT') return msg('Programme en cours : RESET pour modifier.');
  if (bouge[k]) {
    if ((k === 'BAS' || k === 'HAUT') && v) { if (/^O\d+$/.test(v) && E === ed) return ouvre(v); if (!E.cherche(v, k === 'BAS' ? 1 : -1)) msg(`${v} introuvable.`); else msg(''); vide(); return tout(); }
    if (enMarche()) return; bouge[k](); return ecran();
  }
  if (edit && E === ed && R.protect && ['INSERT', 'INPUT', 'ALTER', 'DELETE'].includes(k)) return msg('Programme protégé (clé PROGRAM PROTECT sur ON) : tournez la clé sur OFF pour modifier.');
  if (!edit) return msg(R.mode === 'MEM' ? 'Modification impossible en MEM : sélecteur sur EDIT.' : 'Sélecteur sur EDIT pour modifier un programme.');
  if (k === 'INSERT' || k === 'INPUT') {
    if (!v) return msg('Zone de saisie vide.');
    if (/^O\d+$/.test(v) && E === ed) { const n = String(+v.slice(1)).padStart(4, '0'); if (D.progs[n]) return msg(`O${n} existe déjà : tapez O${n} puis ↓ pour l’ouvrir.`); D.progs[n] = 'O' + n; progOuvert(n); ed.w = ed.W().length; vide(); msg(`Programme O${n} créé.`); return tout(); }
    E.insere(v); vide();
  } else if (k === 'ALTER') { if (!v) return msg('Tapez le nouveau mot puis ALTER.'); E.remplace(v); vide(); }
  else if (k === 'DELETE') {
    if (/^O\d+$/.test(v) && E === ed) { const n = String(+v.slice(1)).padStart(4, '0'); if (!D.progs[n]) return msg(`O${n} introuvable.`); delete D.progs[n]; vide(); msg(`O${n} supprimé.`); if (n === D.cur) { const r = Object.keys(D.progs).sort()[0]; if (r) progOuvert(r); else { D.cur = ''; ed.charge(''); } } garde(); return tout(); }
    if (v) return msg('Pour effacer un mot : zone de saisie vide, curseur sur le mot, DELETE.'); E.efface();
  } else return;
  if (E === ed) sauveProg(); ecran();
}
function toucheOfs(k, v) {
  const s = R.sous.OFS, T = ['h', 'hw', 'd', 'dw'];
  if (s === 'REGLAGE') { if (k === 'INPUT') { if (v !== '0' && v !== '1') return msg('Tapez 0 ou 1 puis INPUT.'); D.micron = v === '1'; vide(); garde(); prevoir(); return ecran(); } return; }
  const cur = s === 'CORRECT' ? R.ofsCur : R.wcsCur, max = s === 'CORRECT' ? [1, 99, 3] : [0, 6, 2];
  const mv = { BAS: [1, 0], HAUT: [-1, 0], DROITE: [0, 1], GAUCHE: [0, -1], PGBAS: [10, 0], PGHAUT: [-10, 0] }[k];
  if (mv) { cur[0] = Math.max(max[0], Math.min(max[1], cur[0] + (s === 'DECAL' && Math.abs(mv[0]) === 10 ? mv[0] / 5 : mv[0]))); cur[1] = Math.max(0, Math.min(max[2], cur[1] + mv[1])); return ecran(); }
  if (k !== 'INPUT' && k !== '+ENTREE' && k !== 'MESURE') return;
  if (enMarche()) return msg('Terminez le cycle ou RESET avant de modifier les correcteurs.');
  if (s === 'CORRECT') {
    const [n, c] = cur, t = T[c];
    if (k === 'MESURE') { if (c !== 0) return msg('MEASUR : placez le curseur dans la colonne GEOM(H).'); const z = v ? nb(v.replace(/^Z/, '')) : 0; if (!isFinite(z)) return msg('Tapez Z0 (ou la hauteur de la cale, ex. Z50.) puis MEASUR.'); if (!R.ref[2]) msg('Attention : origine Z non faite, la position machine est fausse.'); const w = decal()[54]; D.ofs.h[n] = +(machAff()[2] - w[2] - z).toFixed(3); vide(); garde(); prevoir(); return ecran(); }
    const x = nb(v); if (!isFinite(x)) return msg('Tapez une valeur numérique.'); if (Math.abs(x) > 999) return msg('Valeur hors limites.');
    D.ofs[t][n] = +((k === '+ENTREE' ? reg(t, n) : 0) + x).toFixed(3); vide(); garde(); prevoir(); return ecran();
  }
  const [r, c0] = cur, g = [0, ...WCS][r], m = /^([XYZ])(.*)$/.exec(v), c = m ? 'XYZ'.indexOf(m[1]) : c0, x = nb(m ? m[2] : v);
  if (k === 'MESURE') { const val = m && m[2] === '' ? 0 : x; if (!isFinite(val)) return msg('Tapez par exemple X-5. puis MEASUR (palpeur Ø10 contre la face gauche).'); if (!R.ref[c]) msg(`Attention : origine ${AX[c]} non faite, la position machine est fausse.`); D.wcs[g][c] = +(machAff()[c] - (g ? D.wcs[0][c] : 0) - val).toFixed(3); }
  else { if (!isFinite(x)) return msg('Tapez une valeur numérique.'); D.wcs[g][c] = +((k === '+ENTREE' ? D.wcs[g][c] : 0) + x).toFixed(3); }
  if (m) R.wcsCur[1] = c; vide(); garde(); prevoir(); ecran();
}
function soft(k) {
  if (!R.on || !k || k === '>') return; const p = R.page;
  if (k === '<') { R.texte = false; R.sous[p] = softs()[0][0]; return tout(); }
  if (p === 'POS') { if (k === 'ORIGINE' || k === 'PRESET') { const v = lit(), m = /^([XYZ]?)(.*)$/.exec(v), ax = m[1] ? ['XYZ'.indexOf(m[1])] : [0, 1, 2], x = k === 'PRESET' ? nb(m[2]) : 0; if (k === 'PRESET' && !isFinite(x)) return msg('Tapez par exemple X12.5 puis PRESET.'); const a = machAff(); ax.forEach(i => R.rel[i] = a[i] - x); vide(); R.sous.POS = 'REL'; return tout(); } R.sous.POS = k; return tout(); }
  if (p === 'PROG') { if (['TEXTE', 'NOUVEAU', 'EXEMPLES'].includes(k) && R.protect) return msg('Programme protégé (clé PROGRAM PROTECT sur ON) : tournez la clé sur OFF pour modifier.'); if (k === 'TEXTE') { if (R.texte) { R.texte = false; ed.charge(D.progs[D.cur]); } else if (D.progs[D.cur]) R.texte = true; R.sous.PROG = 'PROG'; return tout(); }
    if (k === 'NOUVEAU') { let n = 1; while (D.progs[String(n).padStart(4, '0')]) n++; const s = String(n).padStart(4, '0'); D.progs[s] = `O${s} (NOUVEAU)\nG21 G17 G40 G49 G80 G90\nG91 G28 Z0.\nG90 G54\nT1 M06\nS2000 M03\nG00 X0. Y0.\nG43 H1 Z10.\nM08\n\nG00 Z50. M09\nG91 G28 Z0.\nM05\nM30`; progOuvert(s); R.sous.PROG = 'PROG'; msg(`O${s} créé à partir d’un modèle.`); return tout(); }
    if (k === 'EXEMPLES') { for (const [, t] of EXEMPLES.fraise) D.progs[VMC.numero(t)] = t; garde(); R.sous.PROG = 'DIR'; msg('Exemples remis en mémoire.'); return tout(); }
    R.texte = false; R.sous.PROG = k; return tout(); }
  if (p === 'OFS' && (k === 'MESURE' || k === '+ENTREE')) return toucheOfs(k, lit());
  R.sous[p] = k; tout();
}

export { ouvre, prevoir, progOuvert, soft, tape, touche };
