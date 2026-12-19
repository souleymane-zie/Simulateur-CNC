// Fraiseuse de bureau type Carvera — Messages, journal et alarmes
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import SON from '../son.js';
import { $ } from './base.js';
import { R, enTache } from './donnees.js';
import { tout } from './pages.js';

/* ---------- Messages, journal et alarmes ---------- */
const msg = s => { R.msg = s; $('msgBox').textContent = s; };
const journal = (s, k = '') => { const j = $('journal'), d = document.createElement('div'); d.textContent = s; if (k) d.className = k; j.append(d); while (j.childNodes.length > 300) j.firstChild.remove(); j.scrollTop = j.scrollHeight; };
function alarme(texte, ligne) {
  R.alarme = texte; R.etat = 'Alarm'; R.ev = null; R.jog = null; R.home = 0; R.broche = 0; R.chg = 0;
  const t = 'ALARM: ' + texte + (ligne >= 0 ? ` (ligne ${ligne + 1})` : '');
  msg(t + '. Corrigez, puis « Déverrouiller ».'); journal(t, 'err'); SON.bip && SON.bip(); tout();
}
const refus = () => !R.on ? 'Machine hors tension : interrupteur sous la vue 3D.' : !R.conn ? 'Logiciel non connecté : touchez « N/A » (État et Connexion), puis « USB... ».' : R.etat === 'Alarm' ? 'Alarme : « Déverrouiller » d’abord.' : enTache() ? 'Tâche en cours : attendez la fin ou terminez-la (carré).' : R.home ? 'Prise d’origine en cours.' : R.chg ? 'Changement d’outil en cours.' : '';

export { alarme, journal, msg, refus };
