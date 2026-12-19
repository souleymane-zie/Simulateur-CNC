// Fraiseuse de bureau type Carvera — Menus déroulants (contenu relevé dans makera.kv, libellés de fr.po)
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import { $, AX, K, f3 } from './base.js';
import { ico } from './icones.js';
import { D, R, garde } from './donnees.js';
import { journal, msg, refus } from './messages.js';
import { lancer } from './programmes.js';
import { defPos, deverrouiller, envoyer } from './commandes.js';
import { bandeau } from './bandeau.js';
import { fenetreValeur } from './fenetres.js';
import { page, tout } from './pages.js';

/* ---------- Menus déroulants (contenu relevé dans makera.kv, libellés de fr.po) ---------- */
let menuDe = '';
function ouvreMenu(id, el) {
  const m = $('menu'); if (!m.hidden && menuDe === id) return fermeMenu(); menuDe = id; m.innerHTML = MENUS[id](); m.hidden = false;
  const c = $('ctl').getBoundingClientRect(), r = el.getBoundingClientRect(), w = Math.min(230, c.width - 10);
  m.style.width = w + 'px'; m.style.left = Math.max(5, Math.min(r.left - c.left, c.width - w - 5)) + 'px'; m.style.top = (r.bottom - c.top + 2) + 'px';
}
const fermeMenu = () => { $('menu').hidden = true; menuDe = ''; };
const lv = l => `<div class="lv">${l.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('')}</div>`;
const curs = (k, v, a, z) => `<div class="cur"><button data-m="${k}-">-</button><input type="range" min="${a}" max="${z}" step="10" value="${v}" data-m="${k}" aria-label="Échelle"><button data-m="${k}+">+</button></div>`;
const MENUS = {
  tEtat: () => `<button data-m="recent"${D.connu ? '' : ' disabled'}>${D.connu ? 'Machine simulée' : 'Connexion Récente'}</button><button data-m="wifi"${R.conn ? ' disabled' : ''}>WIFI...</button><button data-m="usb"${R.conn ? ' disabled' : ''}> USB...</button><button data-m="unlock">Déverrouiller</button><button data-m="deco"${R.conn ? '' : ' disabled'}>Déconnecter</button>`,
  tX: () => axe('X'), tY: () => axe('Y'), tZ: () => axe('Z') + `<div class="hint">Niv. Auto</div>${lv([['max :', '0.000']])}<button data-m="clear">Effacer</button>`,
  tA: () => axe('A') + `<button data-m="shrink" title="Réduire les coordonnées mécaniques en fonction du reste de 360">Réduire</button><button data-m="fastA">Dépl. Rapide</button>`,
  tAv: () => `<div class="hint">État Av.</div>${lv([['Éch.:', R.ovF + ' %'], ['Cible:', Math.round(R.cible || 0)]])}<div class="hint">Éch. Vit.</div>${curs('ovF', R.ovF, 50, 200)}<button data-m="ovF0">Réinitialiser</button>`,
  tBr: () => `<div class="hint">État Broche</div>${lv([['Éch.:', R.ovS + ' %'], ['Cible:', R.broche ? R.S : 0], ['Temp :', R.temp.toFixed(1) + ' °C']])}<div class="hint">Asp. Auto</div><label class="inter"><span>Aspiration</span><input type="checkbox" data-m="asp"${D.asp ? ' checked' : ''}></label><div class="hint">Auto ExtOut</div><label class="inter"><span>Sortie ext.</span><input type="checkbox" data-m="ext"${D.ext ? ' checked' : ''}></label><div class="hint">Éch. RPM</div>${curs('ovS', R.ovS, 50, 200)}<button data-m="ovS0">Réinitialiser</button>`,
  tOu: () => `<div class="hint">État Outil</div>${lv([['TLO :  ', R.tool && R.tool.n > 0 ? f3(D.tlo[R.tool.n] ?? K.reel(R.tool).L) : '0.000'], ['Sonde :  ', '4.10v']])}<select data-m="chg" aria-label="Changer"><option>Changer...</option><option value="0">Probe</option>${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">Tool: ${n}</option>`).join('')}</select><button data-m="calib">Calibrer</button><button data-m="drop">Libérer</button><select data-m="setT" aria-label="Définir"><option>Définir...</option><option>Empty</option><option>Probe</option>${[1, 2, 3, 4, 5, 6].map(n => `<option>Tool: ${n}</option>`).join('')}</select>`,
  tLa: () => `<div class="hint">État du Laser</div>${lv([['éch.:', '100 %']])}<div class="hint">Activer le Laser</div><label class="inter"><span>Laser (non simulé)</span><input type="checkbox" disabled></label><div class="hint">Test du Laser</div><label class="inter"><span>Test</span><input type="checkbox" disabled></label><div class="hint">Éch. Puis.</div>${curs('laser', 100, 10, 100)}`,
  tFn: () => `<div class="icones">${[['file', 'Basculer vers l’interface de prévisualisation des fichiers', 'pFile'], ['move', 'Basculer vers l’interface de contrôle manuel', 'pCtl'], ['diagnose', 'Diagnostic de l’état de l’appareil', 'ns'], ['wifi', 'Configuration WiFi', 'ns'], ['pairing', 'Appariement de la Sonde Sans Fil', 'ns'], ['upgrade', 'Mise à jour du logiciel et du firmware', 'ns'], ['language', 'sélection de la langue', 'ns'], ['configure', 'Réglage des paramètres', 'ns']].map(([i, t, a]) => `<button data-m="${a}" title="${t}" aria-label="${t}">${ico(i)}</button>`).join('')}</div>`
};
const axe = a => `<div class="hint">Origine ${a}</div><button data-m="zero" data-a="${a}">${a} = 0</button><button data-m="set" data-a="${a}">${a} =...</button>`;
$('menu').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset.m, a = b.dataset.a;
  const ech = (r, d) => { R[r] = Math.max(50, Math.min(200, R[r] + d)); journal(r === 'ovF' ? `M220 S${R[r]}` : `M223 S${R[r]}`); $('menu').innerHTML = MENUS[menuDe](); bandeau(); };
  if (k === 'usb' || k === 'wifi' || k === 'recent') { fermeMenu(); return connecter(k === 'wifi' ? 'WiFi' : 'USB'); }
  if (k === 'deco') { fermeMenu(); R.conn = ''; R.etat = 'N/A'; msg('Déconnecté.'); return tout(); }
  if (k === 'unlock') { fermeMenu(); return deverrouiller(); }
  if (k === 'zero') { fermeMenu(); return defPos(AX.indexOf(a), 0); }
  if (k === 'set') { fermeMenu(); return fenetreValeur(a); }
  if (k === 'clear') { fermeMenu(); return msg('Aucune donnée de nivellement (nivellement non simulé).'); }
  if (k === 'shrink') { fermeMenu(); const e = refus(); if (e) return msg(e); const v = ((R.a % 360) + 360) % 360, d = v - R.a; R.a = v; D.wcs[3] += d; journal('G92.4 A0'); garde(); return tout(); }
  if (k === 'fastA') { fermeMenu(); return fenetreValeur('A', true); }
  if (k === 'ovF-' || k === 'ovF+') return ech('ovF', k.endsWith('+') ? 10 : -10); if (k === 'ovS-' || k === 'ovS+') return ech('ovS', k.endsWith('+') ? 10 : -10);
  if (k === 'ovF0' || k === 'ovS0') return ech(k.slice(0, 3), 100 - R[k.slice(0, 3)]);
  if (k === 'calib') { fermeMenu(); return envoyer('M491'); }
  if (k === 'drop') { fermeMenu(); return outilMDI(-1); }
  if (k === 'pFile' || k === 'pCtl') { fermeMenu(); R.page = k === 'pFile' ? 'File' : 'Control'; return page(); }
  if (k === 'ns') { fermeMenu(); return msg('Fonction du logiciel non reproduite dans le simulateur.'); }
});
$('menu').addEventListener('change', e => { const t = e.target, k = t.dataset.m;
  if (k === 'ovF' || k === 'ovS') { R[k] = +t.value; journal(k === 'ovF' ? `M220 S${R[k]}` : `M223 S${R[k]}`); bandeau(); }
  if (k === 'asp' || k === 'ext') { D[k] = t.checked; garde(); msg(k === 'asp' ? 'Aspiration automatique : sans effet dans le simulateur.' : 'Sortie externe : sans effet dans le simulateur.'); }
  if (k === 'chg' && t.value !== 'Changer...') { fermeMenu(); outilMDI(+t.value); }
  if (k === 'setT' && t.value !== 'Définir...') { fermeMenu(); msg('« Définir... » (M493.2, numéro d’outil sans changement) : non simulé.'); }
});
function outilMDI(n) { const e = refus(); if (e) return msg(e); if (!R.ref) return msg('Faites d’abord « Origine ».'); if ((R.tool ? R.tool.n : -1) === n) return msg(n < 0 ? 'La broche est déjà vide.' : `T${n} est déjà en broche.`); journal(`M6T${n}`); lancer(`M6 T${n}`, true); }
document.addEventListener('pointerdown', e => { const c = /** @type {Element} */ (e.target); if (!$('menu').hidden && !c.closest('#menu') && !c.closest('#haut')) fermeMenu(); });
function connecter(type) {
  if (!R.on) return msg('Aucune machine détectée : mettez la machine sous tension (interrupteur sous la vue 3D).');
  R.conn = type; D.connu = true; R.etat = R.alarme ? 'Alarm' : 'Idle'; journal(`Connecté (${type})`, 'rep'); msg(`Connecté en ${type}.${R.ref ? '' : ' Faites « Origine » dans la page Commande.'}`); garde(); tout();
}

export { fermeMenu, ouvreMenu };
