// Centre d'usinage VMC — Démarrage
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import VMC from '../vmc-core.js';
import { creeZones } from '../commun/zones.js';
import { surveille } from '../commun/vue3d.js';
import { $, C, CLE, MAG } from './base.js';
import { D, fixeD } from './donnees.js';
import { R, ed, mdiEd, piece } from './etat.js';
import { cam, cv, fixeG, fixeSale, meshTraj, prepGL, scene } from './vue3d.js';
import { va } from './manuel.js';
import { avance } from './cycle.js';
import { boucle } from './boucle.js';
import { tout } from './ecran.js';
import { prevoir, progOuvert, soft, touche } from './touches-ecran.js';
import { fonction, mode } from './pupitre.js';
import { brutNeuf, pageBrut } from './atelier.js';
import { chargeOutils, pageAide } from './atelier-outils.js';

/* ---------- Démarrage ---------- */
surveille(cv, () => fixeSale(true), () => { prepGL(); scene(); meshTraj(); });
window.__vmc = { R, D: () => D, cam, vue: () => { fixeSale(true); }, piece: () => piece, touche, soft, avance, va, mode: v => mode(v), fonction: f => fonction(f), ed: () => ed, mdiEd: () => mdiEd, VMC, tout };
function demarre() {
  try { const x = JSON.parse(localStorage.getItem(CLE)); if (x && x.progs && x.ofs && x.wcs) fixeD({ ...D, ...x }); } catch {}
  chargeOutils(); R.pos = (D.pos || C.allumage).slice(); R.tool = MAG.find(t => t.n === D.outil) || null; if (!D.progs[D.cur]) D.cur = Object.keys(D.progs).sort()[0] || '';
  if (D.cur) progOuvert(D.cur); mdiEd.charge('O0000'); try { prepGL(); } catch (e) { fixeG(null); $('dro').textContent = 'Vue 3D indisponible.'; console.warn(e); } brutNeuf(); scene(); prevoir(); pageBrut(); pageAide();
  document.querySelector('.onglets [data-o=guide]').setAttribute('aria-selected', 'true'); tout(); requestAnimationFrame(boucle);
}
demarre();
creeZones([['cn', 'Écran'], ['op', 'Pupitre'], ['mpg', 'Manivelle'], ['atelier', 'Guide']]);
