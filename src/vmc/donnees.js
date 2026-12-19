// Centre d'usinage VMC — Données conservées
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import VMC from '../vmc-core.js';
import { BRUTS, EXEMPLES } from '../data.js';
import { sauvegarde } from '../commun/page.js';
import { C, CLE, MAG0, WCS, copy } from './base.js';
import { R } from './etat.js';

/* ---------- Données conservées ---------- */
function defaut() {
  const progs = {}; for (const [, t] of EXEMPLES.fraise) progs[VMC.numero(t)] = t.replace(/\r/g, '');
  const z = () => [0, 0, 0], wcs = { 0: z() }; WCS.forEach(g => wcs[g] = z());
  return { progs, cur: '0101', ofs: { h: {}, hw: {}, d: {}, dw: {} }, wcs, brut: { ...BRUTS.fraise }, micron: false, pos: C.allumage.slice(), outil: 0, pieces: 0, outils: copy(MAG0) };
}
let D = defaut();
const garde = sauvegarde(CLE, () => D, D => { D.pos = R.pos.map(v => +v.toFixed(4)); D.outil = R.tool ? R.tool.n : 0; });

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixeD = v => { D = v; };

export { D, defaut, fixeD, garde };
