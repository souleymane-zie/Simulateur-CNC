// Fraiseuse de bureau type Carvera — Page Fichier : lignes, MDI, aperçu du trajet
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import { $, K, esc } from './base.js';
import { ico } from './icones.js';
import { D, R, outilN } from './donnees.js';
import { traj } from './vue3d.js';
import { fichier } from './programmes.js';
import { envoyer } from './commandes.js';

/* ---------- Page Fichier : lignes, MDI, aperçu du trajet ---------- */
function listeLignes() {
  const t = fichier(), el = $('lignes');
  el.innerHTML = t === null ? '<div class="vide">Aucun fichier sélectionné. Icône Fichier (en bas à gauche) : « Distant » → « Sélectionner ».</div>' : t.split(/\r?\n/).map((l, i) => `<div data-n="${i}"><i>${i + 1}</i>${esc(l)}</div>`).join('');
  ligneSel = -1;
}
let ligneSel = -1;
function marqueLigne() { const n = R.ev && !R.mdi && R.ligne !== undefined ? R.ligne : -1; if (n === ligneSel) return; const el = $('lignes'), a = el.querySelector('.sel'); a && a.classList.remove('sel'); ligneSel = n; const b = el.querySelector(`[data-n="${n}"]`); if (b) { b.classList.add('sel'); const r = b.offsetTop - el.offsetTop; if (r < el.scrollTop || r > el.scrollTop + el.clientHeight - 20) el.scrollTop = r - el.clientHeight / 2; } }
$('navG').addEventListener('click', e => { const b = e.target.closest('[data-nav]'); if (!b) return; const el = $('lignes'), h = el.clientHeight; el.scrollTop = { debut: 0, prec: el.scrollTop - h, suiv: el.scrollTop + h, fin: el.scrollHeight }[b.dataset.nav]; });
$('bMdi').onclick = () => { $('gauche').hidden = true; $('mdi').hidden = false; $('cIn').focus(); };
$('bFile').onclick = () => { $('mdi').hidden = true; $('gauche').hidden = false; };
$('console').onsubmit = e => { e.preventDefault(); const v = $('cIn').value.trim(); if (!v) return; $('cIn').value = ''; envoyer(v); };
// Aperçu : rouge = déplacements rapides, vert = usinage (comme GcodeViewer.py) ; en coordonnées de travail
let SEG = [];
const AP = { yaw: -.55, pit: .95, z: 1, px: 0, py: 0, mode: 'orbit', voir: {}, i: 0, jeu: false };
function segments() {
  SEG = []; let L = 0, n = -1; for (const e of traj) { if (e.t === 'tool') { n = e.n; L = (K.reel(outilN(e.n)) || { L: 0 }).L; } if (e.t !== 'mv') continue; const w = D.wcs, c = p => [p[0] - w[0], p[1] - w[1], p[2] - L - w[2]]; SEG.push({ a: c(e.a), b: c(e.b), k: e.k, n }); }
  const ns = [...new Set(SEG.map(s => s.n).filter(n => n > 0))]; $('tT').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button class="tb${ns.includes(n) ? (AP.voir[n] === false ? ' eteint' : ' actif') : ''}" data-t="${n}"${ns.includes(n) ? '' : ' disabled'} style="width:34px;font-size:14px">T${n}</button>`).join('');
  $('curseur').max = SEG.length; AP.i = SEG.length; $('curseur').value = AP.i; apSale = true;
}
let apSale = true;
function apercu() {
  const c = $('apercu'), dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr); if (!W || !H) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); if (!SEG.length) return;
  const cy = Math.cos(AP.yaw), sy = Math.sin(AP.yaw), cp = Math.cos(AP.pit), sp = Math.sin(AP.pit);
  const pr = p => { const u = cy * p[0] - sy * p[1], v = sy * p[0] + cy * p[1]; return [u, -(v * cp + p[2] * sp)]; };
  let a = [1e9, 1e9, -1e9, -1e9]; for (const s of SEG) for (const p of [s.a, s.b]) { const q = pr(p); a = [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])]; }
  const k = Math.min(W * .86 / Math.max(1, a[2] - a[0]), H * .7 / Math.max(1, a[3] - a[1])) * AP.z, ox = W / 2 - (a[0] + a[2]) / 2 * k + AP.px * dpr, oy = H / 2 - (a[1] + a[3]) / 2 * k + AP.py * dpr;
  const P = p => { const q = pr(p); return [ox + q[0] * k, oy + q[1] * k]; };
  x.lineWidth = Math.max(1, dpr); const axes = [[[10, 0, 0], '#e74c3c'], [[0, 10, 0], '#229954'], [[0, 0, 10], '#3498db']]; for (const [v, col] of axes) { const o = P([0, 0, 0]), q = P(v); x.strokeStyle = col; x.beginPath(); x.moveTo(...o); x.lineTo(...q); x.stroke(); }
  for (let pass = 0; pass < 2; pass++) { x.globalAlpha = pass ? 1 : .28; for (let i = pass ? 0 : AP.i; i < (pass ? AP.i : SEG.length); i++) { const s = SEG[i]; if (AP.voir[s.n] === false) continue; x.strokeStyle = s.k === 'G0' ? '#ff0000' : '#00ff00'; x.beginPath(); x.moveTo(...P(s.a)); x.lineTo(...P(s.b)); x.stroke(); } }
  x.globalAlpha = 1; const s = SEG[Math.max(0, Math.min(SEG.length - 1, AP.i - 1))]; if (s) { const q = P(AP.i ? s.b : SEG[0].a); x.fillStyle = '#fff'; x.beginPath(); x.arc(q[0], q[1], 4 * dpr, 0, 7); x.fill(); }
}
{ const c = $('apercu'); let d = null; c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); d = [e.clientX, e.clientY]; });
  c.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; d = [e.clientX, e.clientY]; if (AP.mode === 'pan') { AP.px += dx; AP.py += dy; } else { AP.yaw -= dx * .01; AP.pit = Math.max(0, Math.min(1.57, AP.pit - dy * .01)); } apSale = true; });
  for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => d = null); c.addEventListener('wheel', e => { e.preventDefault(); AP.z = Math.max(.2, Math.min(20, AP.z * Math.exp(-e.deltaY * .001))); apSale = true; }, { passive: false }); }
$('outilsA').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.ap;
  if (b.dataset.t) { const n = +b.dataset.t; AP.voir[n] = AP.voir[n] === false; segments(); return; }
  if (k === 'orbit' || k === 'pan') { AP.mode = k; document.querySelectorAll('[data-ap=orbit],[data-ap=pan]').forEach(x => x.classList.toggle('actif', x === b)); }
  if (k === 'plus') AP.z *= 1.25; if (k === 'moins') AP.z /= 1.25; if (k === 'cadre') { AP.z = 1; AP.px = AP.py = 0; AP.yaw = -.55; AP.pit = .95; }
  if (k === 'oeil') { const tous = Object.values(AP.voir).some(v => v === false); for (let n = 1; n <= 8; n++) AP.voir[n] = tous ? true : false; segments(); }
  apSale = true; });
$('lecture').addEventListener('click', e => { const b = e.target.closest('[data-lec]'); if (!b) return; const k = b.dataset.lec, n = SEG.length, pas = Math.max(1, Math.round(n / 50));
  if (k === 'jouer') { AP.jeu = !AP.jeu; if (AP.jeu && AP.i >= n) AP.i = 0; b.innerHTML = ico(AP.jeu ? 'suspend' : 'start'); }
  else { AP.i = k === 'debut' ? 0 : k === 'fin' ? n : Math.max(0, Math.min(n, AP.i + (k === 'av' ? pas : -pas))); }
  $('curseur').value = AP.i; apSale = true; });
$('curseur').oninput = e => { AP.i = +e.target.value; apSale = true; };
document.querySelector('[data-ap=orbit]').classList.add('actif');

// Affectations depuis les autres modules (un import ne peut pas être réaffecté)
const fixeApSale = v => { apSale = v; };

export { AP, SEG, apSale, apercu, fixeApSale, listeLignes, marqueLigne, segments };
