// Tour GSK 980TDc — État de la machine
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import CNC from '../engine.js';
import TOUR from '../tour-core.js';
import { C, TUR } from './base.js';
import { D } from './donnees.js';

/* ---------- État de la machine ---------- */
const modalVide = () => ({ mot: 0, f: 0, fpm: true, css: false, smax: 0, d: 0, n: 0, prg: 0, inch: false, shift: null, wcs: 54 });
const MODES = [['EDIT', 'EDIT', 'édition'], ['AUTO', 'AUTO', 'automatique'], ['MDI', 'MDI', 'saisie directe'], ['REF', 'MACHINE ZERO', 'origine machine'], ['MPG', 'MPG', 'manivelle'], ['JOG', 'MANUAL', 'manuel'], ['PZR', 'PROGRAM ZERO', 'zéro programme']];
const MANU = ['REF', 'MPG', 'JOG', 'PZR'], RAP = [.05, .25, .5, 1], AFF = { EDIT: 'EDIT', AUTO: 'AUTO', MDI: 'MDI', REF: 'REF', MPG: 'MPG', JOG: 'JOG', PZR: 'PZR' };
const R = { porte: false,
  on: false, urg: true, mode: 'EDIT', page: 'POS', sous: { POS: 0, PRG: 'PROG', OFT: 'GEOM', ALM: 'AL', SET: 0, PAR: 0, DGN: 0, GRA: 0 },
  etat: 'repos', pos: C.allumage.slice(), ref: [false, true, false], zeroOn: C.allumage.slice(), rel: [0, 0, 0],
  tool: TUR[0], broche: 0, S: 0, arros: false, lub: false, F: 0, modal: modalVide(), alarmes: [], histo: [], warn: [], msg: '',
  sbk: false, bdt: false, ops: false, drn: false, mlk: false, mst: false, ins: true, hyd: false, ovr: 10, rov: 1, sov: 100, hAxe: 0, hMul: 0.01,
  ev: null, i: 0, l: 0, dw: 0, idx: 0, mdi: false, ligne: -1, temps: 0, jog: 0, axe: 0, rapide: false, retour: -1, vit: 1, virt: null,
  ofsCur: 1, setCur: 0, dirCur: 0, tAng: 0, bAng: 0, copeau: 0
};
let piece = null, tx = new TOUR.Texte(''), mdiTx = new TOUR.Texte('');
const ofs = (t, n) => (D.ofs[t][n] || [0, 0, 0, 0]);
const tofs = n => n ? [ofs('g', n)[0] + ofs('w', n)[0], ofs('g', n)[1] + ofs('w', n)[1]] : [0, 0];
const offActif = () => { const u = tofs(R.modal.d), s = R.modal.shift || [0, 0, 0]; return [u[0] + s[0], 0, u[1] + s[2]]; };
const machAff = () => R.pos.map((p, k) => R.ref[k] ? p : p - R.zeroOn[k]);
const base = () => R.virt || machAff();
const absAff = () => { const o = offActif(), m = base(); return m.map((p, k) => p - o[k]); };
const relAff = () => base().map((p, k) => p - R.rel[k]);
const loc = (p, t = R.tool) => TOUR.pointe(p, t, D.brut); // pointe réelle, usure comprise
const enMarche = () => R.etat === 'marche' || R.etat === 'pause';
const tcode = () => 'T' + String(R.tool.n).padStart(2, '0') + String(R.modal.d).padStart(2, '0');
const tr = () => Math.round(Math.min(C.smax, CNC.rpm({ s: R.S, css: R.modal.css, smax: R.modal.smax }, Math.abs(loc(R.pos)[0]))) * R.sov / 100);

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixePiece = v => { piece = v; };

export { AFF, MANU, MODES, R, RAP, absAff, base, enMarche, fixePiece, loc, machAff, mdiTx, modalVide, ofs, piece, relAff, tcode, tofs, tr, tx };
