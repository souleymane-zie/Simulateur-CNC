// Fraiseuse de bureau type Carvera — Bandeau du haut
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import { $, K, f3 } from './base.js';
import { COUL, D, R, travail } from './donnees.js';

/* ---------- Bandeau du haut ---------- */
function bandeau() {
  const w = travail(), m = R.pos, co = !!R.conn, t = (id, b, s) => { const e = $(id); e.querySelector('b').textContent = b; e.querySelector('small').textContent = s; };
  t('tEtat', R.conn ? R.etat : 'N/A', R.conn || 'déconnecter'); $('tEtat').querySelector('.s').style.color = COUL[R.conn ? R.etat : 'N/A'] || '#9b9b9b';
  t('tX', f3(w[0]), f3(m[0])); t('tY', f3(w[1]), f3(m[1])); t('tZ', f3(w[2]), f3(m[2])); t('tA', f3(w[3]), f3(R.a));
  t('tAv', Math.round(R.ev && R.etat === 'Run' ? R.avReel : 0) + '', R.ovF !== 100 ? R.ovF + ' %' : Math.round(R.cible || 0) + '');
  const rpm = R.on && R.broche ? Math.round(R.S * R.ovS / 100) : 0; t('tBr', rpm + '', R.ovS !== 100 ? R.ovS + ' %' : R.temp.toFixed(1) + ' °C');
  const T = R.tool; t('tOu', !T ? 'Aucun' : T.type === 'palpeur' ? 'Sonde' : T.n + '', T && T.type !== 'palpeur' ? 'TLO: ' + f3(D.tlo[T.n] ?? K.reel(T).L) : 'WP: 4.10v');
  t('tLa', '0.0', '100 %');
  for (const id of ['tX', 'tY', 'tZ', 'tA', 'tAv', 'tBr', 'tOu', 'tLa']) $(id).disabled = !co;
  $('tAv').classList.toggle('actif', co && R.avReel > 0 && R.etat === 'Run'); $('tAv').classList.toggle('ech', R.ovF !== 100);
  $('tBr').classList.toggle('actif', co && rpm > 0); $('tBr').classList.toggle('ech', R.ovS !== 100); $('tOu').classList.toggle('actif', R.chg > 0);
  $('dro').textContent = `${R.conn ? R.etat : 'N/A'}  T${T ? T.n : '-1'}\nX${f3(w[0]).padStart(9)}\nY${f3(w[1]).padStart(9)}\nZ${f3(w[2]).padStart(9)}${D.mode === 4 ? `\nA${f3(w[3]).padStart(9)}` : ''}${R.capot ? '\nCAPOT OUVERT' : ''}${R.contact ? '\nCONTACT' : ''}`;
}

export { bandeau };
