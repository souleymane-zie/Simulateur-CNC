// Tour GSK 980TDc — Vue
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import { boutonsVue } from '../commun/vues.js';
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
boutonsVue({ R, cam, clic, porte: o => porte(o), tout: () => tout(), salir: () => fixeSale(true), voirCarter: () => voirCarter, fixeVoirCarter, voirTraj: () => voirTraj, fixeVoirTraj,
  angle: c => c === 'outil' ? [.85, -.35] : [.38, 0],
  autre: b => { if (b.id === 'vMes') { const h = !$('mesure').hidden; $('mesure').hidden = h; b.setAttribute('aria-pressed', !h); if (!h) mesure(); } } }); // pied à coulisse

export { mesure, mesureV };
