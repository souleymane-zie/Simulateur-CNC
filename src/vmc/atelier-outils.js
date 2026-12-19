// Centre d'usinage VMC — Paramétrage des outils
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import VMC from '../vmc-core.js';
import { $, C, CLE, MAG, MAG0, copy, esc, nb } from './base.js';
import { D, defaut, fixeD, garde } from './donnees.js';
import { R, enMarche, piece, reg } from './etat.js';
import { meshOutil, scene } from './vue3d.js';
import { msg } from './alarmes.js';
import { contact } from './manuel.js';
import { tout } from './ecran.js';
import { prevoir, progOuvert } from './touches-ecran.js';
import { brutNeuf, pageBrut } from './atelier.js';

/* ---------- Paramétrage des outils ---------- */
let outEd = null; // outil en cours de modification : { n } (n = null pour un nouvel outil)
function chargeOutils() { D.outils = VMC.magasinValide(D.outils) || copy(MAG0); MAG.splice(0, MAG.length, ...copy(D.outils)); R.tool = R.tool && MAG.find(t => t.n === R.tool.n) || null; }
function pageOutils(note = '') {
  const el = $('outils'); if (!el) return; const e = outEd, t = e && e.n ? MAG.find(q => q.n === e.n) : null;
  const libre = () => { for (let n = 1; n <= C.poches; n++) if (!MAG.some(q => q.n === n)) return n; return ''; };
  const v = /** @type {any} */ (t || { n: libre(), nom: '', type: 'plate', d: 10, L: 100 }), [dA, dZ] = VMC.LIMITES.d, [lA, lZ] = VMC.LIMITES.L;
  el.innerHTML = `<h2>Magasin d’outils</h2><table id="tOut"><tr><th>T</th><th>Outil</th><th>Ø</th><th>L</th><th></th></tr>${MAG.map(q => `<tr${e && e.n === q.n ? ' class="sel"' : ''}><td>T${q.n}</td><td>${esc(q.nom)}${q.rc ? ` <small>R${q.rc}</small>` : ''}${q.ur || q.ul ? ` <small class="use">usé${q.ur ? ' r−' + q.ur : ''}${q.ul ? ' L−' + q.ul : ''}</small>` : ''}${R.tool && R.tool.n === q.n ? ' <small>(en broche)</small>' : ''}</td><td>${q.d}</td><td>${q.L}</td><td><button data-ed="${q.n}" data-keep="1" aria-label="Modifier l’outil T${q.n}">Modifier</button></td></tr>`).join('')}</table>
  <p class="rang" style="margin-top:8px"><button id="outAj" data-keep="1"${MAG.length >= C.poches ? ' disabled' : ''}>Ajouter un outil</button><button id="outOrig" data-keep="1">Remettre les outils d’origine</button></p>
  ${e ? `<div class="cadre" id="outForm"><h3 style="margin-top:0">${t ? 'Modifier l’outil T' + t.n : 'Nouvel outil'}</h3><div class="grille">
  <label>Numéro T<input id="o-n" inputmode="numeric" value="${v.n}"${t ? ' disabled' : ''}></label>
  <label>Type<select id="o-type">${Object.entries(VMC.TYPES).map(([k, l]) => `<option value="${k}"${k === v.type ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
  <label>Diamètre (mm)<input id="o-d" inputmode="decimal" value="${v.d}"></label>
  <label style="grid-column:1/-1">Désignation<input id="o-nom" maxlength="40" value="${esc(v.nom)}" placeholder="(automatique)"></label>
  <label>Longueur L (mm)<input id="o-L" inputmode="decimal" value="${v.L}"></label>
  <label>Rayon de coin (mm)<input id="o-rc" inputmode="decimal" value="${v.rc || 0}"></label>
  <label>Usure au rayon (mm)<input id="o-ur" inputmode="decimal" value="${v.ur || 0}"></label>
  <label>Usure en longueur (mm)<input id="o-ul" inputmode="decimal" value="${v.ul || 0}"></label></div>
  <p class="rang" style="margin-top:10px"><button id="outOk" data-keep="1">Enregistrer</button>${t ? '<button id="outSup" data-keep="1">Retirer du magasin</button>' : ''}<button id="outAnn" data-keep="1">Annuler</button></p>
  <p><small>Ø de ${dA} à ${dZ} mm, L de ${lA} à ${lZ} mm, numéro de 1 à ${C.poches}. Rayon de coin : fraise à bout plat seulement (fraise torique), 0 pour une arête vive. Usure : l’outil réel est plus petit (au rayon) et plus court que ses cotes neuves ; la pièce sort hors cote tant que les correcteurs d’usure (OFS/SET → OFFSET, colonnes WEAR) ne la compensent pas.</small></p></div>` : ''}
  <p id="outMsg" role="status">${esc(note)}</p>
  <p><small>L est la longueur de jauge, du nez de broche à la pointe. Elle est différente pour chaque outil : c’est pourquoi on mesure un correcteur H par outil. Après avoir changé L ou le diamètre, refaites la mesure de H et mettez le nouveau rayon dans D (OFS/SET → OFFSET), ou utilisez « Faire les réglages à ma place ». Changement d’outil : en MDI, <code>T1 M06 ;</code>.</small></p>`;
}
function outilsChanges(note) { D.outils = copy(MAG); outEd = null; meshOutil(); garde(); prevoir(); if (piece) contact(); pageOutils(note); msg(note); tout(); }
function clicOutils(b) {
  const dit = s => { const m = $('outMsg'); if (m) m.textContent = s; msg(s); };
  if (b.dataset.ed) { outEd = { n: +b.dataset.ed }; pageOutils(); $('outForm').scrollIntoView({ block: 'nearest' }); return true; }
  if (b.id === 'outAj') { outEd = { n: null }; pageOutils(); $('outForm').scrollIntoView({ block: 'nearest' }); return true; }
  if (b.id === 'outAnn') { outEd = null; pageOutils(); return true; }
  if (!['outOk', 'outSup', 'outOrig'].includes(b.id)) return false;
  if (enMarche()) { dit('Arrêtez le cycle (RESET) avant de modifier les outils.'); return true; }
  if (b.id === 'outOrig') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmer : outils d’origine ?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Remettre les outils d’origine'; } }, 4000); return true; }
    MAG.splice(0, MAG.length, ...copy(MAG0)); R.tool = R.tool && MAG.find(t => t.n === R.tool.n) || null; outilsChanges('Outils d’origine remis au magasin.'); return true; }
  const n = outEd && outEd.n;
  if (b.id === 'outSup') { if (R.tool && R.tool.n === n) return dit(`T${n} est en broche : montez un autre outil avant de le retirer.`), true; if (MAG.length <= 1) return dit('Le magasin doit garder au moins un outil.'), true;
    MAG.splice(MAG.findIndex(t => t.n === n), 1); outilsChanges(`T${n} retiré du magasin.`); return true; }
  const val = k => $('o-' + k).value, t = VMC.outilValide({ n: n || nb(val('n')), nom: val('nom'), type: val('type'), d: nb(val('d')), L: nb(val('L')), rc: nb(val('rc')) || 0, ur: nb(val('ur')) || 0, ul: nb(val('ul')) || 0 }, MAG.filter(q => q.n !== n));
  if (typeof t === 'string') { dit(t); return true; }
  const avant = n && MAG.find(q => q.n === n), i = MAG.indexOf(avant);
  if (avant && val('nom').trim() === avant.nom && avant.d !== t.d) t.nom = t.nom.replace('Ø' + avant.d, 'Ø' + t.d); // désignation non retouchée : suit le diamètre
  if (avant) MAG[i] = t; else { MAG.push(t); MAG.sort((a, b) => a.n - b.n); }
  if (R.tool && R.tool.n === t.n) R.tool = t;
  const use = avant && ((avant.ur || 0) !== (t.ur || 0) || (avant.ul || 0) !== (t.ul || 0)) ? ' Usure modifiée : mesurez la pièce et compensez avec les correcteurs d’usure (WEAR).' : '';
  outilsChanges((avant && (avant.L !== t.L || avant.d !== t.d) ? `T${t.n} enregistré. Refaites son correcteur H${avant.d !== t.d ? ' et son rayon D' : ''}.` : `T${t.n} enregistré.`) + use); return true;
}
function pageAide() {
  $('o-aide').innerHTML = `<h2>Pupitre et écran</h2><dl style="display:grid;grid-template-columns:minmax(90px,auto) 1fr;gap:6px 12px">${[
    ['EDIT', 'Créer et modifier les programmes. O0005 puis INSERT : nouveau programme. O0101 puis ↓ : ouvrir. Mot puis INSERT : insère après le curseur ; ALTER : remplace ; DELETE (saisie vide) : efface le mot. EOB ajoute « ; » (fin de bloc). La clé PROGRAM PROTECT sur ON interdit les modifications.'],
    ['MEM', 'Exécuter le programme ouvert. Le cycle part de la ligne du curseur : RESET ramène le curseur au début.'],
    ['MDI', 'Taper quelques blocs (ex. T1 M06 EOB), INSERT, puis CYCLE START. Le programme MDI s’efface après exécution.'],
    ['DNC', 'Programme envoyé depuis un PC ou une carte : non simulé.'],
    ['MPG', 'Manivelle : choisir l’axe (OFF, X, Y, Z, 4) et le multiplicateur (X1 = 0,001 mm, X10 = 0,01 mm, X100 = 0,1 mm par cran), tourner (sens horaire = +).'],
    ['JOG', 'Garder une touche d’axe enfoncée (+X, −Z…). Vitesse donnée par le bouton FEEDRATE OVERRIDE.'],
    ['RAPID', 'Comme JOG, mais en rapide, réglé par le bouton RAPID TRAVERSE (F0, 25, 50, 100 %).'],
    ['ZRN', 'Prise d’origine : +Z d’abord, puis +X et +Y. Les voyants STATUS X Y Z s’allument. Obligatoire avant MEM et MDI.'],
    ['OT REL', 'Après une fin de course (OT0506 / OT0507), appuyer sur OT REL, dégager l’axe en sens inverse, puis RESET.'],
    ['SBK, OPT, BDT', 'Bloc à bloc ; arrêt sur M01 ; saut des blocs commençant par « / ».'],
    ['DRN, MLK, ZLK', 'Essai à vide (avance = vitesse JOG) ; verrouillage machine (les axes ne bougent pas, les positions ABS et REL avancent) ; verrouillage de Z.'],
    ['MST LK', 'Ignore les codes M, S et T du programme (broche, arrosage, changement d’outil).'],
    ['AUTO P.OFF', 'Met la machine hors tension à la fin du programme (M30).'],
    ['Broche', 'SPD.CW (M03), SPD.CCW (M04), SPD.STP : en MPG, JOG, RAPID ou ZRN, avec la dernière vitesse S. SPD.ORI oriente la broche.'],
    ['Magasin', 'MAG CW / MAG CCW tournent le magasin en mode manuel ; MAG.TOOL affiche la poche devant la broche, SPD.TOOL l’outil en broche.'],
    ['Arrosage', 'MAN.CLNT : arrosage manuel. AUT.CLNT allumé : le programme commande l’arrosage (M08 / M09).'],
    ['SHIFT', 'Donne la lettre du coin de la touche suivante : P Q R A B C U V W [ ] espace I J K , # = L D E + * /.'],
    ['POS', 'ABS : repère pièce. REL : relatif, remise à zéro par X puis ORIGIN. ALL : relatif, absolu, machine et reste à parcourir.'],
    ['OFS/SET', 'OFFSET : correcteurs H (longueur) et D (rayon). Valeur puis INPUT, ou +INPUT pour ajouter. Curseur sur GEOM(H), Z0 puis MEASUR : longueur de l’outil qui touche le dessus de la pièce. WORK : G54 à G59 ; curseur sur G54, X-5. puis MEASUR : origine à 5 mm du centre de broche (palpeur Ø10 contre la face gauche).'],
    ['MESSAGE', 'Alarmes en cours, historique et avertissements du dernier cycle.'],
    ['CSTM/GR', 'Trajet du programme ouvert, vu de dessus (XY) ou de face (XZ).'],
    ['RESET', 'Arrête le cycle, la broche et l’arrosage, efface les alarmes dont la cause a disparu.'],
    ['Saisie', 'Le clavier du téléphone ou de l’ordinateur peut aussi écrire dans la ligne « > » ; Entrée vaut INSERT (INPUT dans OFS/SET). Les touches marquées * sont propres au simulateur.']].map(([a, b]) => `<dt><b>${a}</b></dt><dd style="margin:0">${b}</dd>`).join('')}</dl>
    <h3>Alarmes simulées</h3><p><small>EMG arrêt d’urgence · PS0224 origine non faite · OT0500/OT0501 limite logicielle · OT0506/OT0507 fin de course · PS0010 code inconnu · PS0011 avance nulle · SIM collision ou contact (propre au simulateur). Les numéros suivent l’usage FANUC mais n’ont pas été vérifiés dans le manuel 0i-MF.</small></p>`;
}
const GUIDE = [
  ['Mettre sous tension', 'Appuyez sur <b>ON</b>, tournez l’<b>EMERGENCY STOP</b> pour le déverrouiller, puis <b>RESET</b> sur le clavier : l’alarme EMG disparaît.', () => R.on && !R.urg && !R.alarmes.length],
  ['Prise d’origine', 'Sélecteur de mode sur <b>ZRN</b>. Appuyez sur <b>+Z</b> (on dégage toujours Z en premier), puis <b>+X</b> et <b>+Y</b>. Les voyants STATUS X, Y et Z s’allument.', () => R.ref.every(Boolean)],
  ['Monter le palpeur', 'Sélecteur sur <b>MDI</b>, écran PROG. Tapez <code>T10 M06</code> puis <b>EOB</b> puis <b>INSERT</b>, et <b>CYCLE START</b>. SPD.TOOL affiche 10.', () => R.tool && R.tool.n === 10],
  ['Origine X au palpeur', 'Sélecteur sur <b>MPG</b>. Avec la manivelle, amenez le palpeur à gauche de la pièce, environ 5 mm sous le dessus, puis approchez en +X : X100, puis X10, puis X1 jusqu’à ce que <b>CONTACT</b> s’allume. OFS/SET → <b>WORK</b>, curseur sur G54 X, tapez <code>X-5.</code> puis <b>MEASUR</b> (le centre du palpeur Ø10 est à 5 mm de la face).', () => Math.abs(D.wcs[54][0] - VMC.reglageIdeal(D.brut, MAG).g54[0]) < 0.02],
  ['Origine Y au palpeur', 'Même chose devant la pièce en +Y : <code>Y-5.</code> puis <b>MEASUR</b>. Remontez en Z avant de passer au-dessus de la pièce !', () => Math.abs(D.wcs[54][1] - VMC.reglageIdeal(D.brut, MAG).g54[1]) < 0.02],
  ['Longueur de l’outil 6', 'MDI : <code>T6 M06</code> EOB, INSERT, CYCLE START. En MPG, au-dessus de la pièce, descendez en Z jusqu’à <b>CONTACT</b> (sur une vraie machine : cale ou papier, broche arrêtée). OFS/SET → <b>OFFSET</b>, curseur ligne 006 colonne GEOM(H), tapez <code>Z0</code> puis <b>MEASUR</b>. Laissez G54 Z à 0.', () => Math.abs(reg('h', 6) - VMC.reglageIdeal(D.brut, MAG).h[6]) < 0.03],
  ['Les autres outils', 'Faites de même pour T8, T1, T5 et T4, qu’utilise le programme O0101. Mettez aussi le rayon dans GEOM(D) : 25 pour T6, 8 pour T8, 5 pour T1… (le bouton de l’atelier « Faire les réglages à ma place » remplit tout).', () => [8, 1, 5, 4].every(n => Math.abs(reg('h', n) - VMC.reglageIdeal(D.brut, MAG).h[n]) < 0.03 && Math.abs(reg('d', n) - (MAG.find(t => t.n === n) || { d: NaN }).d / 2) < 0.01)],
  ['Essai bloc à bloc', 'Sélecteur sur <b>EDIT</b> : tapez <code>O0101</code> puis <b>↓</b>. <b>RESET</b>, sélecteur sur <b>MEM</b>, allumez <b>SBK</b>, FEEDRATE à 50 %, RAPID à 25 %, et <b>CYCLE START</b> pour chaque bloc. Suivez POS → ALL : position et reste à parcourir.', () => GUIDE.vu],
  ['Usinage', 'Éteignez SBK, remettez 100 % et lancez le cycle. Une collision affiche une alarme SIM : relisez MESSAGE, corrigez, RESET.', () => D.pieces > 0]
];
function guide() { const el = $('guide'); if (!el) return; if (R.etat !== 'repos' && R.sbk && R.mode === 'MEM') GUIDE.vu = true; const h = GUIDE.map(([t, d, f]) => `<li class="${f() ? 'ok' : ''}"><b>${t}</b><p>${d}</p></li>`).join(''); if (el.dataset.h !== h) { el.innerHTML = '<ol>' + h + '</ol>'; el.dataset.h = h; } }
$('atelier').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.o) { document.querySelectorAll('.onglets button').forEach(x => x.setAttribute('aria-selected', String(x === b))); ['guide', 'brut', 'aide'].forEach(o => $('o-' + o).hidden = o !== b.dataset.o); return; }
  if (clicOutils(b)) return;
  if (b.id === 'neuf') { if (enMarche()) return; brutNeuf(); msg('Brut neuf en place.'); }
  if (b.id === 'auto') { const r = VMC.reglageIdeal(D.brut, MAG); D.wcs[54] = r.g54; D.wcs[0] = [0, 0, 0]; for (const t of MAG) { D.ofs.h[t.n] = r.h[t.n]; D.ofs.hw[t.n] = 0; D.ofs.d[t.n] = t.d / 2; D.ofs.dw[t.n] = 0; } garde(); prevoir(); msg('G54, H et D réglés pour tous les outils.'); tout(); }
  if (b.id === 'usine') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmer : tout effacer ?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Réinitialiser tout'; } }, 4000); return; } localStorage.removeItem(CLE); fixeD(defaut()); R.tool = null; outEd = null; chargeOutils(); R.pos = D.pos.slice(); R.on = false; R.ref = [false, false, false]; progOuvert(D.cur); scene(); brutNeuf(); pageBrut(); tout(); } });
$('o-brut').addEventListener('change', e => { const i = e.target, v = nb(i.value); if (!i.id || !i.id.startsWith('b-')) return; if (enMarche()) { pageBrut(); return; } if (!(v >= +i.dataset.a && v <= +i.dataset.z)) { pageBrut(); return msg(`Brut : entre ${i.dataset.a} et ${i.dataset.z} mm.`); } D.brut[i.id.slice(2)] = v; garde(); scene(); brutNeuf(); prevoir(); tout(); });

export { chargeOutils, guide, pageAide, pageOutils };
