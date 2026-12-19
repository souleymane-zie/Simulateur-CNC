// Fraiseuse de bureau type Carvera — Données conservées
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import { C, CLE, K, copy } from './base.js';
import { G, fixeSale, meshMatiere } from './vue3d.js';

/* ---------- Données conservées ---------- */
const NOMS = ['plaque-3-axes.nc', 'six-pans-4-axes.nc'];
function defaut() {
  const progs = {}; K.EXEMPLES.forEach(([, t], i) => progs[NOMS[i]] = t);
  return { progs, sd: copy(progs), cur: '', loc: NOMS[0], dates: {}, mode: 3, b3: { ...K.BRUTS.plat }, b4: { forme: 'rond', ...K.BRUTS.rond, c: 30 }, wcs: [0, 0, 0, 0], outils: copy(K.OUTILS), tlo: {}, pos: C.allumage.slice(), a: 0, outil: -1, pieces: 0, pieces4: 0, connu: false, asp: false, ext: false, orig: { anc: 1, dx: 10, dy: 10 } };
}
let D = defaut();
// États affichés tels quels par le logiciel (non traduits) ; couleurs de STATECOLOR (Controller.py)
const COUL = { Idle: '#3498db', Run: '#229954', Tool: '#229954', Alarm: '#e74c3c', Home: '#f7dc6f', Hold: '#229954', Wait: '#f7dc6f', Pause: '#3498db', 'N/A': '#9b9b9b' };
const R = { on: false, conn: '', ref: false, etat: 'N/A', pos: C.allumage.slice(), a: 0, tool: null, broche: 0, S: 10000, alarme: '', msg: '', capot: false, temp: 25,
  ev: null, alarmeProg: null, i: 0, l: 0, dw: 0, chg: 0, ovF: 100, ovS: 100, vit: 1, jog: null, home: 0, contact: false, temps: 0, mdi: false, page: 'File', fCour: 0, cible: 0, avReel: 0 };
const garde = () => { try { D.pos = R.pos.map(v => +v.toFixed(4)); D.a = +R.a.toFixed(4); D.outil = R.tool ? R.tool.n : -1; localStorage.setItem(CLE, JSON.stringify(D)); } catch {} };
/** @returns {any} brut monté : bloc { x, y, z } en 3 axes, barre { forme, d ou c, l } en 4 axes */
const brut = () => D.mode === 4 ? D.b4 : D.b3;
const MAG = () => D.outils, outilN = n => MAG().find(t => t.n === n) || null;
const reel = () => K.reel(R.tool), Lout = () => R.tool ? reel().L : 0;
const tip = (p = R.pos) => [p[0], p[1], p[2] - Lout()];
// Pointe (machine) → repère de la matière : 3 axes, coin avant gauche du dessus du brut ; 4 axes, face du mandrin et axe
const loc = q => { if (D.mode === 4) return K.local4(q); const c = K.coin(D.b3); return [q[0] - c[0], q[1] - c[1], q[2] - c[2]]; };
const travail = () => { const t = tip(), w = D.wcs; return [t[0] - w[0], t[1] - w[1], t[2] - w[2], R.a - w[3]]; };
const enTache = () => !!R.ev && ['Run', 'Pause', 'Hold', 'Tool'].includes(R.etat);
let piece = null;
function brutNeuf() { const b = brut(); piece = D.mode === 4 ? new CNC.Rotatif(b.forme === 'carre' ? { c: b.c, l: b.l } : { d: b.d, l: b.l }) : new CNC.Bloc(b); if (G) { meshMatiere(); G.cop && G.cop.vide(); } fixeSale(true); }

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixeD = v => { D = v; };

export { COUL, D, Lout, MAG, R, brut, brutNeuf, defaut, enTache, fixeD, garde, loc, outilN, piece, reel, tip, travail };
