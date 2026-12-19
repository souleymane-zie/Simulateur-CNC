// Tour GSK 980TDc — Paramétrage des outils
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import TOUR from '../tour-core.js';
import { $, C, CLE, TUR, TUR0, copy, esc, nb } from './base.js';
import { D, defaut, fixeD, garde } from './donnees.js';
import { R, enMarche, ofs } from './etat.js';
import { meshTourelle } from './vue3d.js';
import { msg } from './alarmes.js';
import { tout } from './ecran.js';
import { prevoir, progOuvert } from './clavier.js';
import { brutNeuf, faceZ, pageBrut } from './atelier.js';

/* ---------- Paramétrage des outils ---------- */
let outEd = 0; // poste en cours de modification (0 : aucun)
const p2 = n => String(n).padStart(2, '0');
function chargeOutils() { D.outils = TOUR.tourelleValide(D.outils) || copy(TUR0); TUR.splice(0, TUR.length, ...copy(D.outils)); R.tool = TUR.find(t => t.n === (R.tool && R.tool.n)) || TUR[0]; }
function pageOutils(note = '') {
  const el = $('outils'); if (!el) return; const t = outEd && TUR.find(q => q.n === outEd), L = TOUR.LIMITES;
  el.innerHTML = `<h2>Tourelle électrique 4 postes (côté opérateur)</h2><table id="tOut"><tr><th>Poste</th><th>Outil</th><th>Pointe X / Z</th><th></th></tr>${TUR.map(q => `<tr${outEd === q.n ? ' class="sel"' : ''}><td>T${p2(q.n)}</td><td>${esc(q.nom)}${q.type === 'gorge' ? ` <small>(${q.w} mm)</small>` : ''}${q.rb ? ` <small>r${q.rb}</small>` : ''}${q.ux || q.uz ? ` <small class="use">usé${q.ux ? ' X' + q.ux : ''}${q.uz ? ' Z' + q.uz : ''}</small>` : ''}<br><code>T${p2(q.n)}${p2(q.n)}</code></td><td>${q.tx} / ${q.tz}</td><td><button data-ed="${q.n}" data-keep="1" aria-label="Modifier l’outil du poste ${q.n}">Modifier</button></td></tr>`).join('')}</table>
  <p class="rang" style="margin-top:8px"><button id="outOrig" data-keep="1">Remettre les outils d’origine</button></p>
  ${t ? `<div class="cadre" id="outForm"><h3 style="margin-top:0">Modifier l’outil du poste ${t.n}</h3><div class="grille">
  <label style="grid-column:1/-1">Type<select id="o-type">${Object.entries(TOUR.TYPES).map(([k, l]) => `<option value="${k}"${k === t.type ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
  <label style="grid-column:1/-1">Désignation<input id="o-nom" maxlength="40" value="${esc(t.nom)}" placeholder="(automatique)"></label>
  <label>Pointe X (Ø, mm)<input id="o-tx" inputmode="decimal" value="${t.tx}"></label>
  <label>Pointe Z (mm)<input id="o-tz" inputmode="decimal" value="${t.tz}"></label>
  <label>Largeur gorge (mm)<input id="o-w" inputmode="decimal" value="${t.w || 3}"></label>
  <label>Rayon de bec (mm)<input id="o-rb" inputmode="decimal" value="${t.rb || 0}"></label>
  <label>Usure en X (mm, au rayon)<input id="o-ux" inputmode="decimal" value="${t.ux || 0}"></label>
  <label>Usure en Z (mm)<input id="o-uz" inputmode="decimal" value="${t.uz || 0}"></label></div>
  <p class="rang" style="margin-top:10px"><button id="outOk" data-keep="1">Enregistrer</button><button id="outAnn" data-keep="1">Annuler</button></p>
  <p><small>Pointe X : deux fois la distance du centre de la tourelle à la pointe (en diamètre, de ${L.tx[0]} à ${L.tx[1]}). Pointe Z : décalage de la pointe vers le mandrin (de ${L.tz[0]} à ${L.tz[1]}). Largeur : outil à gorge seulement (de ${L.w[0]} à ${L.w[1]}). Rayon de bec : 0,4 ou 0,8 mm pour les plaquettes courantes, sans objet pour l’outil à fileter ; reportez-le dans la colonne R du correcteur (T = 3 pour un outil extérieur) pour que G41/G42 le compense. Usure : la pointe recule, les diamètres sortent trop gros et les faces trop longues jusqu’à la correction d’usure (OFFSET → F2 WEAR).</small></p></div>` : ''}
  <p id="outMsg" role="status">${esc(note)}</p>
  <p><small>T0101 : poste 1 avec le correcteur 01. Chaque outil dépasse différemment de la tourelle : on mesure un correcteur X et Z par outil (écran OFT). Après avoir changé la position d’une pointe, refaites son correcteur. Avec la tourelle devant l’axe, +X va vers l’opérateur ; les programmes s’écrivent comme sur un tour à tourelle arrière.</small></p>`;
}
function outilsChanges(note) { D.outils = copy(TUR); outEd = 0; R.tool = TUR.find(t => t.n === R.tool.n) || TUR[0]; meshTourelle(); garde(); prevoir(); pageOutils(note); msg(note); tout(); }
function clicOutils(b) {
  const dit = s => { const m = $('outMsg'); if (m) m.textContent = s; msg(s); };
  if (b.dataset.ed) { outEd = +b.dataset.ed; pageOutils(); $('outForm').scrollIntoView({ block: 'nearest' }); return true; }
  if (b.id === 'outAnn') { outEd = 0; pageOutils(); return true; }
  if (!['outOk', 'outOrig'].includes(b.id)) return false;
  if (enMarche()) { dit('Arrêtez le cycle (RESET) avant de modifier les outils.'); return true; }
  if (b.id === 'outOrig') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmer : outils d’origine ?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Remettre les outils d’origine'; } }, 4000); return true; }
    TUR.splice(0, TUR.length, ...copy(TUR0)); outilsChanges('Outils d’origine remis sur la tourelle.'); return true; }
  const val = k => $('o-' + k).value, t = TOUR.outilValide({ n: outEd, nom: val('nom'), type: val('type'), tx: nb(val('tx')), tz: nb(val('tz')), w: nb(val('w')), rb: nb(val('rb')) || 0, ux: nb(val('ux')) || 0, uz: nb(val('uz')) || 0 });
  if (typeof t === 'string') { dit(t); return true; }
  const i = TUR.findIndex(q => q.n === t.n), avant = TUR[i]; TUR[i] = t;
  if (val('nom').trim() === avant.nom && avant.w && t.w && avant.w !== t.w) t.nom = t.nom.replace(avant.w + ' mm', t.w + ' mm'); // désignation non retouchée : suit la largeur
  outilsChanges((avant.tx !== t.tx || avant.tz !== t.tz || (avant.rb || 0) !== (t.rb || 0) ? `Poste ${t.n} enregistré. Refaites le correcteur ${p2(t.n)} (X, Z${(avant.rb || 0) !== (t.rb || 0) ? ' et R' : ''}).` : `Poste ${t.n} enregistré.`) + ((avant.ux || 0) !== (t.ux || 0) || (avant.uz || 0) !== (t.uz || 0) ? ' Usure modifiée : mesurez la pièce et corrigez avec OFFSET → F2 WEAR.' : '')); return true;
}
function pageAide() {
  $('o-aide').innerHTML = `<h2>Pupitre et écran</h2><dl style="display:grid;grid-template-columns:minmax(90px,auto) 1fr;gap:6px 12px">${[
    ['EDIT', 'Édition plein écran : les caractères tapés vont directement dans le programme, à la place du curseur jaune. EOB termine le bloc (nouvelle ligne). INSERT/ALTER : insertion ou remplacement. DELETE efface le caractère du curseur, CANCEL celui d’avant. Changer de programme : PROGRAM puis F2 (DIR).'],
    ['Touches doubles', 'P/Q, H/Y, F/E, R/V, L/D, I/A, J/B, K/C, M/[, S/], T/= : un appui donne la grande lettre, un second appui rapide la remplace par la petite. Même principe pour − + espace, . < > et / * #.'],
    ['AUTO', 'Exécute le programme ouvert, à partir de la ligne du curseur (RESET : retour au début).'],
    ['MDI', 'Écran PRG : tapez quelques blocs (M03 S600, T0202…), puis CYCLE START. Le MDI s’efface après exécution.'],
    ['MACHINE ZERO', 'Retour à l’origine : +X (flèche bas) d’abord, on éloigne la tourelle, puis +Z (flèche droite). Les voyants X et Z s’allument au-dessus du clavier. Obligatoire avant AUTO et MDI dans ce simulateur.'],
    ['MPG', 'Manivelle : choisir l’axe avec une flèche (haut ou bas : X, gauche ou droite : Z), le pas avec X1 (0,001), X10 (0,01) ou X100 (0,1 mm par cran). En X, le pas compte en diamètre.'],
    ['MANUAL', 'Garder une flèche enfoncée. Vitesse : F. OVERRIDE − / + (100 % au milieu). RAPID au centre de la croix : déplacement rapide, réglé par X1 à X1000 (F0, 25, 50, 100 %).'],
    ['PROGRAM ZERO', 'Retour au point fixé par G50 : non simulé (la méthode enseignée est celle des correcteurs).'],
    ['Axes', 'Tourelle avant : flèche haut = −X vers l’axe de la pièce, flèche bas = +X vers vous ; flèche gauche = −Z vers le mandrin, droite = +Z vers la contre-pointe. Les diagonales, Y, 4th, C et C/S n’existent pas sur ce tour.'],
    ['SINGLE, SKIP, OPTIONAL STOP', 'Bloc à bloc ; saut des blocs commençant par « / » ; arrêt sur M01.'],
    ['MACHINE LOCK, DRY', 'Axes bloqués (seules les positions affichées avancent) ; essai à vide (avance remplacée par la vitesse manuelle).'],
    ['M.S.T LOCK', 'Ignore M, S et T : broche, arrosage et tourelle ne bougent pas.'],
    ['Broche', 'S. CW (M03), S. CCW (M04), S. STOP, en mode manuel, avec la dernière vitesse S. S. OVERRIDE − / + : 50 à 120 %. ORIENTATION : non simulée.'],
    ['T. CHANGE', 'Tourne la tourelle au poste suivant et prend le correcteur du même numéro (broche arrêtée). Le numéro s’affiche sur GEAR/TOOL NO.'],
    ['Boutons du bas', 'Arrêt d’urgence, puis rouge / vert : arrêt et mise sous tension de la commande ; rouge / vert suivants : groupe hydraulique. Rôles supposés d’après la photo (boutons sans inscription).'],
    ['POSITION', 'F1 ABSOLUTE (X Z), F2 RELATIVE (U W, remise à zéro par U puis DATA INPUT), F3 ALL. Un nouvel appui sur POSITION passe aussi à la suivante.'],
    ['Rayon de bec', 'Sans correction, un bec arrondi suit bien les diamètres et les faces, mais creuse ou laisse de la matière sur les cônes, chanfreins et rayons. G42 (outil extérieur, vers le mandrin) ou G41 corrige le trajet avec le rayon R et le code de pointe T du correcteur (T3 : outil extérieur). Annulez par G40 sur un dégagement. Dressez jusqu’à X−2 × R sous l’axe pour ne pas laisser de téton.'],
    ['OFFSET', 'Correcteurs : F1 GEOM, F2 WEAR. Passe d’essai : dressez la face, sans bouger Z tapez Z0 puis INPUT ; chariotez un diamètre, sans bouger X mesurez-le (bouton « Mesure » sous la vue) et tapez X49.32 puis DATA INPUT. U et W ajoutent une valeur (usure).'],
    ['ALARM, SETTING', 'ALARM : alarmes, historique et avertissements. SETTING : PROGRAM SWITCH (protection des programmes) et point décimal.'],
    ['PARAMETER, DIAGNOSIS, GRAPH', 'Paramètres principaux (lecture), entrées et sorties (capteurs de tourelle, arrêt d’urgence…), et dessin du trajet en ZX. PLC, DATA OUTPUT et CHANGE : non simulés.'],
    ['RESET', 'Arrête le cycle, la broche et l’arrosage, efface les alarmes dont la cause a disparu.'],
    ['Clavier', 'Sur ordinateur, touchez l’écran puis tapez directement : Entrée = EOB dans l’éditeur, DATA INPUT ailleurs. La ligne « > » accepte aussi le clavier du téléphone.']].map(([a, b]) => `<dt><b>${a}</b></dt><dd style="margin:0">${b}</dd>`).join('')}</dl>
    <h3>Alarmes simulées</h3><p><small>ESP arrêt d’urgence · ZRN origine non faite · SL± limite logicielle · HL± fin de course · PS… erreur de programme (numérotation de style FANUC du moteur) · SIM collision ou contact (propre au simulateur). Les vrais numéros GSK n’ont pas été vérifiés.</small></p>`;
}
const okOutil = n => { const t = TUR[n - 1], o = ofs('g', n), w = ofs('w', n), zi = D.brut.l - C.ZR - t.tz, zf = zi + faceZ(); return Math.abs(o[0] + w[0] - (t.tx - C.XR)) < 0.03 && (Math.abs(o[1] + w[1] - zi) < 0.05 || Math.abs(o[1] + w[1] - zf) < 0.12); };
const GUIDE = [
  ['Mettre sous tension', 'Appuyez sur <b>ON</b>, tournez l’<b>EMERGENCY STOP</b> pour le déverrouiller, puis <b>RESET</b> sur le clavier.', () => R.on && !R.urg && !R.alarmes.length],
  ['Retour à l’origine', 'Mode <b>MACHINE ZERO</b>. Appuyez sur <b>+X</b> (on éloigne d’abord la tourelle de la pièce), puis <b>+Z</b>. Les voyants X et Z s’allument au-dessus du clavier.', () => R.ref[0] && R.ref[2]],
  ['Faire tourner la broche', 'Mode <b>MDI</b>, écran PROGRAM : tapez <code>M03 S600</code> puis <b>CYCLE START</b>. Ensuite S. STOP et S. CW fonctionnent en manuel avec cette vitesse.', () => R.S > 0 && R.broche !== 0],
  ['Outil 1 en place', 'Mode <b>MANUAL</b> : <b>T. CHANGE</b> jusqu’au poste 1 (afficheur GEAR/TOOL NO. sur 01), ou en MDI <code>T0101</code>. Broche arrêtée pour tourner la tourelle.', () => R.tool.n === 1],
  ['Régler Z de l’outil 1', 'Broche en marche, mode <b>MPG</b> : approchez la face en bout (X100 puis X10), entrez de 0,2 mm en Z, puis dressez en <b>−X</b> jusqu’au centre. Dégagez en <b>+X</b> sans toucher Z. Écran <b>OFFSET</b>, curseur sur 001, tapez <code>Z0</code> puis <b>DATA INPUT</b>.', () => { const t = TUR[0], z = ofs('g', 1)[1] + ofs('w', 1)[1]; return Math.abs(z - (D.brut.l - C.ZR - t.tz)) < 0.05 || Math.abs(z - (D.brut.l - C.ZR - t.tz + faceZ())) < 0.12; }],
  ['Régler X de l’outil 1', 'Prenez 0,5 mm au diamètre et chariotez en <b>−Z</b> sur 10 mm. Dégagez en <b>+Z</b> sans toucher X, arrêtez la broche et mesurez avec le bouton <b>Mesure</b> sous la vue (pied à coulisse). Écran OFFSET, curseur 001 : tapez <code>X</code> puis le diamètre mesuré, puis <b>DATA INPUT</b>.', () => Math.abs(ofs('g', 1)[0] + ofs('w', 1)[0] - (TUR[0].tx - C.XR)) < 0.03],
  ['Outils 2, 3 et 4', 'Même méthode pour chaque poste (T. CHANGE, correcteurs 002 à 004) : effleurez la face et le diamètre déjà usinés jusqu’à voir COPEAU, puis Z0 et X… INPUT. Le bouton de l’atelier « Faire les réglages à ma place » remplit tout.', () => [2, 3, 4].every(okOutil)],
  ['Essai bloc à bloc', 'Mode <b>EDIT</b>, PROGRAM puis F2 (DIR) : choisissez O0001 et DATA INPUT. Mode <b>AUTO</b>, allumez <b>SINGLE</b>, F. OVERRIDE à 50 %, rapide X10 (25 %), puis <b>CYCLE START</b> pour chaque bloc. Suivez POSITION → F3 (ALL).', () => GUIDE.vu],
  ['Usinage', 'Éteignez SINGLE, remettez 100 % et lancez le cycle. Mesurez ensuite la pièce au pied à coulisse et corrigez l’usure (OFFSET → F2 WEAR, U−0.02 DATA INPUT) si un diamètre est trop gros.', () => D.pieces > 0]
];
function guide() { const el = $('guide'); if (!el) return; if (R.etat !== 'repos' && R.sbk && R.mode === 'AUTO') GUIDE.vu = true; const h = GUIDE.map(([t, d, f]) => `<li class="${f() ? 'ok' : ''}"><b>${t}</b><p>${d}</p></li>`).join(''); if (el.dataset.h !== h) { el.innerHTML = '<ol>' + h + '</ol>'; el.dataset.h = h; } }
$('atelier').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.o) { document.querySelectorAll('.onglets button').forEach(x => x.setAttribute('aria-selected', String(x === b))); ['guide', 'brut', 'aide'].forEach(o => $('o-' + o).hidden = o !== b.dataset.o); return; }
  if (clicOutils(b)) return;
  if (b.id === 'neuf') { if (enMarche()) return; brutNeuf(); msg('Barre neuve en place.'); }
  if (b.id === 'auto') { const r = TOUR.reglageIdeal(D.brut, TUR); for (const t of TUR) { D.ofs.g[t.n] = [r[t.n][0], r[t.n][1], t.rb || 0, t.type === 'filetage' ? 0 : 3]; D.ofs.w[t.n] = [0, 0]; } garde(); prevoir(); msg('Correcteurs 001 à 004 réglés.'); tout(); }
  if (b.id === 'usine') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmer : tout effacer ?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Réinitialiser tout'; } }, 4000); return; } localStorage.removeItem(CLE); fixeD(defaut()); outEd = 0; chargeOutils(); meshTourelle(); R.pos = D.pos.slice(); R.tool = TUR[0]; R.tAng = 0; R.on = false; R.ref = [false, true, false]; progOuvert(D.cur); brutNeuf(); pageBrut(); tout(); } });
$('o-brut').addEventListener('change', e => { const i = e.target, v = nb(i.value); if (!i.id || !i.id.startsWith('b-')) return; if (enMarche()) { pageBrut(); return; } if (!(v >= +i.dataset.a && v <= +i.dataset.z)) { pageBrut(); return msg(`Brut : entre ${i.dataset.a} et ${i.dataset.z} mm.`); } D.brut[i.id.slice(2)] = v; garde(); brutNeuf(); prevoir(); tout(); });

export { chargeOutils, guide, pageAide, pageOutils };
