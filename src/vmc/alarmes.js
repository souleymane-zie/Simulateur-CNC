// Centre d'usinage VMC — Alarmes et messages
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import { $, AX, C } from './base.js';
import { R, ed, enMarche } from './etat.js';
import { tout } from './ecran.js';

/* ---------- Alarmes et messages ---------- */
const msg = s => { R.msg = s; $('msgBox').textContent = s; };
const EMG = () => ({ no: 'EMG', msg: 'Arrêt d’urgence enfoncé : tournez le bouton pour le déverrouiller', ligne: -1 });
function alarme(no, texte, ligne = -1, x = {}) { if (R.alarmes.some(a => a.no === no && a.msg === texte)) return; const a = { no, msg: texte, ligne, h: new Date().toLocaleTimeString('fr-FR'), ...x }; R.alarmes.push(a); R.histo.unshift(a); R.histo.length = Math.min(R.histo.length, 30); if (enMarche()) { R.etat = 'arret'; } R.jog = 0; R.retour = -1; if (no === 'SIM') { R.broche = 0; } R.page = 'MSG'; R.sous.MSG = 'ALARME'; tout(); }
// Une fin de course (OT0506/OT0507) reste en alarme tant que l'axe n'a pas été dégagé avec OT REL
const bute = a => a.dur && Math.abs(R.pos[a.k] - (a.s > 0 ? C.max[a.k] : C.min[a.k])) < 0.005;
function reset() {
  if (!R.on) return; R.ev = null; R.jog = 0; R.retour = -1; R.ligne = -1; R.virt = null;
  if (R.etat === 'marche' || R.etat === 'pause' || R.etat === 'arret') { R.broche = 0; R.arros = false; } R.etat = 'repos';
  R.alarmes = R.urg ? [EMG()] : R.alarmes.filter(bute); R.otrel = false;
  if (R.mode === 'MEM' || R.mode === 'EDIT') ed.debut();
  msg(R.urg ? '' : R.alarmes.length ? 'Fin de course : appuyez sur OT REL puis dégagez l’axe en sens inverse, et RESET.' : 'RESET'); tout();
}
const pret = () => { if (!R.on) return 'Machine hors tension.'; if (R.urg) return 'Arrêt d’urgence enfoncé.'; if (R.alarmes.length) return 'Alarme en cours : supprimez la cause puis RESET (voir MESSAGE).'; return ''; };
// Déplacement manuel de l'axe k dans le sens s : refusé avec un message, ou permis (chaîne vide)
function refus(k, s) {
  if (!R.on || R.urg) return pret();
  if (R.alarmes.length) {
    const ot = R.alarmes.every(a => a.ot), o = R.alarmes.find(a => a.ot);
    if (!ot || !o) return pret();
    if (R.alarmes.every(a => a.k === k && a.s === -s && (!a.dur || R.otrel))) return '';
    return o.dur && !R.otrel ? `Fin de course ${AX[o.k]} : appuyez sur OT REL puis dégagez l’axe vers ${o.s > 0 ? '−' : '+'}.` : `Dépassement ${AX[o.k]} : dégagez l’axe vers ${o.s > 0 ? '−' : '+'}, puis RESET.`;
  }
  if (enMarche()) return 'Programme interrompu : RESET avant de déplacer les axes.';
  return '';
}

export { EMG, alarme, msg, pret, refus, reset };
