// Fraiseuse de bureau type Carvera — Fenêtres
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import { $, AX, esc, nb } from './base.js';
import { ico } from './icones.js';
import { D, R, enTache, garde } from './donnees.js';
import { journal, msg } from './messages.js';
import { fichier, lancer, prevoir } from './programmes.js';
import { defOrigine, defPos, marge } from './commandes.js';
import { fermeMenu } from './menus.js';
import { listeLignes } from './fichier.js';
import { page } from './pages.js';

/* ---------- Fenêtres ---------- */
const fen = h => { $('modal').querySelector('.boite').innerHTML = h; $('modal').hidden = false; fermeMenu(); const i = $('modal').querySelector('input,button'); i && i.focus(); };
const fermeFen = () => { $('modal').hidden = true; };
function fenetreValeur(a, rapide) {
  fen(`<h3>${rapide ? `Déplacer A (Dépl. Rapide)` : `Définir la Position Actuelle ${a}`}</h3><div class="ch"><span>Value:</span><input id="fv" inputmode="decimal" value="0.0" placeholder="Saisir la Position ${a}"></div><div class="boutons"><button class="mb" data-f="x">Annuler</button><button class="mb" data-f="val" data-a="${a}" data-r="${rapide ? 1 : ''}">Ok</button></div>`);
}
function fenetreOrigine() {
  const o = D.orig, q = (n, t) => `<label class="r"><input type="radio" name="anc" value="${n}"${(D.mode === 4 ? 3 : o.anc) === n ? ' checked' : ''}${D.mode === 4 ? (n === 3 ? '' : ' disabled') : (n === 3 ? ' disabled' : '')}>${t}</label>`;
  fen(`<div class="onglets2" role="tablist"><button aria-selected="true" data-f="o1">Réglage Automatique par Décalage</button><button aria-selected="false" data-f="o2">Définir par Sonde XYZ</button></div>
  <div id="ong1">${q(1, 'Ancre1')}${q(2, 'Ancre2')}${q(3, 'Origine 4 Axes')}${q(4, 'Position Actuelle')}
  <div class="ch"><span>Décalage X :</span><input id="odx" inputmode="decimal" value="${o.dx}" placeholder="Saisir le Décalage X"></div><div class="ch"><span>Décalage Y :</span><input id="ody" inputmode="decimal" value="${o.dy}" placeholder="Saisir le Décalage Y"></div>
  <p style="margin:0;font-size:14px;color:#ccc">Note : L'origine de travail sera définie immédiatement en cliquant sur OK.</p>${D.mode === 4 ? '<p style="margin:0;font-size:14px;color:#ccc">4e axe monté : décalages comptés depuis la Tête (le mandrin commence à 11 mm, sa face est à 51 mm).</p>' : ''}
  <div class="boutons"><button class="mb" data-f="x">Annuler</button><button class="mb" data-f="orig">Ok</button></div></div>
  <div id="ong2" hidden><div class="ch"><span>Hauteur de la Sonde :</span><input value="9" placeholder="Height Above Workpiece"></div><div class="ch"><span>Diamètre de l'Outil :</span><input value="3.175"></div><p style="margin:0;font-size:14px;color:#ccc">Palpage XYZ automatique non simulé : utilisez le palpeur T0 et les menus X, Y, Z (« X =... »).</p><div class="boutons"><button class="mb" data-f="x">Annuler</button><button class="mb" disabled>Ok</button></div></div>`);
}
function fenetreLancer(mode) {
  const t = mode === 'Run' ? 'Configurer et Exécuter' : ' Configurer et Faire ' + mode;
  fen(`<h3>${t}</h3><label class="r"><input type="checkbox" id="fAsp"${D.asp ? ' checked' : ''}>Asp. Auto</label><label class="r"><input type="checkbox" disabled>Auto ExtOut</label>
  <label class="r"><input type="checkbox" id="fOrig">Définir l'Origine de Travail <small style="color:#aaa">(${D.mode === 4 ? 'Origine 4 Axes' : `(${D.orig.dx}, ${D.orig.dy}) depuis Ancre${D.orig.anc === 2 ? 2 : 1}`}, réglage de « Déf. Orig. »)</small></label>
  <label class="r"><input type="checkbox" id="fMarge"${mode === 'Margin' ? ' checked disabled' : ''}>Marge de Balayage</label><label class="r"><input type="checkbox" disabled>Sonde Z Automatique <small style="color:#aaa">(non simulé)</small></label><label class="r"><input type="checkbox" disabled>Nivellement Automatique <small style="color:#aaa">(non simulé)</small></label>
  <div class="boutons"><button class="mb" data-f="x">Fermer</button><button class="mb" data-f="run" data-mode="${mode}">${mode === 'Run' ? 'Exécuter' : 'Faire ' + mode}</button></div>`);
}
let selD = '', selL = '';
function fenetreFichiers() {
  const ls = (o, sel, k) => Object.keys(o).sort().map(n => `<div class="${n === sel ? 'sel' : ''}" data-${k}="${esc(n)}"><span>${esc(n)}</span><small>${(new Blob([o[n]]).size / 1024).toFixed(1)} Ko</small></div>`).join('') || '<div><small>Vide</small></div>';
  fen(`<div class="fic"><div><div class="titre">${ico('file')}<b>Distant</b><small style="color:#aaa">carte de la machine</small></div><div class="rang2"><button class="mb" data-f="ren">Renommer</button><button class="mb" data-f="supD">Supprimer</button></div><div class="liste">${ls(D.sd, selD, 'd')}</div><div class="rang2"><button class="mb" data-f="x">Fermer</button><button class="mb" data-f="eff">Effacer la Sélection</button><button class="mb" data-f="sel">Sélectionner</button></div></div>
  <div><div class="titre">${ico('file')}<b>Local</b><small style="color:#aaa">votre ordinateur</small></div><div class="liste">${ls(D.progs, selL, 'l')}</div><div class="rang2"><button class="mb" data-f="envSel">Envoyer&amp;Choisir</button><button class="mb" data-f="env">Téléverser</button><button class="mb" data-f="x">Fermer</button></div></div></div><p id="fInfo" style="margin:0;font-size:14px;color:#ffd98a"></p>`);
}
$('modal').addEventListener('click', e => {
  const d = e.target.closest('[data-d]'), l = e.target.closest('[data-l]'); if (d) { selD = d.dataset.d; return fenetreFichiers(); } if (l) { selL = l.dataset.l; return fenetreFichiers(); }
  const b = e.target.closest('button'); if (!b || b.disabled) { if (e.target === $('modal')) fermeFen(); return; } const f = b.dataset.f;
  const info = s => { const i = $('fInfo'); if (i) i.textContent = s; };
  if (f === 'x') return fermeFen();
  if (f === 'o1' || f === 'o2') { $('ong1').hidden = f !== 'o1'; $('ong2').hidden = f !== 'o2'; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); return; }
  if (f === 'val') { const v = nb($('fv').value); if (!(v === v)) return; fermeFen(); if (b.dataset.r) { journal(`G90G0A${v}`); return lancer(`G90 G0 A${v}`, true); } return defPos(AX.indexOf(b.dataset.a), v); }
  if (f === 'orig') { const anc = +($('modal').querySelector('input[name=anc]:checked') || { value: 1 }).value, dx = nb($('odx').value), dy = nb($('ody').value); if (!(dx === dx && dy === dy)) return; D.orig = { anc: D.mode === 4 ? D.orig.anc : anc, dx, dy }; fermeFen(); return defOrigine(anc, dx, dy); }
  if (f === 'run') { const o = $('fOrig').checked, mg = $('fMarge').checked, mode = b.dataset.mode; D.asp = $('fAsp').checked; fermeFen(); if (o) defOrigine(D.orig.anc, D.orig.dx, D.orig.dy); if (mode === 'Margin' || mg) { R.apresMarge = mode === 'Run'; return marge(); } return lancerFichier(); }
  if (f === 'sel') { if (!selD) return info('Choisissez un fichier dans « Distant ».'); if (enTache()) return info('Tâche en cours.'); D.cur = selD; garde(); prevoir(); listeLignes(); fermeFen(); R.page = 'File'; page(); return msg(`Fichier sélectionné : ${D.cur}`); }
  if (f === 'eff') { selD = ''; return fenetreFichiers(); }
  if (f === 'supD') { if (!selD) return info('Choisissez un fichier.'); if (selD === D.cur && enTache()) return info('Fichier en cours d’exécution.'); delete D.sd[selD]; if (D.cur === selD) { D.cur = ''; prevoir(); listeLignes(); } selD = ''; garde(); return fenetreFichiers(); }
  if (f === 'ren') { if (!selD) return info('Choisissez un fichier.'); const i = document.createElement('input'); i.value = selD; i.setAttribute('aria-label', 'Nouveau nom'); const ok = document.createElement('button'); ok.className = 'mb'; ok.textContent = 'Ok'; ok.dataset.f = 'renOk'; const p = $('fInfo'); p.textContent = ''; p.append(i, ok); i.style.cssText = 'height:34px;margin-right:6px'; i.id = 'renNom'; i.focus(); return; }
  if (f === 'renOk') { const n = $('renNom').value.trim().replace(/[\\/]/g, '-'); if (!n || D.sd[n] !== undefined) return info('Nom invalide ou déjà pris.'); D.sd[n] = D.sd[selD]; delete D.sd[selD]; if (D.cur === selD) D.cur = n; selD = n; garde(); return fenetreFichiers(); }
  if (f === 'env' || f === 'envSel') { if (!selL) return info('Choisissez un fichier dans « Local ».'); if (f === 'envSel' && enTache()) return info('Tâche en cours.'); D.sd[selL] = D.progs[selL]; selD = selL; if (f === 'envSel' || D.cur === selL) { D.cur = selL; prevoir(); listeLignes(); } garde(); if (f === 'envSel') { fermeFen(); R.page = 'File'; page(); return msg(`${selL} téléversé et sélectionné.`); } return fenetreFichiers(); }
});
$('modal').addEventListener('keydown', e => { if (e.key === 'Escape') fermeFen(); });
function lancerFichier() { const t = fichier(); if (t === null) return msg('Sélectionnez d’abord un fichier (icône Fichier en bas).'); lancer(t, false); }

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixeSelD = v => { selD = v; };

export { fenetreFichiers, fenetreLancer, fenetreOrigine, fenetreValeur, fixeSelD, lancerFichier };
