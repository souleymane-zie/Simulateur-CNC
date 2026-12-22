// Tour GSK 980TDc — Démarrage
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import TOUR from '../tour-core.js';
import { creeZones } from '../commun/zones.js';
import { surveille } from '../commun/vue3d.js';
import { $, C, CLE, TUR } from './base.js';
import { D, fixeD } from './donnees.js';
import { R, mdiTx, piece, tx } from './etat.js';
import { cam, cv, fixeG, fixeSale, meshTraj, prepGL, scene } from './vue3d.js';
import { va } from './manuel.js';
import { avance } from './cycle.js';
import { boucle } from './boucle.js';
import { tout } from './ecran.js';
import { prevoir, progOuvert, tape, touche } from './clavier.js';
import { fonction, mode } from './pupitre.js';
import { brutNeuf, pageBrut } from './atelier.js';
import { chargeOutils, pageAide } from './atelier-outils.js';

/* ---------- Démarrage ---------- */
surveille(cv, () => fixeSale(true), () => { prepGL(); scene(); meshTraj(); });
window.__tour = { R, D: () => D, cam, vue: () => { fixeSale(true); }, piece: () => piece, touche, tape, avance, va, mode: v => mode(v), fonction: f => fonction(f), tx: () => tx, mdiTx: () => mdiTx, TOUR, tout };
function demarre() {
  try { const x = JSON.parse(localStorage.getItem(CLE)); if (x && x.progs && x.ofs) fixeD({ ...D, ...x }); } catch {}
  chargeOutils(); R.pos = (D.pos || C.allumage).slice(); R.tool = TUR.find(t => t.n === D.outil) || TUR[0]; R.tAng = -(R.tool.n - 1) * Math.PI / 2; if (!D.progs[D.cur]) D.cur = Object.keys(D.progs).sort()[0] || '';
  if (D.cur) progOuvert(D.cur); try { prepGL(); } catch (e) { fixeG(null); $('dro').textContent = 'Vue 3D indisponible.'; console.warn(e); } brutNeuf(); prevoir(); pageBrut(); pageAide();
  document.querySelector('.onglets [data-o=guide]').setAttribute('aria-selected', 'true'); tout(); requestAnimationFrame(boucle);
}
demarre();
creeZones([['cn', 'Écran'], ['op', 'Pupitre'], ['mpg', 'Manivelle'], ['atelier', 'Guide']]);
