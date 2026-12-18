// Tests de la fraiseuse de bureau de type Carvera : outils, axe A, matière en 4 axes, programmes d'exemple complets
const CNC = require('../src/engine.js'), K = require('../src/carvera-core.js');
let ko = 0;
const ok = (c, m, got) => { console.log(c ? 'ok ' : 'KO ', m, c ? '' : JSON.stringify(got)); if (!c) { ko++; process.exitCode = 1; } };
const near = (a, b, t, m) => ok(a !== null && Math.abs(a - b) <= t, `${m} (${a === null ? a : +a.toFixed(4)} attendu ${+b.toFixed(4)})`, a);

/* Outils */
ok(K.changeurValide(K.OUTILS) && K.changeurValide(K.OUTILS).length === 7, 'changeur d’origine valide (T0 + 6 postes)');
ok(/Poste/.test(K.outilValide({ n: 0, type: 'plate', d: 3, L: 30 })) && /Diamètre/.test(K.outilValide({ n: 1, type: 'plate', d: 10, L: 30 })) && /Longueur/.test(K.outilValide({ n: 1, type: 'plate', d: 3, L: 80 })), 'poste, diamètre et longueur contrôlés');
ok(K.reel({ d: 3, L: 36, ur: 0.05, ul: 0.1 }).d === 2.9, 'outil réel usé');

/* Axe A dans le moteur */
const o = { machine: 'fraise', home: [0, 0, 0], pos: [0, 0, 0], tlo: () => 0, outils: K.OUTILS, outil: 1 };
let r = CNC.interpret('G90 G0 X10. A90.\nG91 G1 A-30. F600\nG90 X20. A0.', { ...o, axeA: true });
const mv = r.ev.filter(e => e.t === 'mv');
ok(!r.alarm && mv[0].aa === 0 && mv[0].ab === 90 && mv[1].ab === 60 && mv[2].ab === 0, 'A absolu et relatif (degrés)', mv.map(e => [e.aa, e.ab]));
near(CNC.dist(mv[1], 'fraise'), 30, 1e-9, 'longueur parcourue : degrés comptés comme des mm');
r = CNC.interpret('G0 A90.', o); ok(r.alarm && /4 axes/.test(r.alarm.msg), 'A sans module 4 axes : alarme', r.alarm);
r = CNC.interpret('M6 T0\nM6 T-1\nM491', { ...o, axeA: true, mdi: true }); ok(!r.alarm && r.ev.filter(e => e.t === 'tool').map(e => e.n).join() === '0,-1' && !r.warn.length, 'M6 T0 (palpeur), T-1 (aucun), M491 accepté', r);
r = CNC.interpret('G54 G0 X0 Y0\nM6 T1\nG0 Z5.', { ...o, decal: { 54: [-100, -100, -150] }, tlo: n => n === 1 ? 36 : 0, offInit: true });
ok(r.ev.filter(e => e.t === 'mv').pop().b[2] === -150 + 36 + 5 && !r.warn.some(w => /G43/.test(w.msg)), 'longueur d’outil appliquée sans G43 après M6', r.ev.filter(e => e.t === 'mv').map(e => e.b));

/* Matière du 4e axe */
{ const p = new CNC.Rotatif({ d: 40, l: 100 }), t = { type: 'plate', d: 6 };
  const q = CNC.interpret('G0 X50. Y0 Z25. A0\nM3 S8000\nG1 Z15. F300\nX70.\nG0 Z25.\nA90.\nG1 Z15.\nX50.\nG0 Z25.', { ...o, axeA: true, pos: [50, 0, 60] });
  for (const e of q.ev) { if (e.t !== 'mv') continue; const d = CNC.dist(e, 'fraise'); if (d > 1e-9) CNC.usiner(p, 'fraise', t, e, 0, d, d); }
  near(p.mesure(60, 0), 15, 1e-3, 'rainure à A0 : rayon 15'); near(p.mesure(60, 90), 15, 1e-3, 'rainure à A90 : vue à θ = 90°'); near(p.mesure(60, 45), 20, 1e-3, 'entre les rainures : brut'); near(p.mesure(80, 0), 20, 1e-3, 'hors rainure en X : brut');
  ok(new CNC.Rotatif({ c: 30, l: 50 }).mesure(10, 45) > 21.2, 'barre carrée : coin à 45°');
  ok(CNC.usiner(new CNC.Rotatif({ d: 40, l: 100 }), 'fraise', t, { t: 'mv', k: 'G1', a: [2, 0, 30], b: [2, 0, 10], aa: 0, ab: 0, st: { sdir: 1 } }, 0, 20, 20) === 'Collision avec le mandrin du 4e axe', 'choc avec le mandrin'); }

/* Programmes d'exemple complets, en coordonnées machine comme dans la page */
function usine(mode, b, texte) {
  const g = K.reglageIdeal(mode, b), mag = K.OUTILS, piece = mode === 4 ? new CNC.Rotatif(b) : new CNC.Bloc(b), c = K.coin(b);
  const q = CNC.interpret(texte, { machine: 'fraise', home: [0, 0, 0], pos: [-20, -20, 0], decal: { 54: g.slice(0, 3) }, tlo: n => (mag.find(t => t.n === n) || { L: 0 }).L, offInit: true, axeA: mode === 4, outils: mag, outil: -1 });
  let t = null, choc = q.alarm && q.alarm.msg; const loc = p => mode === 4 ? K.local4(p) : [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
  for (const e of q.ev) {
    if (choc) break; if (e.t === 'tool') { t = mag.find(m => m.n === e.n) || null; continue; } if (e.t !== 'mv' || !t) continue;
    const tip = x => [x[0], x[1], x[2] - t.L], m = K.montage(mode, b, t, tip(e.b)) || (K.course(e.b) && 'course'); if (m) { choc = m; break; }
    const le = { ...e, a: loc(tip(e.a)), b: loc(tip(e.b)) }, d = CNC.dist(le, 'fraise'); if (d > 1e-9) choc = CNC.usiner(piece, 'fraise', t, le, 0, d, d);
  }
  return { piece, choc, q };
}
{ const b = K.BRUTS.plat, { piece: p, choc, q } = usine(3, b, K.EXEMPLES[0][1]);
  ok(!choc && !q.warn.length, 'plaque 3 axes sans choc ni avertissement', choc || q.warn);
  near(p.mesure(20, 50), -0.5, .01, 'surfaçage 0,5'); near(p.mesure(50, 35), -3.5, .01, 'poche profondeur 3 sous la face surfacée'); near(p.mesure(10, 10), -10, .01, 'perçage borgne de 10'); near(p.mesure(30, 35), -0.9, .02, 'chanfrein 90° au bord de la poche'); }
{ const b = K.BRUTS.rond, { piece: p, choc, q } = usine(4, b, K.EXEMPLES[1][1]), x = X => X + b.l;
  ok(!choc && !q.warn.length, 'barre 4 axes sans choc ni avertissement', choc || q.warn);
  for (const a of [0, 60, 120, 180, 240, 300]) near(p.mesure(x(-20), a), 15, .01, `six pans : plat à ${a}°`);
  near(p.mesure(x(-20), 30), 15 / Math.cos(Math.PI / 6), .05, 'six pans : arête à 30°'); near(p.mesure(x(-46), 200), 18, .01, 'gorge circulaire Ø36'); near(p.mesure(x(-95), 0), 20, .01, 'brut près du mandrin');
  // Hélice : X de -52 à -88 pendant que A va de 0 à 720 (36 mm pour deux tours) ; au point X, la rainure est à l'angle (-52 - X) × 20
  const h = X => p.mesure(x(X), ((-52 - X) * 20) % 360); near(h(-61), 19, .02, 'hélice au premier quart'); near(h(-79), 19, .02, 'hélice au second tour'); near(p.mesure(x(-61), ((-52 + 61) * 20 + 180) % 360), 20, .01, 'hélice : brut à l’opposé'); }

// Cotes relevées dans le logiciel du constructeur : brut à 10 × 10 de l'ancre 1, 4e axe = origine + 51 (tête, intervalle, mandrin)
{ const c = K.coin(K.BRUTS.plat), A = K.CONF.axe4, T1 = K.OUTILS[1];
  near(c[0], -350.158, 1e-6, 'brut 3 axes : X du coin à 10 mm de l’ancre 1'); near(c[1], -224.568, 1e-6, 'brut 3 axes : Y du coin à 10 mm de l’ancre 1');
  near(A.x - K.CONF.origine4[0], 51, 1e-6, '4e axe : face du mandrin à 51 mm de l’origine'); near(A.y, K.CONF.ancre1[1] + 37.5, 1e-6, '4e axe : axe à 37,5 mm de l’ancre 1');
  const carre = { forme: 'carre', c: 30, l: 100 }, haut = [A.x + 50, A.y, A.z + 30 / Math.SQRT2 - 5];
  ok(/pince/.test(K.montage(4, carre, { ...T1, L: 3 }, haut) || ''), 'barre carrée : la pince touche la barre avec un outil trop court');
  ok(K.montage(4, carre, T1, [A.x + 50, A.y, A.z + 30 / Math.SQRT2 + 2]) === null, 'barre carrée : outil normal au-dessus de l’arête');
  ok(/contre-pointe/.test(K.montage(4, K.BRUTS.rond, T1, [(A.cp[0] + A.cp[1]) / 2, A.y, A.z + 10 - T1.L + 1]) || ''), 'contre-pointe : choc détecté'); }

console.log(ko ? `${ko} échec(s)` : 'Tous les tests Carvera passent');
