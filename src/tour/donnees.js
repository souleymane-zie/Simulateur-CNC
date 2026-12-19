// Tour GSK 980TDc — Données conservées
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import VMC from '../vmc-core.js';
import { BRUTS } from '../data.js';
import { sauvegarde } from '../commun/page.js';
import { C, CLE, EXT, TUR0, copy } from './base.js';
import { R } from './etat.js';

/* ---------- Données conservées ---------- */
function defaut() {
  const progs = {}; for (const [, t] of EXT()) progs[VMC.numero(t)] = t.replace(/\r/g, '');
  return { progs, cur: Object.keys(progs).sort()[0], ofs: { g: {}, w: {} }, brut: { ...BRUTS.tour }, micron: false, prot: false, pos: C.allumage.slice(), outil: 1, ofsNo: 0, pieces: 0, outils: copy(TUR0) };
}
let D = defaut();
const garde = sauvegarde(CLE, () => D, D => { D.pos = R.pos.map(v => +v.toFixed(4)); D.outil = R.tool.n; D.ofsNo = R.modal.d; });

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixeD = v => { D = v; };

export { D, defaut, fixeD, garde };
