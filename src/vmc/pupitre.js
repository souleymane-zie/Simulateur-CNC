// Centre d'usinage VMC — Pupitre opérateur ZF2-H8
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import SON from '../son.js';
import VMC from '../vmc-core.js';
import { $, C } from './base.js';
import { garde } from './donnees.js';
import { MANU, MODES, R, enMarche, mdiEd, modalVide } from './etat.js';
import { EMG, msg, pret, refus, reset } from './alarmes.js';
import { manuel } from './manuel.js';
import { depart } from './cycle.js';
import { affiche, tout } from './ecran.js';
import { grain, reflet } from '../commun/relief.js';

/* ---------- Pupitre opérateur ZF2-H8 ----------
   Dessin de 900 × 540 relevé sur la photo docs/photos/vmc-850-pupitre-zf2-h8.jpg (positions, inscriptions, couleurs).
   Tout le pupitre est mis à l'échelle de la largeur disponible ; sur téléphone, « Agrandir les touches » le fait défiler. */
const PW = 900, PH = 540, f1 = v => (+v).toFixed(1);
const IC = { sbk: 'M2 3h9v10H2z M13 8h8 M18 5l3 3-3 3', ops: 'M2 3h9v10H2z M4 8a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0 M13 8h8 M18 5l3 3-3 3', drn: 'M2 3h9v10H2z M4.5 5.5h4v5h-4z M13 8h8 M18 5l3 3-3 3',
  bdt: 'M2 3h9v10H2z M3.5 12l6-8 M13 8h8 M18 5l3 3-3 3', mlk: 'M2 8h12 M11 5l3 3-3 3 M17 3v10 M20 3v10', zlk: 'M2 4h5l-5 8h5 M10 12l5-8 M13 12l5-8 M17 8h5 M20 6l2 2-2 2', mst: 'M2 12l5-8 M6 12l5-8 M12 8h8 M17 5l3 3-3 3',
  poff: 'M2 8h9 M8 5l3 3-3 3 M13 3h9v10h-9z M16 6l3 4 M19 6l-3 4', air: 'M2 3v10 M2 3h6 M2 13h6 M10 4.5h11 M10 8h12 M10 11.5h11', ori: 'M6 12a6 6 0 1 1 12 0 M16 9l2 3 2-3 M10 14h4',
  autc: 'M2 5h10v4H2z M12 6h5v5 M17 13v2 M7 1v4', manc: 'M3 13V6a1.4 1.4 0 0 1 2.8 0v5V3.5a1.4 1.4 0 0 1 2.8 0V11 M12 5h6v5 M18 12v2', magccw: 'M8 11a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M8 2.5h8 M8 2.5l2.5-2 M8 2.5l2.5 2',
  magcw: 'M8 11a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M8 2.5h8 M16 2.5l-2.5-2 M16 2.5l-2.5 2', broche: 'M2 4h9v8H2z M11 6h4v4h-4 M16 8h6 M5 2v2 M8 2v2', flush: 'M3 14h16 M6 14V8h8 M10 8V3 M15 8l3 4',
  lampe: 'M12 1.5a4 4 0 0 1 2.5 7.2V11h-5V8.7A4 4 0 0 1 12 1.5z M10 13h4 M10 15h4 M4 5h2.5 M17.5 5H20', chip: 'M2 13l17-7 M4 13a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0 M17 6a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0 M8 9l3-2 M12 7.5l3-2' };
const ico = k => IC[k] ? `<svg class="ic" viewBox="0 0 24 16" aria-hidden="true"><path d="${IC[k]}"/></svg>` : '';
const at = (x, y, w, h) => `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px`;
// Axes 3 × 3 : [texte, axe (−1 = OT REL), sens]
/** @type {[string, number, number][]} */
const JOGK = [['+4', 3, 1], ['+Z', 2, 1], ['-Y', 1, -1], ['+X', 0, 1], ['OT REL', -1, 0], ['-X', 0, -1], ['+Y', 1, 1], ['-Z', 2, -1], ['-4', 3, -1]];
// Fonctions 3 × 3 et auxiliaires 3 × 4 : [code, inscription, pictogramme, numéro du coin, couleur]
const FONC = [['sbk', 'SBK', 'sbk'], ['ops', 'OPT', 'ops'], ['drn', 'DRN', 'drn'], ['bdt', 'BDT', 'bdt'], ['mlk', 'MLK', 'mlk'], ['zlk', 'ZLK', 'zlk'], ['mst', 'MST LK', 'mst'], ['poff', 'AUTO P.OFF', 'poff'], ['air', 'AIR BLOW', 'air']];
const AUX = [['ori', 'SPD.ORI', 'ori', '1'], ['autc', 'AUT.CLNT', 'autc', '2'], ['magccw', 'MAG CCW', 'magccw', '3'], ['ccw', 'SPD.CCW', 'broche', '4'], ['manc', 'MAN.CLNT', 'manc', '5'], ['magcw', 'MAG CW', 'magcw', '6'],
  ['stp', 'SPD.STP', 'broche', '7', 'rouge'], ['flush', 'FLUSH', 'flush', '8'], ['lampe', 'WORK LAMP', 'lampe', '9'], ['cw', 'SPD.CW', 'broche', 'C'], ['chipcw', 'CHIP CV.CW', 'chip', '0'], ['chipccw', 'CHIP CV.CCW', 'chip', 'E']];
const AIDE_F = { sbk: 'bloc à bloc', ops: 'arrêt optionnel M01', drn: 'essai à vide', bdt: 'saut de bloc', mlk: 'verrouillage machine', zlk: 'verrouillage de Z', mst: 'verrouillage M S T', poff: 'arrêt automatique en fin de programme', air: 'soufflage',
  ori: 'orientation de broche', autc: 'arrosage automatique', magccw: 'magasin sens anti-horaire', ccw: 'broche sens anti-horaire', manc: 'arrosage manuel', magcw: 'magasin sens horaire', stp: 'arrêt broche', flush: 'lavage', lampe: 'éclairage', cw: 'broche sens horaire', chipcw: 'convoyeur à copeaux', chipccw: 'convoyeur à copeaux, sens inverse' };
/** @type {(x: number, y: number, k: string[], w?: number) => string} */
const kp = (x, y, [f, t, ic, n, c], w = 46) => `<button class="kp ${c || ''}" data-f="${f}" style="${at(x, y, w, w)}" aria-label="${t} : ${AIDE_F[f]}">${n ? `<sup>${n}</sup>` : ''}${ico(ic)}<span>${t}</span></button>`;

// Sélecteur rotatif : pos = [inscription, x, y, ancrage du texte, angle du repère en degrés]
function knobSvg(id, o) {
  const fs = o.fs || 11, P = (a, r) => [o.cx + Math.sin(a * Math.PI / 180) * r, o.cy - Math.cos(a * Math.PI / 180) * r];
  let s = `<g id="${id}" class="kb${o.clair ? ' clair' : ''}" role="slider" tabindex="0" aria-label="${o.aria}" aria-valuemin="0" aria-valuemax="${o.pos.length - 1}">`;
  o.pos.forEach(([t, x, y, an, a], i) => {
    const [ax, ay] = P(a, o.r + 4), w = String(t).length * fs * .62, x0 = an === 'end' ? x - w : an === 'middle' ? x - w / 2 : x;
    const d = an === 'middle' ? `M${x} ${y + 3}L${f1(ax)} ${f1(ay)}` : (() => { const ex = an === 'end' ? x + 3 : x - 3, ly = y - fs * .35, hx = ex < o.cx ? Math.max(ex, o.cx - o.r - 12) : Math.min(ex, o.cx + o.r + 12); return `M${ex} ${f1(ly)}H${f1(hx)}L${f1(ax)} ${f1(ay)}`; })();
    s += `<path class="tr" d="${d}"/><g data-i="${i}" class="lb"><rect x="${f1(x0 - 4)}" y="${f1(y - fs - 3)}" width="${f1(w + 8)}" height="${fs + 8}" fill="transparent"/><text x="${x}" y="${y}" text-anchor="${an}" style="font-size:${fs}px">${t}</text></g>`;
  });
  return s + `<g class="kn" transform="translate(${o.cx} ${o.cy})"><circle r="${o.r}" class="kc"/><g class="rot"><rect x="${f1(-o.r * .42)}" y="${-o.r - 2}" width="${f1(o.r * .84)}" height="${2 * o.r + 4}" rx="${f1(o.r * .3)}" class="kh"/><path d="M0 ${-o.r + 2}V${f1(-o.r * .3)}" class="ki"/></g></g></g>`;
}
function knobBind(o) {
  const g = $(o.id), body = g.querySelector('.kn'), rot = g.querySelector('.rot'), n = o.pos.length; let drag = null;
  const ang = e => { const r = body.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return [Math.atan2(x, -y) * 180 / Math.PI, x]; };
  const choisit = i => { i = Math.max(0, Math.min(n - 1, i)); if (i !== o.get()) o.set(i); };
  g.addEventListener('pointerdown', e => { const t = e.target.closest('[data-i]'); if (t) { choisit(+t.dataset.i); return; } if (!e.target.closest('.kn')) return; e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch {} drag = { x: ang(e)[1], bouge: false }; });
  g.addEventListener('pointermove', e => { if (!drag) return; const [a] = ang(e); let b = 0, m = 1e9; o.pos.forEach((p, i) => { const d = Math.abs(p[4] - a); if (d < m) { m = d; b = i; } }); if (b !== o.get()) { drag.bouge = true; choisit(b); } });
  for (const t of ['pointerup', 'pointercancel']) g.addEventListener(t, e => { if (drag && !drag.bouge && t === 'pointerup') choisit(o.get() + (drag.x < 0 ? -1 : 1)); drag = null; });
  g.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); choisit(o.get() + 1); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); choisit(o.get() - 1); } });
  return { maj: () => { const i = o.get(); rot.setAttribute('transform', `rotate(${o.pos[i][4]})`); g.setAttribute('aria-valuenow', i); g.setAttribute('aria-valuetext', o.texte(i)); g.querySelectorAll('[data-i]').forEach(l => l.classList.toggle('sel', +l.dataset.i === i)); } };
}
const OVR_L = VMC.OVR.map(String);
const K_MODE = { id: 'kMode', aria: 'Sélecteur de mode', cx: 309, cy: 111, r: 30, fs: 10, // ordre de MODES : EDIT MEM MDI DNC | MPG JOG RAPID ZRN
  pos: [['EDIT', 268, 125, 'end', -115], ['MEM', 268, 101, 'end', -90], ['MDI', 268, 80, 'end', -65], ['DNC', 268, 61, 'end', -40], ['MPG', 352, 62, 'start', 40], ['JOG', 352, 81, 'start', 65], ['RAPID', 352, 102, 'start', 90], ['ZRN', 352, 126, 'start', 115]],
  get: () => MODES.indexOf(R.mode), set: i => mode(MODES[i]), texte: i => MODES[i] };
const K_FEED = { id: 'kFeed', aria: 'Correction d’avance (FEEDRATE OVERRIDE)', cx: 485, cy: 116, r: 30, fs: 10,
  pos: VMC.OVR.map((v, i) => i < 8 ? [OVR_L[i], 430, [135, 126, 116, 107, 98, 89, 79, 68][i], 'end', -140 + i * 280 / 15] : [OVR_L[i], 539, [70, 80, 90, 100, 109, 118, 127, 137][i - 8], 'start', -140 + i * 280 / 15]),
  get: () => R.ovr, set: i => { R.ovr = i; tout(); }, texte: i => `${VMC.OVR[i]} %, JOG ${VMC.JOG[i]} mm/min` };
const K_RAP = { id: 'kRap', aria: 'Correction du rapide (RAPID TRAVERSE)', cx: 629, cy: 116, r: 30,
  pos: [['F0', 588, 92, 'end', -75], ['25', 588, 73, 'end', -35], ['50', 672, 74, 'start', 35], ['100', 672, 93, 'start', 75]],
  get: () => R.rov, set: i => { R.rov = i; tout(); }, texte: i => ['F0', '25 %', '50 %', '100 %'][i] };
const K_SPD = { id: 'kSpd', aria: 'Correction de broche (SPINDLE OVERRIDE)', cx: 779, cy: 121, r: 30,
  pos: [['50', 735, 140, 'end', -120], ['60', 735, 118, 'end', -95], ['70', 735, 97, 'end', -65], ['80', 735, 75, 'end', -35], ['90', 826, 78, 'start', 35], ['100', 826, 98, 'start', 65], ['110', 826, 119, 'start', 95], ['120', 826, 140, 'start', 120]],
  get: () => (R.sov - 50) / 10, set: i => { R.sov = 50 + 10 * i; tout(); }, texte: i => 50 + 10 * i + ' %' };
const K_AXE = { id: 'kAxe', aria: 'Axe de la manivelle', cx: 76, cy: 132, r: 20, clair: 1, fs: 13,
  pos: [['OFF', 46, 120, 'end', -75], ['X', 56, 96, 'middle', -35], ['Y', 77, 88, 'middle', 0], ['Z', 98, 96, 'middle', 35], ['4', 106, 122, 'start', 70]],
  get: () => R.hAxe + 1, set: i => { R.hAxe = i - 1; tout(); }, texte: i => ['OFF', 'X', 'Y', 'Z', '4'][i] };
const K_MUL = { id: 'kMul', aria: 'Multiplicateur de la manivelle', cx: 162, cy: 134, r: 20, clair: 1, fs: 12,
  pos: [['X1', 138, 98, 'middle', -35], ['X10', 163, 90, 'middle', 0], ['X100', 192, 98, 'middle', 35]],
  get: () => [0.001, 0.01, 0.1].indexOf(R.hMul), set: i => { R.hMul = [0.001, 0.01, 0.1][i]; tout(); }, texte: i => ['X1 : 0,001', 'X10 : 0,01', 'X100 : 0,1'][i] + ' mm par cran' };

{ // Fond du pupitre : cadre, inscriptions, échelles et sélecteurs
  const T = (x, y, t, c = 't', an = 'middle') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${an}">${t}</text>`;
  const onde = (x, y) => `<path class="tr" d="M${x - 9} ${y}l3-6 3 6 3-6 3 6 3-6 3 6"/>`;
  const pill = (x, y, id, html, titre) => `<span class="led" id="${id}" style="${at(x, y, 38, 24)}" title="${titre}"><i></i>${html}</span>`;
  // Cadre noir et plaque en tôle peinte (peinture poudre : grain fin, reflet de l'éclairage en haut)
  let g = `<rect width="900" height="540" rx="12" fill="url(#lCadre)"/><rect x="11" y="10" width="878" height="520" rx="6" fill="url(#lPlaque)" stroke="#1c1d1f" stroke-width="3"/>${grain(11, 10, 878, 520, 6)}${reflet(11, 10, 878, 520, 6)}<rect x="12.5" y="11.5" width="875" height="517" rx="5" fill="none" stroke="#ffffff14"/>`;
  g += T(124, 42, 'POWER', 't t24') + T(74, 64, 'I', 't t14') + `<circle cx="163" cy="59" r="5" class="tr"/>` + T(72, 180, 'ON', 't t14') + T(163, 180, 'OFF', 't t14');
  // Sélecteur de mode et ses pictogrammes
  g += T(312, 38, 'MODE', 't t14');
  [61, 80, 101, 125].forEach((y, k) => { g += `<path class="tr" d="M214 ${y - 10}h14l4 5-4 5h-14z"/>` + [`<path class="tr" d="M218 ${y - 7}l6 3-6 3"/>`, `<rect x="218" y="${y - 8}" width="7" height="6" class="tr"/>`, `<path class="tr" d="M217 ${y - 5}h9 M223 ${y - 8}l3 3-3 3"/>`, `<path class="tr" d="M218 ${y - 2}l7-7"/>`][k]; });
  g += `<circle cx="398" cy="58" r="6" class="tr"/><circle cx="398" cy="58" r="1.6" class="tr"/>` + onde(398, 80) + onde(398, 101) + `<circle cx="398" cy="121" r="6" class="tr"/><path class="tr" d="M389 121h18 M398 112v18"/>`;
  g += T(485, 40, 'FEEDRATE OVERRIDE', 't t14') + onde(485, 56) + T(485, 76, '%', 't t14') + `<rect x="539" y="81" width="20" height="12" class="tr"/>`;
  g += T(631, 43, 'RAPID TRAVERSE', 't t14') + onde(631, 59) + T(631, 78, '%', 't t14');
  g += T(782, 45, 'SPINDLE OVERRIDE', 't t14') + `<path class="tr" d="M775 52h10v10h-10z M785 55h4v4h-4"/>` + T(782, 82, '%', 't t14') + `<rect x="826" y="85" width="22" height="12" class="tr"/>`;
  g += knobSvg('kMode', K_MODE) + knobSvg('kFeed', K_FEED) + knobSvg('kRap', K_RAP) + knobSvg('kSpd', K_SPD);
  // Voyants : crochets (STATUS), (ALARM), gamme et Fn
  g += `<path class="tr" d="M216 206V194H245 M315 194H348V206 M391 206V196H401 M423 196H433V206 M216 258V247H248 M312 247H348V258 M391 258V250H401 M423 250H433V258"/>` + T(280, 198, '(STATUS)', 't t12') + T(280, 251, '(ALARM)', 't t12') + T(412, 254, 'Fn', 't t12')
    + `<circle cx="408" cy="193" r="4" class="tr"/><circle cx="416" cy="193" r="4" class="tr"/>`;
  // Afficheurs, clé et textes du bas
  g += T(503, 216, 'MAG.TOOL') + T(559, 216, 'SPD.TOOL') + T(616, 216, 'MESSAGE') + T(690, 235, 'PROGRAM') + T(690, 246, 'PROTECT') + T(730, 218, 'OFF') + T(764, 218, 'ON')
    + `<path class="tr" d="M726 198l4-6 3 2-4 6z M760 198l4-6 3 2-4 6 M766 196l2 2"/>`;
  g += `<path class="tr" d="M52 375h26v12H52z M57 381h6 M84 381h-6 M146 375h26v12h-26z M156 381a3 3 0 1 0 6 0a3 3 0 1 0-6 0"/>` + T(66, 506, 'CYCLE START', 't t12') + T(160, 506, 'CYCLE STOP', 't t12') + T(866, 528, 'ZF2-H8', 't t8');
  // Arrêt d'urgence : disque jaune et texte circulaire
  g += `<circle cx="109" cy="282" r="68" fill="url(#lJaune)" filter="url(#fOmbre)"/><circle cx="109" cy="282" r="66.5" fill="none" stroke="#fff3" stroke-width="1.5"/><path id="arcUrg" d="M53 282a56 56 0 0 1 112 0" fill="none"/><path id="arcUrg2" d="M57 288a52 52 0 0 0 104 0" fill="none"/>
    <text style="font:700 13px Arial,sans-serif;fill:#3a2a00;letter-spacing:2px"><textPath href="#arcUrg" startOffset="50%" text-anchor="middle">EMERGENCY</textPath></text><text style="font:700 13px Arial,sans-serif;fill:#3a2a00;letter-spacing:3px"><textPath href="#arcUrg2" startOffset="50%" text-anchor="middle">STOP</textPath></text>`;
  let h = `<svg viewBox="0 0 900 540" aria-hidden="false">${g}</svg>`;
  h += `<button class="cap" id="on" style="${at(64, 114, 70, 82)}" aria-label="Mise sous tension (POWER ON)"><i></i></button><button class="cap" id="off" style="${at(153, 114, 70, 82)}" aria-label="Mise hors tension (POWER OFF)"><i></i></button>`;
  h += `<button id="urg" style="${at(109, 282, 92, 92)}" aria-pressed="true" aria-label="Arrêt d’urgence (EMERGENCY STOP)"></button>`;
  h += `<button class="rond" id="start" style="${at(64, 446, 58, 58)}" aria-label="Départ cycle (CYCLE START)"></button><button class="rond" id="hold" style="${at(158, 446, 58, 58)}" aria-label="Arrêt cycle (CYCLE STOP, arrêt d’avance)"></button>`;
  [['X', 218], ['Y', 260], ['Z', 304], ['4', 346]].forEach(([a, x]) => { h += pill(x, 213, 'led' + a, `${a}<small>⊕</small>`, `Origine ${a} faite`); });
  h += pill(391, 213, 'ledH', 'H', 'Gamme haute (non simulée)') + pill(433, 213, 'ledL', 'L', 'Gamme basse (non simulée)');
  h += pill(218, 265, 'ledNC', 'NC', 'Alarme de la commande') + pill(260, 265, 'ledSp', '<small>◎</small>', 'Alarme broche') + pill(304, 265, 'ledAir', '<small>AIR BLOW</small>', 'Alarme soufflage') + pill(346, 265, 'ledLub', '<svg width="16" height="11" viewBox="0 0 16 11" aria-hidden="true"><path d="M2 4h8v6H2z M10 5l5-3 M5 4V2h3" fill="none" stroke="#ecebe6" stroke-width="1.3"/></svg>', 'Alarme graissage')
    + pill(391, 265, 'ledF1', '1', 'Fn 1') + pill(433, 265, 'ledF2', '2', 'Fn 2');
  [['sMag', 503], ['sSpd', 559], ['sMsg', 616]].forEach(([id, x]) => { h += `<span class="seg7" style="${at(x, 240, 52, 36)}"><b id="${id}"></b></span>`; });
  h += `<button id="cle" data-keep="1" style="${at(747, 238, 40, 40)}" aria-pressed="false" aria-label="Clé PROGRAM PROTECT"><i></i></button>`;
  h += `<button class="kp fk" data-f="F1" style="${at(812, 198, 46, 46)}" aria-label="F1 : touche constructeur">F1</button><button class="kp fk" data-f="F2" style="${at(812, 252, 46, 46)}" aria-label="F2 : touche constructeur">F2</button>`;
  JOGK.forEach(([t, a, sg], i) => { const x = [289, 343, 398][i % 3], y = [354, 408, 463][Math.floor(i / 3)];
    h += a < 0 ? `<button class="kp jaune" data-f="otrel" style="${at(x, y, 48, 48)}" aria-label="OT REL : libération de fin de course">${ico('bdt')}<span>OT REL</span></button>`
      : `<button class="kp ax" data-a="${a}" data-s="${sg}" style="${at(x, y, 48, 48)}" aria-label="Axe ${t.replace('-', '−')}">${t.replace('-', '−')}</button>`; });
  FONC.forEach((k, i) => { h += kp([495, 549, 604][i % 3], [354, 408, 463][Math.floor(i / 3)], k, 48); });
  AUX.forEach((k, i) => { h += kp([700, 756, 811][i % 3], [307, 359, 413, 468][Math.floor(i / 3)], k); });
  $('pan').innerHTML = h;
  // Manivelle séparée (photo vmc-850-manivelle.jpg)
  const m = `<svg class="fond" viewBox="0 0 230 470" width="230" height="470"><path d="M70 62V22a16 16 0 0 1 16-16h58a16 16 0 0 1 16 16v40" fill="none" stroke="#151515" stroke-width="13"/>
    <path d="M6 70a14 14 0 0 1 14-14h190a14 14 0 0 1 14 14v200l-14 14v150a30 30 0 0 1-30 30H50a30 30 0 0 1-30-30V284L6 270z" fill="url(#lCadre)" stroke="#2c2d30" stroke-width="1.5"/><path d="M9 70a11 11 0 0 1 11-11h190a11 11 0 0 1 11 11" fill="none" stroke="#ffffff22" stroke-width="2"/>
    <path d="M16 74a8 8 0 0 1 8-8h182a8 8 0 0 1 8 8v178l-12 14q-87-38-174 0L16 252z" fill="#ebe8df"/><circle cx="119" cy="86" r="5" fill="#2a2a2a"/>
    ${knobSvg('kAxe', K_AXE)}${knobSvg('kMul', K_MUL)}<text x="115" y="204" text-anchor="middle" style="font:700 14px Arial,sans-serif;fill:#141414">MANUAL PULSE</text><text x="115" y="222" text-anchor="middle" style="font:700 14px Arial,sans-serif;fill:#141414">GENERATOR</text>
    <path d="M115 270l-5-8h10z" fill="#2a2a2a"/></svg><svg id="roue" viewBox="-100 -100 200 200" role="slider" aria-label="Manivelle : sens horaire = +" tabindex="0"></svg><button id="hMoins" aria-label="Manivelle, un cran en moins">−</button><button id="hPlus" aria-label="Manivelle, un cran en plus">+</button>`;
  $('mpg').innerHTML = m;
}
const KNOBS = [K_MODE, K_FEED, K_RAP, K_SPD, K_AXE, K_MUL].map(knobBind);
let zoomP = null; // null : automatique (agrandi si le pupitre entier est trop petit pour le doigt)
function echelle() {
  const w = $('opWrap').clientWidth; if (!w) return;   // zone masquée
  const fit = Math.min(1.25, w / PW), gros = zoomP === null ? fit < .6 : zoomP, s = gros ? Math.max(fit, .78) : fit;
  $('pan').style.transform = `scale(${s})`; $('opTaille').style.cssText = `width:${PW * s}px;height:${PH * s}px`;
  $('zoomP').hidden = fit >= .78; $('zoomP').textContent = gros ? 'Voir tout le pupitre' : 'Agrandir les touches';
}
$('zoomP').onclick = () => { zoomP = !(zoomP === null ? $('opWrap').clientWidth / PW < .6 : zoomP); echelle(); };
new ResizeObserver(() => echelle()).observe($('opWrap')); echelle();
function mode(v) {
  if (v === R.mode) return; if (R.etat === 'marche') { R.etat = 'pause'; msg('Changement de mode pendant le cycle : arrêt d’avance.'); }
  R.mode = v; R.jog = 0; R.retour = -1; R.texte = false; R.rapide = v === 'RAPID';
  if (R.on) { if (v === 'MDI') { R.page = 'PROG'; R.sous.PROG = 'PROG'; if (!mdiEd.L[0]) mdiEd.charge('O0000'); } if (v === 'EDIT' || v === 'MEM') { R.page = 'PROG'; R.sous.PROG = 'PROG'; } if (MANU.includes(v)) R.page = 'POS'; if (v === 'DNC') msg('DNC : programme lu depuis un PC ou une carte, non simulé.'); }
  tout();
}

function axeDown(a, s) {
  if (a === 3) return msg('Pas de 4e axe installé sur cette machine.');
  if (R.mode === 'MPG') return msg('Sélecteur sur MPG : utilisez la manivelle.');
  if (!['JOG', 'RAPID', 'ZRN'].includes(R.mode)) return msg(`Touches d’axe : sélecteur sur JOG, RAPID ou ZRN (actuellement ${R.mode}).`);
  const e = refus(a, s); if (e) return msg(e);
  if (R.mode === 'ZRN') { if (s < 0) return msg('Retour à l’origine : touches +X, +Y, +Z.'); if (a !== 2 && !R.ref[2]) msg('Conseil : faites d’abord +Z pour dégager l’outil.'); R.retour = a; return tout(); }
  R.axe = a; R.jog = s; R.rapide = R.mode === 'RAPID';
}

document.querySelectorAll('#pan [data-a]').forEach(b => { b.addEventListener('pointerdown', e => { if (b.disabled) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} axeDown(+b.dataset.a, +b.dataset.s); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { if (R.jog) { R.jog = 0; garde(); affiche(); } }); b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) axeDown(+b.dataset.a, +b.dataset.s); }); b.addEventListener('keyup', () => { R.jog = 0; }); });
const manuOK = () => { if (pret()) { msg(pret()); return false; } if (!MANU.includes(R.mode)) { msg('Fonction manuelle : sélecteur sur MPG, JOG, RAPID ou ZRN.'); return false; } if (enMarche()) { msg('Programme interrompu : RESET d’abord.'); return false; } return true; };
const broche = d => { if (!manuOK()) return; if (d && !R.S) return msg('Aucune vitesse S en mémoire : en MDI, tapez S1000 M03 EOB, INSERT, CYCLE START.'); if (d && R.tool && R.tool.type === 'palpeur') msg('Attention : un palpeur électronique ne doit pas tourner.'); R.broche = d; tout(); };
const bascule = k => { R[k] = !R[k]; tout(); };
function fonction(f) {
  if (!R.on) return;
  if (['mlk', 'zlk', 'mst'].includes(f) && enMarche()) return msg('MLK, ZLK et MST LK se changent hors cycle (RESET d’abord).');
  switch (f) {
    case 'cw': return broche(1); case 'ccw': return broche(-1); case 'stp': return broche(0);
    case 'ori': if (!manuOK()) return; R.broche = 0; msg('Broche orientée (SPD.ORI) : position de changement d’outil.'); return tout();
    case 'magcw': case 'magccw': if (!manuOK()) return; R.mag = (R.mag - 1 + (f === 'magcw' ? 1 : -1) + C.poches) % C.poches + 1; msg(`Magasin : poche ${R.mag} devant la broche.`); return tout();
    case 'manc': if (pret()) return msg(pret()); R.arros = !R.arros; return tout();
    case 'chipcw': R.chip = R.chip > 0 ? 0 : 1; return tout(); case 'chipccw': R.chip = R.chip < 0 ? 0 : -1; return tout();
    case 'otrel': if (!R.alarmes.some(a => a.dur)) { R.otrel = false; msg('OT REL ne sert qu’après une fin de course (OT0506 / OT0507).'); return tout(); } R.otrel = !R.otrel; if (R.otrel) msg('OT REL actif : dégagez l’axe en sens inverse, puis RESET.'); return tout();
    case 'F1': case 'F2': return msg(`${f} : touche réservée au constructeur, non simulée.`);
    case 'mlk': bascule(f); return msg(R.mlk ? 'MLK : en cycle, les axes ne bougent plus. Après usage, refaites une prise d’origine sur une vraie machine.' : '');
    default: bascule(f);
  }
}

$('pan').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.id === 'cle') { R.protect = !R.protect; msg(R.protect ? 'Clé PROGRAM PROTECT sur ON : programmes protégés.' : 'Clé sur OFF : édition des programmes autorisée.'); return tout(); } if (b.dataset.f) fonction(b.dataset.f); });
$('start').onclick = depart; $('hold').onclick = () => { if (R.etat === 'marche') { R.etat = 'pause'; msg('CYCLE STOP : arrêt d’avance. CYCLE START pour reprendre, RESET pour abandonner.'); tout(); } };
function eteint() { R.on = false; R.ev = null; R.etat = 'repos'; R.broche = 0; R.arros = false; R.jog = 0; R.retour = -1; R.alarmes = []; R.shift = false; R.virt = null; garde(); msg(''); tout(); }
$('on').onclick = () => { if (R.on) return; R.on = true; R.ref = [false, false, false]; R.zeroOn = R.pos.slice(); R.rel = [0, 0, 0]; R.broche = 0; R.arros = false; R.modal = modalVide(); R.page = 'POS'; R.sous.POS = 'ABS'; reset(); msg('Commande sous tension. Déverrouillez l’arrêt d’urgence puis RESET.'); tout(); };
$('off').onclick = eteint;
$('urg').onclick = () => { R.urg = !R.urg; if (R.urg) { R.ev = null; R.etat = 'repos'; R.broche = 0; R.arros = false; R.jog = 0; R.retour = -1; R.virt = null; if (R.on) R.alarmes = [EMG()]; } else if (R.on) msg('Arrêt d’urgence déverrouillé : appuyez sur RESET.'); tout(); };
$('urg').dataset.keep = 1; $('on').dataset.keep = 1;

// Manivelle : 100 crans par tour, graduée de 0 à 90
{ const s = $('roue'), P = (a, r) => [Math.sin(a * Math.PI / 180) * r, -Math.cos(a * Math.PI / 180) * r];
  s.innerHTML = `<circle r="98" fill="url(#rRoue)" filter="url(#fOmbre)"/><g id="rG"><circle r="88" fill="#0b0b0b" stroke="#2a2a2a"/>${[...Array(100)].map((_, i) => { const a = i * 3.6, [x1, y1] = P(a, i % 5 ? 82 : 78), [x2, y2] = P(a, 87); return `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="#e8e4d8" stroke-width="${i % 5 ? .8 : 1.4}"/>`; }).join('')}
    ${[...Array(10)].map((_, k) => { const n = k * 10, a = (10 - n) * 3.6, [x, y] = P(a, 69); return `<text x="${f1(x)}" y="${f1(y)}" transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})" text-anchor="middle" dominant-baseline="middle" style="font:700 11px Arial,sans-serif;fill:#e8e4d8">${n}</text>`; }).join('')}
    <circle r="58" fill="url(#rBouton)" stroke="#2c2c2c" stroke-width="3"/><circle r="40" fill="url(#rRoue)"/><circle cx="-20" cy="52" r="11" fill="url(#rBouton)" stroke="#555" filter="url(#fOmbre)"/><circle cx="-20" cy="52" r="4" fill="url(#rVis)"/></g><circle r="97" fill="none" stroke="#ffffff10" stroke-width="2"/>`;
  let ang = null, acc = 0, tot = 0; const angle = e => { const r = s.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)); };
  const cran = n => { if (!n) return; if (!R.on) return; if (R.mode !== 'MPG') return msg('Manivelle : mettez le sélecteur de mode sur MPG.'); if (R.hAxe < 0) return msg('Manivelle sur OFF : choisissez X, Y ou Z.'); if (R.hAxe === 3) return msg('Pas de 4e axe installé sur cette machine.'); tot += n; $('rG').setAttribute('transform', `rotate(${tot * 3.6})`); SON.cran(); manuel(R.hAxe, n * R.hMul); };
  s.addEventListener('pointerdown', e => { try { s.setPointerCapture(e.pointerId); } catch {} ang = angle(e); acc = 0; });
  s.addEventListener('pointermove', e => { if (ang === null) return; const a = angle(e); let d = a - ang; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; ang = a; acc += d * 50 / Math.PI; const n = Math.trunc(acc); acc -= n; cran(n); });
  for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => { ang = null; garde(); });
  s.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); cran(1); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); cran(-1); } });
  $('hPlus').onclick = () => cran(1); $('hMoins').onclick = () => cran(-1); }

export { KNOBS, eteint, fonction, mode };
