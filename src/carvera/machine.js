// Fraiseuse de bureau type Carvera — Machine (interrupteur, capot, vues)
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import SON from '../son.js';
import { $ } from './base.js';
import { D, R, garde } from './donnees.js';
import { cam, fixeSale, fixeVoirTraj, voirTraj } from './vue3d.js';
import { msg } from './messages.js';
import { tout } from './pages.js';

/* ---------- Machine (interrupteur, capot, vues) ---------- */
$('vOn').onclick = () => {
  if (R.on) { R.on = false; R.conn = ''; R.etat = 'N/A'; R.ref = false; R.broche = 0; R.jog = null; R.home = 0; R.ev = null; R.chg = 0; R.alarme = ''; msg('Machine hors tension.'); }
  else { R.on = true; msg('Machine sous tension. Connectez le logiciel : touchez « N/A » puis « USB... ».'); }
  garde(); tout();
};
$('vues').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.id === 'vOn' || b.id === 'vSon') return;
  if (b.id === 'vCapot') { R.capot = !R.capot; b.setAttribute('aria-pressed', R.capot); if (R.capot && R.etat === 'Run') { R.etat = 'Pause'; msg('Capot ouvert : pause.'); } tout(); return; }
  if (b.dataset.c) { cam.m = b.dataset.c; cam.d = 1; if (cam.m === 'piece' && D.mode === 4) { cam.y = .7; cam.p = .45; } if (cam.m === 'outil') cam.p = .2; fixeSale(true); return; }
  if (b.id === 'vTraj') { fixeVoirTraj(!voirTraj); b.setAttribute('aria-pressed', voirTraj); fixeSale(true); }
  if (b.id === 'vVit') { const v = [1, 5, 20, 0]; R.vit = v[(v.indexOf(R.vit) + 1) % 4]; b.textContent = R.vit ? '×' + R.vit : 'Max'; } });
$('vSon').setAttribute('aria-pressed', SON.actif); $('vSon').onclick = () => $('vSon').setAttribute('aria-pressed', SON.bascule());
