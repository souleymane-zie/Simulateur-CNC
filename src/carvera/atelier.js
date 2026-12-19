// Fraiseuse de bureau type Carvera — Atelier : montage et outils
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import { $, C, CLE, K, copy, esc, nb } from './base.js';
import { D, MAG, R, brut, brutNeuf, defaut, enTache, fixeD, garde, outilN } from './donnees.js';
import { scene } from './vue3d.js';
import { msg } from './messages.js';
import { opts, prevoir } from './programmes.js';
import { listeLignes } from './fichier.js';
import { tout } from './pages.js';

/* ---------- Atelier : montage et outils ---------- */
let outEd = 0;
function pageBrut() {
  const m = D.mode, b3 = D.b3, b4 = D.b4, ch = (k, l, v, a, z) => `<label>${l}<input id="b-${k}" data-a="${a}" data-z="${z}" inputmode="decimal" value="${v}"></label>`;
  $('o-brut').innerHTML = `<h2>Montage</h2><div class="rang"><button id="m3" aria-pressed="${m === 3}">3 axes : brut sur le plateau</button><button id="m4" aria-pressed="${m === 4}">4 axes : module rotatif monté</button></div>
  ${m === 3 ? `<div class="grille" style="margin-top:8px">${ch('x', 'Longueur X (mm)', b3.x, 10, 300)}${ch('y', 'Largeur Y (mm)', b3.y, 10, 200)}${ch('z', 'Épaisseur Z (mm)', b3.z, 2, 60)}</div><p><small>Le brut est posé contre l’ancre 1 avec un jeu de 10 mm en X et en Y : « Déf. Orig. », Ancre1, décalages 10 et 10 met l’origine sur son coin avant gauche. Mettez ensuite Z = 0 sur le dessus.</small></p>`
    : `<div class="grille" style="margin-top:8px"><label>Forme<select id="b-forme"><option value="rond"${b4.forme === 'rond' ? ' selected' : ''}>Ronde</option><option value="carre"${b4.forme === 'carre' ? ' selected' : ''}>Carrée</option></select></label>${b4.forme === 'carre' ? ch('c', 'Côté (mm)', b4.c, 5, 65) : ch('d', 'Diamètre (mm)', b4.d, 5, C.axe4.dmax)}${ch('l', 'Longueur hors mors (mm)', b4.l, 20, C.axe4.lmax)}</div><p><small>Barre serrée dans le mandrin, axe parallèle à X. La face du mandrin est à 51 mm de l’origine 4 axes : « Déf. Orig. », Origine 4 Axes, décalage X = 51 + longueur (${51 + b4.l} ici) et Y = 0 place X0 au bout libre, sur l’axe. Puis Z = 0 sur l’axe (palpeur sur le dessus : « Z =... » rayon).</small></p>`}
  <p class="rang"><button id="neuf">Remettre un brut neuf</button><button id="auto">Faire les réglages à ma place</button><button id="usine">Réinitialiser tout</button></p>
  <div id="outils"></div>`; pageOutils();
}
function pageOutils(note = '') {
  const t = outEd && outilN(outEd), L = K.LIMITES;
  $('outils').innerHTML = `<h2>Changeur automatique (6 postes) et palpeur</h2><table id="tOut"><tr><th>T</th><th>Outil</th><th>Ø</th><th>L</th><th></th></tr>${MAG().map(q => `<tr${outEd === q.n ? ' class="sel"' : ''}><td>T${q.n}</td><td>${esc(q.nom)}${q.rc ? ` <small>R${q.rc}</small>` : ''}${q.ur || q.ul ? ` <small class="use">usé${q.ur ? ' r−' + q.ur : ''}${q.ul ? ' L−' + q.ul : ''}</small>` : ''}${R.tool && R.tool.n === q.n ? ' <small>(en broche)</small>' : ''}</td><td>${q.d}</td><td>${q.L}</td><td>${q.n ? `<button data-ed="${q.n}" aria-label="Modifier T${q.n}">Modifier</button>` : ''}</td></tr>`).join('')}</table>
  <p class="rang" style="margin-top:8px"><button id="outOrig">Remettre les outils d’origine</button></p>
  ${t ? `<div class="cadre" id="outForm"><h3 style="margin:0">Modifier l’outil T${t.n}</h3><div class="grille">
  <label>Type<select id="o-type">${Object.entries(K.TYPES).map(([k, l]) => `<option value="${k}"${k === t.type ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
  <label>Diamètre (mm)<input id="o-d" inputmode="decimal" value="${t.d}"></label><label>Longueur sortie L (mm)<input id="o-L" inputmode="decimal" value="${t.L}"></label>
  <label style="grid-column:1/-1">Désignation<input id="o-nom" maxlength="40" value="${esc(t.nom)}"></label>
  <label>Rayon de coin (mm)<input id="o-rc" inputmode="decimal" value="${t.rc || 0}"></label><label>Usure au rayon (mm)<input id="o-ur" inputmode="decimal" value="${t.ur || 0}"></label><label>Usure en longueur (mm)<input id="o-ul" inputmode="decimal" value="${t.ul || 0}"></label></div>
  <p class="rang"><button id="outOk">Enregistrer</button><button id="outAnn">Annuler</button></p>
  <p><small>Ø de ${L.d[0]} à ${L.d[1]} mm, L de ${L.L[0]} à ${L.L[1]} mm. La longueur est mesurée par le capteur à chaque changement d’outil (M6) ou par « Calibrer » (M491) : une usure en longueur est rattrapée à la mesure suivante, pas une usure au rayon.</small></p></div>` : ''}
  <p id="outMsg" role="status">${esc(note)}</p>
  <p><small>T0 : palpeur sans fil (Ø2), jamais en rotation. T-1 : broche vide. Changement : menu Outil → « Changer... », ou <code>M6 T2</code> en MDI.</small></p>`;
}
$('atelier').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.o) { document.querySelectorAll('#atelier .onglets button').forEach(x => x.setAttribute('aria-selected', String(x === b))); ['guide', 'brut', 'fic', 'aide'].forEach(o => $('o-' + o).hidden = o !== b.dataset.o); return; }
  const occupe = () => { const r = enTache() || R.home || R.chg || R.jog; if (r) msg('Attendez la fin du mouvement en cours.'); return r; };
  if (b.id === 'm3' || b.id === 'm4') { if (occupe()) return; const m = b.id === 'm4' ? 4 : 3; if (m === D.mode) return; D.mode = m; R.a = 0; D.wcs = [0, 0, 0, 0]; if (R.pos[2] < 0) R.pos[2] = 0; garde(); brutNeuf(); scene(); prevoir(); pageBrut(); msg(m === 4 ? 'Broche remontée, module 4e axe monté : refaites l’origine de travail (« Déf. Orig. », Origine 4 Axes).' : 'Module 4e axe démonté : brut sur le plateau.'); tout(); return; }
  if (b.id === 'neuf') { if (occupe()) return; brutNeuf(); msg('Brut neuf en place.'); return; }
  if (b.id === 'auto') { D.wcs = K.reglageIdeal(D.mode, brut()); garde(); prevoir(); msg(D.mode === 4 ? 'Origine de travail : bout libre de la barre, sur l’axe, A0.' : 'Origine de travail : coin avant gauche du dessus du brut.'); tout(); return; }
  if (b.id === 'usine') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmer : tout effacer ?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Réinitialiser tout'; } }, 4000); return; } if (occupe()) return; try { localStorage.removeItem(CLE); } catch {} fixeD(defaut()); R.pos = D.pos.slice(); R.a = 0; R.tool = null; R.on = false; R.conn = ''; R.etat = 'N/A'; R.ref = false; brutNeuf(); scene(); prevoir(); listeLignes(); pageBrut(); pageFic(); tout(); return; }
  if (b.dataset.ed) { outEd = +b.dataset.ed; pageOutils(); $('outForm').scrollIntoView({ block: 'nearest' }); return; }
  if (b.id === 'outAnn') { outEd = 0; pageOutils(); return; }
  if (b.id === 'outOrig') { if (occupe()) return; D.outils = copy(K.OUTILS); D.tlo = {}; R.tool = R.tool && outilN(R.tool.n); outEd = 0; garde(); scene(); prevoir(); pageOutils('Outils d’origine remis.'); tout(); return; }
  if (b.id === 'outOk') { if (occupe()) return; const v = k => $('o-' + k).value, t = K.outilValide({ n: outEd, nom: v('nom'), type: v('type'), d: nb(v('d')), L: nb(v('L')), rc: nb(v('rc')) || 0, ur: nb(v('ur')) || 0, ul: nb(v('ul')) || 0 });
    if (typeof t === 'string') { $('outMsg').textContent = t; return msg(t); }
    D.outils[D.outils.findIndex(q => q.n === t.n)] = t; if (R.tool && R.tool.n === t.n) R.tool = t; outEd = 0; garde(); scene(); prevoir();
    const n = R.tool && R.tool.n === t.n ? `T${t.n} enregistré. Il est en broche : « Calibrer » (M491) pour mesurer sa longueur.` : `T${t.n} enregistré ; sa longueur sera mesurée au prochain M6.`; pageOutils(n); msg(n); tout(); }
  if (b.id === 'lNouveau') { let k = 1; while (D.progs[`programme-${k}.nc`] !== undefined) k++; D.loc = `programme-${k}.nc`; D.progs[D.loc] = '(NOUVEAU PROGRAMME)\nG21 G90 G54\nM6 T1\nM3 S12000\nG0 Z5.\n\nM5\nG0 Z30.\nM30\n'; garde(); pageFic(); return; }
  if (b.id === 'lSuppr') { if (Object.keys(D.progs).length < 2) return fic('Gardez au moins un fichier.'); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmer ?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Supprimer'; } }, 3000); return; } delete b.dataset.ok; b.textContent = 'Supprimer'; delete D.progs[D.loc]; D.loc = Object.keys(D.progs).sort()[0]; garde(); pageFic(); return; }
  if (b.id === 'lVerif') { const r = CNC.interpret(D.progs[D.loc], opts({ pos: [0, 0, 0], a: 0, outil: -1, etat: {} })); return fic(r.alarm ? `Erreur ligne ${r.alarm.line + 1} : ${r.alarm.no} ${r.alarm.msg}` : r.warn.length ? `Syntaxe correcte, ${r.warn.length} avertissement(s) : ${r.warn.map(w => `ligne ${w.line + 1} ${w.msg}`).join(' ; ')}` : `Syntaxe correcte. Durée estimée : ${Math.round(CNC.duration(r.ev, 'fraise') / 60)} min.`); }
  if (b.id === 'lEnvoi') { if (D.cur === D.loc && enTache()) return fic('Ce fichier est en cours d’exécution.'); D.sd[D.loc] = D.progs[D.loc]; if (D.cur === D.loc) { prevoir(); listeLignes(); } garde(); return fic(`${D.loc} envoyé sur la carte de la machine. Sélectionnez-le avec l’icône Fichier (colonne « Distant »).`); }
});
const fic = s => { $('fMsg').textContent = s; };
function pageFic() { const s = $('lSel'); if (D.progs[D.loc] === undefined) D.loc = Object.keys(D.progs).sort()[0]; s.innerHTML = Object.keys(D.progs).sort().map(k => `<option${k === D.loc ? ' selected' : ''}>${esc(k)}</option>`).join(''); $('texte').value = D.progs[D.loc] ?? ''; fic(''); }
$('lSel').onchange = e => { D.loc = e.target.value; garde(); pageFic(); };
let tEd = 0; $('texte').addEventListener('input', () => { D.progs[D.loc] = $('texte').value; clearTimeout(tEd); tEd = setTimeout(garde, 400); });
$('o-brut').addEventListener('change', e => { const i = e.target; if (!i.id || !i.id.startsWith('b-')) return; if (enTache()) { pageBrut(); return; } const k = i.id.slice(2), b = brut();
  if (k === 'forme') b.forme = i.value; else { const v = nb(i.value); if (!(v >= +i.dataset.a && v <= +i.dataset.z)) { pageBrut(); return msg(`Entre ${i.dataset.a} et ${i.dataset.z} mm.`); } b[k] = v; }
  garde(); brutNeuf(); scene(); prevoir(); pageBrut(); tout(); });

export { pageBrut, pageFic };
