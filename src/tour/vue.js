// Tour GSK 980TDc — Vue
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import SON from '../son.js';
import TOUR from '../tour-core.js';
import { $ } from './base.js';
import { D } from './donnees.js';
import { R, piece } from './etat.js';
import { cam, fixeSale, fixeVoirCarter, fixeVoirTraj, voirCarter, voirTraj } from './vue3d.js';
import { porte } from './cycle.js';
import { tout } from './ecran.js';
import { clic } from './clavier.js';

/* ---------- Vue ---------- */
let mesureV;  // matière au dernier relevé du pied à coulisse
function mesure() { mesureV = piece.v; const L = TOUR.mesure(piece), b = D.brut, bout = L.length ? L[0].z1 : 0; $('mesure').innerHTML = '<b>Pied à coulisse</b> (au 0,01)<br>' + (L.length ? L.map(m => `Ø${m.d.toFixed(2)} sur ${(m.z1 - m.z0).toFixed(1)} mm, à ${(bout - m.z1).toFixed(1)} mm du bout`).join('<br>') : 'Rien à mesurer.') + `<br><small>Longueur hors mors : ${(bout + b.l).toFixed(1)} mm</small>`; }
$('vSon').setAttribute('aria-pressed', String(SON.actif)); $('vSon').onclick = () => $('vSon').setAttribute('aria-pressed', String(SON.bascule()));
clic('vues', b => { if (b.id === 'vPorte') return porte(!R.porte); if (b.id === 'vCarter') { fixeVoirCarter(!voirCarter); b.setAttribute('aria-pressed', voirCarter); fixeSale(true); return; } if (b.dataset.c) { cam.m = b.dataset.c; cam.d = 1; if (b.dataset.c === 'dessus') { cam.p = 1.57; cam.y = 0; cam.m = 'piece'; } else { cam.p = b.dataset.c === 'outil' ? .85 : .38; cam.y = b.dataset.c === 'outil' ? -.35 : 0; } fixeSale(true); return tout(); } if (b.id === 'vTraj') { fixeVoirTraj(!voirTraj); fixeSale(true); tout(); } if (b.id === 'vMes') { const h = !$('mesure').hidden; $('mesure').hidden = h; b.setAttribute('aria-pressed', !h); if (!h) mesure(); } if (b.id === 'vVit') { const v = [1, 5, 20, 0]; R.vit = v[(v.indexOf(R.vit) + 1) % 4]; tout(); } });
document.querySelectorAll('#vues button').forEach(b => b.dataset.keep = '1');

export { mesure, mesureV };
