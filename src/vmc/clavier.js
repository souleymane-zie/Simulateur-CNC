// Centre d'usinage VMC — Clavier MDI (disposition de la photo du 0i-MF)
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import { $, esc } from './base.js';
import { R, ed, enMarche, mdiEd } from './etat.js';
import { ecran } from './ecran.js';
import { ouvre, soft, tape, touche } from './touches-ecran.js';

/* ---------- Clavier MDI (disposition de la photo du 0i-MF) ---------- */
// Pictogrammes simplifiés (viewBox 24 × 16, trait blanc), sans aucun logo
const ICF = { POS: 'M3 2h18v12H3z M12 4.5v7 M8.5 8h7', PROG: 'M3 2h18v12H3z M9 5l4 3-4 3', OFS: 'M3 2h18v12H3z M6 6h12 M6 10h12 M10 4v4 M15 8v4', SHIFT: 'M12 1.5 6 8h3.5v6.5h5V8H18z', CAN: 'M6 15 14 1 M10 15 18 1',
  INPUT: 'M3 8h10 M10 5l3 3-3 3 M15 2l6 6-6 6', SYS: 'M3 2h18v12H3z M10 5l3 3-3 3', MSG: 'M3 2h18v12H3z M10 6.2a2 2 0 1 1 3 1.7c-1 .6-1 1-1 2 M12 12v.3', GRAPH: 'M3 2h18v12H3z M5 12l4-4 3 3 6-6',
  ALTER: 'M12 1v14 M15 4.5c-1-1.6-6-1.6-6 .8s6 2 6 4.6-5.2 2.4-6 .8', INSERT: 'M2 8h8 M7 5l3 3-3 3 M13 3h8 M13 8h8 M13 13h8', DELETE: 'M5 15 15 1 M9 15 19 1 M3 7l12 7', HELP: 'M3 3h8v11H3z M13 3h8v11h-8z M5 6h4 M15 6h4' };
const icF = k => ICF[k] ? `<svg class="ic" viewBox="0 0 24 16" aria-hidden="true"><path d="${ICF[k]}"/></svg>` : '';
// Touches de caractères : [touche, lettre du coin obtenue avec SHIFT, flèche imprimée]
const CAR = [[['O', 'P'], ['N', 'Q'], ['G', 'R'], ['7', 'A', '↖'], ['8', 'B', '↑'], ['9', 'C', '↗']], [['X', 'U'], ['Y', 'V'], ['Z', 'W'], ['4', '[', '←'], ['5', ']'], ['6', ' ', '→']],
  [['M', 'I'], ['S', 'J'], ['T', 'K'], ['1', ',', '↙'], ['2', '#', '↓'], ['3', '=', '↘']], [['F', 'L'], ['H', 'D'], ['EOB', 'E'], ['-', '+'], ['0', '*'], ['.', '/']]];
const FN = [['POS', 'POS'], ['PROG', 'PROG'], ['OFS', 'OFS/SET'], ['SHIFT', 'SHIFT'], ['CAN', 'CAN'], ['INPUT', 'INPUT'], ['SYS', 'SYSTEM'], ['MSG', 'MESSAGE'], ['GRAPH', 'CSTM/GR'], ['ALTER', 'ALTER'], ['INSERT', 'INSERT'], ['DELETE', 'DELETE']];
// Bloc du bas : [code, texte, flèche, colonne, ligne de départ] (chaque touche occupe deux demi-rangées)
const NAV = [['PGHAUT', 'PAGE', '⬆', 1, 1], ['PGBAS', 'PAGE', '⬇', 1, 3], ['GAUCHE', '', '←', 2, 2], ['HAUT', '', '↑', 3, 1], ['BAS', '', '↓', 3, 3], ['DROITE', '', '→', 4, 2], ['HELP', 'HELP', '', 6, 1], ['RESET', 'RESET', '', 6, 3]];
$('clav').innerHTML = `<div class="kc car">${CAR.flat().map(([k, k2, f]) => `<button data-c="${esc(k)}" data-c2="${esc(k2)}" class="${k === 'EOB' ? 'eob' : ''}" aria-label="${k === 'EOB' ? 'Fin de bloc' : k === '-' ? 'moins' : k}, avec SHIFT ${k2 === ' ' ? 'espace' : k2}"><b>${k === '-' ? '−' : k === '.' ? '·' : k}</b><i>${k2 === ' ' ? 'SP' : esc(k2)}</i>${f ? `<u>${f}</u>` : ''}</button>`).join('')}</div>
<div class="kc fn">${FN.map(([k, t]) => `<button data-k="${k}" aria-label="${t}">${icF(k)}<span>${t}</span></button>`).join('')}</div>
<div id="nav">${NAV.map(([k, t, f, c, r]) => `<button data-k="${k}" class="${k === 'RESET' ? 'rs' : ''}" style="grid-column:${c};grid-row:${r}/span 2" aria-label="${(t + ' ' + f).trim()}">${k === 'PGHAUT' ? `<b>${f}</b><span>${t}</span>` : k === 'PGBAS' ? `<span>${t}</span><b>${f}</b>` : f ? `<b>${f}</b>` : k === 'HELP' ? icF(k) + `<span>${t}</span>` : `<span>${t}</span>`}</button>`).join('')}</div>`;
const clic = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) f(b); });
clic('clav', b => b.dataset.c !== undefined ? tape(b.dataset.c, b.dataset.c2) : touche(b.dataset.k)); clic('soft', b => soft(b.dataset.s));
$('sLab').addEventListener('click', e => { const t = e.target.closest('[data-s]'); if (t && R.on) soft(t.dataset.s); });
$('buf').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); touche(R.page === 'OFS' || R.page === 'POS' ? 'INPUT' : 'INSERT'); } });
$('page').addEventListener('click', e => { const s = e.target.closest('[data-l],[data-r],[data-o]'); if (!s || !R.on) return;
  if (s.dataset.o) return ouvre('O' + s.dataset.o);
  if (s.dataset.l !== undefined && !enMarche()) { const E = R.mode === 'MDI' ? mdiEd : ed; E.l = +s.dataset.l; E.w = +s.dataset.w; return ecran(); }
  if (s.dataset.r !== undefined) { if (R.sous.OFS === 'CORRECT') R.ofsCur = [+s.dataset.r, +s.dataset.c]; else if (R.sous.OFS === 'DECAL') R.wcsCur = [+s.dataset.r, +s.dataset.c]; else R.setCur = 0; ecran(); } });

export { clic };
