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

/* Paramétrage des outils */
ok(V.magasinValide(V.MAGASIN).length === V.MAGASIN.length, 'magasin d’origine valide');
ok(/1 à 24/.test(V.outilValide({ n: 25, type: 'plate', d: 10, L: 100 })) && /1 à 24/.test(V.outilValide({ n: 2.5, type: 'plate', d: 10, L: 100 })), 'numéro hors magasin refusé');
ok(/occupée/.test(V.outilValide({ n: 1, type: 'plate', d: 10, L: 100 }, V.MAGASIN)), 'poche déjà occupée refusée');
ok(/Type/.test(V.outilValide({ n: 7, type: 'scie', d: 10, L: 100 })) && /Diamètre/.test(V.outilValide({ n: 7, type: 'plate', d: 0, L: 100 })) && /Longueur/.test(V.outilValide({ n: 7, type: 'plate', d: 10, L: 20 })), 'type, diamètre et longueur contrôlés');
{ const t = V.outilValide({ n: 7, type: 'boule', d: 8.0004, L: '110', nom: '  ' }, V.MAGASIN); ok(t.n === 7 && t.d === 8 && t.L === 110 && t.nom === 'Fraise boule Ø8', 'outil accepté, nom automatique', t); }
ok(V.magasinValide([...V.MAGASIN, { ...V.MAGASIN[0] }]) === null && V.magasinValide([]) === null, 'sauvegarde invalide écartée');
// Cotes avec un outil modifié : T1 devient Ø12, L 150 ; rainure de 3 mm de profondeur
{ const mag = V.MAGASIN.map(q => q.n === 1 ? V.outilValide({ ...q, d: 12, L: 150 }) : q), rg = V.reglageIdeal(b, mag), t1 = mag.find(q => q.n === 1), p = new CNC.Bloc(b);
  ok(rg.h[1] === +(c[2] + 150).toFixed(3), 'H idéal suit la nouvelle longueur', rg.h[1]);
  const q = CNC.interpret('G90 G54 G00 X20. Y20.\nG43 H1 Z5.\nM03 S2000\nG01 Z-3. F200\nX60.\nG00 Z50.', { ...o, decal: { 54: rg.g54 }, hofs: h => rg.h[h] || 0, outils: mag.map(m => ({ n: m.n, d: m.d, type: m.type })), outil: 1, pos: [-100, -100, -50] });
  ok(!q.alarm, 'rainure sans alarme', q.alarm);
  for (const ev of q.ev) { if (ev.t !== 'mv') continue; const l = x => [x[0] - c[0], x[1] - c[1], x[2] - t1.L - c[2]], le = { ...ev, a: l(ev.a), b: l(ev.b) }, L = CNC.dist(le, 'fraise'); if (L > 1e-9) CNC.usiner(p, 'fraise', t1, le, 0, L, L); }
  near(p.mesure(40, 20), -3, .01, 'outil modifié : profondeur 3'); near(p.mesure(40, 25.6), -3, .01, 'outil modifié : Ø12 coupe à 5,6 mm de l’axe'); near(p.mesure(40, 26.8), 0, .01, 'outil modifié : pas de coupe à 6,8 mm'); }

/* Rayon de coin et usure */
ok(/Rayon de coin/.test(V.outilValide({ n: 7, type: 'plate', d: 10, L: 100, rc: 6 })) && V.outilValide({ n: 7, type: 'boule', d: 10, L: 100, rc: 2 }).rc === undefined, 'rayon de coin : au plus Ø/2, fraise plate seulement');
ok(/Usure au rayon/.test(V.outilValide({ n: 7, type: 'plate', d: 2, L: 100, ur: 0.6 })) && /Usure en longueur/.test(V.outilValide({ n: 7, type: 'plate', d: 10, L: 100, ul: 3 })), 'usure contrôlée');
{ const t = V.reel({ n: 1, type: 'plate', d: 10, L: 100, ur: 0.05, ul: 0.2 }); ok(t.d === 9.9 && Math.abs(t.L - 99.8) < 1e-9, 'outil réel usé : Ø et L diminués', t); ok(V.reel(V.MAGASIN[0]) === V.MAGASIN[0], 'outil neuf inchangé'); }
{ const p = new CNC.Bloc(b); p.coupe({ type: 'plate', d: 10, rc: 2 }, 60, 40, -5);
  near(p.mesure(60, 40), -5, 1e-6, 'fraise torique : fond plat au centre'); near(p.mesure(64.4, 40), -5 + 2 - Math.sqrt(4 - 1.4 ** 2), 1e-4, 'fraise torique : arrondi du coin'); }
// Usure : T1 Ø12 L150 usée de 0,05 au rayon et 0,1 en longueur ; H et D réglés sur l'outil neuf
{ const mag = V.MAGASIN.map(q => q.n === 1 ? V.outilValide({ ...q, d: 12, L: 150, ur: 0.05, ul: 0.1 }) : q), rg = V.reglageIdeal(b, mag), t1 = V.reel(mag.find(q => q.n === 1)), p = new CNC.Bloc(b);
  const q = CNC.interpret('G90 G54 G00 X20. Y20.\nG43 H1 Z5.\nM03 S2000\nG01 Z-3. F200\nX60.\nG00 Z50.', { ...o, decal: { 54: rg.g54 }, hofs: h => rg.h[h] || 0, outils: mag.map(m => ({ n: m.n, d: m.d, type: m.type })), outil: 1, pos: [-100, -100, -50] });
  for (const ev of q.ev) { if (ev.t !== 'mv') continue; const l = x => [x[0] - c[0], x[1] - c[1], x[2] - t1.L - c[2]], le = { ...ev, a: l(ev.a), b: l(ev.b) }, L = CNC.dist(le, 'fraise'); if (L > 1e-9) CNC.usiner(p, 'fraise', t1, le, 0, L, L); }
  near(p.mesure(40, 20), -2.9, .01, 'usure en longueur 0,1 : rainure de 2,9 au lieu de 3'); near(p.mesure(40, 25.6), -2.9, .01, 'usure au rayon : coupe encore à 5,6'); near(p.mesure(40, 26), 0, .01, 'usure au rayon : rien à 6 mm (rayon réel 5,95)'); }
console.log(ko ? `${ko} échec(s)` : 'Tous les tests VMC passent');
