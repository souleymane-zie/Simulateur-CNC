// Fraiseuse de bureau type Carvera — Démarrage
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import { creeZones } from '../commun/zones.js';
import { $, C, CLE, K, copy } from './base.js';
import { D, R, brutNeuf, fixeD, outilN, piece } from './donnees.js';
import { cam, cv, fixeG, fixeSale, prepGL, scene } from './vue3d.js';
import { avance, lancer, prevoir } from './programmes.js';
import { envoyer, jog } from './commandes.js';
import { AP, fixeApSale, listeLignes } from './fichier.js';
import { page, tout } from './pages.js';
import { boucle } from './boucle.js';
import { pageBrut, pageFic } from './atelier.js';
import { pageAide } from './guide.js';

/* ---------- Démarrage ---------- */
const obs = new ResizeObserver(() => { fixeSale(true); fixeApSale(true); }); obs.observe(cv); obs.observe($('apercu'));
cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { prepGL(); scene(); });
window.__carvera = { R, D: () => D, cam, AP, piece: () => piece, vue: () => { fixeSale(true); }, lancer, avance, jog, tout, envoyer };
function demarre() {
  try { const x = JSON.parse(localStorage.getItem(CLE)); if (x && x.progs && x.wcs) fixeD({ ...D, ...x }); } catch {}
  if (!D.sd) D.sd = copy(D.progs); if (D.cur && D.sd[D.cur] === undefined) D.cur = ''; if (!D.orig) D.orig = { anc: 1, dx: 10, dy: 10 }; if (D.progs[D.loc] === undefined) D.loc = Object.keys(D.progs).sort()[0];
  D.outils = K.changeurValide(D.outils) || copy(K.OUTILS);
  R.pos = (D.pos || C.allumage).slice(); R.a = D.a || 0; R.tool = outilN(D.outil);
  try { prepGL(); } catch (e) { fixeG(null); $('dro').textContent = 'Vue 3D indisponible.'; console.warn(e); }
  brutNeuf(); scene(); prevoir(); listeLignes(); pageBrut(); pageFic(); pageAide(); page(); tout(); requestAnimationFrame(boucle);
}
demarre();
creeZones([['ctl', 'Logiciel de pilotage'], ['atelier', 'Guide et atelier']]);
