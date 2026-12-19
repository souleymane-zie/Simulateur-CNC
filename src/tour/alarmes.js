// Tour GSK 980TDc — Alarmes et messages
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import alarmes from '../commun/alarmes.js';
import { $, C } from './base.js';
import { R, enMarche, tx } from './etat.js';
import { tout } from './ecran.js';

/* ---------- Alarmes et messages ---------- */
const { msg, EMG, alarme, pret } = alarmes({ R, enMarche: () => enMarche(), tout: () => tout(), affiche: s => { $('msgBox').textContent = s; }, urgence: 'ESP', page: 'ALM', sous: 'AL', voir: 'ALARM' });
const bute = a => a.dur && Math.abs(R.pos[a.k] - (a.s > 0 ? C.max[a.k] : C.min[a.k])) < 0.005;
function reset() {
  if (!R.on) return; R.ev = null; R.jog = 0; R.retour = -1; R.ligne = -1; R.virt = null;
  if (enMarche() || R.etat === 'arret') { R.broche = 0; R.arros = false; } R.etat = 'repos';
  R.alarmes = R.urg ? [EMG()] : R.alarmes.filter(bute);
  if (R.mode === 'AUTO' || R.mode === 'EDIT') tx.debut();
  msg(R.urg ? '' : R.alarmes.length ? 'Fin de course : dégagez l’axe en sens inverse (en MANUAL), puis RESET.' : 'RESET'); tout();
}
function refus(k, s) {
  if (!R.on || R.urg) return pret();
  if (R.alarmes.length) { const o = R.alarmes.find(a => a.ot); if (!o || !R.alarmes.every(a => a.ot)) return pret(); if (R.alarmes.every(a => a.k === k && a.s === -s)) return ''; return `Dépassement ${'XYZ'[o.k]} : dégagez l’axe vers ${o.s > 0 ? '−' : '+'}, puis RESET.`; }
  if (enMarche()) return 'Programme interrompu : RESET avant de déplacer les axes.';
  return '';
}

export { EMG, alarme, msg, pret, refus, reset };
