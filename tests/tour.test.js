// Tests du tour GSK : repère machine, correcteurs, courses, mandrin, éditeur plein écran et O0001 usiné en coordonnées machine
const CNC = require('../src/engine.js'), T = require('../src/tour-core.js'), { EXEMPLES, BRUTS } = require('../src/data.js');
let ko = 0;
const ok = (c, m, got) => { console.log(c ? 'ok ' : 'KO ', m, c ? '' : JSON.stringify(got)); if (!c) { ko++; process.exitCode = 1; } };
const near = (a, b, t, m) => ok(Math.abs(a - b) <= t, `${m} (${+a.toFixed(4)} attendu ${b})`, a);
const C = T.CONF, b = { ...BRUTS.tour }, t1 = T.TOURELLE[0], t2 = T.TOURELLE[1];

/* Repère */
const q = T.pointe(T.machine([30, 0, -5], t2, b), t2, b); near(q[0], 30, 1e-9, 'machine puis pointe : X'); near(q[2], -5, 1e-9, 'machine puis pointe : Z');
const R = T.reglageIdeal(b, T.TOURELLE); near(R[1][0], t1.tx - C.XR, 1e-9, 'correcteur X idéal T1'); near(R[2][1], b.l - C.ZR - t2.tz, 1e-9, 'correcteur Z idéal T2');
const m0 = T.machine([0, 0, 0], t2, b); near(m0[0] - 0, R[2][0], 1e-9, 'correcteur X = X machine pointe sur l’axe'); near(m0[2], R[2][1], 1e-9, 'correcteur Z = Z machine pointe sur la face');

/* Courses et mandrin */
ok(T.course([1, 0, -10], [true, false, true]).no === 'SL+X', 'limite logicielle +X', T.course([1, 0, -10], [true, false, true]));
ok(T.course([-10, 0, -601], [false, false, false]).no === 'HL-Z', 'fin de course −Z sans origine', 0);
ok(T.course([-10, 0, -10], [true, false, true]) === null, 'dans les courses', 0);
ok(T.montage(T.machine([60, 0, -b.l - 5], t1, b), t1, b) === 'Collision de l’outil avec un mors du mandrin', 'mors du mandrin', T.montage(T.machine([60, 0, -b.l - 5], t1, b), t1, b));
ok(T.montage(T.machine([180, 0, -b.l - 40], t1, b), t1, b) === 'Collision de l’outil avec le mandrin', 'corps du mandrin', 0);
ok(T.montage(T.machine([60, 0, -b.l + 2], t1, b), t1, b) === null, 'devant les mors : libre', 0);

/* Éditeur plein écran */
const e = new T.Texte('O0001\nG00 X10.;\nM30');
ok(e.L[1] === 'G00 X10.', '« ; » retiré au chargement', e.L);
e.bas(); e.c = 3; e.tape(' Z5.'); ok(e.L[1] === 'G00 Z5. X10.', 'insertion de caractères', e.L);
e.eob(); ok(e.L[1] === 'G00 Z5.' && e.L[2] === ' X10.' && e.l === 2 && e.c === 0, 'EOB coupe le bloc', e.L);
e.retour(); ok(e.L[1] === 'G00 Z5. X10.', 'CAN au début rejoint les blocs', e.L);
e.c = 2; e.tape('1', true); ok(e.L[1] === 'G01 Z5. X10.', 'mode ALT : remplacement', e.L);
e.c = 6; e.suppr(); ok(e.L[1] === 'G01 Z5 X10.', 'DELETE efface le caractère du curseur', e.L);

/* Moteur : correcteurs en coordonnées machine */
const tofs = n => R[n] || [0, 0], outils = T.TOURELLE.map(t => ({ n: t.n, type: t.type, w: t.w }));
const tnr = n => [(T.TOURELLE[n - 1] || {}).rb || 0, 3], opts = x => ({ machine: 'tour', profil: 'gsk', home: [0, 0, 0], pos: [0, 0, 0], outils, outil: 1, tofs, tnr, ...x });
let r = CNC.interpret('O1\nT0202\nG00 X30. Z2.\nG28 U0 W0\nM30', opts());
const mv = r.ev.filter(x => x.t === 'mv'); ok(!r.alarm, 'pas d’alarme', r.alarm);
near(mv[0].b[0], 30 + R[2][0], 1e-9, 'G00 X30 avec T0202 : X machine'); near(mv[0].b[2], 2 + R[2][1], 1e-9, 'Z machine');
const p = T.pointe(mv[0].b, t2, b); near(p[0], 30, 1e-9, 'pointe réelle Ø30'); near(p[2], 2, 1e-9, 'pointe réelle Z2');
ok(mv[mv.length - 1].b.join() === '0,0,0', 'G28 U0 W0 : point de référence', mv[mv.length - 1].b);
r = CNC.interpret('O1\nT0100\nG00 X-50. Z-50.\nM30', opts()); ok(r.ev.find(x => x.t === 'mv').b.join() === '-50,0,-50', 'T0100 : sans correcteur, X Z machine', r.ev);

/* O0001 complet : usinage en coordonnées machine ramenées dans le repère pièce */
const prog = EXEMPLES.tour.find(x => x[0].startsWith('Axe'))[1], piece = new CNC.Barre(b);
r = CNC.interpret(prog, opts()); ok(!r.alarm, 'O0001 sans alarme', r.alarm);
let outil = t1, choc = null;
for (const ev of r.ev) {
  if (ev.t === 'tool') outil = T.TOURELLE.find(t => t.n === ev.n);
  if (ev.t !== 'mv' || choc) continue;
  const m = T.montage(ev.b, outil, b); if (m) { choc = m; break; }
  const le = { ...ev, a: T.pointe(ev.a, outil, b), b: T.pointe(ev.b, outil, b), ph: ev.ph === undefined ? undefined : ev.ph + C.ZR + outil.tz - b.l }, L = CNC.dist(le, 'tour');
  if (L > 1e-9) choc = CNC.usiner(piece, 'tour', outil, le, 0, L, L);
}
ok(!choc, 'O0001 sans collision', choc);
near(piece.mesure(-35).ext, 32, 0.02, 'Ø32 à Z-35'); near(piece.mesure(-55).ext, 40, 0.02, 'Ø40 à Z-55');
near(piece.mesure(-23.5).ext, 16, 0.02, 'gorge Ø16 à Z-23.5'); near(piece.mesure(-0.5).ext, 17, 0.03, 'chanfrein en bout avec G42 (Ø17 à Z-0.5)');
near(piece.mesure(-42.5).ext, 32.5, 0.03, 'cône avec G42 (Ø32,5 à Z-42.5)'); near(piece.mesure(-27).ext, 26 + 2 * Math.sqrt(8), 0.03, 'rayon R3 avec G42 (Z-27)');
const fond = Math.min(...[...Array(40)].map((_, i) => piece.mesure(-5 - i * 0.05).ext)); near(fond, 17.546, 0.03, 'fond de filet M20×2');
const ms = T.mesure(piece); ok(ms.some(x => Math.abs(x.d - 32) < 0.01) && ms.some(x => Math.abs(x.d - 40) < 0.01), 'pied à coulisse : Ø32 et Ø40', ms);

/* Même programme avancé par pas de 0,3 mm, comme dans la page : la cote ne doit pas dépendre du découpage */
{ const pc = new CNC.Barre(b), r2 = CNC.interpret(prog, opts()); let o = t1, pos = [0, 0, 0];
  for (const ev of r2.ev) { if (ev.t === 'tool') o = T.TOURELLE.find(t => t.n === ev.n); if (ev.t !== 'mv') continue;
    const L = CNC.dist(ev, 'tour'); let l = 0; while (l < L - 1e-7) { l = Math.min(L, l + 0.3); const p2 = ev.b.map((v, k) => ev.a[k] + (v - ev.a[k]) * l / L), le = { ...ev, a: T.pointe(pos, o, b), b: T.pointe(p2, o, b), ph: ev.ph === undefined ? undefined : ev.ph + C.ZR + o.tz - b.l }, d = CNC.dist(le, 'tour'); if (d > 1e-9) CNC.usiner(pc, 'tour', o, le, 0, d, d); pos = p2; } }
  near(pc.mesure(-35).ext, 32, 0.01, 'pas de 0,3 mm : Ø32 à Z-35'); near(pc.mesure(-55).ext, 40, 0.01, 'pas de 0,3 mm : Ø40 à Z-55'); }

/* Paramétrage des outils */
ok(T.tourelleValide(T.TOURELLE) !== null, 'tourelle d’origine valide');
ok(/Position X/.test(T.outilValide({ ...T.TOURELLE[0], tx: 100 })) && /Position Z/.test(T.outilValide({ ...T.TOURELLE[0], tz: -20 })), 'position de pointe contrôlée');
ok(/Largeur/.test(T.outilValide({ ...T.TOURELLE[2], w: 10 })) && /Poste/.test(T.outilValide({ ...T.TOURELLE[0], n: 5 })) && /Type/.test(T.outilValide({ ...T.TOURELLE[0], type: 'x' })), 'largeur, poste et type contrôlés');
ok(T.outilValide({ ...T.TOURELLE[0], w: 99 }).w === undefined, 'largeur ignorée hors outil à gorge');
ok(T.tourelleValide(T.TOURELLE.slice(0, 3)) === null && T.tourelleValide([T.TOURELLE[0], T.TOURELLE[0], T.TOURELLE[2], T.TOURELLE[3]]) === null, 'tourelle incomplète écartée');
// Cotes avec un outil modifié : gorge de 4 mm, pointe déplacée ; gorge Ø30 de Z-20 à Z-16
{ const tur = T.TOURELLE.map(q => q.n === 3 ? T.outilValide({ ...q, w: 4, tx: 200, tz: -90 }) : q), o3 = tur[2], R3 = T.reglageIdeal(b, tur), pc = new CNC.Barre(b);
  near(R3[3][0], 200 - C.XR, 1e-9, 'correcteur X idéal suit la pointe');
  const q = CNC.interpret(`O1\nT0303\nM03 S500\nG00 X${b.d + 5} Z-20.\nG01 X30. F0.05\nG00 X${b.d + 5}\nM30`, opts({ outils: tur.map(t => ({ n: t.n, type: t.type, w: t.w })), tofs: n => R3[n] || [0, 0] }));
  ok(!q.alarm, 'gorge sans alarme', q.alarm);
  for (const ev of q.ev) { if (ev.t !== 'mv') continue; const le = { ...ev, a: T.pointe(ev.a, o3, b), b: T.pointe(ev.b, o3, b) }, L = CNC.dist(le, 'tour'); if (L > 1e-9) CNC.usiner(pc, 'tour', o3, le, 0, L, L); }
  near(pc.mesure(-18).ext, 30, 0.01, 'gorge de 4 mm : Ø30 au milieu'); near(pc.mesure(-16.2).ext, 30, 0.01, 'gorge de 4 mm : Ø30 à Z-16,2'); near(pc.mesure(-15.5).ext, b.d, 0.01, 'gorge de 4 mm : brut à Z-15,5'); near(pc.mesure(-20.5).ext, b.d, 0.01, 'gorge : brut à Z-20,5'); }

/* Rayon de bec, G41/G42 et usure */
{ const B = CNC.Barre, t = { type: 'ebauche', rb: 0.8 };
  near(B.forme(t, 0), 0.8, 1e-9, 'bec : arête verticale tangente en dz = 0'); near(B.forme(t, 0.8), 0, 1e-9, 'bec : point bas à dz = R'); near(B.forme(t, 0.4), 0.8 - Math.sqrt(0.64 - 0.16), 1e-9, 'bec : arc entre les deux');
  ok(B.forme({ type: 'ebauche' }, 0) === 0 && B.forme({ type: 'gorge', w: 3, rb: 0.2 }, 1.5) === 0 && B.forme({ type: 'gorge', w: 3, rb: 0.2 }, 0) > 0.19, 'arête vive sans rayon ; gorge à deux becs'); }
ok(/Rayon de bec/.test(T.outilValide({ ...T.TOURELLE[0], rb: 3 })) && /moitié/.test(T.outilValide({ ...T.TOURELLE[2], rb: 2 })) && T.outilValide({ ...T.TOURELLE[3], rb: 0.4 }).rb === undefined, 'rayon de bec contrôlé, sans objet pour le filetage');
ok(/Usure en X/.test(T.outilValide({ ...T.TOURELLE[0], ux: 2 })) && /Usure en Z/.test(T.outilValide({ ...T.TOURELLE[0], uz: -0.1 })), 'usure contrôlée');
// Chanfrein 45° de 2 mm avec l'outil 2 (bec 0,4) : juste avec G42, faux sans
const chanfrein = (g, r) => { const pc = new CNC.Barre(b), o2 = T.TOURELLE[1];
  const q = CNC.interpret(`O1\nT0202\nM03 S800\nG00 ${g} X52. Z2.\nG00 X16. Z1.\nG01 X20. Z-1. F0.1\nZ-10.\nX52.\nG00 G40 X54.\nM30`, opts({ tnr: () => [r, 3] }));
  for (const ev of q.ev) { if (ev.t !== 'mv') continue; const le = { ...ev, a: T.pointe(ev.a, o2, b), b: T.pointe(ev.b, o2, b) }, L = CNC.dist(le, 'tour'); if (L > 1e-9) CNC.usiner(pc, 'tour', o2, le, 0, L, L); }
  return { pc, q }; };
{ const a = chanfrein('G42', 0.4), z = chanfrein('', 0.4), w = chanfrein('G42', 0);
  ok(!a.q.alarm, 'G42 sans alarme', a.q.alarm); near(a.pc.mesure(0).ext, 18, 0.03, 'G42 : chanfrein juste (Ø18 à Z0)'); near(a.pc.mesure(-5).ext, 20, 0.01, 'G42 : diamètre inchangé');
  ok(z.pc.mesure(0).ext - 18 > 0.2, 'sans G42 : chanfrein trop gros (matière laissée par le bec)', z.pc.mesure(0).ext); near(z.pc.mesure(-5).ext, 20, 0.01, 'sans G42 : diamètre juste');
  ok(w.q.warn.some(x => /R = 0/.test(x.msg)), 'G42 avec R = 0 : avertissement', w.q.warn); }
// Usure : pointe reculée de 0,05 au rayon et 0,1 en Z ; correcteurs réglés sur l'outil neuf
{ const o1 = T.outilValide({ ...T.TOURELLE[0], ux: 0.05, uz: 0.1 }), pc = new CNC.Barre(b);
  const q = CNC.interpret('O1\nT0101\nM03 S800\nG00 X52. Z0.\nG01 X-2. F0.1\nG00 X30. Z2.\nG01 Z-20.\nX52.\nM30', opts({ tnr: () => [0, 0] }));
  for (const ev of q.ev) { if (ev.t !== 'mv') continue; const le = { ...ev, a: T.pointe(ev.a, o1, b), b: T.pointe(ev.b, o1, b) }, L = CNC.dist(le, 'tour'); if (L > 1e-9) CNC.usiner(pc, 'tour', o1, le, 0, L, L); }
  near(pc.mesure(-10).ext, 30.1, 0.01, 'usure X 0,05 : Ø30,1 au lieu de 30'); ok(pc.mesure(0.05).ext > 1 && pc.mesure(0.15).ext < 1e-6, 'usure Z 0,1 : face à Z+0,1', [pc.mesure(0.05).ext, pc.mesure(0.15).ext]);
  near(T.pointe(T.machine([30, 0, -5], o1, b), o1, b)[0], 30, 1e-9, 'machine() inverse de pointe() avec usure'); }

if (!ko) console.log('Tous les tests du tour passent');
