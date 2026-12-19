// Centre d'usinage VMC — Vue
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import SON from '../son.js';
import { $ } from './base.js';
import { R } from './etat.js';
import { cam, fixeSale, fixeVoirCarter, fixeVoirTraj, voirCarter, voirTraj } from './vue3d.js';
import { porte } from './cycle.js';
import { tout } from './ecran.js';
import { clic } from './clavier.js';

/* ---------- Vue ---------- */
$('vSon').setAttribute('aria-pressed', SON.actif); $('vSon').onclick = () => $('vSon').setAttribute('aria-pressed', SON.bascule());
clic('vues', b => { if (b.id === 'vPorte') return porte(!R.porte); if (b.id === 'vCarter') { fixeVoirCarter(!voirCarter); b.setAttribute('aria-pressed', voirCarter); fixeSale(true); return; } if (b.dataset.c) { cam.m = b.dataset.c; cam.d = 1; if (b.dataset.c === 'dessus') { cam.p = 1.57; cam.y = 0; cam.m = 'piece'; } else { cam.p = .42; cam.y = -.55; } fixeSale(true); return tout(); } if (b.id === 'vTraj') { fixeVoirTraj(!voirTraj); fixeSale(true); tout(); } if (b.id === 'vVit') { const v = [1, 5, 20, 0]; R.vit = v[(v.indexOf(R.vit) + 1) % 4]; tout(); } });
['vTraj', 'vVit'].forEach(i => $(i).dataset.keep = 1); document.querySelectorAll('#vues button').forEach(b => b.dataset.keep = '1');
