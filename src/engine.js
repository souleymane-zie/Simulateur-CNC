// Moteur : interprète le G-code et enlève la matière. Aucune dépendance au navigateur.
const CNC = (() => {
const RAD = Math.PI / 180, EPS = 1e-6;
class Alarm extends Error {
  constructor(no, msg, line) { super(msg); this.no = no; this.line = line; /** @type {any[] | undefined} mouvements déjà calculés (G41/G42) */ this.ev = undefined; }
}
const HOME = { tour: [200, 0, 120], fraise: [150, 110, 100], coupe: [0, 0, 3] };
const RAPID = { tour: 8000, fraise: 12000, coupe: 12000 };

/* ---------- Expressions Macro B ---------- */
function expr(src, vars, line) {
  let i = 0;
  const bad = () => { throw new Alarm('PS0114', 'Expression macro incorrecte', line); };
  const eat = s => src.startsWith(s, i) && (i += s.length, true);
  function prim() {
    if (eat('-')) return -prim();
    if (eat('+')) return prim();
    if (eat('[')) { const v = or(); if (!eat(']')) throw new Alarm('PS0118', 'Crochets non équilibrés', line); return v; }
    if (eat('#')) { const n = src[i] === '[' ? prim() : num(); return vars.get(n); }
    const f = /^(ASIN|ACOS|ATAN|SIN|COS|TAN|SQRT|ABS|ROUND|FIX|FUP|LN|EXP)/.exec(src.slice(i));
    if (f) {
      i += f[0].length; if (src[i] !== '[') bad();
      const v = prim();
      switch (f[0]) {
        case 'SIN': return Math.sin(v * RAD); case 'COS': return Math.cos(v * RAD); case 'TAN': return Math.tan(v * RAD);
        case 'ASIN': return Math.asin(v) / RAD; case 'ACOS': return Math.acos(v) / RAD;
        case 'ATAN': if (eat('/')) { let a = Math.atan2(v, prim()) / RAD; return a < 0 ? a + 360 : a; } return Math.atan(v) / RAD;
        case 'SQRT': if (v < 0) throw new Alarm('PS0119', 'Racine d’un nombre négatif', line); return Math.sqrt(v);
        case 'ABS': return Math.abs(v); case 'ROUND': return Math.round(v);
        case 'FIX': return Math.trunc(v); case 'FUP': return Math.sign(v) * Math.ceil(Math.abs(v));
        case 'LN': return Math.log(v); case 'EXP': return Math.exp(v);
      }
    }
    return num();
  }
  function num() { const m = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i)); if (!m) bad(); i += m[0].length; return +m[0]; }
  function mul() {
    let a = prim();
    for (;;) {
      if (eat('*')) a *= prim();
      else if (eat('/')) { const b = prim(); if (!b) throw new Alarm('PS0112', 'Division par zéro', line); a /= b; }
      else if (eat('AND')) a = a & prim(); else if (eat('MOD')) a %= prim(); else return a;
    }
  }
  function add() { let a = mul(); for (;;) { if (eat('+')) a += mul(); else if (eat('-')) a -= mul(); else if (eat('XOR')) a ^= mul(); else if (eat('OR')) a |= mul(); else return a; } }
  function or() {
    const a = add(), e = 1e-9;
    if (eat('EQ')) return +(Math.abs(a - add()) < e); if (eat('NE')) return +(Math.abs(a - add()) >= e);
    if (eat('GT')) return +(a > add() + e); if (eat('GE')) return +(a >= add() - e);
    if (eat('LT')) return +(a < add() - e); if (eat('LE')) return +(a <= add() + e);
    return a;
  }
  return { one: () => { const v = prim(); return [v, i]; }, all: () => { const v = or(); if (i < src.length) bad(); return v; } };
}

/* ---------- Arc : renvoie des points [u,v,w 0..1] ---------- */
function arc(u0, v0, u1, v1, cw, c, line) {
  let cu, cv, r;
  const d = Math.hypot(u1 - u0, v1 - v0);
  if (c.r !== undefined) {
    r = Math.abs(c.r);
    if (d < EPS) throw new Alarm('PS0022', 'Arc avec R : point de départ et d’arrivée identiques', line);
    if (d > 2 * r + 0.02) throw new Alarm('PS0020', 'Rayon trop petit pour atteindre le point final', line);
    const h = Math.sqrt(Math.max(0, r * r - d * d / 4)) * ((cw ? 1 : -1) * (c.r < 0 ? -1 : 1));
    cu = (u0 + u1) / 2 + h * (v1 - v0) / d; cv = (v0 + v1) / 2 - h * (u1 - u0) / d;
  } else {
    cu = u0 + (c.i || 0); cv = v0 + (c.j || 0); r = Math.hypot(u0 - cu, v0 - cv);
    if (r < EPS) throw new Alarm('PS0022', 'Arc sans rayon ni centre', line);
    if (Math.abs(Math.hypot(u1 - cu, v1 - cv) - r) > 0.03) throw new Alarm('PS0020', 'Le point final n’est pas sur l’arc (centre incohérent)', line);
  }
  const a0 = Math.atan2(v0 - cv, u0 - cu); let sw = Math.atan2(v1 - cv, u1 - cu) - a0;
  if (cw) { while (sw > -1e-7) sw -= 2 * Math.PI; if (d < EPS) sw = -2 * Math.PI; }
  else { while (sw < 1e-7) sw += 2 * Math.PI; if (d < EPS) sw = 2 * Math.PI; }
  const n = Math.max(2, Math.ceil(Math.abs(sw) / Math.min(0.2, 2 * Math.acos(Math.max(0, 1 - 0.005 / Math.max(r, 0.01)))))), out = [];
  for (let k = 1; k <= n; k++) out.push(k === n ? [u1, v1, 1] : [cu + r * Math.cos(a0 + sw * k / n), cv + r * Math.sin(a0 + sw * k / n), k / n]);
  return out;
}

/* ---------- Interpréteur ---------- */
// o : {machine, profil, outils, decal, pos, outil, broche, micron, saut}
// Options du centre d'usinage : home (origine machine), hofs(n) / dofs(n) (registres H et D), offInit (décalage actif dès le départ)
// Option du tour à correcteurs : tofs(n) renvoie [X, Z] du correcteur n (géométrie + usure), en coordonnées machine ;
// tnr(n) renvoie [R, T] : rayon de bec et position de la pointe fictive, pour G41/G42 au tour
// Fraiseuse de bureau : tlo(n, frais) longueur d'outil, appliquée sans G43 (frais : mesurée par un M6 du programme) ; axeA : 4e axe rotatif A (degrés, autour de X),
// position de départ o.a ; les mouvements portent alors aa et ab (angle au début et à la fin)
function interpret(text, o) {
  const HM = o.home || HOME[o.machine], M = o.machine, lathe = M === 'tour', ev = [], warn = [], warned = new Set();
  const raw = text.split(/\r?\n/);
  const L = raw.map(s => s.toUpperCase().replace(/\([^)]*\)?/g, '').replace(/;.*/, '').replace(/[\s%]/g, ''));
  const prog = {}, seq = [];
  let cur = null;
  L.forEach((s, i) => {
    const m = /^[O:](\d+)/.exec(s); if (m) { cur = +m[1]; prog[cur] = i; L[i] = s.slice(m[0].length); }
    const n = /^\/?N(\d+)/.exec(L[i]); seq[i] = { prg: cur, n: n ? +n[1] : null };
  });
  const S = {
    pos: (o.pos || HM).slice(), off: [0, 0, 0], mot: 0, abs: true, inch: false, plane: lathe ? 18 : 17,
    fpm: lathe ? o.profil === 'gsk' : true, css: false, smax: 0, s: 0, sdir: 0, cool: false, f: 0, tool: o.outil || 0, next: 0,
    wcs: 54, comp: 40, d: 0, h: 0, len: false, retR: false, cyc: null, n: 0, prg: 0, ...(o.etat || {})
  };
  S.pos = (o.pos || HM).slice(); S.off = [0, 0, 0]; S.comp = 40; S.cyc = null; S.a = o.a || 0; S.aT = undefined;
  if (lathe) S.plane = 18;
  let snap = null, line = 0, blocks = 0, depth = 0, capture = null;
  const once = (k, msg) => { if (!warned.has(k)) { warned.add(k); warn.push({ line, msg }); } };
  const A = (no, msg) => { throw new Alarm(no, msg, line); };
  const globals = {}; let locals = {};
  const vars = { get: n => { n = Math.round(n); const v = n === 0 ? 0 : n < 34 ? locals[n] : globals[n]; return v === undefined ? 0 : v; }, set: (n, v) => { n = Math.round(n); if (n < 1) A('PS0116', 'Variable #0 protégée en écriture'); (n < 34 ? locals : globals)[n] = v; } };

  const dirty = () => { snap = null; };
  const st = () => snap || (snap = { s: S.s, sdir: S.sdir, css: S.css, smax: S.smax, fpm: S.fpm, f: S.f, cool: S.cool, tool: S.tool, n: S.n, prg: S.prg, wcs: S.wcs, comp: S.comp, mot: S.cyc ? S.cyc.g : S.mot, abs: S.abs, inch: S.inch, plane: S.plane, d: S.d, h: S.h, len: S.len, off: S.off.slice() });
  function push(k, b, x) {
    const a = S.pos.slice();
    if (k !== 'G0' && !(S.f > 0) && !(x && x.f)) A('PS0011', 'Avance F non programmée ou nulle');
    if (!capture && !lathe && M === 'fraise' && !S.len && !o.tlo && b[2] < a[2] - EPS && S.tool) once('g43' + S.tool, `T${S.tool} descend sans correction de longueur (G43 H${S.tool}) : sur une vraie machine, risque de choc`);
    const rot = o.axeA ? { aa: S.a, ab: S.aT ?? S.a } : null; if (rot) S.a = rot.ab;
    ev.push({ t: 'mv', k, a: add(a, S.off), b: add(b, S.off), ...rot, line, st: st(), comp: S.comp !== 40 && (!lathe || (!sansComp && k !== 'TH')) ? S.comp : 0, r: lathe ? S.rn : S.d, tip: S.tip, plane: S.plane, ...x });
    S.pos = b.slice();
    if (ev.length > 400000) A('SIM', 'Programme trop long pour le simulateur');
  }
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  let sansComp = 0; // > 0 pendant les cycles de tournage (G71 à G76, G90, G92, G94) : pas de correction de rayon de bec
  S.rn = 0; S.tip = 0;
  const rap = b => push('G0', b), cut = (b, x) => push('G1', b, x);
  function setOff(nw) { const d = S.off; S.pos = S.pos.map((v, i) => v + d[i] - nw[i]); S.off = nw; dirty(); }
  function calcOff() {
    const w = (o.decal && o.decal[S.wcs]) || [0, 0, 0], t = (o.outils || []).find(t => t.n === (lathe ? S.d : S.h)) || {};
    const c = S.shift || [0, 0, 0];
    if (lathe) { const u = o.tofs ? (S.d ? o.tofs(S.d) : [0, 0]) : [S.d ? t.ux || 0 : 0, S.d ? t.uz || 0 : 0]; return [w[0] + u[0] + c[0], 0, w[2] + u[1] + c[2]]; }
    return [w[0] + c[0], w[1] + c[1], w[2] + (o.tlo ? o.tlo(S.tool, !!S.tloFrais) : S.len ? (o.hofs ? o.hofs(S.h) : t.uz || 0) : 0) + c[2]];
  }
  if (o.offInit) setOff(calcOff());

  function words(s) {
    const w = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '/' && i === 0) { i++; continue; }
      if (!/[A-Z]/.test(c)) A(c === ',' ? 'PS0009' : 'PS0009', c === ',' ? 'Chanfrein/rayon automatique (,C ,R) non géré par ce simulateur' : `Caractère « ${c} » inattendu`);
      i++;
      const m = /^[+-]?(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (m) { i += m[0].length; w.push([c, +m[0], !m[0].includes('.')]); }
      else if (/^[+-]?[#\[]/.test(s.slice(i))) { const [v, n] = expr(s.slice(i), vars, line).one(); i += n; w.push([c, v, false]); }
      else A('PS0007', `Adresse ${c} sans valeur`);
    }
    return w;
  }
  const findN = (n, from) => { const p = seq[from].prg; for (let i = 0; i < L.length; i++) if (seq[i].n === n && seq[i].prg === p) return i; return -1; };

  // Exécute de i à fin ; renvoie 'fin' (M30), 'ret' (M99) ou undefined
  function exec(i, end, inSub) {
    for (; i <= end; i++) {
      line = i;
      if (prog[seq[i].prg] !== undefined && i > 0 && seq[i].prg !== seq[i - 1].prg && i !== prog[seq[i].prg] + 0) { /* suite */ }
      let s = L[i]; if (!s) { if (inSub !== undefined && seq[i].prg !== inSub) return 'ret'; continue; }
      if (inSub !== undefined && seq[i].prg !== inSub) return 'ret';
      if (s[0] === '/' && o.saut) continue;
      if (++blocks > 300000) A('SIM', 'Boucle sans fin probable (300 000 blocs exécutés)');
      s = s.replace(/^\/?N(\d+)/, (_, n) => { S.n = +n; dirty(); return ''; }).replace(/^\//, ''); if (S.prg !== (seq[i].prg || 0)) { S.prg = seq[i].prg || 0; dirty(); }
      if (!s) continue;
      const go = n => { const j = findN(Math.round(n), i); if (j < 0) A('PS0128', `GOTO : bloc N${Math.round(n)} introuvable`); if (j < lo || j > end) A('PS0128', 'GOTO hors du programme en cours'); i = j - 1; };
      let m;
      if (s[0] === '#') { assign(s); continue; }
      if (s.startsWith('GOTO')) { go(expr(s.slice(4), vars, i).all()); continue; }
      if (s.startsWith('IF')) {
        const [v, n] = cond(s.slice(2)); const rest = s.slice(2 + n);
        if (rest.startsWith('GOTO')) { if (v) go(expr(rest.slice(4), vars, i).all()); }
        else if (rest.startsWith('THEN')) { if (v) assign(rest.slice(4)); }
        else A('PS0114', 'IF sans GOTO ni THEN');
        continue;
      }
      if (s.startsWith('WHILE')) {
        const [v, n] = cond(s.slice(5)); m = /^DO(\d)$/.exec(s.slice(5 + n)); if (!m) A('PS0114', 'WHILE sans DO1, DO2 ou DO3');
        if (!v) { let j = i + 1; while (j <= end && L[j].replace(/^N\d+/, '') !== 'END' + m[1]) j++; if (j > end) A('PS0124', `END${m[1]} manquant`); i = j; }
        continue;
      }
      if ((m = /^END(\d)$/.exec(s))) { let j = i - 1; while (j >= 0 && !(L[j].replace(/^N\d+/, '').startsWith('WHILE') && L[j].endsWith('DO' + m[1]))) j--; if (j < 0) A('PS0126', `END${m[1]} sans WHILE`); i = j - 1; continue; }
      const r = block(words(s), i, end);
      if (r === 'fin' || r === 'ret') return r;
      if (r && r.skip !== undefined) i = r.skip;
    }
  }
  const lo = 0;
  function cond(s) { let d = 0, j = 0; for (; j < s.length; j++) { if (s[j] === '[') d++; if (s[j] === ']' && !--d) break; } if (s[0] !== '[' || d) A('PS0118', 'Crochets non équilibrés'); return [expr(s.slice(1, j), vars, line).all(), j + 1]; }
  function assign(s) { const e = s.indexOf('='); if (s[0] !== '#' || e < 0) A('PS0114', 'Affectation incorrecte'); const t = s.slice(1, e); const n = expr(t, vars, line).all(); vars.set(n, expr(s.slice(e + 1), vars, line).all()); }

  function block(w, idx, end) {
    const g = [], ms = [], v = {};
    for (const [c, x, int] of w) {
      if (c === 'G') g.push(x); else if (c === 'M') ms.push(x);
      else v[c] = { v: x, int };
    }
    const has = c => v[c] !== undefined;
    const isCode = new Set(g);
    const unit = () => S.inch ? 25.4 : 1;
    const len = c => { const q = v[c]; if (!q) return undefined; return q.v * (q.int && o.micron ? (S.inch ? 0.0001 : 0.001) : 1) * unit(); };
    const val = c => v[c] && v[c].v;
    const known = lathe ? [0, 1, 2, 3, 4, 18, 20, 21, 28, 32, 40, 41, 42, 50, 53, 54, 55, 56, 57, 58, 59, 65, 70, 71, 72, 73, 74, 75, 76, 80, 90, 92, 94, 96, 97, 98, 99]
      : [0, 1, 2, 3, 4, 17, 18, 19, 20, 21, 28, 40, 41, 42, 43, 49, 53, 54, 55, 56, 57, 58, 59, 65, 73, 80, 81, 82, 83, 84, 85, 86, 89, 90, 91, 92, 94, 98, 99];
    for (const x of g) if (!known.includes(x)) A('PS0010', `G${x} inconnu ou non géré par ce simulateur`);
    // modaux
    for (const x of g) {
      if (x === 20) S.inch = true; if (x === 21) S.inch = false;
      if (x >= 17 && x <= 19) S.plane = x;
      if (x >= 54 && x <= 59) { S.wcs = x; setOff(calcOff()); }
      if (!lathe) { if (x === 90) S.abs = true; if (x === 91) S.abs = false; if (x === 98) S.retR = false; if (x === 99) S.retR = true; if (x === 49) { S.len = false; setOff(calcOff()); } }
      else { if (x === 98) S.fpm = true; if (x === 99) S.fpm = false; if (x === 96) S.css = true; if (x === 97) S.css = false; }
    }
    if (g.length) dirty();
    if (isCode.has(65)) {
      const p = val('P'); if (prog[p] === undefined) A('PS0078', `Sous-programme O${p} introuvable`);
      const map = { A: 1, B: 2, C: 3, I: 4, J: 5, K: 6, D: 7, E: 8, F: 9, H: 11, M: 13, Q: 17, R: 18, S: 19, T: 20, U: 21, V: 22, W: 23, X: 24, Y: 25, Z: 26 };
      const loc = {}; for (const c in v) if (map[c]) loc[map[c]] = v[c].v;
      return call(p, has('L') ? val('L') : 1, loc);
    }
    if (isCode.has(50) && lathe) {
      if (has('S')) { S.smax = val('S'); delete v.S; }
      if (has('X') || has('Z')) { const c = S.shift || [0, 0, 0]; S.shift = [c[0] + (has('X') ? S.pos[0] - len('X') : 0), 0, c[2] + (has('Z') ? S.pos[2] - len('Z') : 0)]; setOff(calcOff()); }
      dirty(); return;
    }
    if (isCode.has(92) && !lathe) { const c = S.shift || [0, 0, 0]; S.shift = ['X', 'Y', 'Z'].map((q, k) => c[k] + (has(q) ? S.pos[k] - len(q) : 0)); setOff(calcOff()); return; }
    const contour = g.find(x => lathe && x >= 70 && x <= 76);
    if (has('F') && !(contour === 76) && !(lathe && (isCode.has(32) || isCode.has(92) || (S.cyc && S.cyc.g === 92 && !g.some(x => x < 4))))) { S.f = val('F') * unit(); dirty(); }
    if (has('S')) { S.s = val('S'); dirty(); }
    if (has('T')) {
      const t = val('T');
      if (M === 'coupe') { /* sans outil */ }
      else if (lathe) {
        const tn = t < 100 ? t : Math.floor(t / 100), of = t < 100 ? t : t % 100;
        if (t === 0 || tn === 0) { S.d = 0; S.rn = 0; S.tip = 0; } else {
          if (!o.outils.find(q => q.n === tn)) A('SIM', `Outil T${tn} absent de la tourelle`);
          S.d = of; [S.rn, S.tip] = o.tnr && of ? o.tnr(of) : [0, 0]; if (S.tool !== tn) { S.tool = tn; dirty(); ev.push({ t: 'tool', n: tn, line, st: st() }); }
        }
        setOff(calcOff());
      } else S.next = t;
    }
    let stop = null;
    for (const m of ms) {
      switch (m) {
        case 3: S.sdir = 1; dirty(); break; case 4: S.sdir = -1; dirty(); break;
        case 5: break; case 7: case 8: S.cool = true; dirty(); break; case 9: break;
        case 6: if (lathe) break; if (M === 'coupe') break;
          if (S.next !== -1 && !o.outils.find(q => q.n === S.next)) A('SIM', `Outil T${S.next ?? '?'} absent du magasin`);
          if (S.cyc) S.cyc = null;
          S.tool = S.next; S.sdir = 0; S.len = false; S.tloFrais = true; setOff(calcOff()); dirty(); // tloFrais : longueur mesurée au changement d'outil
          if (S.pos[2] + S.off[2] < HM[2] - 0.01) rap([S.pos[0], S.pos[1], HM[2] - S.off[2]]);
          ev.push({ t: 'tool', n: S.tool, line, st: st() }); break;
        case 0: case 1: case 2: case 30: case 98: case 99: break;
        case 10: case 11: case 12: case 13: case 19: case 29: case 41: case 42: case 43: break;
        case 491: case 493: if (o.tlo) break; once('M' + m, `M${m} ignoré par le simulateur`); break;
        default: once('M' + m, `M${m} ignoré par le simulateur`);
      }
    }
    // Correction de rayon / longueur
    if (!lathe) {
      if (isCode.has(43)) { if (!has('H')) A('PS0010', 'G43 sans numéro H'); S.h = val('H'); S.len = true; setOff(calcOff()); if (S.h !== S.tool) once('h' + S.tool, `G43 H${S.h} utilisé avec l’outil T${S.tool}`); }
      if (has('D') && M !== 'tour') { const t = (o.outils || []).find(q => q.n === val('D')); S.d = M === 'coupe' ? (o.saignee || 1.5) / 2 : o.dofs ? o.dofs(val('D')) : t ? t.d / 2 + (t.ur || 0) : 0; }
      for (const x of g) if (x >= 40 && x <= 42) { S.comp = x; dirty(); if (x > 40 && S.plane !== 17) A('PS0010', 'G41/G42 géré seulement dans le plan G17'); if (x > 40 && M === 'coupe' && !has('D')) S.d = (o.saignee || 1.5) / 2; }
    } else for (const x of g) if (x === 40 || x === 41 || x === 42) { S.comp = x; dirty(); if (x > 40 && !(S.rn > 0)) once('rn' + S.d, `G${x} sans rayon de bec : le correcteur ${S.d || 0} a R = 0`); }

    // Mouvements
    const tgt = () => {
      const p = S.pos.slice();
      if (lathe) { if (has('X')) p[0] = len('X'); if (has('Z')) p[2] = len('Z'); if (has('U')) p[0] += len('U'); if (has('W')) p[2] += len('W'); if (has('Y')) A('PS0009', 'Axe Y inexistant sur ce tour'); }
      else ['X', 'Y', 'Z'].forEach((c, k) => { if (has(c)) p[k] = S.abs ? len(c) : p[k] + len(c); });
      if (o.axeA && has('A')) S.aT = S.abs ? val('A') : S.a + val('A');
      return p;
    };
    if (has('A') && M === 'fraise' && !o.axeA) A('PS0009', 'Axe A absent : le module 4 axes n’est pas monté');
    const axes = lathe ? has('X') || has('Z') || has('U') || has('W') : has('X') || has('Y') || has('Z') || (o.axeA && has('A'));
    const mo = g.find(x => x >= 0 && x <= 3 || lathe && x === 32);
    if (mo !== undefined) { S.mot = mo; S.cyc = null; dirty(); }
    if (isCode.has(80)) { S.cyc = null; dirty(); }
    if (isCode.has(4)) {
      const p = has('P') ? val('P') / 1000 : has('X') ? val('X') : has('U') ? val('U') : 0; ev.push({ t: 'dw', s: p, line, st: st() });
    } else if (isCode.has(28)) {
      const p = tgt(), hm = HM, ax = lathe ? [has('X') || has('U'), false, has('Z') || has('W')] : [has('X'), has('Y'), has('Z')];
      if (p.some((q, k) => Math.abs(q - S.pos[k]) > EPS)) rap(p);
      rap(S.pos.map((q, k) => ax[k] ? hm[k] - S.off[k] : q));
    } else if (isCode.has(53)) {
      const hm = HM; rap(S.pos.map((q, k) => has('XYZ'[k]) ? hm[k] + len('XYZ'[k]) - S.off[k] : q));
    } else if (contour) { const r = latheCycle(contour, v, has, len, val, idx, end); if (r) stop = r; }
    else if (lathe && g.some(x => x === 90 || x === 92 || x === 94)) { S.cyc = { g: g.find(x => x === 90 || x === 92 || x === 94), r: 0 }; dirty(); single(); }
    else if (!lathe && g.some(x => x === 73 || x >= 81 && x <= 89)) { if (M === 'coupe') A('PS0010', 'Cycle de perçage indisponible en découpe'); S.cyc = { g: g.find(x => x === 73 || x >= 81 && x <= 89), z0: S.pos[2] }; dirty(); drill(); }
    else if (S.cyc && axes) lathe ? single() : drill();
    else if (axes || (S.mot >= 2 && S.mot <= 3 && (has('I') || has('J') || has('K')))) move();

    function move() {
      const p = tgt();
      if (S.mot === 0) { rap(p); S.aT = undefined; } else if (S.mot === 1) { cut(p); S.aT = undefined; }
      else if (S.mot === 32) { const f = has('F') ? val('F') * unit() : S.f; S.f = f; dirty(); push('TH', p, { f, pitch: f }); }
      else {
        const [u, w2] = { 17: [0, 1], 18: [2, 0], 19: [1, 2] }[S.plane], q = [0, 1, 2].find(k => k !== u && k !== w2);
        const c = ['I', 'J', 'K'], a = S.pos.slice(), hf = lathe ? 2 : 1;
        const ce = has('R') ? { r: len('R') } : { i: len(c[u]), j: len(c[w2]) };
        const a0 = S.a, a1 = S.aT ?? S.a;
        for (const t of arc(a[u], a[w2] / hf, p[u], p[w2] / hf, S.mot === 2, ce, line)) { const b = []; b[u] = t[0]; b[w2] = t[1] * hf; b[q] = a[q] + (p[q] - a[q]) * t[2]; if (o.axeA) S.aT = a0 + (a1 - a0) * t[2]; cut(b, { arc: 1 }); }
      }
      S.aT = undefined;
    }
    function single() { sansComp++; try { simple(); } finally { sansComp--; } }
    function simple() { // G90, G92, G94 tournage
      const c = S.cyc, s0 = S.pos.slice(), p = tgt(); c.x = has('X') || has('U') ? p[0] : c.x ?? p[0]; c.z = has('Z') || has('W') ? p[2] : c.z ?? p[2];
      if (has('R')) c.r = len('R'); if (has('F') && c.g === 92) c.f = val('F') * unit();
      if (c.g === 94) { rap([s0[0], 0, c.z + c.r]); cut([c.x, 0, c.z]); cut([c.x, 0, s0[2]]); rap(s0); }
      else {
        rap([c.x + 2 * c.r, 0, s0[2]]);
        if (c.g === 92) { if (!c.f) A('PS0011', 'Pas F manquant pour G92'); push('TH', [c.x, 0, c.z], { f: c.f, pitch: c.f }); rap([s0[0], 0, c.z]); }
        else { cut([c.x, 0, c.z]); cut([s0[0], 0, c.z]); }
        rap(s0);
      }
    }
    function drill() {
      const c = S.cyc, n = has('K') ? val('K') : has('L') ? val('L') : 1;
      if (has('R')) c.r = S.abs ? len('R') : c.z0 + len('R'); if (c.r === undefined) A('PS0010', 'Plan R manquant dans le cycle');
      if (has('Z')) c.z = S.abs ? len('Z') : c.r + len('Z'); if (c.z === undefined) A('PS0010', 'Cote Z manquante dans le cycle');
      if (has('Q')) c.q = Math.abs(len('Q')); if (has('P')) c.p = val('P') / 1000;
      for (let k = 0; k < n; k++) {
        const p = S.pos.slice();['X', 'Y'].forEach((a, j) => { if (has(a)) p[j] = S.abs ? len(a) : p[j] + len(a); });
        const xy = z => [p[0], p[1], z]; p[2] = S.pos[2]; rap(p);
        if (S.pos[2] !== c.r) rap(xy(c.r));
        if ((c.g === 83 || c.g === 73)) {
          if (!c.q) A('PS0045', `Profondeur de passe Q manquante dans G${c.g}`);
          let z = c.r; while (z > c.z + EPS) { const nz = Math.max(c.z, z - c.q); if (z < c.r && c.g === 83) rap(xy(z + 0.5)); cut(xy(nz)); z = nz; if (z > c.z + EPS) rap(xy(c.g === 83 ? c.r : z + 0.5)); if (c.g === 73 && z > c.z + EPS) cut(xy(z)); }
        } else cut(xy(c.z));
        if ((c.g === 82 || c.g === 89) && c.p) ev.push({ t: 'dw', s: c.p, line, st: st() });
        const up = S.retR ? c.r : Math.max(c.z0, c.r);
        if (c.g === 84 || c.g === 85 || c.g === 89) cut(xy(c.r)); rap(xy(up));
      }
    }
    if (ms.includes(5)) { S.sdir = 0; dirty(); } if (ms.includes(9)) { S.cool = false; dirty(); }
    if (ms.includes(98)) {
      let p = val('P'), l = has('L') ? val('L') : 1; if (p === undefined) A('PS0076', 'M98 sans adresse P');
      if (p > 9999) { l = Math.floor(p / 10000); p %= 10000; }
      if (prog[p] === undefined) A('PS0078', `Sous-programme O${p} introuvable`);
      const r = call(p, l); if (r) return r;
    }
    if (ms.includes(0)) ev.push({ t: 'stop', m: 0, line, st: st() }); if (ms.includes(1)) ev.push({ t: 'stop', m: 1, line, st: st() });
    if (ms.includes(99)) return depth ? 'ret' : 'fin';
    if (ms.includes(30) || ms.includes(2)) { S.sdir = 0; S.cool = false; dirty(); ev.push({ t: 'end', line, st: st() }); return 'fin'; }
    if (stop) return stop;
  }
  function call(p, times, loc) {
    if (depth >= 10) A('PS0077', 'Trop de sous-programmes imbriqués');
    const keep = locals, here = line; depth++;
    for (let k = 0; k < times; k++) { if (loc) locals = { ...loc }; let e = prog[p]; while (e + 1 < L.length && seq[e + 1].prg === p) e++; const r = exec(prog[p], e, p); if (r === 'fin') { depth--; locals = keep; return 'fin'; } }
    depth--; locals = keep; line = here;
  }

  /* Cycles multiples de tournage */
  function latheCycle(g, v, has, len, val, idx, end) {
    const A0 = S.pos.slice(), R0 = S.cfg || (S.cfg = {});
    if (g === 70) {
      const [a, b] = range(); const f = S.f; exec(a, b); line = idx; sansComp++; try { rap(A0); } finally { sansComp--; } S.f = f; dirty(); return; // retour au point de départ hors correction de bec
    }
    sansComp++; try { return cycle(); } finally { sansComp--; }
    function cycle() {
    if (g >= 71 && g <= 73) {
      if (!has('P')) {
        if (g === 71) { R0.ap = len('U'); R0.e = has('R') ? len('R') : 0.5; } else if (g === 72) { R0.apz = len('W'); R0.e = has('R') ? len('R') : 0.5; }
        else { R0.i = len('U') || 0; R0.k = len('W') || 0; R0.n = Math.max(1, Math.round(val('R') || 3)); }
        return;
      }
      const [a, b] = range(), F = S.f, fs = { s: S.s };
      // Capture du profil fini
      const keepEv = ev.length, keep = { mot: S.mot, f: S.f, n: S.n, cyc: S.cyc }; capture = true; exec(a, b); capture = null;
      const C = [A0.slice()].concat(ev.splice(keepEv).map(e => add(e.b, S.off.map(q => -q)))); Object.assign(S, keep); S.s = fs.s; S.pos = A0.slice(); line = idx; dirty();
      if (!(F > 0)) A('PS0011', 'Avance F manquante pour le cycle');
      const u = len('U') || 0, w = len('W') || 0, P = C.slice(1).map(q => [q[0] + u, 0, q[2] + w]);
      if (g === 73) { for (let k = 0; k < R0.n; k++) { const q = R0.n > 1 ? 1 - k / (R0.n - 1) : 0, sh = p => [p[0] + 2 * R0.i * q, 0, p[2] + R0.k * q]; rap(sh(P[0])); for (const p of P.slice(1)) cut(sh(p)); rap([A0[0], 0, S.pos[2]]); rap(A0); } return { skip: b > idx ? b : idx }; }
      const D = g === 71 ? 0 : 2, E = g === 71 ? 2 : 0, ap = g === 71 ? (R0.ap || 0) * 2 : R0.apz || 0, e = R0.e * (D === 0 ? 2 : 1), e2 = R0.e * (E === 0 ? 2 : 1);
      if (!(ap > 0)) A('PS0010', `Profondeur de passe manquante : programmer d’abord G${g} ${g === 71 ? 'U' : 'W'}… R…`);
      const s = P[0][D] < A0[D] ? 1 : -1; // +1 : extérieur
      for (let k = 1; k < P.length; k++) if ((P[k][D] - P[k - 1][D]) * s < -0.002) A('PS0064', `Profil non monotone entre N${val('P')} et N${val('Q')}`);
      const dir = Math.sign(P[P.length - 1][E] - A0[E]) || -1, hit = lv => { for (let k = 1; k < P.length; k++) { const p = P[k - 1], q = P[k]; if ((q[D] - lv) * s >= -EPS) { if (Math.abs(q[D] - p[D]) < EPS) return p[E]; const t = Math.max(0, (lv - p[D]) / (q[D] - p[D])); return p[E] + t * (q[E] - p[E]); } } return P[P.length - 1][E]; };
      const mk = (d, f) => { const p = [0, 0, 0]; p[D] = d; p[E] = f; return p; };
      for (let lv = A0[D] - s * ap; (lv - P[0][D]) * s > 0.001; lv -= s * ap) {
        const z = hit(lv); rap(mk(lv, A0[E])); if ((z - A0[E]) * dir > 0) cut(mk(lv, z));
        cut(mk(lv + s * e, S.pos[E] - dir * e2)); rap(mk(lv + s * e, A0[E]));
      }
      rap(mk(P[0][D], A0[E])); for (const p of P) cut(p);
      const out = S.pos.slice(); out[D] = A0[D]; if (D === 0) { rap(out); } else { out[2] = A0[2]; rap(out); } rap(A0);
      return { skip: b > idx ? b : idx };
    }
    if (g === 74 || g === 75) {
      if (!has('X') && !has('Z') && !has('U') && !has('W')) { R0.pe = len('R') || 0.5; return; }
      const D = g === 75 ? 0 : 2, E = 2 - D, p = S.pos.slice(); if (has('X')) p[0] = len('X'); if (has('U')) p[0] += len('U'); if (has('Z')) p[2] = len('Z'); if (has('W')) p[2] += len('W');
      const um = c => Math.abs(val(c) || 0) / 1000, dp = (g === 75 ? um('P') * 2 : um('Q')), sd = (g === 75 ? um('Q') : um('P') * 2), pe = (R0.pe || 0.5) * (D === 0 ? 2 : 1), s = Math.sign(p[D] - A0[D]);
      if (!s) return; let q = A0[E]; const se = Math.sign(p[E] - A0[E]);
      for (;;) {
        const mk = d => { const r = [0, 0, 0]; r[D] = d; r[E] = q; return r; };
        if (S.pos[E] !== q) rap(mk(A0[D])); let d = A0[D];
        while ((p[D] - d) * s > EPS) { let n = dp ? d + s * dp : p[D]; if ((n - p[D]) * s > 0) n = p[D]; cut(mk(n)); d = n; if ((p[D] - d) * s > EPS) { rap(mk(d - s * pe)); } }
        rap(mk(A0[D])); if (!se || !sd || Math.abs(q - p[E]) < EPS) break; q += se * sd; if ((q - p[E]) * se > 0) q = p[E];
      }
      rap(A0); return;
    }
    if (g === 76) {
      if (!has('X') && !has('U')) { const p = String(Math.round(val('P') || 10060)).padStart(6, '0'); R0.m = +p.slice(0, 2) || 1; R0.a = +p.slice(4, 6); R0.qmin = (val('Q') || 50) / 1000; R0.fin = has('R') ? len('R') : 0.05; return; }
      const X = has('X') ? len('X') : S.pos[0] + len('U'), Z = has('Z') ? len('Z') : S.pos[2] + (len('W') || 0), k = (val('P') || 0) / 1000, q = (val('Q') || 0) / 1000, pitch = has('F') ? val('F') * (S.inch ? 25.4 : 1) : 0, tp = has('R') ? len('R') : 0;
      if (!R0.m) A('PS0010', 'Première ligne G76 P… Q… R… manquante'); if (!k || !q) A('PS0010', 'G76 : hauteur de filet P ou première passe Q manquante'); if (!pitch) A('PS0011', 'Pas F manquant pour G76');
      const s = A0[0] > X ? 1 : -1, list = []; let d = 0, n = 0;
      while (d < k - R0.fin - EPS && n < 200) { n++; d = Math.min(k - R0.fin, Math.max(q * Math.sqrt(n), d + R0.qmin)); list.push(d); }
      for (let i = 0; i < R0.m; i++) list.push(k);
      for (const d of list) { const x = X + s * 2 * (k - d), sh = (k - d) * Math.tan(R0.a / 2 * RAD); rap([A0[0], 0, A0[2] + sh]); rap([x + 2 * tp, 0, A0[2] + sh]); push('TH', [x, 0, Z], { f: pitch, pitch, ph: A0[2] + sh + S.off[2] }); rap([A0[0], 0, Z]); }
      rap(A0); return;
    }
    }
    function range() { const a = findN(val('P'), idx), b = findN(val('Q'), idx); if (a < 0) A('PS0060', `Bloc N${val('P')} introuvable`); if (b < 0) A('PS0060', `Bloc N${val('Q')} introuvable`); if (b < a) A('PS0060', 'P doit précéder Q'); return [a, b]; }
  }

  let alarm = null;
  try {
    if (o.etat) setOff(calcOff());
    let first = 0; if (seq.length) { const p = seq.find(q => q.prg !== null); if (p) first = prog[p.prg]; let end = first; while (end + 1 < L.length && seq[end + 1].prg === seq[first].prg) end++; const r = exec(first, end); if (r !== 'fin' && !o.mdi) { if (!ev.length || ev[ev.length - 1].t !== 'end') warn.push({ line: end, msg: 'Programme sans M30' }); } }
  } catch (e) { if (!(e instanceof Alarm)) throw e; alarm = { no: e.no, msg: e.message, line: e.line ?? line }; }
  let evs = ev;
  try { evs = lathe ? compTour(ev) : compensate(ev); } catch (e) { if (!(e instanceof Alarm)) throw e; alarm = { no: e.no, msg: e.message, line: e.line }; evs = e.ev; }
  S.aT = undefined; return { ev: evs, alarm, warn, etat: { ...S, shift: S.shift } };
}

/* ---------- Correction de rayon G41/G42 (plan XY) ---------- */
function compensate(ev) {
  const out = []; let i = 0;
  while (i < ev.length) {
    if (!(ev[i].t === 'mv' && ev[i].comp)) { out.push(ev[i++]); continue; }
    let j = i; while (j < ev.length && (ev[j].t !== 'mv' || ev[j].comp)) j++;
    const seg = ev.slice(i, j), xy = seg.filter(e => e.t === 'mv' && Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) > 1e-5);
    const info = xy.map(e => { const dx = e.b[0] - e.a[0], dy = e.b[1] - e.a[1], l = Math.hypot(dx, dy), s = e.comp === 41 ? 1 : -1; return { d: [dx / l, dy / l], n: [-dy / l * s, dx / l * s], r: e.r, l, s }; });
    let cur = seg[0].t === 'mv' ? seg[0].a.slice() : null, k = 0;
    for (const e of seg) {
      if (e.t !== 'mv') { out.push(e); continue; }
      if (cur === null) cur = e.a.slice();
      if (xy[k] !== e) { const b = [cur[0], cur[1], e.b[2]]; out.push({ ...e, a: cur, b }); cur = b; continue; }
      const p = info[k], q = info[k + 1], r = p.r; let pts;
      if (k === 0) pts = q ? [[e.b[0] + q.n[0] * r, e.b[1] + q.n[1] * r]] : [[e.b[0] + p.n[0] * r, e.b[1] + p.n[1] * r]];
      else if (!q) pts = [[e.b[0] + p.n[0] * r, e.b[1] + p.n[1] * r]];
      else {
        const c = p.d[0] * q.d[0] + p.d[1] * q.d[1], cr = (p.d[0] * q.d[1] - p.d[1] * q.d[0]) * p.s;
        if (cr < 0 && c < 0.05) pts = [[e.b[0] + p.n[0] * r + p.d[0] * r, e.b[1] + p.n[1] * r + p.d[1] * r], [e.b[0] + q.n[0] * r - q.d[0] * r, e.b[1] + q.n[1] * r - q.d[1] * r]];
        else if (c < -0.9999) pts = [[e.b[0] + p.n[0] * r, e.b[1] + p.n[1] * r]];
        else { const m = r / (1 + c); pts = [[e.b[0] + (p.n[0] + q.n[0]) * m, e.b[1] + (p.n[1] + q.n[1]) * m]]; }
        const f = pts[0]; if (k > 1 || k === 1) { const t = (f[0] - cur[0]) * p.d[0] + (f[1] - cur[1]) * p.d[1]; if (t < -0.01) { const er = new Alarm('PS0041', 'Rayon d’outil trop grand pour ce profil (interférence G41/G42)', e.line); er.ev = out; throw er; } }
      }
      const z0 = cur[2];
      pts.forEach((t, n) => { const b = [t[0], t[1], z0 + (e.b[2] - z0) * (n + 1) / pts.length]; out.push({ ...e, a: cur, b }); cur = b; });
      k++;
    }
    // retour au trajet programmé (G40)
    if (j < ev.length) { const e = ev[j]; const moves = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) > 1e-5; if (moves) ev[j] = { ...e, a: cur }; else if (cur) { let m = j; while (m < ev.length && ev[m].t === 'mv' && !ev[m].comp && Math.hypot(ev[m].b[0] - ev[m].a[0], ev[m].b[1] - ev[m].a[1]) < 1e-5) { ev[m] = { ...ev[m], a: [cur[0], cur[1], ev[m].a[2]], b: [cur[0], cur[1], ev[m].b[2]] }; m++; } if (m < ev.length && ev[m].t === 'mv' && !ev[m].comp) ev[m] = { ...ev[m], a: [cur[0], cur[1], ev[m].a[2]] }; } }
    i = j;
  }
  return out;
}

/* ---------- Correction de rayon de bec G41/G42 (tour, plan ZX) ---------- */
// Pointe fictive par rapport au centre du bec, en rayons de bec : [Z, X au rayon], selon T (X vers le haut, Z vers la droite).
// T3 : outil extérieur (pointe en bas à gauche du bec), T2 : outil intérieur. T0 et T9 : centre du bec.
const POINTE = { 0: [0, 0], 1: [1, 1], 2: [-1, 1], 3: [-1, -1], 4: [1, -1], 5: [1, 0], 6: [0, 1], 7: [-1, 0], 8: [0, -1], 9: [0, 0] };
// Le trajet programmé est le profil fini. On calcule le trajet du centre du bec (même calcul qu'en fraisage, dans le plan Z, X/2),
// puis la commande déplace la pointe fictive : centre + POINTE[T] × R.
function compTour(ev) {
  if (!ev.some(e => e.t === 'mv' && e.comp)) return ev;
  const to = p => [p[2], p[0] / 2, p[1]], de = p => [p[1] * 2, p[2], p[0]];
  const retour = out => { const r = []; let prec = null, decale = false;
    for (const e of out) { if (e.t !== 'mv') { r.push(e); continue; }
      const v = POINTE[e.tip] || [0, 0], b = de(e.b); if (e.comp) { b[0] += 2 * v[1] * e.r; b[2] += v[0] * e.r; }
      r.push({ ...e, a: prec && (e.comp || decale) ? prec : de(e.a), b }); prec = b; decale = !!e.comp; }
    return r; };
  try { return retour(compensate(ev.map(e => e.t === 'mv' ? { ...e, a: to(e.a), b: to(e.b) } : e))); }
  catch (e) { if (e instanceof Alarm && e.ev) e.ev = retour(e.ev); throw e; }
}

const rpm = (st, x) => { let n = st.css ? 1000 * st.s / (Math.PI * Math.max(Math.abs(x), 0.5)) : st.s; n = Math.min(n, 6000); return st.css && st.smax ? Math.min(n, st.smax) : n; };
const feed = (e, x, M) => e.k === 'G0' ? RAPID[M] : e.k === 'TH' ? e.pitch * Math.max(rpm(e.st, x), 1) : e.st.fpm ? (e.f || e.st.f) : (e.f || e.st.f) * Math.max(rpm(e.st, x), 1);
// Avec l'axe A, les degrés comptent comme des millimètres dans la longueur parcourue (avance en mm/min ou °/min)
const dist = (e, M) => Math.hypot((e.b[0] - e.a[0]) / (M === 'tour' ? 2 : 1), e.b[1] - e.a[1], e.b[2] - e.a[2], (e.ab || 0) - (e.aa || 0));
function duration(ev, M) { let s = 0; for (const e of ev) if (e.t === 'mv') s += dist(e, M) / feed(e, (e.a[0] + e.b[0]) / 2, M) * 60; else if (e.t === 'dw') s += e.s; else if (e.t === 'tool') s += 3; return s; }

/* ---------- Matière : tour ---------- */
class Barre {
  constructor(b) { Object.assign(this, b); this.res = 0.1; this.z0 = -b.l; this.n = Math.round((b.l + b.sur) / this.res) + 1; this.r = new Float32Array(this.n).fill(b.d / 2); this.ri = new Float32Array(this.n).fill((b.di || 0) / 2); this.v = 0; }
  // forme : distance radiale de la pointe fictive à l'arête pour un décalage dz (t.rb : rayon de bec).
  // La pointe fictive est le coin des tangentes au bec parallèles aux axes (celle qu'on règle en touchant face et diamètre).
  // Arête secondaire de pente m tangente au bec ; arête principale verticale en dz = 0.
  static forme(t, dz) {
    const rb = Math.max(0, t.rb || 0), arc = x => rb - Math.sqrt(Math.max(0, rb * rb - (Math.min(Math.max(x, 0), rb) - rb) ** 2));
    const bec = m => { if (!rb) return Math.max(0, dz) * m; const k = Math.sqrt(1 + m * m); return dz < rb + rb * m / k ? (dz < rb ? arc(dz) : rb - Math.sqrt(Math.max(0, rb * rb - (dz - rb) ** 2))) : m * dz + rb * (1 - m - k); };
    switch (t.type) {
      case 'ebauche': return dz >= -0.01 && dz <= 11 ? bec(0.087) : 1e9;
      case 'finition': return dz >= -0.01 && dz <= 9 ? bec(1.28) : 1e9;
      case 'gorge': { const r = Math.min(rb, t.w / 2), a = x => r - Math.sqrt(Math.max(0, r * r - (Math.min(Math.max(x, 0), r) - r) ** 2)); return dz >= -0.01 && dz <= t.w + 0.01 ? Math.max(a(dz), a(t.w - dz)) : 1e9; }
      case 'filetage': return Math.abs(dz) < 1.6 ? Math.max(0, Math.abs(dz) - 0.06) * 1.732 : 1e9;
      case 'alesage': return dz >= -0.01 && dz <= 9 ? bec(0.4) : 1e9;
    }
    return 1e9;
  }
  portee(t) { return t.type === 'gorge' ? [0, t.w] : t.type === 'filetage' ? [-1.6, 1.6] : t.type === 'ebauche' ? [0, 11] : [0, 9]; }
  // Renvoie l'épaisseur maximale enlevée (test=true : sans couper)
  coupe(t, x, z, test) {
    let mx = 0; const X = x / 2, z0 = this.z0, res = this.res;
    if (t.type === 'foret') {
      const R = t.d / 2, cone = R * 0.6; const a = Math.max(0, Math.ceil((z - z0) / res - 1e-4));
      if (Math.abs(X) > 0.05) { for (let i = a; i < this.n; i++) if (this.r[i] > this.ri[i] && Math.abs(X) - R < this.r[i] - 0.02) return 99; return 0; }
      for (let i = a; i < this.n; i++) { const dz = z0 + i * res - z, rr = dz < cone ? dz / 0.6 : R; if (rr > this.ri[i] + 1e-3 && this.r[i] > 0) { mx = Math.max(mx, Math.min(rr, this.r[i]) - this.ri[i]); if (!test) this.ri[i] = Math.min(rr, this.r[i]); } }
    } else {
      const [p, q] = this.portee(t), a = Math.max(0, Math.ceil((z + p - z0) / res - 1e-3)), b = Math.min(this.n - 1, Math.floor((z + q - z0) / res + 1e-3));
      for (let i = a; i <= b; i++) {
        const f = Barre.forme(t, z0 + i * res - z); if (f > 1e8) continue;
        if (t.int) { const rr = X - f; if (rr > this.ri[i] + 1e-3 && this.r[i] > this.ri[i] + 1e-3) { mx = Math.max(mx, Math.min(rr, this.r[i]) - this.ri[i]); if (!test) this.ri[i] = Math.min(rr, this.r[i]); } }
        else { const rr = Math.max(X + f, 0); if (rr < this.r[i] - 1e-3 && this.r[i] > this.ri[i] + 1e-3) { mx = Math.max(mx, this.r[i] - Math.max(rr, this.ri[i])); if (!test) this.r[i] = Math.max(rr, this.ri[i]); } }
      }
      // le corps de barre d'alésage doit passer dans le trou
      if (t.int && mx === 0) { const i = Math.round((z - z0) / res); if (i >= 0 && i < this.n && X - t.d > -1e9 && X < 0) return 99; }
    }
    if (mx && !test) this.v++;
    return mx;
  }
  filet(t, e, za, zb) { // coupe seulement aux positions de l'hélice
    const ph = e.ph ?? e.a[2], p = e.pitch; let mx = 0; const hi = Math.max(za, zb), lw = Math.min(za, zb);
    for (let k = Math.ceil((ph - hi) / p - 1e-6); ph - k * p > lw - 1e-9; k++) { const z = ph - k * p; if (z > hi + 1e-6) continue; const u = Math.abs(e.b[2] - e.a[2]) < 1e-9 ? 1 : (z - e.a[2]) / (e.b[2] - e.a[2]); mx = Math.max(mx, this.coupe(t, e.a[0] + u * (e.b[0] - e.a[0]), z)); }
    return mx;
  }
  mesure(z) { const i = Math.max(0, Math.min(this.n - 1, Math.round((z - this.z0) / this.res))); return { ext: this.r[i] * 2, int: this.ri[i] * 2 }; }
}
/* ---------- Matière : bloc ---------- */
class Bloc {
  constructor(b) { Object.assign(this, b); /** @type {number} hauteur du brut */ this.z = b.z; this.res = Math.max(0.4, Math.max(b.x, b.y) / 300); this.nx = Math.round(b.x / this.res) + 1; this.ny = Math.round(b.y / this.res) + 1; this.rx = b.x / (this.nx - 1); this.ry = b.y / (this.ny - 1); this.h = new Float32Array(this.nx * this.ny).fill(0); this.v = 0; }
  coupe(t, x, y, z, test) {
    const R = t.d / 2, i0 = Math.max(0, Math.ceil((x - R) / this.rx)), i1 = Math.min(this.nx - 1, Math.floor((x + R) / this.rx)), j0 = Math.max(0, Math.ceil((y - R) / this.ry)), j1 = Math.min(this.ny - 1, Math.floor((y + R) / this.ry)); let mx = 0;
    for (let j = j0; j <= j1; j++) { const dy = j * this.ry - y; for (let i = i0; i <= i1; i++) {
      const dx = i * this.rx - x, q = dx * dx + dy * dy; if (q > R * R + 1e-6) continue;
      let h = z; if (t.type === 'boule') h += R - Math.sqrt(Math.max(0, R * R - q)); else if (t.type === 'plate' && t.rc > 0) { const rc = Math.min(t.rc, R), e = Math.sqrt(q) - (R - rc); if (e > 0) h += rc - Math.sqrt(Math.max(0, rc * rc - e * e)); } else if (t.type === 'foret') h += Math.sqrt(q) * 0.6; else if (t.type === 'pointe') h += Math.sqrt(q);
      const k = j * this.nx + i; if (h < this.h[k] - 1e-4 && this.h[k] > -this.z) { mx = Math.max(mx, this.h[k] - Math.max(h, -this.z)); if (!test) this.h[k] = Math.max(h, -this.z); }
    } }
    if (mx && !test) this.v++; return mx;
  }
  mesure(x, y) { const i = Math.round(x / this.rx), j = Math.round(y / this.ry); if (i < 0 || j < 0 || i >= this.nx || j >= this.ny) return null; return this.h[j * this.nx + i]; }
}

/* ---------- Matière : barre sur 4e axe (rotation A autour de X) ---------- */
// Rayon extérieur par case : x le long de l'axe, de 0 (face du mandrin) à l ; angle θ propre à la barre (θ = 0 vers +Z quand A = 0).
// Rotation de A autour de +X : un point à l'angle θ est vu à ψ = θ − A, compté de +Z vers +Y. Barre ronde (d) ou carrée (c).
// On ne garde que le rayon extérieur : pas de trou ni de contre-dépouille vus depuis l'axe.
class Rotatif {
  constructor(b) {
    Object.assign(this, b); this.res = 0.5; this.na = 288; this.nx = Math.round(b.l / this.res) + 1; this.rx = b.l / (this.nx - 1); this.r = new Float32Array(this.nx * this.na); this.v = 0;
    for (let j = 0; j < this.na; j++) { const t = j * 2 * Math.PI / this.na, r = b.c ? b.c / 2 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))) : b.d / 2; for (let i = 0; i < this.nx; i++) this.r[j * this.nx + i] = r; }
    this.rmax = b.c ? b.c / Math.SQRT2 : b.d / 2;
  }
  // Fond de l'outil vertical au point (dx, dy) de son axe : hauteur au-dessus de la pointe, ou null hors de l'outil
  static fond(t, q) { const R = t.d / 2; if (q > R * R + 1e-6) return null; if (t.type === 'boule') return R - Math.sqrt(Math.max(0, R * R - q)); if (t.type === 'plate' && t.rc > 0) { const rc = Math.min(t.rc, R), e = Math.sqrt(q) - (R - rc); return e > 0 ? rc - Math.sqrt(Math.max(0, rc * rc - e * e)) : 0; } if (t.type === 'foret') return Math.sqrt(q) * 0.6; if (t.type === 'pointe') return Math.sqrt(q); return 0; }
  // Pointe en (x, y, z) dans le repère de l'axe, angle A en degrés ; renvoie l'épaisseur maximale enlevée, 99 pour un choc avec le mandrin
  coupe(t, x, y, z, test, A = 0) {
    const R = t.d / 2; if (x - R < 0 && z < 48 && Math.abs(y) < 48 + R) return 99;
    const i0 = Math.max(0, Math.ceil((x - R) / this.rx)), i1 = Math.min(this.nx - 1, Math.floor((x + R) / this.rx)); let mx = 0; if (i0 > i1 || z > this.rmax + 1e-3) return 0;
    const a = A * RAD, na = this.na, nx = this.nx;
    for (let j = 0; j < na; j++) {
      const ps = j * 2 * Math.PI / na - a, sn = Math.sin(ps), cs = Math.cos(ps);
      for (let i = i0; i <= i1; i++) {
        const dx = i * this.rx - x, k = j * nx + i, r = this.r[k]; if (r <= 1e-4) continue;
        const dedans = p => { const dy = p * sn - y, f = Rotatif.fond(t, dx * dx + dy * dy); return f !== null && p * cs > z + f + 1e-4; };
        if (!dedans(r)) continue;
        let lo = 0, hi = r; if (dedans(0)) lo = 0; else for (let n = 0; n < 16; n++) { const m = (lo + hi) / 2; if (dedans(m)) hi = m; else lo = m; }
        if (r - lo > mx) mx = r - lo; if (!test) this.r[k] = lo;
      }
    }
    if (mx && !test) this.v++; return mx;
  }
  // Rayon à l'abscisse x et à l'angle θ de la barre (degrés)
  mesure(x, t) { const i = Math.round(x / this.rx), j = ((Math.round(t * RAD / (2 * Math.PI) * this.na) % this.na) + this.na) % this.na; if (i < 0 || i >= this.nx) return null; return this.r[j * this.nx + i]; }
}

/* ---------- Simulation pas à pas d'un mouvement ---------- */
// Avance de l'abscisse l0 à l1 (mm) ; renvoie un message de collision ou null
function usiner(piece, M, outil, e, l0, l1, L) {
  if (M === 'coupe') { if (e.st.sdir === 0) return null; outil = { type: 'plate', d: piece.saignee }; }
  if (!outil) return null;
  const P = u => [0, 1, 2].map(k => e.a[k] + (e.b[k] - e.a[k]) * u);
  if (M === 'tour' && e.k === 'TH') {
    if (outil.type !== 'filetage') return 'Cycle de filetage avec un outil non prévu pour fileter';
    if (!e.st.sdir) return 'Filetage avec la broche arrêtée'; piece.filet(outil, e, P(l0 / L)[2], P(l1 / L)[2]); return null;
  }
  if (piece instanceof Rotatif) { // 4e axe : pas de 0,4 mm au plus, sur la trajectoire comme sur la surface de la barre qui tourne
    const da = ((e.ab || 0) - (e.aa || 0)) * RAD * (l1 - l0) / L, n = Math.max(1, Math.ceil(Math.max(Math.hypot(...[0, 1, 2].map(k => (e.b[k] - e.a[k]) * (l1 - l0) / L)), Math.abs(da) * piece.rmax) / 0.4)), rapid = e.k === 'G0';
    for (let i = 1; i <= n; i++) { const u = (l0 + (l1 - l0) * i / n) / L, p = P(u), A = (e.aa || 0) + ((e.ab || 0) - (e.aa || 0)) * u, q = piece.coupe(outil, p[0], p[1], p[2], rapid, A);
      if (q >= 99) return 'Collision avec le mandrin du 4e axe'; if (rapid && q > 0.05) return 'Déplacement rapide G00 dans la matière'; if (q > 0.02 && !e.st.sdir) return 'Outil en contact, broche arrêtée'; }
    return null;
  }
  const step = M === 'tour' ? 0.1 : piece.res * 0.75, n = Math.max(1, Math.ceil((l1 - l0) / step)), rapid = e.k === 'G0' && M !== 'coupe', us = [];
  for (let i = 1; i <= n; i++) us.push((l0 + (l1 - l0) * i / n) / L);
  // Au tour, un échantillon sur chaque case de 0,1 mm traversée en Z : la cote ne dépend pas du découpage du mouvement
  if (M === 'tour') { const za = P(l0 / L)[2], zb = P(l1 / L)[2], r = piece.res; if (Math.abs(zb - za) > 1e-9) { for (let k = Math.ceil((Math.min(za, zb) - piece.z0) / r - 1e-9); k <= Math.floor((Math.max(za, zb) - piece.z0) / r + 1e-9); k++) us.push((l0 + (l1 - l0) * (piece.z0 + k * r - za) / (zb - za)) / L); us.sort((a, b) => a - b); } }
  for (const u of us) {
    const p = P(u);
    if (M === 'tour') {
      if (p[2] < piece.z0 + 1 && p[0] / 2 < piece.d / 2 + 25) return 'Collision avec le mandrin';
      const q = piece.coupe(outil, p[0], p[2], rapid); if (q >= 99) return outil.type === 'foret' ? 'Le foret n’est pas centré (X0) et touche la pièce' : 'Collision de la barre d’alésage';
      if (rapid && q > 0.06) return 'Déplacement rapide G00 dans la matière'; if (q > 0.02 && !e.st.sdir) return 'Outil en contact, broche arrêtée';
    } else {
      if (M === 'fraise' && p[2] < -piece.z - 5 && p[0] > -30 && p[0] < piece.x + 30 && p[1] > -30 && p[1] < piece.y + 30) return 'Collision avec la table';
      const q = piece.coupe(outil, p[0], p[1], M === 'coupe' ? -piece.z : p[2], rapid);
      if (rapid && q > 0.05) return 'Déplacement rapide G00 dans la matière'; if (q > 0.02 && !e.st.sdir) return 'Outil en contact, broche arrêtée';
    }
  }
  return null;
}
return { interpret, Barre, Bloc, Rotatif, usiner, rpm, feed, dist, duration, HOME, RAPID };
})();
export default CNC;
