// Centre d'usinage VMC — État de la machine
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import VMC from '../vmc-core.js';
import { C, WCS } from './base.js';
import { D } from './donnees.js';

/* ---------- État de la machine ---------- */
const modalVide = () => ({ wcs: 54, len: false, h: 0, d: 0, abs: true, mot: 0, plane: 17, f: 0, fpm: true, inch: false, comp: 40, n: 0, prg: 0, shift: null });
const MODES = ['EDIT', 'MEM', 'MDI', 'DNC', 'MPG', 'JOG', 'RAPID', 'ZRN'], MANU = ['MPG', 'JOG', 'RAPID', 'ZRN'], RAP = [.05, .25, .5, 1];
const AFF_MODE = { EDIT: 'EDIT', MEM: 'MEM', MDI: 'MDI', DNC: 'RMT', MPG: 'HND', JOG: 'JOG', RAPID: 'JOG', ZRN: 'REF' };
const R = { porte: false,
  on: false, urg: true, mode: 'EDIT', page: 'POS', sous: { POS: 'ABS', PROG: 'PROG', OFS: 'CORRECT', MSG: 'ALARME', GRAPH: 'XY', SYS: 'SYS', HELP: '' },
  etat: 'repos', pos: C.allumage.slice(), ref: [false, false, false], zeroOn: C.allumage.slice(), rel: [0, 0, 0],
  tool: null, broche: 0, S: 0, arros: false, F: 0, modal: modalVide(), alarmes: [], histo: [], warn: [], msg: '',
  sbk: false, bdt: false, ops: false, drn: false, mlk: false, zlk: false, mst: false, poff: false, air: false, autc: true, flush: false, lampe: false, chip: 0, otrel: false, protect: false, shift: false, mag: 1,
  axe: 2, hAxe: 2, hMul: 0.01, ovr: 10, rov: 3, sov: 100, virt: null, zl: 0,
  ev: null, i: 0, l: 0, dw: 0, mdi: false, ligne: -1, temps: 0, jog: 0, rapide: false, retour: -1, contact: false, vit: 1,
  ofsCur: [1, 0], wcsCur: [1, 0], setCur: 0, texte: false
};
let piece = null, ed = new VMC.Editeur(''), mdiEd = new VMC.Editeur('');
const reg = (t, n) => +(D.ofs[t][n] || 0);
const decal = () => { const e = D.wcs[0], o = {}; WCS.forEach(g => o[g] = D.wcs[g].map((v, k) => v + e[k])); return o; };
const offActif = () => { const m = R.modal, w = decal()[m.wcs] || [0, 0, 0], s = m.shift || [0, 0, 0]; return [w[0] + s[0], w[1] + s[1], w[2] + s[2] + (m.len ? reg('h', m.h) + reg('hw', m.h) : 0)]; };
const machAff = () => R.pos.map((p, k) => R.ref[k] ? p : p - R.zeroOn[k]);
const base = () => R.virt || machAff(); // pendant un cycle MLK ou ZLK, les positions affichées suivent le programme
const absAff = () => { const o = offActif(), m = base(); return m.map((p, k) => p - o[k]); };
const relAff = () => base().map((p, k) => p - R.rel[k]);
const reel = () => VMC.reel(R.tool); // outil réel, usure comprise
const Lout = () => R.tool ? reel().L : 0;
const loc = (p, L = Lout()) => { const c = VMC.coin(D.brut); return [p[0] - c[0], p[1] - c[1], p[2] - L - c[2]]; };
const enMarche = () => R.etat === 'marche' || R.etat === 'pause';

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixePiece = v => { piece = v; };

export { AFF_MODE, Lout, MANU, MODES, R, RAP, absAff, decal, ed, enMarche, fixePiece, loc, machAff, mdiEd, modalVide, piece, reel, reg, relAff };
