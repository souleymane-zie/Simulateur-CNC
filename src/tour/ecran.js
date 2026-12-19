// Tour GSK 980TDc — Écran
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import TOUR from '../tour-core.js';
import VMC from '../vmc-core.js';
import { $, C, TUR, esc, f3, pad } from './base.js';
import { D } from './donnees.js';
import { AFF, R, absAff, base, enMarche, loc, machAff, mdiTx, ofs, piece, relAff, tcode, tr, tx } from './etat.js';
import { cam, traj, voirTraj } from './vue3d.js';
import { mesure, mesureV } from './vue.js';
import { guide } from './atelier-outils.js';

/* ---------- Écran ---------- */
const PAGES = { POS: ['POSITION', ['ABSOLUTE', 'RELATIVE', 'ALL']], PRG: ['PROGRAM', ['PROG', 'DIR']], OFT: ['OFFSET', ['GEOM', 'WEAR']], ALM: ['ALARM', ['AL', 'HIST', 'AVERT']], SET: ['SETTING', ['SETTING']], PAR: ['PARAMETER', ['PARAM']], DGN: ['DIAGNOSIS', ['I/O']], GRA: ['GRAPH', ['XZ']] };
const XZ = (v, f = pad) => `X${f(v[0])}\nZ${f(v[2])}`;
const pied = () => `<p style="margin-top:8px">F ${(+R.F || 0).toFixed(R.modal.fpm ? 0 : 3)} ${R.modal.fpm ? 'MM/MIN' : 'MM/R'}   S ${R.broche ? tr() : 0}   ${tcode()}</p><p>FEED ${TOUR.OVR[R.ovr]}%  RAPID ${['F0', '25%', '50%', '100%'][R.rov]}  SPINDLE ${R.sov}%</p><p>TIME ${Math.floor(R.temps / 60)}M${String(Math.floor(R.temps % 60)).padStart(2, '0')}S   PARTS ${D.pieces}</p>`;
function pagePOS() {
  const s = R.sous.POS, g = (t, v, a) => `<div class="tit">${t}</div><div class="grand"><b>${a[0]}</b><b>${f3(v[0])}</b><b>${a[1]}</b><b>${f3(v[2])}</b></div>`;
  if (s === 2) { const bl = (t, v, a = 'XZ') => `<div><div class="tit">${t}</div><pre>${a[0]}${pad(v[0])}\n${a[1]}${pad(v[2])}</pre></div>`, e = R.ev && R.ev[R.i], rs = [0, 1, 2].map(k => e && e.t === 'mv' ? e.b[k] - base()[k] : 0); return `<div class="bloc4">${bl('RELATIVE', relAff(), 'UW')}${bl('ABSOLUTE', absAff())}${bl('MACHINE', machAff())}${bl('DIST TO GO', rs)}</div>` + pied(); }
  return (s === 1 ? g('RELATIVE', relAff(), 'UW') : g('ABSOLUTE', absAff(), 'XZ')) + pied() + (s === 1 ? '<p class="tit">Tapez U (ou W) puis INPUT : remise à zéro. U12.5 puis INPUT : valeur imposée.</p>' : '');
}
function listing(E, exe, cur) {
  const n = 13, a = Math.max(0, Math.min(E.L.length - n, (exe >= 0 ? exe : E.l) - 5));
  return E.L.slice(a, a + n).map((ln, i) => { const l = a + i, s = ln + ';'; return `<div class="lig${l === exe ? ' exe' : ''}" data-l="${l}">${cur && l === E.l ? esc(s.slice(0, E.c)) + `<i class="cc">${esc(s[E.c] || ' ')}</i>` + esc(s.slice(E.c + 1)) : esc(s)}</div>`; }).join('');
}
const modaux = () => { const m = R.modal, g = x => 'G' + String(x).padStart(2, '0'); return `${g(m.mot)} ${m.fpm ? 'G98' : 'G99'} ${m.css ? 'G96' : 'G97'} ${m.inch ? 'G20' : 'G21'} ${tcode()}`; };
function pagePRG() {
  if (R.sous.PRG === 'DIR') { const ks = Object.keys(D.progs).sort(); return `<div class="tit">PROGRAM DIRECTORY   ${ks.length} / 384</div><table><tr><th>O NO.</th><th style="text-align:left">COMMENT</th><th>LINES</th></tr>${ks.map((k, i) => `<tr data-o="${k}" class="${i === R.dirCur ? 'cur' : ''}"><td>O${k}${k === D.cur ? ' *' : ''}</td><td style="text-align:left">${esc(VMC.nomProg(D.progs[k]).slice(0, 22))}</td><td>${D.progs[k].split('\n').length}</td></tr>`).join('')}</table><p class="jau" style="margin-top:6px">Ouvrir : ↑ ↓ puis INPUT, ou tapez O0005 puis INPUT (crée le programme s’il n’existe pas).</p>`; }
  if (R.mode === 'MDI') { const exe = R.mdi && enMarche() ? R.ligne : -1; return `<div class="tit">MDI ${R.ins ? 'INS' : 'ALT'}</div>${listing(mdiTx, exe, exe < 0)}<p style="margin-top:6px">${modaux()}</p><pre>${XZ(absAff())}</pre>`; }
  if (!D.progs[D.cur]) return '<p>Aucun programme. PROGRAM puis F2 (DIR) : tapez O0001 puis DATA INPUT.</p>';
  const exe = !R.mdi && enMarche() ? R.ligne : -1, ed = R.mode === 'EDIT';
  return (ed ? `<div class="tit">EDIT ${R.ins ? 'INS' : 'ALT'}${D.prot ? '   PROTÉGÉ' : ''}</div>` : '') + listing(tx, exe, exe < 0) + (ed ? '' : `<p style="margin-top:6px">${modaux()}</p>`);
}
function pageOFT() {
  const w = R.sous.OFT === 'WEAR', a = Math.floor((R.ofsCur - 1) / 8) * 8 + 1, m = machAff();
  return `<div class="tit">TOOL OFFSET ${w ? '(WEAR)' : '(GEOMETRY)'}</div><table><tr><th>NO.</th><th>X</th><th>Z</th>${w ? '' : '<th>R</th><th>T</th>'}</tr>${[...Array(8)].map((_, i) => { const n = a + i, o = ofs(w ? 'w' : 'g', n); return `<tr data-r="${n}" class="${n === R.ofsCur ? 'cur' : ''}"><td>${String(n).padStart(3, '0')}</td><td>${f3(o[0])}</td><td>${f3(o[1])}</td>${w ? '' : `<td>${f3(o[2] || 0)}</td><td>${o[3] || 0}</td>`}</tr>`; }).join('')}</table>
  <pre style="margin-top:6px">MACH X${pad(m[0], 9)}  Z${pad(m[2], 9)}   ${tcode()}</pre><p class="jau">${w ? 'X ou Z puis INPUT : valeur. U ou W puis INPUT : ajoute.' : 'Après une passe : Z0 puis INPUT (face), X + Ø mesuré puis INPUT (diamètre). U ou W : ajoute.'}</p>`;
}
function pageALM() {
  const s = R.sous.ALM, ln = a => `<p class="al">${esc(a.no)} ${esc(a.msg)}${a.ligne >= 0 && !R.mdi ? `<br>Ligne ${a.ligne + 1} : ${esc((D.progs[D.cur] || '').split('\n')[a.ligne] || '')}` : ''}</p>`;
  if (s === 'HIST') return `<div class="tit">ALARM HISTORY</div>${R.histo.map(a => `<p>${a.h}  ${esc(a.no)} ${esc(a.msg)}</p>`).join('') || '<p>Vide.</p>'}`;
  if (s === 'AVERT') return `<div class="tit">AVERTISSEMENTS DU DERNIER CYCLE</div>${R.warn.map(w => `<p>Ligne ${w.line + 1} : ${esc(w.msg)}</p>`).join('') || '<p>Aucun.</p>'}`;
  return `<div class="tit">ALARM</div>${R.alarmes.map(ln).join('') || '<p>Aucune alarme.</p>'}${R.alarmes.length ? '<p>Supprimez la cause puis appuyez sur RESET.</p>' : ''}`;
}
/** @type {[string, () => any, string][]} */
const REGL = [['PROGRAM SWITCH', () => D.prot ? 'OFF' : 'ON', 'écriture des programmes : 1 = permise, 0 = interdite'], ['POINT DÉCIMAL', () => D.micron ? 1 : 0, '1 : X1000 vaut 1 mm (sans point = micron) ; 0 : X100 vaut 100 mm']];
function pageSET() { return `<div class="tit">SETTING</div><table>${REGL.map(([t, v], i) => `<tr data-r="${i}" class="${i === R.setCur ? 'cur' : ''}"><td>${t}</td><td>${v()}</td></tr>`).join('')}</table><p style="margin-top:8px">${REGL[R.setCur][2]}</p><p class="jau">↑ ↓ pour choisir, tapez 0 ou 1 puis INPUT.</p>`; }
function pagePAR() { return `<div class="tit">PARAMETER (lecture seule)</div><pre>Courses X (Ø)   ${-C.min[0]} mm
Courses Z       ${-C.min[2]} mm
Rapide          ${C.rapide} mm/min
Retour origine  ${C.ref} mm/min
Broche maxi     ${C.smax} tr/min
Tourelle        ${C.postes} postes, électrique
Origine         X0 Z0 = point de référence
Avance au démarrage  G98 (mm/min)</pre><p class="jau">Valeurs typiques, non relevées sur votre machine.</p>`; }
function pageDGN() {
  const bit = (n, v, t) => `<tr><td>${n}</td><td class="${v ? 'jau' : ''}">${v ? 1 : 0}</td><td style="text-align:left">${t}</td></tr>`;
  return `<div class="tit">DIAGNOSIS · ENTRÉES / SORTIES</div><table>${bit('ESP', !R.urg, 'arrêt d’urgence déverrouillé')}${bit('DECX', R.pos[0] > -2, 'came de décélération X')}${bit('DECZ', R.pos[2] > -2, 'came de décélération Z')}${TUR.map(t => bit('T0' + t.n, R.tool.n === t.n && Math.abs(R.tAng + (t.n - 1) * Math.PI / 2) < 1e-3, 'capteur tourelle poste ' + t.n)).join('')}${bit('M03', R.broche > 0, 'broche sens horaire')}${bit('M04', R.broche < 0, 'broche sens anti-horaire')}${bit('M08', R.arros, 'arrosage')}${bit('LUB', R.lub, 'graissage')}${bit('CHUCK', 1, 'mandrin serré')}</table>`;
}
function pageGRA() {
  const b = D.brut, W = 300, H = 290, pts = []; let o = TUR[0];
  for (const e of traj) { if (e.t === 'tool') o = TUR.find(q => q.n === e.n) || o; if (e.t === 'mv') pts.push([loc(e.a, o), loc(e.b, o), e.k]); }
  const zs = [-b.l, b.sur], xs = [0, b.d / 2]; for (const [a, q] of pts) { zs.push(a[2], q[2]); xs.push(a[0] / 2, q[0] / 2); }
  const z0 = Math.max(-b.l - 10, Math.min(...zs)) - 5, z1 = Math.min(150, Math.max(...zs)) + 5, x0 = -5, x1 = Math.min(150, Math.max(...xs)) + 5, k = Math.min(W / (z1 - z0), H / (x1 - x0)), Z = z => ((z - z0) * k).toFixed(1), X = x => (H - (x - x0) * k).toFixed(1);
  const lp = loc(R.pos), pr = TOUR.profil(piece).map(([z, r]) => `${Z(z)},${X(r)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:100%"><line x1="0" x2="${W}" y1="${X(0)}" y2="${X(0)}" stroke="#7fd4ff" stroke-dasharray="6 3 1 3"/><polyline points="${Z(-b.l)},${X(0)} ${pr} ${Z(b.sur)},${X(0)}" fill="#3a5d8a" stroke="#9fc3ef"/>${pts.map(([a, q, t]) => `<line x1="${Z(a[2])}" y1="${X(a[0] / 2)}" x2="${Z(q[2])}" y2="${X(q[0] / 2)}" stroke="${t === 'G0' ? '#ffb347' : t === 'TH' ? '#f07af0' : '#7fe0ff'}" stroke-width="1" ${t === 'G0' ? 'stroke-dasharray="3 2"' : ''}/>`).join('')}<circle cx="${Z(lp[2])}" cy="${X(lp[0] / 2)}" r="4" fill="#ff4b3a"/><text x="4" y="12" fill="#9fb4d6" font-size="10">Z → , X (rayon) ↑ · pointe d’outil en rouge</text></svg>`;
}
function ecran() {
  const el = $('page'), on = R.on; $('ecran').className = on ? '' : 'eteint'; if (!on) return;
  const [nom, sp] = PAGES[R.page], sv = R.sous[R.page], si = typeof sv === 'number' ? sv : sp.indexOf(sv);
  $('eTitre').textContent = nom + (sp.length > 1 ? ' · ' + sp[si] : ''); $('eProg').textContent = (R.mode === 'MDI' ? 'O0000' : 'O' + (D.cur || '----')) + ' N' + String(R.modal.n || 0).padStart(4, '0');
  el.innerHTML = { POS: pagePOS, PRG: pagePRG, OFT: pageOFT, ALM: pageALM, SET: pageSET, PAR: pagePAR, DGN: pageDGN, GRA: pageGRA }[R.page]();
  $('sLab').innerHTML = `<span data-sk="0">◀</span>${[0, 1, 2, 3, 4].map(j => sp[j] ? `<span data-sk="${j + 1}" class="${j === si ? 'act' : ''}">${sp[j]}</span>` : '<span></span>').join('')}<span data-sk="6">▶</span>`;
  barre();
}
function barre() {
  const etat = { repos: 'STOP', marche: 'RUN ', pause: 'HOLD', arret: 'ALM ' }[R.etat], al = R.alarmes.length ? (R.urg ? 'ESP' : 'ALM') : '   ';
  $('bMode').textContent = AFF[R.mode].padEnd(4) + ' ' + etat + (R.mlk ? ' MLK' : '') + (R.drn ? ' DRY' : '') + (R.sbk ? ' SBK' : ''); $('bEtat').innerHTML = `<span class="${al.trim() ? 'clig' : ''}">${al}</span>  ${new Date().toTimeString().slice(0, 5)}`;
}
function affiche() {
  const a = absAff(), m = machAff();
  $('dro').textContent = `       ABS       MACH\nX${f3(a[0]).padStart(10)}${f3(m[0]).padStart(11)}\nZ${f3(a[2]).padStart(10)}${f3(m[2]).padStart(11)}\n${tcode()}  S${R.broche ? tr() : 0}${R.broche < 0 ? ' M04' : R.broche ? ' M03' : ''}  ${AFF[R.mode]}`;
  $('voyants').innerHTML = `<span class="${R.ref[0] && R.ref[2] ? 'on' : ''}">ZERO ${R.ref[0] ? 'X' : '·'}${R.ref[2] ? 'Z' : '·'}</span>` + (R.mlk ? '<span class="ct">MLK</span>' : '') + (R.drn ? '<span class="ct">DRY</span>' : '') + (R.copeau ? '<span class="ct">COPEAU</span>' : '') + (R.alarmes.length ? `<span class="al">${R.urg ? 'ESP' : 'ALARME'}</span>` : '') + (R.broche ? '<span class="on">BROCHE</span>' : '') + (R.arros ? '<span class="on">ARROSAGE</span>' : '');
  if (['POS', 'GRA', 'DGN'].includes(R.page) || R.page === 'PRG' && enMarche() || R.page === 'OFT') ecran(); else if (R.on) barre();
  mpgTxt(); if (!$('mesure').hidden && piece && piece.v !== mesureV) mesure();
}
const press = (sel, f) => document.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', f(b)));
const ETATS = { sbk: () => R.sbk, bdt: () => R.bdt, mlk: () => R.mlk, mst: () => R.mst, drn: () => R.drn, ops: () => R.ops, cw: () => R.broche > 0, ccw: () => R.broche < 0, stp: () => !R.broche, cool: () => R.arros, lub: () => R.lub, rapide: () => R.rapide };
function tout() {
  const on = R.on;
  press('#modes [data-m]', b => on && b.dataset.m === R.mode); press('#fonc [data-f], #aux [data-f], #axes [data-f]', b => { const f = ETATS[b.dataset.f]; return on && !!f && f(); });
  press('#incr [data-i]', b => on && (R.mode === 'MPG' ? [0.001, 0.01, 0.1, 1][+b.dataset.i] === R.hMul : +b.dataset.i === R.rov));
  $('urg').setAttribute('aria-pressed', R.urg); $('start').classList.toggle('on', on && R.etat === 'marche'); $('hold').classList.toggle('on', on && R.etat === 'pause');
  $('leds').innerHTML = `${[['X', on && R.ref[0]], ['Y', false], ['Z', on && R.ref[2]], ['4th', false], ['C', false]].map(([a, v]) => `<span class="${v ? 'on' : ''}" title="Retour à l’origine ${a}"><i></i>${a}</span>`).join('')}<span class="sep"></span><span class="${on && R.alarmes.length ? 'al' : ''}"><i></i>ALM</span><span class="${on && !R.alarmes.length ? 'on' : ''}"><i></i>READY</span><span class="${on && R.etat === 'marche' ? 'on' : ''}"><i></i>RUN</span><span class="usb" title="Prise USB (non simulée)"></span>`;
  $('sTool').textContent = on ? String(R.tool.n).padStart(2, '0') : '  '; $('on').classList.toggle('allume', on); $('off').classList.toggle('allume', !on); $('hydOn').classList.toggle('allume', on && R.hyd); $('hydOff').classList.toggle('allume', on && !R.hyd);
  $('opInfo').textContent = on ? `FEED ${TOUR.OVR[R.ovr]} % (manuel ${TOUR.JOG[R.ovr]} mm/min) · SPINDLE ${R.sov} % · RAPID ${['F0', '25 %', '50 %', '100 %'][R.rov]}` : '—';
  press('#clav [data-k=INS]', () => on && !R.ins);
  document.querySelectorAll('#op button:not(#on):not(#urg):not(#off), #clav button').forEach(b => { if (!b.dataset.keep) b.disabled = !on; });
  $('vVit').textContent = R.vit ? '×' + R.vit : 'Max'; $('vTraj').setAttribute('aria-pressed', voirTraj); press('#vues [data-c]', b => b.dataset.c === cam.m);
  ecran(); affiche(); guide();
}
function mpgTxt() { $('mpg').title = R.on ? `Axe ${'XYZ'[R.hAxe]} · ${String(R.hMul).replace('.', ',')} mm/cran${R.hAxe === 0 ? ' (Ø)' : ''}${R.mode === 'MPG' ? '' : ' · mode MPG requis'}` : ''; }

export { PAGES, REGL, affiche, ecran, tout };
