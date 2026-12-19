// Tour GSK 980TDc — Clavier
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import VMC from '../vmc-core.js';
import { $, esc, nb } from './base.js';
import { D, garde } from './donnees.js';
import { R, enMarche, machAff, mdiTx, modalVide, ofs, tx } from './etat.js';
import { fixeTraj, meshTraj } from './vue3d.js';
import { msg, reset } from './alarmes.js';
import { opts } from './cycle.js';
import { PAGES, REGL, ecran, tout } from './ecran.js';

/* ---------- Clavier ---------- */
const lit = () => $('buf').value.toUpperCase().trim(), vide = () => { $('buf').value = ''; };
const progOuvert = k => { D.cur = k; tx.charge(D.progs[k]); prevoir(); garde(); };
function prevoir() { const t = D.progs[D.cur]; if (!t) { fixeTraj([]); meshTraj(); return; } const r = CNC.interpret(VMC.aLancer(D.progs, D.cur), opts({ pos: [0, 0, 0], outil: 1, etat: modalVide() })); fixeTraj(r.ev); meshTraj(); }
let tSauve = 0;
const sauveProg = () => { D.progs[D.cur] = tx.texte; garde(); clearTimeout(tSauve); tSauve = setTimeout(prevoir, 400); };
// L'éditeur reçoit les touches quand l'écran PRG est affiché en EDIT ou en MDI
const editeur = () => R.page === 'PRG' && R.sous.PRG === 'PROG' && (R.mode === 'EDIT' && D.progs[D.cur] || R.mode === 'MDI') ? (R.mode === 'MDI' ? mdiTx : tx) : null;
function garde_ed(E) { if (enMarche()) { msg('Programme en cours : RESET pour modifier.'); return false; } if (E === tx && D.prot) { msg('Programmes protégés : SETTING → PROGRAM SWITCH sur ON (tapez 1 puis INPUT).'); return false; } return true; }
function apres(E) { if (E === tx) sauveProg(); ecran(); }
function tape(c) {
  if (!R.on) return; const E = editeur();
  if (E) { if (!garde_ed(E)) return; E.tape(c, !R.ins); return apres(E); }
  const b = $('buf'); if (b.value.length < 40) b.value += c;
}
function touche(k) {
  if (!R.on) return; const E = editeur(), v = lit();
  if (PAGES[k]) { if (R.page === k) { const sp = PAGES[k][1], s = R.sous[k]; R.sous[k] = typeof s === 'number' ? (s + 1) % sp.length : sp[(sp.indexOf(s) + 1) % sp.length]; } else R.page = k; return tout(); }
  switch (k) {
    case 'RESET': return reset();
    case 'OUTPUT': return msg('DATA OUTPUT : envoi de données (USB, liaison série), non simulé.');
    case 'CHANGE': return msg('CHANGE : touche de bascule d’affichage, non simulée ici.');
    case 'PLC': return msg('PLC : écran du programme automate, non simulé.');
    case 'INS': R.ins = !R.ins; msg(R.ins ? 'Édition : INSERT (insertion).' : 'Édition : ALTER (remplacement des caractères).'); return tout();
    case 'CAN': if (E && !v) { if (!garde_ed(E)) return; E.retour(); return apres(E); } $('buf').value = $('buf').value.slice(0, -1); return;
  }
  const mv = { HAUT: -1, BAS: 1, PGHAUT: -8, PGBAS: 8 }[k];
  if (E) {
    if (k === 'EOB') { if (!garde_ed(E)) return; E.eob(); return apres(E); }
    if (k === 'DELETE') { if (!garde_ed(E)) return; E.suppr(); return apres(E); }
    if (k === 'GAUCHE' || k === 'DROITE') { k === 'GAUCHE' ? E.gauche() : E.droite(); return ecran(); }
    if (mv) { if (enMarche()) return; mv > 0 ? E.bas(mv) : E.haut(-mv); return ecran(); }
    if (k === 'INPUT') return msg(R.mode === 'MDI' ? 'MDI : CYCLE START pour exécuter.' : 'En EDIT, les caractères vont directement dans le programme. Changer de programme : PROGRAM puis F2 (DIR).');
  }
  if (R.page === 'PRG' && R.sous.PRG === 'PROG' && R.mode === 'AUTO' && mv && !enMarche()) { mv > 0 ? tx.bas(mv) : tx.haut(-mv); msg('Le cycle partira de la ligne surlignée (RESET : retour au début).'); return ecran(); }
  if (R.page === 'PRG' && R.sous.PRG === 'DIR') return toucheDir(k, v, mv);
  if (R.page === 'OFT') return toucheOft(k, v, mv);
  if (R.page === 'SET') { if (mv) { R.setCur = Math.max(0, Math.min(REGL.length - 1, R.setCur + Math.sign(mv))); return ecran(); } if (k === 'INPUT') { if (v !== '0' && v !== '1') return msg('Tapez 0 ou 1 puis INPUT.'); if (R.setCur === 0) D.prot = v === '0'; else { D.micron = v === '1'; prevoir(); } vide(); garde(); return ecran(); } return; }
  if (R.page === 'POS' && k === 'INPUT') { const m = /^([UW])(.*)$/.exec(v); if (!m) return msg('Écran RELATIVE : tapez U ou W (ou U12.5) puis INPUT.'); const i = m[1] === 'U' ? 0 : 2, x = m[2] ? nb(m[2]) : 0; if (!isFinite(x)) return msg('Valeur incorrecte.'); R.rel[i] = machAff()[i] - x; vide(); R.sous.POS = 1; return tout(); }
  if (['EOB', 'DELETE', 'INPUT'].includes(k)) msg(R.page === 'PRG' && R.mode !== 'EDIT' && R.mode !== 'MDI' ? 'Pour modifier un programme : mode EDIT.' : 'Touche sans effet sur cet écran.');
}
function toucheDir(k, v, mv) {
  const ks = Object.keys(D.progs).sort();
  if (mv) { R.dirCur = Math.max(0, Math.min(ks.length - 1, R.dirCur + Math.sign(mv))); return ecran(); }
  if (enMarche()) return msg('Impossible pendant un cycle.');
  const n = /^O?\d+$/.test(v) ? String(+v.replace('O', '')).padStart(4, '0') : null;
  if (k === 'INPUT') {
    if (!n) { const s = ks[R.dirCur]; if (!s) return; progOuvert(s); R.sous.PRG = 'PROG'; msg(`O${s} ouvert.`); return tout(); }
    if (!D.progs[n]) { if (D.prot) return msg('Programmes protégés : SETTING → PROGRAM SWITCH.'); if (R.mode !== 'EDIT') return msg('Créer un programme : mode EDIT.'); D.progs[n] = `O${n}\n`; progOuvert(n); tx.l = 1; R.sous.PRG = 'PROG'; vide(); msg(`O${n} créé : tapez les blocs, EOB en fin de bloc.`); return tout(); }
    progOuvert(n); R.sous.PRG = 'PROG'; vide(); msg(`O${n} ouvert.`); return tout();
  }
  if (k === 'DELETE') {
    if (!n) return msg('Tapez O0003 puis DELETE pour effacer un programme.'); if (!D.progs[n]) return msg(`O${n} introuvable.`); if (R.mode !== 'EDIT' || D.prot) return msg('Effacer un programme : mode EDIT, PROGRAM SWITCH sur ON.');
    if (R.efface !== n) { R.efface = n; return msg(`DELETE encore une fois pour effacer O${n}.`); } R.efface = null;
    delete D.progs[n]; vide(); msg(`O${n} effacé.`); if (n === D.cur) { const r = Object.keys(D.progs).sort()[0]; if (r) progOuvert(r); else { D.cur = ''; tx.charge(''); } } garde(); return tout();
  }
}
function toucheOft(k, v, mv) {
  const w = R.sous.OFT === 'WEAR' ? 'w' : 'g';
  if (mv) { R.ofsCur = Math.max(1, Math.min(32, R.ofsCur + mv)); return ecran(); }
  if (k !== 'INPUT') return;
  if (enMarche()) return msg('Terminez le cycle ou RESET avant de modifier les correcteurs.');
  const m = /^([XZUWRT])(.*)$/.exec(v); if (!m) return msg('Tapez X, Z, U, W (ou R, T) suivi d’une valeur, puis INPUT.');
  const x = m[2] === '' ? 0 : nb(m[2]); if (!isFinite(x)) return msg('Valeur incorrecte.');
  const n = R.ofsCur, o = ofs(w, n).slice(); while (o.length < 4) o.push(0); const a = m[1];
  if (a === 'U' || a === 'W') o[a === 'U' ? 0 : 1] = +(o[a === 'U' ? 0 : 1] + x).toFixed(3);
  else if (a === 'R' || a === 'T') { if (w === 'w') return msg('R et T se règlent dans GEOM.'); o[a === 'R' ? 2 : 3] = a === 'T' ? Math.round(x) : x; }
  else if (w === 'w') o[a === 'X' ? 0 : 1] = x;
  else {
    const i = a === 'X' ? 0 : 2; if (!R.ref[i]) msg(`Attention : origine ${a} non faite, la position machine est fausse.`); else msg('');
    if (R.tool.n !== n) msg(`Attention : correcteur ${String(n).padStart(3, '0')} mesuré avec l’outil T${String(R.tool.n).padStart(2, '0')} en place.`);
    o[a === 'X' ? 0 : 1] = +(machAff()[i] - x).toFixed(3);
  }
  D.ofs[w][n] = o; vide(); garde(); prevoir(); tout();
}
// Clavier 9 colonnes relevé sur la photo docs/photos/gsk-980tdc-pupitre.jpg (sans logo).
// [code ou caractère, inscription principale, inscription du coin, caractères successifs à chaque nouvel appui]
const ICG = { PGHAUT: 'M5 2h10l4 4v9H5z M8 6h7 M8 9h8 M8 12h8', PGBAS: 'M4 3h16v11H4z M7 6h10 M7 9h10 M7 12h10', HAUT: 'M12 2 5 9h4v5h6V9h4z', BAS: 'M12 15 5 8h4V3h6v5h4z', DROITE: 'M21 8l-7-7v4H4v6h10v4z', GAUCHE: 'M3 8l7-7v4h10v6H10v4z' };
const icG = k => `<svg class="ic" viewBox="0 0 24 16" aria-hidden="true"><path d="${ICG[k]}"/></svg>`;
const CLAV = [
  [['RESET', 'RESET', '', null, 'rs'], ['O', 'O'], ['N', 'N'], ['G', 'G'], ['P', 'P', 'Q', 'PQ'], ['7', '7'], ['8', '8'], ['9', '9'], ['INPUT', 'DATA<br>INPUT', '', null, 'tx']],
  [['PGHAUT', '', '', null, 'icn'], ['X', 'X'], ['Z', 'Z'], ['U', 'U'], ['W', 'W'], ['4', '4'], ['5', '5'], ['6', '6'], ['OUTPUT', 'DATA<br>OUTPUT', '', null, 'tx']],
  [['PGBAS', '', '', null, 'icn'], ['H', 'H', 'Y', 'HY'], ['F', 'F', 'E', 'FE'], ['R', 'R', 'V', 'RV'], ['L', 'L', 'D', 'LD'], ['1', '1'], ['2', '2'], ['3', '3'], ['CHANGE', 'CHANGE', '', null, 'tx']],
  [['HAUT', '', '', null, 'icn'], ['DROITE', '', '', null, 'icn'], ['I', 'I', 'A', 'IA'], ['J', 'J', 'B', 'JB'], ['K', 'K', 'C', 'KC'], ['-', '−', '+ ⎵', '-+ '], ['0', '0'], ['.', '.', '&lt;&gt;', '.<>'], ['/', '/', '* #', '/*#']],
  [['BAS', '', '', null, 'icn'], ['GAUCHE', '', '', null, 'icn'], ['M', 'M', '[', 'M['], ['S', 'S', ']', 'S]'], ['T', 'T', '=', 'T='], ['EOB', 'EOB', '', null, 'tx'], ['INS', 'INSERT<br>ALTER', '', null, 'tx'], ['DELETE', 'DELETE', '', null, 'tx'], ['CAN', 'CANCEL', '', null, 'tx']]];
const PAGEK = [['POS', 'POSITION'], ['PRG', 'PROGRAM'], ['OFT', 'OFFSET'], ['ALM', 'ALARM'], ['SET', 'SETTING'], ['PAR', 'PARAMETER'], ['DGN', 'DIAGNOSIS'], ['GRA', 'GRAPH'], ['PLC', 'PLC']];
const NOMK = { RESET: 'RESET', INPUT: 'DATA INPUT', OUTPUT: 'DATA OUTPUT', CHANGE: 'CHANGE', PGHAUT: 'Page précédente', PGBAS: 'Page suivante', HAUT: 'Curseur haut', BAS: 'Curseur bas', DROITE: 'Curseur droite', GAUCHE: 'Curseur gauche', EOB: 'EOB fin de bloc', INS: 'INSERT / ALTER', DELETE: 'DELETE', CAN: 'CANCEL' };
$('clav').innerHTML = `<div class="kg9">${CLAV.flat().map(([k, t, c, suite, cl]) => suite !== undefined && suite !== null || !NOMK[k]
  ? `<button data-c="${esc(k)}" data-suite="${esc(suite || k)}" aria-label="${esc(k === '-' ? 'moins' : k)}${suite ? ', appuyer encore : ' + esc(suite.slice(1).replace(' ', 'espace').split('').join(' puis ')) : ''}"><b>${t}</b>${c ? `<i>${c}</i>` : ''}</button>`
  : `<button data-k="${k}" class="${cl || ''}" aria-label="${NOMK[k]}">${cl === 'icn' ? icG(k) : t}</button>`).join('')}</div>
<div class="kg9 pages">${PAGEK.map(([k, t]) => `<button data-k="${k}" class="tx">${t}</button>`).join('')}</div>`;
// Touches à deux ou trois caractères : un nouvel appui rapide sur la même touche remplace le caractère par le suivant
let dernier = { b: null, t: 0, i: 0 };
function tapeK(b) {
  const suite = b.dataset.suite, now = performance.now();
  if (suite.length > 1 && dernier.b === b && now - dernier.t < 1200) { dernier.i = (dernier.i + 1) % suite.length; dernier.t = now; return remplace(suite[dernier.i]); }
  dernier = { b, t: now, i: 0 }; tape(suite[0]);
}
function remplace(c) {
  if (!R.on) return; const E = editeur();
  if (E) { if (!garde_ed(E)) return; E.retour(); E.tape(c, false); return apres(E); }
  const b = $('buf'); b.value = b.value.slice(0, -1) + c;
}
const clic = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) f(b); });
clic('clav', b => b.dataset.c !== undefined ? tapeK(b) : touche(b.dataset.k));
$('sLab').addEventListener('click', e => { const t = e.target.closest('[data-sk]'); if (t) softG(+t.dataset.sk); });
// Touches logicielles ◀ F1…F5 ▶ : choix de la sous-page de l'écran affiché
function softG(i) { if (!R.on) return; const sp = PAGES[R.page][1], sv = R.sous[R.page], si = typeof sv === 'number' ? sv : sp.indexOf(sv), j = i === 0 ? si - 1 : i === 6 ? si + 1 : i - 1; if (j < 0 || j >= sp.length) return; R.sous[R.page] = typeof sv === 'number' ? j : sp[j]; tout(); }
$('buf').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); touche('INPUT'); } });
$('ecran').addEventListener('keydown', e => {
  if (e.target !== $('ecran') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, K = { Enter: editeur() ? 'EOB' : 'INPUT', Backspace: 'CAN', Delete: 'DELETE', ArrowUp: 'HAUT', ArrowDown: 'BAS', ArrowLeft: 'GAUCHE', ArrowRight: 'DROITE', PageUp: 'PGHAUT', PageDown: 'PGBAS', Insert: 'INS' }[k];
  if (K) { e.preventDefault(); return touche(K); } if (k.length === 1 && /[A-Za-z0-9.\-#\[\]=+*/ ;]/.test(k)) { e.preventDefault(); if (k === ';') return touche('EOB'); tape(k.toUpperCase()); } });
$('page').addEventListener('click', e => { const s = e.target.closest('[data-l],[data-r],[data-o]'); if (!s || !R.on) return; $('ecran').focus({ preventScroll: true });
  if (s.dataset.o) { R.dirCur = Object.keys(D.progs).sort().indexOf(s.dataset.o); return touche('INPUT'); }
  if (s.dataset.l !== undefined && !enMarche()) { const E = R.mode === 'MDI' ? mdiTx : tx; E.l = +s.dataset.l; E.c = E.L[E.l].length; return ecran(); }
  if (s.dataset.r !== undefined) { if (R.page === 'OFT') R.ofsCur = +s.dataset.r; if (R.page === 'SET') R.setCur = +s.dataset.r; ecran(); } });

export { clic, prevoir, progOuvert, softG, tape, touche };
