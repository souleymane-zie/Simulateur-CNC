// Centre d'usinage VMC — Écran
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import VMC from '../vmc-core.js';
import { $, AX, C, MAG, WCS, esc, f3, pad } from './base.js';
import { D } from './donnees.js';
import { AFF_MODE, R, absAff, ed, enMarche, loc, machAff, mdiEd, reg, relAff } from './etat.js';
import { cam, traj, voirTraj } from './vue3d.js';
import { KNOBS } from './pupitre.js';
import { guide } from './atelier-outils.js';

/* ---------- Écran ---------- */
const NOM_PAGE = { POS: 'ACTUAL POSITION', PROG: 'PROGRAM', OFS: 'OFFSET / SETTING', SYS: 'SYSTEM', MSG: 'MESSAGE', GRAPH: 'GRAPHIC', HELP: 'HELP' };
const SOFT = {
  POS: [['ABS', 'ABS'], ['REL', 'REL'], ['TOUT', 'ALL'], ['ORIGINE', 'ORIGIN'], ['PRESET', 'PRESET']],
  PROG: () => R.mode === 'EDIT' ? [['PROG', 'PROG'], ['DIR', 'DIR'], ['TEXTE', R.texte ? 'FIN TEXTE*' : 'TEXTE*'], ['NOUVEAU', 'NOUVEAU*'], ['EXEMPLES', 'EXEMPL.*']] : [['PROG', 'PROG'], ['DIR', 'DIR'], ['', ''], ['', ''], ['', '']],
  OFS: () => R.sous.OFS === 'REGLAGE' ? [['CORRECT', 'OFFSET'], ['DECAL', 'WORK'], ['REGLAGE', 'SETTING'], ['', ''], ['', '']] : [['CORRECT', 'OFFSET'], ['DECAL', 'WORK'], ['REGLAGE', 'SETTING'], ['MESURE', 'MEASUR'], ['+ENTREE', '+INPUT']],
  MSG: [['ALARME', 'ALARM'], ['HISTO', 'HISTRY'], ['AVERT', 'AVERT.*'], ['', ''], ['', '']],
  GRAPH: [['XY', 'XY'], ['XZ', 'XZ'], ['', ''], ['', ''], ['', '']],
  SYS: [['SYS', 'SYSTEM'], ['', ''], ['', ''], ['', ''], ['', '']],
  HELP: [['', ''], ['', ''], ['', ''], ['', ''], ['', '']]
};
const softs = () => { const s = SOFT[R.page]; return typeof s === 'function' ? s() : s; };
function pagePOS() {
  const s = R.sous.POS, g = (t, v) => `<div class="tit">${t}</div><div class="grand">${[0, 1, 2].map(k => `<b>${AX[k]}</b><b>${f3(v[k])}</b>`).join('')}</div>`;
  const pied = `<p style="margin-top:8px">ACT.F ${(+R.F || 0).toFixed(0)} MM/MIN   SACT ${R.broche ? Math.round(R.S * R.sov / 100) : 0} /MIN   T${R.tool ? R.tool.n : 0}</p><p>RUN TIME ${Math.floor(R.temps / 60)}M ${String(Math.floor(R.temps % 60)).padStart(2, '0')}S   PART COUNT ${D.pieces}</p>`;
  if (s === 'TOUT') { const bl = (t, v) => `<div><div class="tit">${t}</div><pre>${[0, 1, 2].map(k => AX[k] + pad(v[k])).join('\n')}</pre></div>`, e = R.ev && R.ev[R.i], rs = [0, 1, 2].map(k => e && e.t === 'mv' ? e.b[k] - (R.virt || R.pos)[k] : 0); return `<div class="bloc4">${bl('RELATIVE', relAff())}${bl('ABSOLUTE', absAff())}${bl('MACHINE', machAff())}${bl('DISTANCE TO GO', rs)}</div>` + pied; }
  return (s === 'REL' ? g('RELATIVE', relAff()) : g('ABSOLUTE', absAff())) + pied + (s === 'REL' ? '<p class="tit">Tapez X (ou Y, Z) puis ORIGIN : remise à zéro. X12.5 puis PRESET : valeur imposée.</p>' : '');
}
function listing(E, exe) {
  const n = 12, a = Math.max(0, Math.min(E.L.length - n, (exe >= 0 ? exe : E.l) - 4));
  return E.L.slice(a, a + n).map((ln, i) => { const l = a + i, W = VMC.mots(ln); return `<div class="lig${l === exe ? ' exe' : ''}">${W.map((w, k) => `<span data-l="${l}" data-w="${k}" class="${l === E.l && k === E.w && exe < 0 ? 'cur' : ''}">${esc(w)}</span>`).join(' ')}<span data-l="${l}" data-w="${W.length}" class="${l === E.l && E.w === W.length && exe < 0 ? 'cur' : ''}">;</span></div>`; }).join('');
}
const modaux = () => { const m = R.modal, g = x => 'G' + String(x).padStart(2, '0'); return `${g(m.mot)} ${g(m.plane)} ${m.inch ? 'G20' : 'G21'} ${m.abs ? 'G90' : 'G91'} ${g(m.wcs)} ${m.len ? 'G43 H' + m.h : 'G49'} G${m.comp}`; };
function pagePROG() {
  if (R.sous.PROG === 'DIR') { const ks = Object.keys(D.progs).sort(); return `<div class="tit">PROGRAM DIRECTORY  ${ks.length} / 400</div><table><tr><th>O NO.</th><th style="text-align:left">COMMENT</th><th>LINES</th></tr>${ks.map(k => `<tr data-o="${k}" style="cursor:pointer" class="${k === D.cur ? 'cur' : ''}"><td>O${k}</td><td style="text-align:left">${esc(VMC.nomProg(D.progs[k]).slice(0, 22))}</td><td>${D.progs[k].split('\n').length}</td></tr>`).join('')}</table><p class="tit" style="margin-top:6px">Ouvrir : tapez O0102 puis ↓ (ou touchez la ligne).</p>`; }
  if (R.mode === 'MDI') { const exe = R.mdi && enMarche() ? R.ligne : -1; return `<div class="tit">MDI   O0000</div>${listing(mdiEd, exe)}<p style="margin-top:6px">${modaux()}</p><pre>${[0, 1, 2].map(k => AX[k] + pad(absAff()[k])).join('   ')}</pre>`; }
  if (!D.progs[D.cur]) return '<p>Aucun programme. En mode EDIT, tapez O0001 puis INSERT pour en créer un.</p>';
  if (R.texte && R.mode === 'EDIT') return `<textarea id="txt" aria-label="Texte du programme" spellcheck="false" autocapitalize="characters" wrap="off">${esc(D.progs[D.cur])}</textarea>`;
  const exe = !R.mdi && enMarche() ? R.ligne : -1;
  return listing(ed, exe) + (R.mode === 'EDIT' ? '' : `<p style="margin-top:6px">${modaux()}</p><pre>${[0, 1, 2].map(k => AX[k] + pad(absAff()[k])).join('   ')}</pre>`);
}
function pageOFS() {
  const s = R.sous.OFS, m = machAff(), rel = `<pre style="margin-top:6px">MACH ${[0, 1, 2].map(k => AX[k] + pad(m[k], 9)).join(' ')}</pre>`;
  if (s === 'CORRECT') { const [r0, c0] = R.ofsCur, a = Math.floor((r0 - 1) / 10) * 10 + 1, T = ['h', 'hw', 'd', 'dw']; return `<div class="tit">TOOL OFFSET</div><table><tr><th>NO.</th><th>GEOM(H)</th><th>WEAR(H)</th><th>GEOM(D)</th><th>WEAR(D)</th></tr>${[...Array(10)].map((_, i) => { const n = a + i; return `<tr><td>${String(n).padStart(3, '0')}</td>${T.map((t, c) => `<td data-r="${n}" data-c="${c}" class="${n === r0 && c === c0 ? 'cur' : ''}">${f3(reg(t, n))}</td>`).join('')}</tr>`; }).join('')}</table>${rel}`; }
  if (s === 'DECAL') { const [r0, c0] = R.wcsCur, nom = ['00 EXT', ...WCS.map(g => g - 53 + ' G' + g)], cles = [0, ...WCS]; const bl = i => `<div><div class="tit">${String(nom[i]).padStart(2, '0')}</div><table>${[0, 1, 2].map(k => `<tr><td>${AX[k]}</td><td data-r="${i}" data-c="${k}" class="${i === r0 && k === c0 ? 'cur' : ''}">${f3(D.wcs[cles[i]][k])}</td></tr>`).join('')}</table></div>`; const p0 = Math.max(0, Math.min(3, r0 - (r0 % 2))); return `<div class="tit">WORK COORDINATES</div><div class="bloc4">${[p0, p0 + 1, p0 + 2, p0 + 3].filter(i => i < 7).map(bl).join('')}</div>${rel}`; }
  return `<div class="tit">SETTING (HANDY)</div><table><tr><td data-r="0" class="${R.setCur === 0 ? 'cur' : ''}">POINT DÉCIMAL OBLIGATOIRE (0 : non, 1 : X1000 = 1 mm)</td><td>${D.micron ? 1 : 0}</td></tr></table><p style="margin-top:8px">0 : X100 vaut 100 mm (calculatrice). 1 : X100 vaut 0,1 mm, comme beaucoup de vraies machines. Tapez 0 ou 1 puis INPUT.</p>`;
}
function pageMSG() {
  const s = R.sous.MSG, ln = a => `<p class="al">${esc(a.no)} ${esc(a.msg)}${a.ligne >= 0 && !R.mdi ? `<br>Ligne ${a.ligne + 1} : ${esc((D.progs[D.cur] || '').split('\n')[a.ligne] || '')}` : ''}</p>`;
  if (s === 'HISTO') return `<div class="tit">ALARM HISTORY</div>${R.histo.map(a => `<p>${a.h}  ${esc(a.no)} ${esc(a.msg)}</p>`).join('') || '<p>Vide.</p>'}`;
  if (s === 'AVERT') return `<div class="tit">AVERTISSEMENTS DU DERNIER CYCLE</div>${R.warn.map(w => `<p>Ligne ${w.line + 1} : ${esc(w.msg)}</p>`).join('') || '<p>Aucun.</p>'}`;
  return `<div class="tit">ALARM MESSAGE</div>${R.alarmes.map(ln).join('') || '<p>Aucune alarme.</p>'}${R.alarmes.length ? '<p>Supprimez la cause (déverrouiller l’arrêt d’urgence, dégager l’axe…) puis appuyez sur RESET.</p>' : ''}`;
}
function pageGRAPH() {
  const b = D.brut, xz = R.sous.GRAPH === 'XZ', W = 300, H = 290, pts = []; let L = 0;
  for (const e of traj) { if (e.t === 'tool') L = (MAG.find(q => q.n === e.n) || { L: 0 }).L; if (e.t === 'mv' && L) pts.push([loc(e.a, L), loc(e.b, L), e.k]); }
  const xs = [0, b.x], ys = xz ? [-b.z, 10] : [0, b.y]; for (const [a, q] of pts) { xs.push(a[0], q[0]); ys.push(xz ? a[2] : a[1], xz ? q[2] : q[1]); }
  const x0 = Math.max(-200, Math.min(...xs)) - 5, x1 = Math.min(300, Math.max(...xs)) + 5, y0 = Math.max(-100, Math.min(...ys)) - 5, y1 = Math.min(200, Math.max(...ys)) + 5, k = Math.min(W / (x1 - x0), H / (y1 - y0)), X = x => ((x - x0) * k).toFixed(1), Y = y => (H - (y - y0) * k).toFixed(1);
  const lp = loc(R.pos); return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:100%"><rect x="${X(0)}" y="${Y(xz ? 0 : b.y)}" width="${(b.x * k).toFixed(1)}" height="${((xz ? b.z : b.y) * k).toFixed(1)}" fill="#dbe5ee" stroke="#2f5d93"/>${pts.map(([a, q, t]) => `<line x1="${X(a[0])}" y1="${Y(xz ? a[2] : a[1])}" x2="${X(q[0])}" y2="${Y(xz ? q[2] : q[1])}" stroke="${t === 'G0' ? '#d07a00' : '#0a63b8'}" stroke-width="1" ${t === 'G0' ? 'stroke-dasharray="3 2"' : ''}/>`).join('')}<circle cx="${X(lp[0])}" cy="${Y(xz ? lp[2] : lp[1])}" r="4" fill="#d8261b"/></svg>`;
}
function pageSYS() { return `<div class="tit">SYSTEM (lecture seule)</div><pre>Commande     : type FANUC 0i-MF (simulée)
Machine      : centre d’usinage vertical 3 axes
               (valeurs typiques d’un VMC-850)
Courses      : X ${-C.min[0]}  Y ${-C.min[1]}  Z ${-C.min[2]} mm
Rapide       : ${C.rapide} mm/min
Dessus table : Z machine ${C.table.z} (pointe)
Magasin      : ${C.poches} poches, ${MAG.length} outils
Origine      : X0 Y0 Z0 = point de référence</pre>`; }
function pageHELP() { return `<div class="tit">AIDE RAPIDE</div><p>SHIFT puis une touche : lettre du coin (P Q R U V W I J K L D E…).</p><p>EOB : fin de bloc « ; ». CAN : efface le dernier caractère.</p><p>EDIT : mot puis INSERT, ALTER ou DELETE. O0101 puis ↓ : ouvrir.</p><p>OFS/SET → OFFSET : H et D. WORK : G54 à G59. MEASUR : mesure à la position actuelle.</p><p>L’aide complète est dans l’atelier, sous le pupitre.</p>`; }
function ecran() {
  const el = $('page'), on = R.on; $('ecran').className = on ? '' : 'eteint'; if (!on) return;
  const sl = (softs().find(x => x[0] && x[0] === R.sous[R.page]) || [])[1]; $('eTitre').textContent = NOM_PAGE[R.page] + (sl && ['POS', 'OFS', 'MSG'].includes(R.page) ? ' · ' + sl : ''); $('eProg').textContent = (R.mode === 'MDI' ? 'O0000' : 'O' + (D.cur || '----')) + ' N' + String(R.modal.n || 0).padStart(5, '0');
  const keep = R.texte && $('txt') && R.page === 'PROG'; if (!keep) el.innerHTML = { POS: pagePOS, PROG: pagePROG, OFS: pageOFS, MSG: pageMSG, GRAPH: pageGRAPH, SYS: pageSYS, HELP: pageHELP }[R.page]();
  const sk = softs(), actif = k => !!k && (R.sous[R.page] === k || k === 'TEXTE' && R.texte);
  // 12 touches sous l'écran (◀, 10 touches, ▶) ; chaque libellé, affiché en bas de l'écran, couvre deux touches
  $('soft').innerHTML = [...Array(12)].map((_, i) => { const x = i === 0 ? ['<', 'Retour'] : i === 11 ? ['>', 'Suite'] : sk[(i - 1) >> 1] || ['', '']; return `<button data-s="${x[0]}" aria-label="${i === 0 || i === 11 ? x[1] : 'Touche logicielle ' + i + (x[1] ? ' : ' + x[1] : '')}"></button>`; }).join('');
  $('sLab').innerHTML = '<span data-s="<">◀</span>' + [0, 1, 2, 3, 4].map(j => { const x = sk[j]; return x && x[0] ? `<span data-s="${x[0]}" class="${actif(x[0]) ? 'on' : ''}">${x[1]}</span>` : '<span></span>'; }).join('') + '<span>▶</span>';
  const etat = { repos: '****', marche: 'STRT', pause: 'HOLD', arret: 'STOP' }[R.etat], al = R.alarmes.length ? (R.urg ? 'EMG' : 'ALM') : '   ';
  $('bMode').textContent = AFF_MODE[R.mode].padEnd(4) + ' ' + etat + ' ' + (R.etat === 'marche' || R.jog || R.retour >= 0 ? 'MTN' : '***'); $('bEtat').innerHTML = `<span class="${al.trim() ? 'clig' : ''}">${al}</span>  ${new Date().toTimeString().slice(0, 5)}`;
}
function affiche() {
  const a = absAff(), m = machAff();
  $('dro').textContent = `       ABS       MACH\n${[0, 1, 2].map(k => AX[k] + f3(a[k]).padStart(10) + f3(m[k]).padStart(11)).join('\n')}\nT${R.tool ? R.tool.n : 0}  S${R.broche ? Math.round(R.S * R.sov / 100) : 0}${R.broche < 0 ? ' M04' : R.broche ? ' M03' : ''}  ${R.mode}`;
  $('voyants').innerHTML = `<span class="${R.ref.every(Boolean) ? 'on' : ''}">REF ${R.ref.map((r, k) => r ? AX[k] : '·').join('')}</span>` + (R.mlk ? '<span class="ct">MLK</span>' : '') + (R.zlk ? '<span class="ct">ZLK</span>' : '') + (R.drn ? '<span class="ct">DRN</span>' : '') + (R.contact ? '<span class="ct">CONTACT</span>' : '') + (R.alarmes.length ? `<span class="al">${R.urg ? 'EMG' : 'ALARME'}</span>` : '') + (R.broche ? '<span class="on">BROCHE</span>' : '') + (R.arros ? '<span class="on">ARROSAGE</span>' : '');
  if (R.page === 'POS' || R.page === 'OFS' && !R.texte || R.page === 'PROG' && R.mode !== 'EDIT' || R.page === 'GRAPH') ecran(); else if (R.on) $('bMode').textContent = AFF_MODE[R.mode].padEnd(4) + ' ' + { repos: '****', marche: 'STRT', pause: 'HOLD', arret: 'STOP' }[R.etat] + ' ' + (R.etat === 'marche' || R.jog || R.retour >= 0 ? 'MTN' : '***');
}
const press = (sel, f) => document.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', f(b)));
const seg = n => R.on ? String(n || 0).padStart(2, '0').slice(-2) : '  ';
const ETATS = { sbk: () => R.sbk, ops: () => R.ops, drn: () => R.drn, bdt: () => R.bdt, mlk: () => R.mlk, zlk: () => R.zlk, mst: () => R.mst, poff: () => R.poff, air: () => R.air, autc: () => R.autc, manc: () => R.arros, flush: () => R.flush, lampe: () => R.lampe, cw: () => R.broche > 0, ccw: () => R.broche < 0, stp: () => R.on && !R.broche, chipcw: () => R.chip > 0, chipccw: () => R.chip < 0, otrel: () => R.otrel };
function tout() {
  const on = R.on; KNOBS.forEach(k => k.maj());
  document.querySelectorAll('#pan [data-f]').forEach(b => { const f = ETATS[b.dataset.f]; if (f) b.setAttribute('aria-pressed', on && f()); });
  $('urg').setAttribute('aria-pressed', R.urg); $('on').classList.toggle('allume', on); $('start').classList.toggle('on', on && R.etat === 'marche'); $('hold').classList.toggle('on', on && R.etat === 'pause'); $('vue').classList.toggle('lampe', on && R.lampe);
  const al = on && R.alarmes.length > 0;
  ['X', 'Y', 'Z'].forEach((a, k) => $('led' + a).classList.toggle('on', on && R.ref[k])); $('ledNC').classList.toggle('al', al);
  $('sMag').textContent = seg(R.mag); $('sSpd').textContent = seg(R.tool ? R.tool.n : 0); $('sMsg').textContent = on ? (al ? (R.urg ? 'E5' : 'AL') : '--') : '  ';
  $('cle').setAttribute('aria-pressed', R.protect); $('cle').setAttribute('aria-label', 'Clé PROGRAM PROTECT : ' + (R.protect ? 'ON, programmes protégés' : 'OFF, édition autorisée'));
  $('opInfo').textContent = `${R.mode} · AVANCE ${VMC.OVR[R.ovr]} % · RAPIDE ${['F0', '25 %', '50 %', '100 %'][R.rov]} · BROCHE ${R.sov} % · MPG ${['OFF', 'X', 'Y', 'Z', '4'][R.hAxe + 1]} ×${Math.round(R.hMul * 1000)}`;
  press('#clav [data-k=SHIFT]', () => on && R.shift);
  document.querySelectorAll('#op button:not(#on):not(#urg):not(#cle), #clav button, #soft button').forEach(b => { if (!b.dataset.keep) b.disabled = !on; });
  $('vVit').textContent = R.vit ? '×' + R.vit : 'Max'; $('vTraj').setAttribute('aria-pressed', voirTraj); press('#vues [data-c]', b => b.dataset.c === cam.m);
  ecran(); affiche(); guide();
}

export { affiche, ecran, softs, tout };
