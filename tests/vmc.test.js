// Tests du centre d'usinage : éditeur mot à mot, contacts, courses, montage et coordonnées machine du moteur
const CNC = require('../src/engine.js'), V = require('../src/vmc-core.js'), { EXEMPLES, BRUTS } = require('../src/data.js');
let ko = 0;
const ok = (c, m, got) => { console.log(c ? 'ok ' : 'KO ', m, c ? '' : JSON.stringify(got)); if (!c) { ko++; process.exitCode = 1; } };
const near = (a, b, t, m) => ok(Math.abs(a - b) <= t, `${m} (${+a.toFixed(4)} attendu ${b})`, a);

/* Éditeur */
const e = new V.Editeur('O0001\nG00 X10.\nM30');
e.bas(); e.insere('Y5.'); ok(e.L[1] === 'G00 Y5. X10.', 'INSERT après le mot du curseur', e.L);
e.insere(';G01Z-1.F100;'); ok(e.L.join('|') === 'O0001|G00 Y5.|G01 Z-1. F100|X10.|M30' && e.mot() === ';', 'INSERT avec fins de bloc', e.L);
e.debut(); ok(e.cherche('Z-1') && e.mot() === 'Z-1.', 'recherche Z-1 trouve Z-1.', e.mot());
e.remplace('Z-2.'); ok(e.L[2] === 'G01 Z-2. F100', 'ALTER', e.L);
e.efface(); ok(e.L[2] === 'G01 F100' && e.mot() === 'F100', 'DELETE d’un mot', e.L);
e.l = 1; e.w = e.W().length; e.efface(); ok(e.L[1] === 'G00 Y5. G01 F100', 'DELETE sur « ; » joint deux blocs', e.L);
ok(e.cherche('M') && e.mot() === 'M30', 'recherche par adresse', e.mot());
ok(V.mots('#1=#2+[3*4]').length === 1 && V.mots('G43 H1 Z10.(APPROCHE)').length === 4, 'découpage des mots et des macros');
const vide = new V.Editeur('O0002'); vide.w = 1; vide.insere('G00X0;'); ok(vide.L.join('|') === 'O0002|G00 X0', 'INSERT sur la fin de bloc : nouveau bloc', vide.L);

/* Programmes */
ok(V.numero('O0101 (PLAQUE)') === '0101' && V.nomProg('O0101 (PLAQUE)') === 'PLAQUE', 'numéro et nom de programme');
const progs = { '0001': 'O0001\nM98 P0002\nM30', '0002': 'O0002\nG00 X1.\nM99' }, t = V.aLancer(progs, '0001', 2);
ok(t.split('\n')[1] === '' && t.includes('O0002'), 'départ au curseur et sous-programmes joints', t);

/* Brut, contacts, montage, courses */
const b = { ...BRUTS.fraise }, piece = new CNC.Bloc(b), palp = { d: 10, type: 'palpeur' }, c = V.coin(b);
ok(c[0] === -460 && c[1] === -290 && c[2] === -620, 'brut centré sur la table, posé sur les cales', c);
near(V.jeu(piece, palp, [-5.003, 40, -5]), 0.003, 1e-3, 'jeu latéral face gauche');
near(V.jeu(piece, palp, [60, 40, 0.5]), 0.5, 1e-6, 'jeu au-dessus de la pièce');
ok(V.jeu(piece, palp, [-30, 40, -5]) === Infinity, 'loin de la pièce : pas de contact');
ok(V.jeu(piece, palp, [-4, 40, -5]) < -0.9, 'pénétration latérale négative');
ok(/table/.test(V.montage(b, { d: 10 }, [60, -40, -36], 100)), 'collision avec la table');
ok(/bride/.test(V.montage(b, { d: 10 }, [-8, 40, -20], 100)), 'collision avec une bride');
ok(/nez/.test(V.montage(b, { d: 10 }, [60, 40, -30], 20)), 'collision du nez de broche (outil trop court)');
ok(V.montage(b, { d: 10 }, [60, 40, -5], 100) === null, 'outil long : pas de collision du montage');
ok(V.course([1, 0, 0], [true, true, true]).no === 'OT0500' && V.course([0, 0, -551], [false, false, false]).no === 'OT0507' && V.course([-10, -10, -10], [true, true, true]) === null, 'courses et limites logicielles');

/* Moteur en coordonnées machine */
const reg = V.reglageIdeal(b, V.MAGASIN), outils = V.MAGASIN.map(q => ({ n: q.n, d: q.d, type: q.type }));
ok(reg.h[1] === -520 && reg.g54[0] === -460, 'réglages exacts : H1 = Z dessus + L', reg);
const o = { machine: 'fraise', home: [0, 0, 0], pos: [-100, -100, -50], decal: { 54: reg.g54 }, hofs: h => reg.h[h] || 0, dofs: d => d === 1 ? 5 : 0, offInit: true, outils, outil: 1, mdi: true };
let r = CNC.interpret('G90 G00 X0 Y0\nG43 H1 Z10.\nG91 G28 Z0\nG90 G53 X-5.', o), mv = r.ev.filter(q => q.t === 'mv').map(q => q.b);
ok(!r.alarm && mv[0].join() === '-460,-290,-50' && mv[1][2] === -510 && mv[2][2] === 0 && mv[3][0] === -5, 'G54, G43 H, G28 et G53 en repère machine', mv);
r = CNC.interpret('G41 D1 G01 X10. Y10. F100\nX50.\nG40 X60.', { ...o, pos: [-460, -290, -510] }); mv = r.ev.filter(q => q.t === 'mv');
near(mv[1].b[1] - (-290 + 10), 5, 1e-6, 'G41 D1 lit le registre D (rayon 5)');
r = CNC.interpret('T6 M06', { ...o, outil: 1, pos: [-100, -100, -300] }); ok(r.ev[0].b[2] === 0 && r.ev[1].t === 'tool', 'M06 remonte en Z0 machine puis change l’outil', r.ev);

/* Programme exemple complet : cotes de la plaque en repère machine */
{ const p = new CNC.Bloc(b), mag = V.MAGASIN; let tool = null;
  const src = V.aLancer(Object.fromEntries(EXEMPLES.fraise.map(([, x]) => [V.numero(x), x])), '0101');
  const q = CNC.interpret(src, { ...o, mdi: false, pos: [0, 0, 0], outil: 0, dofs: d => (mag.find(m => m.n === d) || { d: 0 }).d / 2 });
  ok(!q.alarm, 'O0101 sans alarme', q.alarm); let hit = null;
  for (const ev of q.ev) { if (ev.t === 'tool') tool = mag.find(m => m.n === ev.n); if (ev.t !== 'mv' || !tool) continue; const l = x => [x[0] - c[0], x[1] - c[1], x[2] - tool.L - c[2]], le = { ...ev, a: l(ev.a), b: l(ev.b) }, L = CNC.dist(le, 'fraise'); if (L < 1e-9) continue;
    for (const x of [le.a, le.b]) { const m = V.montage(b, tool, x, tool.L); if (m) hit = hit || m; } const h = CNC.usiner(p, 'fraise', tool, le, 0, L, L); if (h) { hit = hit || h; } }
  ok(!hit, 'O0101 sans collision', hit);
  near(p.mesure(60, 40), -7, .01, 'poche'); near(p.mesure(4, 40), -11, .01, 'contour extérieur'); near(p.mesure(6, 40), -1, .01, 'surfaçage'); near(p.mesure(20, 20), -25, .01, 'trou débouchant'); }
console.log(ko ? `${ko} échec(s)` : 'Tous les tests VMC passent');
