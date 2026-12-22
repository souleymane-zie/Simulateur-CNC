// Essai rapide des pages assemblées dans Chromium (npm run test:navigateur, après npm run build).
//   node tests/navigateur/fumee.cjs [dist]
// Pour chaque page, en largeur téléphone (390 px) et bureau (1280 px) : chargement sans erreur, puis chaque vue 3D,
// la porte, le carénage, et pour les machines un usinage complet du premier programme d'exemple jusqu'à la fin.
// Utilise le Chromium et le Playwright installés sur la machine (pas une dépendance du projet) : hors du build Vercel.
const { chromium } = require('playwright');
const path = require('path');
const dir = path.resolve(process.argv[2] || 'dist');

async function essai(b, p, w) {
  const pg = await b.newPage({ viewport: { width: w, height: 900 } }), err = [];
  pg.on('pageerror', e => err.push(e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|net::/.test(m.text())) err.push(m.text()); });
  await pg.route(/^https?:/, r => r.abort());   // polices en ligne
  await pg.goto('file://' + path.join(dir, p + '.html'));
  let fin = '';
  if (p !== 'index') {
    await pg.waitForFunction(p => window['__' + p], p);
    fin = await pg.evaluate(async p => {
      const H = window['__' + p], R = H.R, v0 = () => H.piece() && H.piece().v, $ = i => document.getElementById(i), att = () => new Promise(r => setTimeout(r, 30));
      for (const e of document.querySelectorAll('[data-c]')) { /** @type {HTMLElement} */ (e).click(); await att(); }
      for (const i of ['porte', 'carter']) if ($(i)) { $(i).click(); await att(); $(i).click(); await att(); }
      if (p === 'carvera') {
        $('vOn').click(); R.conn = 'USB'; R.etat = 'Idle'; H.envoyer('$H');
        for (let k = 0; k < 200 && R.etat === 'Home'; k++) await att();
        const a = v0(); $('auto').click(); R.vit = 1000; H.lancer(Object.values(H.D().sd)[0], false);
        const t0 = Date.now(); while ((R.etat === 'Run' || R.etat === 'Tool') && Date.now() - t0 < 60000) await att();
        return R.etat + (v0() === a ? ' sans enlèvement de matière' : '');
      }
      const a = v0(), feu = n => document.querySelector(`#pan [data-f=${n}]`).getAttribute('aria-pressed') === 'true'; $('on').click(); R.urg = false; R.ref = [true, true, true]; R.alarmes = []; $('auto').click(); H.mode(p === 'vmc' ? 'MEM' : 'AUTO'); $('start').click();
      // Voyants du pupitre pendant le cycle, par la boucle de la page : outil affiché et broche en marche
      R.vit = 20; const t0 = Date.now(); while (Date.now() - t0 < 15000 && !(R.tool && R.tool.n === (p === 'vmc' ? 6 : 2) && R.broche)) await att(); await att(); await att();
      const aff = +$(p === 'vmc' ? 'sSpd' : 'sTool').textContent, voyants = aff === R.tool.n && feu('cw') && !feu('stp') ? '' : ` sans voyants à jour (outil ${R.tool.n}, affiché ${aff})`;
      // Onglets : la zone choisie est affichée, sans débordement en largeur
      let zones = ''; for (const b of document.querySelectorAll('#zones [data-z]')) { b.click(); await att(); if (!$(b.dataset.z).offsetHeight || document.documentElement.scrollWidth > innerWidth) zones += ' sans zone ' + b.dataset.z; }
      let n = 0; while (R.etat === 'marche' && n < 200000) { H.avance(0.1); n++; }
      return R.etat + voyants + zones + (v0() === a ? ' sans enlèvement de matière' : '') + (R.alarmes.length ? ' alarmes ' + R.alarmes.map(a => a.n || a).join(',') : '');
    }, p);
    await pg.waitForTimeout(300);
  }
  await pg.close(); return { err, fin };
}

(async () => {
  const b = await chromium.launch(); let ko = 0;
  await Promise.all(['index', 'vmc', 'tour', 'carvera'].map(async p => { for (const w of [390, 1280]) {
    const { err, fin } = await essai(b, p, w);
    const ok = !err.length && !/alarme|Alarm|marche|Run|sans/.test(fin);
    if (!ok) ko++;
    console.log(ok ? 'ok ' : 'KO ', p, w + ' px', fin ? 'fin du cycle : ' + fin : '', err.slice(0, 3).join(' | '));
  } }));
  await b.close();
  console.log(ko ? ko + ' essai(s) en échec' : 'Pages correctes'); process.exitCode = ko ? 1 : 0;
})();
