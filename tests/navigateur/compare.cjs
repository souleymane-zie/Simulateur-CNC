// Comparaison de comportement entre deux assemblages (avant / après une réorganisation du code).
//   node tests/navigateur/compare.cjs <ancien dist> <nouveau dist> [graines=1,2,3,4,5] [actions=600]
// Pour chaque machine (VMC, tour, Carvera) et chaque graine : suite d'actions pseudo-aléatoires sur tous les boutons
// de la page, image par image (horloge, hasard et animation pilotés), état relevé toutes les 25 actions ;
// puis un usinage complet guidé (programme d'exemple). Les deux dossiers doivent donner exactement les mêmes états.
// Utilise le Chromium et le Playwright installés sur la machine (pas une dépendance du projet).
const { chromium } = require('playwright');
const path = require('path');
const [ancien, nouveau, graines = '1,2,3,4,5', nAct = '600'] = process.argv.slice(2);
if (!ancien || !nouveau) { console.log('usage : node tests/navigateur/compare.cjs <ancien dist> <nouveau dist> [graines] [actions]'); process.exit(2); }
const PAGES = ['vmc', 'tour', 'carvera'];

// Horloge, hasard et boucle d'animation pilotés par l'essai
function initPage(g) {
  let s = g >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let now = 1000; performance.now = () => now; Date.now = () => 1.7e12 + now;
  window.__pas = dt => { now += dt * 1000; };
  window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__image = dt => { window.__pas(dt); const f = window.__raf; window.__raf = null; if (f) f(performance.now()); };
}

async function ouvre(dir, p, g) {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(initPage, g);
  const pg = await ctx.newPage(), err = [];
  pg.on('pageerror', e => err.push(e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) err.push(m.text()); });
  await pg.route(/^https?:/, r => r.abort());   // polices en ligne : sans effet sur le comportement
  await pg.goto('file://' + path.resolve(dir, p + '.html'));
  await pg.waitForFunction(p => window['__' + p], p);
  return { b, pg, err };
}

// Suite d'actions pseudo-aléatoires
async function singe(dir, p, g, n) {
  const { b, pg, err } = await ouvre(dir, p, g);
  const etats = await pg.evaluate(([p, g, n]) => {
    const H = window['__' + p]; let s = g * 7919 >>> 0; const rnd = k => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s % k; };
    const etat = () => { const r = {}; for (const [k, v] of Object.entries(H.R)) if (typeof v !== 'function' && k !== 'ev') r[k] = v; r.nev = H.R.ev ? H.R.ev.length : null;
      const pc = H.piece(); return JSON.stringify({ r, ls: { ...localStorage }, txt: document.body.innerText, pv: pc && pc.v }); };
    const out = [];
    for (let i = 0; i < n; i++) {
      const bs = [...document.querySelectorAll('button, [role=button], select, input[type=checkbox]')].filter(e => !e.disabled && e.offsetParent !== null);
      const e = bs[rnd(bs.length)];
      if (e) {
        if (e.tagName === 'SELECT') { e.selectedIndex = rnd(e.options.length); e.dispatchEvent(new Event('change', { bubbles: true })); }
        else { const o = { bubbles: true, pointerId: 1 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); e.click(); }
      }
      for (let k = 0; k < 2; k++) { try { window.__image(0.05); } catch (x) { out.push('EXC ' + x.message); } }
      if (i % 25 === 24) out.push(etat());
    }
    for (let k = 0; k < 400; k++) window.__image(0.1);
    out.push(etat()); return out;
  }, [p, g, n]);
  await b.close(); return { etats, err };
}

// Usinage complet guidé
async function usinage(dir, p) {
  const { b, pg, err } = await ouvre(dir, p, 1);
  const r = await pg.evaluate(p => {
    const H = window['__' + p], R = H.R, $ = i => document.getElementById(i), journal = [];
    if (p === 'carvera') {
      $('vOn').click(); R.conn = 'USB'; R.etat = 'Idle'; H.envoyer('$H');
      for (let k = 0; k < 400 && R.etat === 'Home'; k++) window.__image(0.1);
      $('auto').click(); R.vit = 50; H.lancer(Object.values(H.D().sd)[0], false);
    } else {
      $('on').click(); R.urg = false; R.ref = [true, true, true]; R.alarmes = []; $('auto').click(); H.mode(p === 'vmc' ? 'MEM' : 'AUTO'); $('start').click();
    }
    journal.push('départ : ' + R.etat + ' / ' + R.msg);
    let n = 0;
    if (p === 'carvera') while ((R.etat === 'Run' || R.etat === 'Tool') && n < 20000) { window.__image(0.1); n++; }
    else while (R.etat === 'marche' && n < 20000) { for (let k = 0; k < 10; k++) { window.__pas(0.1); H.avance(0.1); } n++; }
    journal.push('fin : ' + R.etat + ' / ' + R.msg);
    const pc = H.piece(); let somme = 0; for (const k of ['h', 'r', 'ext', 'int']) if (pc && pc[k] && pc[k].length) for (const v of pc[k]) somme += v;
    const rr = {}; for (const [k, v] of Object.entries(R)) if (typeof v !== 'function' && k !== 'ev') rr[k] = v;
    return JSON.stringify({ journal, somme, R: rr, ls: { ...localStorage }, txt: document.body.innerText });
  }, p);
  await b.close(); return { r, err };
}

const sansHeure = s => s.replace(/\d\d:\d\d(:\d\d)?/g, 'HH:MM');   // l'heure des alarmes vient de l'horloge réelle
(async () => {
  let ko = 0;
  for (const p of PAGES) {
    for (const g of graines.split(',').map(Number)) {
      const [a, b] = [await singe(ancien, p, g, +nAct), await singe(nouveau, p, g, +nAct)];
      const i = a.etats.findIndex((e, k) => sansHeure(e) !== sansHeure(b.etats[k] || ''));
      const ok = i < 0 && a.etats.length === b.etats.length && !b.err.length;
      if (!ok) ko++;
      console.log(ok ? 'ok ' : 'KO ', p, 'graine', g, i < 0 ? `${b.etats.length} états identiques` : `premier état différent : ${i}`, b.err.length ? b.err.slice(0, 3) : '');
    }
    const [a, b] = [await usinage(ancien, p), await usinage(nouveau, p)];
    const ok = sansHeure(a.r) === sansHeure(b.r) && !b.err.length; if (!ok) ko++;
    console.log(ok ? 'ok ' : 'KO ', p, 'usinage complet :', JSON.parse(b.r).journal.join(' → '), b.err.length ? b.err : '');
  }
  console.log(ko ? `${ko} différence(s)` : 'Comportement identique'); process.exitCode = ko ? 1 : 0;
})();
