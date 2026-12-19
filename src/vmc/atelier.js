// Centre d'usinage VMC — Atelier
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import { $ } from './base.js';
import { D } from './donnees.js';
import { fixePiece } from './etat.js';
import { fixeSale, meshMatiere } from './vue3d.js';
import { contact } from './manuel.js';
import { pageOutils } from './atelier-outils.js';

/* ---------- Atelier ---------- */
function brutNeuf() { fixePiece(new CNC.Bloc(D.brut)); meshMatiere(); contact(); fixeSale(true); }
function pageBrut() {
  const b = D.brut;
  $('o-brut').innerHTML = `<h2>Brut</h2><div class="grille">${[['x', 'Longueur X', 20, 300], ['y', 'Largeur Y', 20, 200], ['z', 'Épaisseur Z', 5, 80]].map(([k, l, a, z]) => `<label>${l} (mm)<input id="b-${k}" data-a="${a}" data-z="${z}" inputmode="decimal" value="${b[k]}"></label>`).join('')}</div>
  <p class="rang" style="margin-top:10px"><button id="neuf" data-keep="1">Remettre un brut neuf</button><button id="auto" data-keep="1">Faire les réglages à ma place</button><button id="usine" data-keep="1">Réinitialiser tout</button></p>
  <p><small>Le brut est posé sur deux cales et tenu par deux brides, au centre de la table. Origine conseillée G54 : coin avant gauche du dessus. « Faire les réglages à ma place » remplit G54 et les correcteurs H et D de chaque outil.</small></p>
  <div id="outils"></div>`; pageOutils();
}

export { brutNeuf, pageBrut };
