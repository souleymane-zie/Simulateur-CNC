// Tour GSK 980TDc — Atelier
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import { $ } from './base.js';
import { D } from './donnees.js';
import { fixePiece, piece } from './etat.js';
import { G, fixeSale, scene } from './vue3d.js';
import { pageOutils } from './atelier-outils.js';

/* ---------- Atelier ---------- */
function brutNeuf() { fixePiece(new CNC.Barre(D.brut)); if (G) { scene(); } fixeSale(true); }
// Dernière case de matière en bout (la face réelle est au plus 0,1 mm au-delà) ; un téton de moins de Ø2 laissé par le bec ne compte pas
const faceZ = () => { for (let i = piece.n - 1; i >= 0; i--) if (piece.r[i] > piece.ri[i] + 1e-3 && piece.r[i] > 1) return piece.z0 + i * piece.res; return 0; };
function pageBrut() {
  const b = D.brut;
  $('o-brut').innerHTML = `<h2>Brut (barre ronde)</h2><div class="grille">${[['d', 'Diamètre', 10, 120], ['l', 'Longueur hors mors', 20, 200], ['sur', 'Surépaisseur en bout', 0, 5]].map(([k, l, a, z]) => `<label>${l} (mm)<input id="b-${k}" data-a="${a}" data-z="${z}" inputmode="decimal" value="${b[k]}"></label>`).join('')}</div>
  <p class="rang" style="margin-top:10px"><button id="neuf" data-keep="1">Remettre une barre neuve</button><button id="auto" data-keep="1">Faire les réglages à ma place</button><button id="usine" data-keep="1">Réinitialiser tout</button></p>
  <p><small>La barre est serrée dans un mandrin 3 mors Ø200. Z0 des programmes : face finie, la barre dépasse de la surépaisseur. « Faire les réglages à ma place » remplit les correcteurs 001 à 004 comme si chaque outil avait été réglé sur cette face finie et sur l’axe.</small></p>
  <div id="outils"></div>`; pageOutils();
}

export { brutNeuf, faceZ, pageBrut };
