// Tour GSK 980TDc — Pupitre — Pupitre opérateur du 980TDc
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import SON from '../son.js';
import TOUR from '../tour-core.js';
import { $ } from './base.js';
import { D, garde } from './donnees.js';
import { MANU, MODES, R, enMarche, modalVide, tcode } from './etat.js';
import { EMG, msg, pret, refus, reset } from './alarmes.js';
import { manuel } from './manuel.js';
import { depart, indexe } from './cycle.js';
import { affiche, tout } from './ecran.js';
import { softG } from './clavier.js';
import { grain, reflet, vis } from '../commun/relief.js';

/* ---------- Pupitre ---------- */
/* ---------- Pupitre opérateur du 980TDc ----------
   Dessin de 1200 × 455 relevé sur la photo docs/photos/gsk-980tdc-pupitre.jpg : touches logicielles, modes, fonctions,
   axes, broche et avances, puis bande du bas (arrêt d'urgence et deux paires de boutons rouge et vert). Sans logo. */
// Bandes : x, y, w, h sur le pupitre entier ; n : partie montrée quand les bandes sont empilées (téléphone), avec des touches assez grandes pour le doigt
const GR = [{ id: 'pS', x: 0, y: 0, w: 614, h: 60, n: [34, 0, 538, 60] }, { id: 'pA1', x: 0, y: 60, w: 309, h: 140, n: [16, 60, 293, 118] }, { id: 'pA2', x: 309, y: 60, w: 305, h: 140, n: [309, 60, 293, 118] },
  { id: 'pB1', x: 614, y: 0, w: 246, h: 200, n: [614, 4, 240, 174] }, { id: 'pB2', x: 860, y: 0, w: 340, h: 200, n: [866, 4, 322, 174] }, { id: 'pC', x: 0, y: 222, w: 1200, h: 233, n: [20, 262, 850, 168] }];
const PW = 1200, PH = 455, at = (x, y, w, h) => `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px`;
// Pictogrammes simplifiés (viewBox 24 × 16, trait sombre)
const ICP = { EDIT: 'M3 2h18v12H3z M8 12l1-3 6-6 2 2-6 6z', AUTO: 'M12 3a5 5 0 1 1-5 5 M7 3v5h5 M12 6a2 2 0 1 0 .1 0', MDI: 'M4 2h12v12H4z M7 5h6v6H7z M18 6l3 2-3 2', REF: 'M12 2v12 M6 8h12 M12 8m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M2 14l3-3',
  MPG: 'M12 8m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0 M12 8m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0', JOG: 'M5 12c0-5 2-8 5-8s2 4 5 4 4-2 6 0 M5 12h14', PZR: 'M2 8h8 M7 5l3 3-3 3 M17 8m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M17 4v8 M13 8h8', TRIAL: 'M8 8m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0 M15 3h7 M15 7h7 M15 11h5',
  sbk: 'M3 3h9v10H3z M14 8h7 M18 5l3 3-3 3', bdt: 'M3 3h9v10H3z M4 12l7-8 M14 8h7 M18 5l3 3-3 3', mlk: 'M3 3h7v10H3z M5 6l3 4 M8 6l-3 4 M12 8h8 M17 5l3 3-3 3', mst: 'M4 13l4-9 M8 13l4-9 M14 4h7v9h-7z', drn: 'M2 8c2-4 4-4 6 0s4 4 6 0 M15 8h6 M18 5l3 3-3 3', ops: 'M3 3h11v10H3z M8.5 8m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0 M16 8h5',
  pas: 'M2 12h4V4h4v8h4', cool: 'M3 3h7v4H3z M10 4h6l2 3 M18 9l-1 3 M20 10l-1 3 M16 10l-1 3', lub: 'M12 2c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z', tool: 'M8 8m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0 M8 3v10 M3 8h10 M15 3l6 6 M15 13l6-6',
  broche: 'M2 4h8v8H2z M10 6h4v4h-4', bro2: 'M1 5h6v6H1z M7 6.5h3v3H7', ond2: 'M1 7l1.5-3 1.5 3 1.5-3 1.5 3 1.5-3 1.5 3', ori: 'M12 8m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0 M12 2v6', onde: 'M2 6l2-4 2 4 2-4 2 4 2-4 2 4', start: 'M4 3h16v10H4z M8 3v10 M16 3v10 M10 8h4 M12 6l2 2-2 2', hold: 'M4 4h16l-8 9z M10 6h4',
  fleche: 'M12 2 6 8h4v6h4V8h4z', tourne: 'M18 8a6 6 0 1 1-2-4.5 M18 2v4h-4' };
const icP = (k, extra = '') => ICP[k] ? `<svg class="ic" viewBox="0 0 24 16" aria-hidden="true"><path d="${ICP[k]}"/>${extra}</svg>` : '';
const MODEK = [['EDIT', 'EDIT'], ['AUTO', 'AUTO'], ['MDI', 'MDI'], ['REF', 'MACHINE<br>ZERO'], ['MPG', 'MPG'], ['JOG', 'MANUAL'], ['PZR', 'PROGRAM<br>ZERO'], ['TRIAL', 'MPG<br>TRIAL CUT']];
const FONC = [['sbk', 'SINGLE', 'bloc à bloc'], ['bdt', 'SKIP', 'saut des blocs /'], ['mlk', 'MACHINE<br>LOCK', 'axes bloqués'], ['mst', 'M.S.T LOCK', 'M S T ignorés'], ['drn', 'DRY', 'essai à vide'], ['ops', 'OPTIONAL<br>STOP', 'arrêt sur M01']];
const INCR = [['X1', 'F0'], ['X10', '25%'], ['X100', '50%'], ['X1000', '100%']];
// Droite : [code, inscription, pictogramme, aide] en 3 rangées de 5 ; null = emplacement vide
const DROITE = [[['cool', 'COOLING', 'cool', 'arrosage'], ['cw', 'S. CW', 'broche', 'broche sens horaire (M03)'], ['s+', 'S. OVERRIDE', 'bro2', 'broche +10 %', '%+'], ['f+', 'F. OVERRIDE', 'ond2', 'avance + 10 %', '%+'], ['start', 'CYCLE START', 'start', 'départ cycle']],
  [['lub', 'LUBRICATING', 'lub', 'graissage'], ['stp', 'S. STOP', 'broche', 'arrêt broche'], ['ori', 'ORIENTATION', 'ori', 'orientation broche'], ['f100', 'F. OVERRIDE', 'ond2', 'avance 100 %', '100%'], null],
  [['tool', 'T. CHANGE', 'tool', 'tourelle au poste suivant'], ['ccw', 'S. CCW', 'broche', 'broche sens anti-horaire (M04)'], ['s-', 'S. OVERRIDE', 'bro2', 'broche −10 %', '%−'], ['f-', 'F. OVERRIDE', 'ond2', 'avance −10 %', '%−'], ['hold', 'FEED HOLD', 'hold', 'arrêt d’avance']]];
// Axes 4 × 3 : [inscription, petit texte, axe, sens, rotation de la flèche] ; vue de l'opérateur, tourelle avant
/** @type {any[][][]} */
const AXES = [[['↖', '@Y', -1, 0, -45], ['−X', '@X', 0, -1, 0], ['↗', '@4th', -1, 0, 45], ['↻', '@C', -1, 0, 'c']], [['−Z', '@Z', 2, -1, -90], ['RAPID', '', 'R'], ['+Z', '', 2, 1, 90], ['C/S', '', -1, 0, 'cs']], [['↙', '', -1, 0, -135], ['+X', '', 0, 1, 180], ['↘', '', -1, 0, 135], ['↺', '', -1, 0, 'cc']]];
{
  const X10 = [48, 105, 163, 221, 279, 338, 396, 455, 514, 573];
const FOND = `<svg viewBox="0 0 1200 455"><rect width="1200" height="455" fill="#e3e3df"/><rect x="2" y="0" width="1196" height="200" rx="6" fill="url(#lPlaqueGsk)"/>${grain(2, 0, 1196, 200, 6, .2)}${reflet(2, 0, 1196, 200, 6)}<rect x="12" y="8" width="606" height="184" rx="4" fill="#c8cbc8"/>
    <rect x="626" y="8" width="230" height="184" rx="4" fill="#c8cbc8"/><rect x="866" y="8" width="326" height="184" rx="4" fill="#c8cbc8"/><rect x="0" y="222" width="1200" height="233" rx="6" fill="url(#lPlaqueGsk)"/><rect x="18" y="236" width="1150" height="205" rx="4" fill="#30353a"/>${grain(0, 222, 1200, 233, 6, .2)}${reflet(0, 222, 1200, 233, 6)}
    <rect x="18" y="236" width="1150" height="205" rx="4" fill="none" stroke="#00000055" stroke-width="2"/><rect x="19" y="237" width="1148" height="203" rx="4" fill="none" stroke="#ffffff10"/>
    ${[[14, 232], [1186, 232], [14, 445], [1186, 445], [600, 6], [14, 8], [1186, 8]].map(([x, y]) => vis(x, y, 4)).join('')}</svg>`;
  const H = { pS: '', pA1: '', pA2: '', pB1: '', pB2: '', pC: '' }, moitie = i => i < 5 ? 'pA1' : 'pA2';   // contenu de chaque bande ; colonnes 0 à 4 à gauche
  H.pS += `<div id="softP">${['◀', 'F1', 'F2', 'F3', 'F4', 'F5', '▶'].map((t, i) => `<button class="kg sk" data-sk="${i}" style="${at([67, 143, 222, 302, 382, 462, 538][i], 30, 56, 36)}" aria-label="${i === 0 ? 'Touche logicielle gauche' : i === 6 ? 'Touche logicielle droite' : 'Touche logicielle ' + t}">${t}</button>`).join('')}</div>`;
  H.pA1 += `<span class="seg7" style="${at(X10[0], 90, 52, 50)}"><small>GEAR/TOOL NO.</small><b id="sTool"></b></span>`;
  MODEK.forEach(([m, t], i) => { H[moitie(i + 1)] += `<button class="kg" data-m="${m}" style="${at(X10[i + 1], 90, 54, 50)}" aria-label="Mode ${t.replace('<br>', ' ')}">${icP(m)}<span>${t}</span></button>`; });
  H.pA2 += `<button class="kg" disabled data-keep="1" style="${at(X10[9], 90, 54, 50)}" aria-label="Touche sans inscription"></button>`;
  FONC.forEach(([f, t, a], i) => { H[moitie(i)] += `<button class="kg" data-f="${f}" style="${at(X10[i], 146, 54, 50)}" aria-label="${t.replace('<br>', ' ')} : ${a}">${icP(f)}<span>${t}</span></button>`; });
  INCR.forEach(([a, b], i) => { H[moitie(i + 6)] += `<button class="kg" data-i="${i}" style="${at(X10[i + 6], 146, 54, 50)}" aria-label="${a}, rapide ${b}"><span class="pas">${icP('pas')}${a}</span><span class="pas">${icP('onde')}${b}</span></button>`; });
  H.pB1 += `<div id="axes">${AXES.flat().map(([t, p, a, s, r], i) => { const x = [645, 704, 764, 824][i % 4], y = [35, 92, 148][Math.floor(i / 4)], st = at(x, y, 54, 50);
    if (a === 'R') return `<button class="kg" data-f="rapide" style="${st}" aria-label="RAPID : rapide en manuel">${icP('onde')}<span>RAPID</span></button>`;
    if (a < 0) return `<button class="kg" data-x="${t}" style="${st}" aria-label="${t === 'C/S' ? 'C/S' : 'Axe ' + (p || t) + ' absent'}">${typeof r === 'number' ? `<svg class="ic" viewBox="0 0 24 16" aria-hidden="true"><path d="${ICP.fleche}" transform="rotate(${r} 12 8)"/></svg>` : r === 'cs' ? '<span class="gros">C/S</span>' : `<svg class="ic" viewBox="0 0 24 16" aria-hidden="true"><path d="${ICP.tourne}" ${r === 'cc' ? 'transform="matrix(-1 0 0 1 24 0)"' : ''}/></svg>`}${p ? `<span>${p}</span>` : ''}</button>`;
    return `<button class="kg" data-a="${a}" data-s="${s}" style="${st}" aria-label="Axe ${t}"><svg class="ic" viewBox="0 0 24 16" aria-hidden="true"><path d="${ICP.fleche}" transform="rotate(${r} 12 8)"/></svg>${p ? `<span>${p}</span>` : ''}</button>`; }).join('')}</div>`;
  H.pB2 += `<div id="aux">${DROITE.flat().map((k, i) => { if (!k) return ''; const [f, t, ic, a, suf] = k, x = [898, 958, 1018, 1078, 1153][i % 5], y = [35, 92, 148][Math.floor(i / 5)];
    if (f === 'start' || f === 'hold') return `<button class="kg ${f === 'start' ? 'vert' : 'jaune'}" id="${f}" style="${at(x, y, 58, 50)}" aria-label="${t} : ${a}">${icP(ic)}<span>${t}</span></button>`;
    return `<button class="kg" ${/^[sf][+\-1]/.test(f) ? `data-o="${f}"` : `data-f="${f}"`} style="${at(x, y, 54, 50)}" aria-label="${t}${suf ? ' ' + suf : ''} : ${a}">${icP(ic, suf ? `<text x="24" y="12" text-anchor="end" style="font:700 9px Arial;fill:#333;stroke:none">${suf}</text>` : '')}<span>${t}</span></button>`; }).join('')}</div>`;
  // Bande du bas : arrêt d'urgence, puis rouge / vert (commande) et rouge / vert (groupe hydraulique, supposé)
  H.pC += `<button id="urg" style="${at(95, 345, 120, 120)}" aria-pressed="true" aria-label="Arrêt d’urgence"></button>`;
  H.pC += `<button class="lum rouge" id="off" style="${at(262, 345, 92, 92)}" aria-label="Arrêt de la commande (bouton rouge)"><i></i></button><button class="lum vert" id="on" style="${at(478, 345, 92, 92)}" aria-label="Mise sous tension de la commande (bouton vert)"><i></i></button>`;
  H.pC += `<button class="lum rouge" id="hydOff" style="${at(696, 345, 92, 92)}" aria-label="Arrêt du groupe hydraulique (supposé)"><i></i></button><button class="lum vert" id="hydOn" style="${at(810, 345, 92, 92)}" aria-label="Marche du groupe hydraulique (supposé)"><i></i></button>`;
  const bande = (g, html) => `<div class="grp" id="${g.id}"><div class="inn">${FOND}${html}</div></div>`;
  $('pan').innerHTML = GR.map(g => bande(g, H[g.id])).join('');

  // Manivelle séparée (boîtier noir accroché au pupitre sur la vue d'ensemble ; non photographiée de près)
  $('mpg').innerHTML = `<svg class="fond" viewBox="0 0 220 300" width="220" height="300"><rect x="6" y="6" width="208" height="288" rx="22" fill="url(#lCadre)" stroke="#2c2d30" stroke-width="1.5"/><rect x="16" y="16" width="188" height="44" rx="8" fill="#2a2a2a"/>
    <text x="110" y="44" text-anchor="middle" style="font:700 13px Arial,sans-serif;fill:#e8e8e8">MPG</text></svg><svg id="roue" viewBox="-100 -100 200 200" role="slider" aria-label="Manivelle : sens horaire = +" tabindex="0"></svg>
    <button id="hMoins" aria-label="Manivelle, un cran en moins">−</button><button id="hPlus" aria-label="Manivelle, un cran en plus">+</button>`;
}
// Assez de place : pupitre entier à l'échelle. Sinon : ses bandes, dans l'ordre, autant par rangée que la largeur le permet.
function echelle() {
  const w = $('opWrap').clientWidth; if (!w) return;   // zone masquée
  const large = w / PW >= .8, k = Math.min(1.1, w / PW); let y = 0;
  $('pan').classList.toggle('etroit', !large);
  /** @type {(g: any, zone: number[], x: number, y: number, s: number) => void} */
  const pose = (g, [gx, gy, gw, gh], x, y, s) => { $(g.id).style.cssText = `left:${x}px;top:${y}px;width:${gw}px;height:${gh}px;transform:scale(${s})`; $(g.id).firstElementChild.style.cssText = `left:${-gx}px;top:${-gy}px`; };
  if (large) { GR.forEach(g => pose(g, [g.x, g.y, g.w, g.h], g.x * k, g.y * k, k)); $('opTaille').style.cssText = `width:${PW * k}px;height:${PH * k}px`; return; }
  const ech = g => Math.min(g.id === 'pC' ? .65 : 1.1, w / g.n[2]);
  for (let i = 0; i < GR.length;) {
    let j = i, l = -6; do { l += GR[j].n[2] * ech(GR[j]) + 6; j++; } while (j < GR.length && l + 6 + GR[j].n[2] * ech(GR[j]) <= w);
    let x = (w - l) / 2, h = 0; for (; i < j; i++) { const g = GR[i], s = ech(g); pose(g, g.n, x, y, s); x += g.n[2] * s + 6; h = Math.max(h, g.n[3] * s); }
    y += h + 6;
  }
  $('opTaille').style.cssText = `width:${w}px;height:${y}px`;
}
new ResizeObserver(() => echelle()).observe($('opWrap')); echelle();
const F1 = v => (+v).toFixed(1);
function mode(v) {
  if (v === R.mode) return; if (R.etat === 'marche') { R.etat = 'pause'; msg('Changement de mode pendant le cycle : arrêt d’avance.'); }
  R.mode = v; R.jog = 0; R.retour = -1;
  if (R.on) { if (v === 'MDI' || v === 'EDIT' || v === 'AUTO') { R.page = 'PRG'; R.sous.PRG = 'PROG'; } if (MANU.includes(v)) R.page = 'POS'; if (v === 'PZR') msg('PROGRAM ZERO : retour au point fixé par G50. Ce simulateur enseigne la méthode des correcteurs (T0101) : non simulé.'); if (v === 'MPG') msg('MPG : choisissez l’axe avec une touche d’axe (X ou Z), le pas avec X1, X10, X100, puis tournez la manivelle.'); }
  tout();
}
function axeDown(a, s) {
  if (R.mode === 'MPG') { R.hAxe = a; msg(`Manivelle sur l’axe ${'XYZ'[a]}.`); return tout(); }
  if (!['JOG', 'REF'].includes(R.mode)) return msg(R.mode === 'PZR' ? 'PROGRAM ZERO non simulé : utilisez MACHINE ZERO.' : `Touches d’axe : mode MANUAL, MPG ou MACHINE ZERO (actuellement ${MODES.find(m => m[0] === R.mode)[1]}).`);
  const e = refus(a, s); if (e) return msg(e);
  if (R.mode === 'REF') { if (s < 0) return msg('Retour à l’origine : touches +X et +Z.'); if (a === 2 && !R.ref[0]) msg('Conseil : faites d’abord +X pour éloigner la tourelle de la pièce.'); R.retour = a; return tout(); }
  R.axe = a; R.jog = s;
}
document.querySelectorAll('#pan [data-a]').forEach(b => { b.addEventListener('pointerdown', e => { if (b.disabled) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} axeDown(+b.dataset.a, +b.dataset.s); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { if (R.jog) { R.jog = 0; garde(); affiche(); } }); b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) axeDown(+b.dataset.a, +b.dataset.s); }); b.addEventListener('keyup', () => { R.jog = 0; }); });
const manuOK = () => { if (pret()) { msg(pret()); return false; } if (!MANU.includes(R.mode)) { msg('Fonction manuelle : mode MANUAL, MPG ou MACHINE ZERO.'); return false; } if (enMarche()) { msg('Programme interrompu : RESET d’abord.'); return false; } return true; };
function fonction(f) {
  if (!R.on) return;
  if (['mlk', 'mst'].includes(f) && enMarche()) return msg('MACHINE LOCK et M.S.T LOCK se changent hors cycle (RESET d’abord).');
  switch (f) {
    case 'cw': case 'ccw': if (!manuOK()) return; if (!R.S) return msg('Aucune vitesse S en mémoire : en MDI, tapez M03 S600 puis CYCLE START.'); R.broche = f === 'cw' ? 1 : -1; return tout();
    case 'stp': if (!R.on) return; R.broche = 0; return tout();
    case 'cool': if (pret()) return msg(pret()); R.arros = !R.arros; return tout();
    case 'lub': R.lub = !R.lub; return tout();
    case 'rapide': R.rapide = !R.rapide; msg(R.rapide ? 'Rapide en manuel : les touches d’axe vont en rapide (réglé par F0 / 25 / 50 / 100 %).' : 'Rapide coupé : avance manuelle (FEED).'); return tout();
    case 'tool': if (!manuOK()) return; if (R.broche) return msg('Arrêtez la broche avant de tourner la tourelle.'); { const n = R.tool.n % 4 + 1; indexe(n); R.modal.d = n; msg(`Tourelle : poste ${n}, correcteur ${String(n).padStart(2, '0')} (${tcode()}).`); garde(); return tout(); }
    case 'mlk': R.mlk = !R.mlk; msg(R.mlk ? 'MACHINE LOCK : en cycle, les axes ne bougent plus. Sur une vraie machine, refaites ensuite le retour à l’origine.' : ''); return tout();
    default: R[f] = !R[f]; tout();
  }
}
$('pan').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.m) return d.m === 'TRIAL' ? msg('MPG TRIAL CUT : le programme avance au rythme de la manivelle. Non simulé.') : mode(d.m);
  if (d.sk !== undefined) return softG(+d.sk);
  if (d.i !== undefined) { const i = +d.i; if (R.mode === 'MPG') { if (i === 3) return msg('X1000 : seulement en avance pas à pas ; à la manivelle, X100 au maximum.'); R.hMul = [0.001, 0.01, 0.1][i]; } else R.rov = i; return tout(); }
  if (d.o) { const c = d.o; if (c === 'f-') R.ovr = Math.max(0, R.ovr - 1); if (c === 'f+') R.ovr = Math.min(15, R.ovr + 1); if (c === 'f100') R.ovr = TOUR.OVR.indexOf(100); if (c === 's-') R.sov = Math.max(50, R.sov - 10); if (c === 's+') R.sov = Math.min(120, R.sov + 10); return tout(); }
  if (d.x) return msg(d.x === 'C/S' ? 'C/S : passage broche / axe C, absent sur ce tour.' : 'Axe absent sur ce tour (seulement X et Z).');
  if (b.id === 'hydOn' || b.id === 'hydOff') { R.hyd = b.id === 'hydOn'; msg(R.hyd ? 'Groupe hydraulique en marche (mandrin et tourelle). Rôle des boutons supposé d’après la photo.' : 'Groupe hydraulique arrêté.'); return tout(); }
  if (d.f) { if (d.f === 'ori') return msg('ORIENTATION : arrêt de broche orienté, sans usage sur ce tour (non simulé).'); fonction(d.f); } });
$('start').onclick = depart; $('hold').onclick = () => { if (R.etat === 'marche') { R.etat = 'pause'; msg('FEED HOLD : arrêt d’avance. CYCLE START pour reprendre, RESET pour abandonner.'); tout(); } };
function eteint() { R.on = false; R.ev = null; R.etat = 'repos'; R.broche = 0; R.arros = false; R.jog = 0; R.retour = -1; R.alarmes = []; R.virt = null; garde(); msg(''); tout(); }
$('on').onclick = () => { if (R.on) return; R.on = true; R.ref = [false, true, false]; R.zeroOn = R.pos.slice(); R.rel = [0, 0, 0]; R.broche = 0; R.arros = false; R.S = 0; R.modal = { ...modalVide(), d: D.ofsNo || 0 }; R.page = 'POS'; R.sous.POS = 0; reset(); msg('Commande sous tension. Déverrouillez l’arrêt d’urgence puis RESET.'); tout(); };
$('off').onclick = eteint;
$('urg').onclick = () => { R.urg = !R.urg; if (R.urg) { R.ev = null; R.etat = 'repos'; R.broche = 0; R.arros = false; R.jog = 0; R.retour = -1; R.virt = null; if (R.on) R.alarmes = [EMG()]; } else if (R.on) msg('Arrêt d’urgence déverrouillé : appuyez sur RESET.'); tout(); };
$('urg').dataset.keep = 1; $('on').dataset.keep = 1;
// Manivelle : 100 crans par tour, graduée de 0 à 90
{ const s = $('roue'), P = (a, r) => [Math.sin(a * Math.PI / 180) * r, -Math.cos(a * Math.PI / 180) * r];
  s.innerHTML = `<circle r="98" fill="url(#rRoue)" filter="url(#fOmbre)"/><g id="rG"><circle r="88" fill="#0b0b0b" stroke="#2a2a2a"/>${[...Array(100)].map((_, i) => { const a = i * 3.6, [x1, y1] = P(a, i % 5 ? 82 : 78), [x2, y2] = P(a, 87); return `<line x1="${F1(x1)}" y1="${F1(y1)}" x2="${F1(x2)}" y2="${F1(y2)}" stroke="#e8e4d8" stroke-width="${i % 5 ? .8 : 1.4}"/>`; }).join('')}
    ${[...Array(10)].map((_, k) => { const n = k * 10, a = (10 - n) * 3.6, [x, y] = P(a, 69); return `<text x="${F1(x)}" y="${F1(y)}" transform="rotate(${F1(a)} ${F1(x)} ${F1(y)})" text-anchor="middle" dominant-baseline="middle" style="font:700 11px Arial,sans-serif;fill:#e8e4d8">${n}</text>`; }).join('')}
    <circle r="58" fill="url(#rBouton)" stroke="#2c2c2c" stroke-width="3"/><circle r="40" fill="url(#rRoue)"/><circle cx="-20" cy="52" r="11" fill="url(#rBouton)" stroke="#555" filter="url(#fOmbre)"/><circle cx="-20" cy="52" r="4" fill="url(#rVis)"/></g><circle r="97" fill="none" stroke="#ffffff10" stroke-width="2"/>`;
  let ang = null, acc = 0, tot = 0; const angle = e => { const r = s.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)); };
  const cran = n => { if (!n || !R.on) return; if (R.mode !== 'MPG') return msg('Manivelle : mode MPG.'); tot += n; $('rG').setAttribute('transform', `rotate(${tot * 3.6})`); SON.cran(); manuel(R.hAxe, n * R.hMul, false); };
  s.addEventListener('pointerdown', e => { try { s.setPointerCapture(e.pointerId); } catch {} ang = angle(e); acc = 0; });
  s.addEventListener('pointermove', e => { if (ang === null) return; const a = angle(e); let d = a - ang; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; ang = a; acc += d * 50 / Math.PI; const n = Math.trunc(acc); acc -= n; cran(n); });
  for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => { ang = null; garde(); });
  s.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); cran(1); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); cran(-1); } });
  $('hPlus').onclick = () => cran(1); $('hMoins').onclick = () => cran(-1); }

export { fonction, mode };
