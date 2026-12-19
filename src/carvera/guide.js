// Fraiseuse de bureau type Carvera — Guide et aide
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import { $, K } from './base.js';
import { COUL, D, R, brut } from './donnees.js';

/* ---------- Guide et aide ---------- */
const ideal = k => Math.abs(D.wcs[k] - K.reglageIdeal(D.mode, brut())[k]) < .05;
/** @type {[string, string, () => any][]} */
const GUIDE = [
  ['Mettre sous tension et connecter', 'Bouton <b>Interrupteur</b> sous la vue 3D, puis dans le logiciel : touchez la première case du bandeau (<b>N/A</b>, « État et Connexion ») et choisissez <b> USB...</b>. L’état passe à <b>Idle</b> (bleu).', () => !!R.conn],
  ['Origine machine', 'Flèche <b>&lt;</b> à droite : page Commande, bouton <b>Origine</b> (commande <code>$H</code>). Z monte, puis X et Y vont au point de référence en haut à l’arrière droit.', () => R.ref],
  ['Monter un outil', 'Case <b>Outil</b> du bandeau → « Changer... » → <b>Tool: 5</b> (<code>M6T5</code>). Le changeur prend la fraise Ø6 et mesure sa longueur (TLO).', () => R.tool && R.tool.n === 5 || D.pieces > 0],
  ['Origine de travail 3 axes', 'Page Commande → <b>Déf. Orig.</b> → Ancre1, décalages 10 et 10 → Ok : X0 Y0 au coin avant gauche du brut. Pour Z : palpeur (Changer... → Probe) posé sur le dessus, puis case <b>Z</b> → « Z = 0 ». Raccourci : atelier → « Faire les réglages à ma place ».', () => D.mode === 3 && ideal(0) && ideal(1) && ideal(2) || D.pieces > 0],
  ['Usiner la plaque', 'Icône <b>Fichier</b> en bas à gauche → colonne « Distant » → <code>plaque-3-axes.nc</code> → <b>Sélectionner</b>. Capot fermé, bouton <b>Démarrer</b> (engrenage) → <b>Exécuter</b>. Suivez la ligne en cours et l’aperçu (rouge : rapide, vert : usinage).', () => D.pieces > 0],
  ['Monter le 4e axe', 'Atelier → Montage et outils → <b>4 axes : module rotatif monté</b>. Barre Ø40 × 100 dans le mandrin, axe parallèle à X.', () => D.mode === 4],
  ['Origine de travail 4 axes', '<b>Déf. Orig.</b> → Origine 4 Axes, décalage X = 151 (51 jusqu’à la face du mandrin + 100 de barre), Y = 0 → Ok. Z : palpeur sur le dessus de la barre, case <b>Z</b> → « Z =... » 20 (le rayon). Case <b>A</b> → « A = 0 ».', () => D.mode === 4 && ideal(0) && ideal(1) && ideal(2) || D.pieces4 > 0],
  ['Usiner en 4 axes', 'Fichier <code>six-pans-4-axes.nc</code> : six plats tous les 60°, une gorge sur un tour complet (A seul), puis une rainure hélicoïdale où X et A bougent ensemble.', () => D.pieces4 > 0]
];
function guide() { const el = $('guide'); const h = GUIDE.map(([t, d, f]) => `<li class="${f() ? 'ok' : ''}"><b>${t}</b><p>${d}</p></li>`).join(''); if (el.dataset.h !== h) { el.innerHTML = '<ol>' + h + '</ol>'; el.dataset.h = h; } }
function pageAide() {
  const d = (a, b) => `<dt><b>${a}</b></dt><dd style="margin:0">${b}</dd>`;
  $('o-aide').innerHTML = `<h2>Le logiciel de pilotage</h2><dl style="display:grid;grid-template-columns:minmax(90px,auto) 1fr;gap:6px 12px">${[
    ['Bandeau', 'État et connexion, X Y Z A (grand : coordonnée de travail ; petit : coordonnée machine), avance (mm/min et échelle), broche (tr/min, échelle ou température), outil (numéro et TLO), laser. Chaque case ouvre son menu. L’icône liste, à droite, ouvre les autres fonctions.'],
    ['Page Fichier', 'À gauche, les lignes du fichier sélectionné (la ligne en cours est surlignée) ; <b>MDI</b> ouvre la console (<b>FILE</b> revient). À droite, l’aperçu du trajet : orbite, déplacement, zoom, filtres par outil, lecture.'],
    ['Page Commande', 'Pavé rond X Y (Y− en haut, comme dans le logiciel) avec le pas, boutons du milieu, pavé Z et A avec leurs pas. Flèche à droite : changement de page.'],
    ['Barre du bas', 'Fichier, Démarrer (engrenage ; flèche pendant une pause), Pause, Terminer (carré), Maintien (sablier), progression (marge, sonde Z, nivellement, tâche) et arrêt d’urgence (rouge).'],
    ['Commandes envoyées', '<code>$H</code> Origine, <code>$X</code> Déverrouiller, <code>M6T1</code> Changer, <code>M6T-1</code> Libérer, <code>M491</code> Calibrer, <code>G10L20P0X0</code> « X = 0 », <code>G10L2P0</code> Déf. Orig., <code>M496.1</code> à <code>M496.5</code> Aller à, <code>M220</code> et <code>M223</code> échelles d’avance et de broche. Elles s’affichent dans la console MDI.'],
    ['Codes G', 'G0 G1 G2 G3 G4 G17 à G19 G20 G21 G28 G53 G54 G90 G91, G81 à G83, M3 M5 M6 M30 M491, S F T, A en degrés.'],
    ['4e axe', 'A tourne autour d’un axe parallèle à X. <code>G0 A90</code> indexe ; <code>G1 X-40 A360 F1200</code> bouge X et A ensemble (hélice). Avance : les degrés comptent comme des millimètres (supposé).']].map(([a, b]) => d(a, b)).join('')}</dl>
    <h3>États affichés (en anglais, comme dans le logiciel)</h3><table class="etats">${[['N/A', 'non connecté'], ['Idle', 'à l’arrêt, prêt'], ['Home', 'prise d’origine'], ['Run', 'tâche en cours'], ['Tool', 'changement d’outil'], ['Pause', 'tâche en pause'], ['Hold', 'maintien d’avance'], ['Alarm', 'alarme : Déverrouiller']].map(([a, b]) => `<tr><td><b style="color:${COUL[a]};text-shadow:0 0 1px #000">${a}</b></td><td>${b}</td></tr>`).join('')}</table>
    <h3>Ce qui vient du logiciel du constructeur</h3><p><small>Disposition, couleurs et libellés relevés dans le code source de CarveraController (makera.kv, Controller.py, CNC.py) et sa traduction française (fr.po). Certains libellés ne sont pas traduits dans le logiciel et restent en anglais (« Probe... », « Clearance », « Tool: 1 »…). Icônes reprises telles quelles du logiciel (GPL v3), sans le logo de la marque. Positions des ancres, de la zone « Clearance » et du 4e axe : valeurs par défaut du logiciel.</small></p>
    <h3>Ce qui est supposé ou absent</h3><p><small>Machine en 3D, hauteur du plateau et de l’axe A, changeur, prise d’origine obligatoire avant de travailler, comportement de « Réinitialiser » et de « Aller à... » (Z remonte d’abord), capot obligatoire. Non simulés : laser, aspiration, palpage automatique (Sonde Z, 3D Probe), nivellement, appariement de la sonde, Wi-Fi, mises à jour, réglages. La barre du 4e axe est décrite par son rayon dans chaque direction : les flancs d’une rainure profonde sont dessinés rayonnants.</small></p>`;
}

export { guide, pageAide };
