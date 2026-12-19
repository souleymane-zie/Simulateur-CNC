// Fraiseuse de bureau type Carvera — Commandes du logiciel
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import SON from '../son.js';
import { $, AX, C, K, f3 } from './base.js';
import { D, R, garde, tip } from './donnees.js';
import { journal, msg, refus } from './messages.js';
import { lancer, prevoir } from './programmes.js';
import { SEG } from './fichier.js';
import { tout } from './pages.js';

/* ---------- Commandes du logiciel ---------- */
function jog(k, s) {
  if (!R.on || !R.conn) return msg(refus());
  if (!(R.etat === 'Idle' || (R.etat === 'Pause' && !R.chg))) return msg(R.etat === 'Alarm' ? 'Alarme : « Déverrouiller » d’abord.' : 'Déplacement possible à l’arrêt (Idle) ou en pause seulement.');
  if (!R.ref) return msg('Faites d’abord « Origine ».');
  if (k === 3 && D.mode !== 4) return msg('Le module 4e axe n’est pas monté (atelier → Montage et outils).');
  const pas = k === 3 ? +$('pasA').value : k === 2 ? +$('pasZ').value : +$('pasXY').value;
  const b = R.pos.slice(); let A = R.a; if (k === 3) A += s * pas; else b[k] += s * pas;
  if (k < 3) { const o = K.course(b); if (o) { b[k] = s > 0 ? C.max[k] : C.min[k]; msg(o.msg + ' : déplacement arrêté à la limite.'); } }
  journal(`G91G0${'XYZA'[k]}${s < 0 ? '-' : ''}${pas}`); R.bouge = true;
  R.jog = { b, A, v: k === 3 ? 1800 : Math.min(3000, Math.max(300, pas * 300)) }; SON.cran && SON.cran();
}
function origineMachine() { const e = refus(); if (e) return msg(e); if (R.contact) return msg('Palpeur en contact : dégagez-le d’abord.'); journal('$H'); R.home = 1; R.etat = 'Home'; msg('Origine : Z monte d’abord, puis X et Y.'); tout(); }
// « X = 0 », « X =... » : G10 L20 P0 (la position actuelle prend la valeur) ; « Déf. Orig. » : G10 L2 P0 (origine en coordonnées machine)
function defPos(k, v) {
  const e = refus(); if (e) return msg(e); if (k === 3 && D.mode !== 4) return msg('Le module 4e axe n’est pas monté.');
  const t = tip(); D.wcs[k] = +((k === 3 ? R.a : t[k]) - v).toFixed(4); journal(`G10L20P0${AX[k]}${v}`); journal('ok', 'rep'); garde(); prevoir(); msg(`Origine ${AX[k]} : la position actuelle vaut ${AX[k]}${v}.`); tout();
}
function defOrigine(anc, dx, dy) {
  const e = refus(); if (e) return msg(e);
  let x = dx, y = dy; const [a1x, a1y] = C.ancre1;
  if (D.mode === 4) { x += C.origine4[0]; y += C.origine4[1]; } else if (anc === 1) { x += a1x; y += a1y; } else if (anc === 2) { x += a1x + C.ancre2[0]; y += a1y + C.ancre2[1]; } else { x += R.pos[0]; y += R.pos[1]; }
  D.wcs[0] = +x.toFixed(4); D.wcs[1] = +y.toFixed(4); journal(`G10L2P0X${f3(x)}Y${f3(y)}`); journal('ok', 'rep'); garde(); prevoir(); msg('Origine de travail X Y définie.'); tout();
}
// « Aller à... » : M496.1 à M496.5 (supposé : Z remonte d'abord à la hauteur de dégagement)
function allerA(cible) {
  const e = refus(); if (e) return msg(e); if (!R.ref) return msg('Faites d’abord « Origine ».');
  const [a1x, a1y] = C.ancre1, g = C.degagement; let xy = null, code = '';
  if (cible === 'Clearance') { xy = [g[0], g[1]]; code = 'M496.1'; }
  else if (cible === 'Origine de Travail') { xy = [D.wcs[0], D.wcs[1]]; code = 'M496.2'; }
  else if (cible === 'Ancre1') { xy = [a1x, a1y]; code = 'M496.3'; }
  else if (cible === 'Ancre2') { xy = [a1x + C.ancre2[0], a1y + C.ancre2[1]]; code = 'M496.4'; }
  else if (cible === 'Origine du Chemin') { const s = SEG.filter(q => q.k !== 'G0'); if (!s.length) return msg('Sélectionnez d’abord un fichier.'); const mx = Math.min(...s.flatMap(q => [q.a[0], q.b[0]])), my = Math.min(...s.flatMap(q => [q.a[1], q.b[1]])); xy = [mx + D.wcs[0], my + D.wcs[1]]; code = `M496.5 X${f3(mx)}Y${f3(my)}`; }
  journal(code); lancer(`G53 G0 Z${g[2]}\nG53 G0 X${f3(xy[0])} Y${f3(xy[1])}`, true);
}
// Marge : parcourt le contour X Y du fichier à la hauteur actuelle
function marge() {
  const e = refus(); if (e) return msg(e); const s = SEG.filter(q => q.k !== 'G0'); if (!s.length) return msg('Sélectionnez d’abord un fichier (icône Fichier en bas).');
  const xs = s.flatMap(q => [q.a[0], q.b[0]]), ys = s.flatMap(q => [q.a[1], q.b[1]]), X = [Math.min(...xs), Math.max(...xs)], Y = [Math.min(...ys), Math.max(...ys)], w = D.wcs, z = f3(R.pos[2]);
  const P = [[X[0], Y[0]], [X[1], Y[0]], [X[1], Y[1]], [X[0], Y[1]], [X[0], Y[0]]].map(([x, y]) => `G53 G0 X${f3(x + w[0])} Y${f3(y + w[1])} Z${z}`);
  journal('Marge'); R.marge = true; lancer(P.join('\n'), true);
}
// Console MDI : commandes du micrologiciel interceptées, le reste passe par l'interpréteur
function envoyer(v) {
  journal(v); const u = v.toUpperCase().replace(/\s+/g, '');
  if (u === '$H') { R.home ? 0 : origineMachine(); return; }
  if (u === '$X') return deverrouiller();
  if (u === 'RESET') return reinit();
  let m = u.match(/^G10L(20|2)P0((?:[XYZA]-?[\d.]+)+)$/);
  if (m) { const e = refus(); if (e) return msg(e); for (const [, a, n] of m[2].matchAll(/([XYZA])(-?[\d.]+)/g)) { const k = AX.indexOf(a); if (m[1] === '20') defPos(k, +n); else { D.wcs[k] = +n - (k === 2 ? 0 : 0); garde(); prevoir(); tout(); } } return; }
  m = u.match(/^M496\.([1-5])/); if (m) return allerA(['', 'Clearance', 'Origine de Travail', 'Ancre1', 'Ancre2', 'Origine du Chemin'][+m[1]]);
  m = u.match(/^M493\.2T(-?\d+)$/); if (m) return msg('M493.2 (définir le numéro d’outil sans changer) : non simulé.');
  if (u === 'M491') { const e = refus(); if (e) return msg(e); if (!R.tool) return msg('Aucun outil en broche.'); if (R.tool.type === 'palpeur') return msg('Le palpeur n’est pas mesuré.'); D.tlo[R.tool.n] = K.reel(R.tool).L; journal(`TLO ${f3(D.tlo[R.tool.n])}`, 'rep'); garde(); prevoir(); tout(); return; }
  lancer(v.replace(/;/g, '\n'), true);
}
function deverrouiller() { if (!R.on || !R.conn) return msg(refus()); journal('$X'); if (R.etat === 'Alarm') { R.alarme = ''; R.etat = 'Idle'; msg('Déverrouillé. Dégagez l’outil avant de reprendre.'); } tout(); }
function reinit() { if (!R.on || !R.conn) return msg(refus()); journal('reset'); R.ev = null; R.broche = 0; R.jog = null; R.home = 0; R.chg = 0; R.avReel = 0; if (R.etat !== 'Alarm') R.etat = 'Idle'; msg('Réinitialisé : tâche abandonnée, broche arrêtée.'); tout(); }

export { allerA, defOrigine, defPos, deverrouiller, envoyer, jog, marge, origineMachine, reinit };
