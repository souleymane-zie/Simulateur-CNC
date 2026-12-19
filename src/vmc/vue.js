// Centre d'usinage VMC — Vue
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import { boutonsVue } from '../commun/vues.js';
import { R } from './etat.js';
import { cam, fixeSale, fixeVoirCarter, fixeVoirTraj, voirCarter, voirTraj } from './vue3d.js';
import { porte } from './cycle.js';
import { tout } from './ecran.js';
import { clic } from './clavier.js';

/* ---------- Vue ---------- */
boutonsVue({ R, cam, clic, porte: o => porte(o), tout: () => tout(), salir: () => fixeSale(true), voirCarter: () => voirCarter, fixeVoirCarter, voirTraj: () => voirTraj, fixeVoirTraj,
  angle: () => [.42, -.55] });
