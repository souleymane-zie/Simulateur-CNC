const C = require('../src/engine.js'), { OUTILS, BRUTS, EXEMPLES } = require('../src/data.js');
const assert = require('assert');
function run(M, src, opt = {}) {
  const outils = OUTILS[M].map(t => ({ ...t })), b = BRUTS[M];
  const piece = M === 'tour' ? new C.Barre(b) : new C.Bloc(b);
  if (opt.wear) Object.assign(outils.find(t => t.n === opt.wear[0]), opt.wear[1]);
  const r = C.interpret(src, { machine: M, profil: opt.profil || 'fanuc', outils, saignee: 1.5, micron: opt.micron });
  let hit = null, tool = null;
  for (const e of r.ev) { if (e.t === 'tool') tool = outils.find(t => t.n === e.n); if (e.t !== 'mv') continue; const L = C.dist(e, M); if (L < 1e-9) continue; const h = C.usiner(piece, M, tool, e, 0, L, L); if (h) { hit = h + ' ligne ' + (e.line + 1) + ' : ' + src.split('\n')[e.line] + JSON.stringify([e.a, e.b]); break; } }
  return { ...r, piece, hit };
}
for (const M in EXEMPLES) for (const [nom, src] of EXEMPLES[M]) { const t = Date.now(), r = run(M, src); console.log(M, '|', nom, '| ev', r.ev.length, '| alarme', r.alarm, '| choc', r.hit, '| avert', JSON.stringify(r.warn), '| durée', C.duration(r.ev, M).toFixed(0) + 's', Date.now() - t + 'ms'); }
const near = (a, b, t, m) => { const ok = Math.abs(a - b) <= t; console.log(ok ? 'ok ' : 'KO ', m, a.toFixed(3), 'attendu', b); if (!ok) process.exitCode = 1; };
let p = run('tour', EXEMPLES.tour[0][1]).piece;
near(p.mesure(-.4).ext, 16.8, .3, 'chanfrein z-0,4'); near(p.mesure(-35).ext, 32, .02, 'Ø32'); near(p.mesure(-55).ext, 40, .02, 'Ø40'); near(p.mesure(-46).ext, 36, .25, 'cône'); near(p.mesure(-23.5).ext, 16, .02, 'gorge'); near(p.mesure(-70).ext, 50, .01, 'brut'); near(p.mesure(.5).ext, 0, .01, 'face dressée');
let mn = 99, mxx = 0; for (let z = -8; z > -18; z -= .1) { const d = p.mesure(z).ext; mn = Math.min(mn, d); mxx = Math.max(mxx, d); } near(mn, 17.546, .05, 'fond de filet'); near(mxx, 20, .1, 'sommet filet');
p = run('tour', EXEMPLES.tour[0][1], { wear: [2, { ux: .2 }] }).piece; near(p.mesure(-35).ext, 32.2, .02, 'usure T2 +0.2');
p = run('tour', EXEMPLES.tour[1][1]).piece; near(p.mesure(-10).int, 34, .02, 'alésage 34'); near(p.mesure(-25).int, 25, .02, 'alésage 25'); near(p.mesure(-40).int, 16, .02, 'perçage 16');
p = run('tour', EXEMPLES.tour[2][1]).piece; near(p.mesure(-10).ext, 30, .02, 'G90'); near(p.mesure(-20).ext, 22, .02, 'G75'); near(p.mesure(-40).ext, 42, .02, 'G90 42');
p = run('tour', EXEMPLES.tour[3][1]).piece; near(p.mesure(-25 + 25 * Math.cos(Math.PI / 4)).ext, 36 * Math.sin(Math.PI / 4), .2, 'ellipse');
p = run('fraise', EXEMPLES.fraise[0][1]).piece; near(p.mesure(60, 40), -7, .01, 'poche'); near(p.mesure(60, 57), -7, .01, 'bord int. poche'); near(p.mesure(60, 59), -1, .01, 'bord ext. poche'); near(p.mesure(4, 40), -11, .01, 'contour ext'); near(p.mesure(6, 40), -1, .01, 'contour int'); near(p.mesure(115, 75), -11, .01, 'angle R10'); near(p.mesure(20, 20), -25, .01, 'trou'); near(p.mesure(60,76),-11,.01,'haut ext'); near(p.mesure(60,74),-1,.01,'haut int');
p = run('coupe', EXEMPLES.coupe[0][1]).piece; near(p.mesure(60, 40 + 14.2), -6, .01, 'saignée à l’intérieur du Ø30'); near(p.mesure(60, 40 + 15.6), 0, .01, 'bride intacte'); near(p.mesure(60, 40 + 38.8), -6, .01, 'saignée à l’extérieur'); near(p.mesure(60, 40 + 37.4), 0, .01, 'bride intacte ext');
const al = (M, s, no) => { const r = run(M, s); const got = r.alarm ? r.alarm.no + ' ' + r.alarm.msg : r.hit || 'rien'; const ok = got.includes(no); console.log(ok ? 'ok ' : 'KO ', 'alarme', no, '→', got); if (!ok) process.exitCode = 1; };
al('tour', 'O1\nT0101 M3 S500\nG1 X40. Z0.\nM30', 'PS0011'); al('tour', 'O1\nG123\nM30', 'PS0010'); al('tour', 'O1\nT0101\nG0 X40. Z5.\nG1 Z-10. F0.2\nM30', 'broche'); al('tour', 'O1\nT0101 M3 S500\nG0 X40. Z5.\nG0 Z-10.\nM30', 'rapide'); al('tour', 'O1\nT0101 M3 S500\nG0 X60. Z5.\nG0 Z-85.\nM30', 'mandrin');
al('fraise', 'O1\nM98 P55\nM30', 'PS0078'); al('fraise', 'O1\n#1=1\nWHILE[#1 LT 5]DO1\nEND1\nM30', 'Boucle'); al('fraise', 'O1\n#1=4/0\nM30', 'PS0112'); al('fraise', 'O1\nG0 X0 Y0\nG2 X10. Y0. R2. F100\nM30', 'PS0020');
al('fraise', 'O1\nT8 M6\nS1 M3\nG0 X50. Y40.\nG41 D8 G1 X60. F100\nY45.\nX55.\nY40.\nX40.\nG40 X0\nM30', 'PS0041');
near(run('fraise', 'O1\nG90 G0 X1000\nM30', { micron: true }).ev[0].b[0], 1, 1e-6, 'sans point décimal');
// Fonctions moins courantes
const T = 'O1\nG21 G97 G99\nT0101\nS800 M03\n';
p = run('tour', T + 'G00 X54. Z2.\nG72 W1.5 R0.5\nG72 P10 Q20 U0.2 W0.1 F0.2\nN10 G00 Z-12.\nG01 X30. F0.1\nN20 Z2.\nG70 P10 Q20\nM30'); near(p.piece.mesure(-6).ext, 30, .05, 'G72 + G70' + (p.alarm || p.hit ? JSON.stringify([p.alarm, p.hit]) : ''));
p = run('tour', T + 'G00 X60. Z5.\nG73 U6. W2. R4\nG73 P10 Q20 U0.4 W0.1 F0.2\nN10 G00 X36. Z2.\nG01 Z-20. F0.1\nN20 X52.\nG70 P10 Q20\nM30'); near(p.piece.mesure(-10).ext, 36, .05, 'G73 + G70' + (p.alarm || p.hit ? JSON.stringify([p.alarm, p.hit]) : ''));
p = run('tour', T.replace('T0101', 'T0404') + 'G00 X54. Z4.\nG92 X49. Z-20. F2.\nX48.\nX47.6\nM30'); let q = 99; for (let z = -5; z > -12; z -= .1) q = Math.min(q, p.piece.mesure(z).ext); near(q, 47.6, .05, 'G92' + (p.alarm || p.hit ? JSON.stringify([p.alarm, p.hit]) : ''));
p = run('tour', T.replace('T0101', 'T0404') + 'G00 X48. Z4.\nG32 Z-20. F2.\nG00 X60.\nM30'); q = 99; for (let z = -5; z > -12; z -= .1) q = Math.min(q, p.piece.mesure(z).ext); near(q, 48, .05, 'G32' + (p.hit || ''));
p = run('tour', T + 'G00 X54. Z2.\nG01 U-10. F0.2\nW-12.\nM30'); near(p.piece.mesure(-5).ext, 44, .02, 'U W relatifs');
const F = 'O1\nG21 G90 G54\nT1 M06\nS1000 M03\nG43 H1 Z10.\n';
p = run('fraise', F + 'G65 P50 A30. B4.\nM30\nO50\nG00 X#1 Y40.\nG01 Z-#2 F100\nG00 Z10.\nM99'); near(p.piece.mesure(30, 40), -4, .01, 'G65' + (p.alarm ? p.alarm.msg : ''));
p = run('fraise', F + 'G20\nG00 X1. Y1.\nG01 Z-0.1 F5.\nG00 Z1.\nM30'); near(p.piece.mesure(25.4, 25.4), -2.54, .01, 'G20 pouces');
p = run('fraise', F + 'G00 X40. Y40.\nG01 Z0. F200\nG18 G02 X60. Z0. R10.\nG00 Z10.\nM30'); near(p.piece.mesure(50, 40), -10, .02, 'G18 G02');
p = run('fraise', F + 'G00 X20. Y20.\nG91 G99 G81 X10. Z-7. R-8. F100 K3\nG90 G80\nM30'); near(p.piece.mesure(50, 20), -5, .01, 'G91 G81 K3' + (p.hit || ''));
p = run('fraise', F + 'IF [1 EQ 1] GOTO 5\nG00 X9999.\nN5 #1=3\nIF [#1 GT 2] THEN #1=20\nG00 X#1 Y20.\nG01 Z-1. F50\nG00 Z5.\nM30'); near(p.piece.mesure(20, 20), -1, .01, 'IF GOTO / THEN');
