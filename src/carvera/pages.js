// Fraiseuse de bureau type Carvera — Pages et barre du bas
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import { $ } from './base.js';
import { ico } from './icones.js';
import { D, R } from './donnees.js';
import { fixeSale } from './vue3d.js';
import { alarme, journal, msg, refus } from './messages.js';
import { fichier } from './programmes.js';
import { allerA, deverrouiller, jog, origineMachine, reinit } from './commandes.js';
import { bandeau } from './bandeau.js';
import { ouvreMenu } from './menus.js';
import { fenetreFichiers, fenetreLancer, fenetreOrigine, fixeSelD } from './fenetres.js';
import { AP, SEG, fixeApSale, marqueLigne } from './fichier.js';
import { guide } from './guide.js';

/* ---------- Pages et barre du bas ---------- */
function page() { const f = R.page === 'File'; $('pFichier').hidden = !f; $('pCommande').hidden = f; $('bascule').textContent = f ? '<' : '>'; $('bascule').setAttribute('aria-label', f ? 'Aller à la page Commande' : 'Aller à la page Fichier'); fixeApSale(true); }
$('bascule').onclick = () => { R.page = R.page === 'File' ? 'Control' : 'File'; page(); };
$('haut').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) ouvreMenu(b.id, b); });
$('bFichier').onclick = () => { fixeSelD(D.cur); fenetreFichiers(); };
$('bLancer').onclick = () => { if (R.etat === 'Pause') return reprendre(); const e = refus(); if (e) return msg(e); if (fichier() === null) return msg('Sélectionnez d’abord un fichier : icône Fichier, colonne « Distant », « Sélectionner ».'); fenetreLancer('Run'); };
function reprendre() { if (R.capot) return msg('Fermez le capot pour reprendre.'); if (R.bouge && R.ev && R.ev[R.i] && R.ev[R.i].t === 'mv') { R.ev[R.i] = { ...R.ev[R.i], a: R.pos.slice(), aa: R.a - D.wcs[3] }; R.l = 0; } R.bouge = false; R.etat = R.chgN !== undefined ? 'Tool' : 'Run'; msg('Reprise.'); tout(); }
$('bPause').onclick = () => { if (R.etat === 'Run' && R.ev) { R.etat = 'Pause'; R.bouge = false; R.jog = null; msg('Pause : déplacements manuels possibles, Démarrer pour reprendre.'); tout(); } };
$('bAbandon').onclick = () => { if (!R.ev) return; journal('abort'); R.ev = null; R.broche = 0; R.chg = 0; R.chgN = undefined; R.etat = 'Idle'; R.avReel = 0; msg('Tâche terminée (abandon).'); tout(); };
$('bMaintien').onclick = () => { if (R.etat === 'Run' && R.ev) { R.etat = 'Hold'; msg('Maintien (Hold) : toucher de nouveau le sablier pour reprendre.'); } else if (R.etat === 'Hold') { R.etat = 'Run'; msg('Reprise.'); } tout(); };
$('bUrgence').onclick = () => { if (!R.on || !R.conn) return; journal('Arrêt d’urgence', 'err'); alarme('Arrêt d’urgence', -1); };
$('pCommande').addEventListener('click', e => { const b = e.target.closest('[data-j]'); if (b) { const [k, s] = b.dataset.j.split(',').map(Number); jog(k, s); } });
$('cUnlock').onclick = deverrouiller; $('cReset').onclick = reinit; $('cHome').onclick = origineMachine; $('cOrig').onclick = () => { const e = refus(); if (e) return msg(e); fenetreOrigine(); };
$('cMarge').onclick = () => { const e = refus(); if (e) return msg(e); if (fichier() === null) return msg('Sélectionnez d’abord un fichier.'); fenetreLancer('Margin'); };
$('cNiv').onclick = () => msg(D.mode === 4 ? 'Nivellement indisponible avec le 4e axe.' : 'Nivellement automatique : non simulé.');
$('cProbe').onchange = e => { msg(`${e.target.value} : palpage automatique non simulé. Utilisez le palpeur T0 et les déplacements pas à pas.`); e.target.selectedIndex = 0; };
$('cGoto').onchange = e => { const v = e.target.value; e.target.selectedIndex = 0; if (v !== 'Aller à...') allerA(v); };
function boutons() {
  const st = R.conn ? R.etat : 'N/A', idle = st === 'Idle';
  $('bLancer').innerHTML = ico(st === 'Pause' ? 'start' : 'config_start'); $('bMaintien').innerHTML = ico(st === 'Hold' ? 'feedhold2' : 'feedhold1');
  $('bLancer').disabled = !(idle || st === 'Pause'); $('bPause').disabled = st !== 'Run'; $('bAbandon').disabled = !R.ev; $('bMaintien').disabled = !(st === 'Run' || st === 'Hold'); $('bFichier').disabled = false; $('bUrgence').disabled = !R.conn;
  const ctl = idle || st === 'Pause'; document.querySelectorAll('#pCommande .rb, #pasXY, #pasZ, #pasA').forEach(b => b.disabled = !ctl);
  document.querySelectorAll('#pCommande .milieu button, #pCommande .milieu select').forEach(b => b.disabled = !idle); $('cUnlock').disabled = !R.conn; $('cReset').disabled = !R.conn;
  $('cNiv').disabled = !idle || D.mode === 4 || fichier() === null; $('cMarge').disabled = !idle || fichier() === null;
}
function progression() {
  const n = R.ev && !R.mdi ? R.ev.length : 0, p = n ? Math.min(100, R.i / n * 100) : 0, s = Math.round(R.temps);
  $('pbP').style.width = p + '%'; $('pbM').style.width = (R.marge && R.ev ? Math.min(100, R.i / R.ev.length * 100) : 0) + '%';
  $('progInfo').textContent = n ? `${R.i} / ${n}  ${p.toFixed(0)} %  ${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : '';
  if (n) { const i = Math.round(SEG.length * R.i / n); if (i !== AP.i && !AP.jeu) { AP.i = i; $('curseur').value = i; fixeApSale(true); } }
}
function tout() { bandeau(); boutons(); guide(); progression(); marqueLigne(); fixeSale(true); $('vOn').setAttribute('aria-pressed', R.on); }

export { page, tout };
