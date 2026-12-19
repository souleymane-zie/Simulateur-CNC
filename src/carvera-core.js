// Fraiseuse de bureau de type Carvera, avec module 4e axe optionnel : modèle de la machine, sans navigateur.
// Valeurs confirmées (fiche du constructeur) : zone de travail 360 × 240 × 140 mm, broche 200 W de 1 000 à 15 000 tr/min,
// changeur automatique de 6 outils, palpeur sans fil (T0 ; T-1 : aucun outil), mesure de longueur d'outil (M491),
// module 4e axe : pièce de Ø92 × 240 mm au plus.
// Relevé dans le code du logiciel de pilotage du constructeur (CarveraController, GPL v3, valeurs par défaut de CNC.py) :
// ancre 1 en X −360,158 Y −234,568, ancre 2 à +90 / +45, zone de dégagement (« Clearance ») X −75 Y −3 Z −3,
// 4e axe : origine = ancre 1 + (−8 ; 37,5), tête 7 mm, intervalle 4 mm, mandrin Ø50 × 40 mm, socle 330 mm, contre-pointe 70 mm au bout.
// Supposé, non vérifié sur la machine : hauteur du plateau et de l'axe A, postes d'outils, rotation A autour de X,
// longueur d'outil mesurée et appliquée à chaque M6 sans G43.
// Repère machine : X Y du centre de broche et Z du nez, 0 au point de référence (arrière droit, en haut), courses négatives.
const CARVERA = (() => {
const CONF = {
  min: [-360, -240, -140], max: [0, 0, 0],   // courses du nez de broche (mm)
  lit: { x: -385, y: -258, z: -175 },         // coin avant gauche du plateau ; z : dessus du plateau, en coordonnées de pointe (nez − L)
  plateau: [395, 268],                        // dimensions du plateau
  ancre1: [-360.158, -234.568], ancre2: [90, 45], ancreL: 15, ancreLong: 100, // ancres (équerres d'appui) et leur décalage
  degagement: [-75, -3, -3],                  // « Clearance » (M496.1)
  rapide: 3000, ref: 1500, smin: 1000, smax: 15000,
  // 4e axe : origine (ancre 1 + décalage), face du mandrin (origine + 7 + 4 + 40) et axe de rotation (coordonnées de pointe),
  // rayon des mors, Ø et longueur maxi de la pièce (avant la contre-pointe), contre-pointe de x0 à x1
  origine4: [-368.158, -197.068],
  axe4: { x: -317.158, y: -197.068, z: -105, mors: 46, dmax: 92, lmax: 200, cp: [-108.158, -38.158] },
  allumage: [-180, -60, -20],
  postes: 6
};
const TYPES = { plate: 'Fraise à bout plat', boule: 'Fraise boule', pointe: 'Fraise à chanfreiner 90°', foret: 'Foret' };
const LIMITES = { d: [0.2, 8], L: [20, 60], rc: [0, 3], ur: [0, 0.5], ul: [0, 2] };
// Outils d'origine (supposés) ; L : longueur sortie du nez de broche à la pointe
const OUTILS = [
  { n: 0, nom: 'Palpeur sans fil', type: 'palpeur', d: 2, L: 45 },
  { n: 1, nom: 'Fraise 2 dents Ø3,175', type: 'plate', d: 3.175, L: 36 },
  { n: 2, nom: 'Fraise boule Ø3,175', type: 'boule', d: 3.175, L: 36 },
  { n: 3, nom: 'Fraise à chanfreiner 90° Ø6', type: 'pointe', d: 6, L: 38 },
  { n: 4, nom: 'Foret Ø3', type: 'foret', d: 3, L: 40 },
  { n: 5, nom: 'Fraise 2 dents Ø6', type: 'plate', d: 6, L: 40 },
  { n: 6, nom: 'Fraise 2 dents Ø1', type: 'plate', d: 1, L: 32 }
];
const BRUTS = { plat: { x: 100, y: 70, z: 15 }, rond: { d: 40, l: 100 } };

// Contrôle un outil saisi (postes 1 à 6) : outil nettoyé, ou message d'erreur
function outilValide(o) {
  const n = +o.n, d = +o.d, L = +o.L, v = k => o[k] === undefined || o[k] === '' ? 0 : +o[k], nom = String(o.nom || '').trim().slice(0, 40);
  if (!Number.isInteger(n) || n < 1 || n > CONF.postes) return `Poste : entier de 1 à ${CONF.postes} (T0 est le palpeur).`;
  if (!TYPES[o.type]) return 'Type d’outil inconnu.';
  if (!(d >= LIMITES.d[0] && d <= LIMITES.d[1])) return `Diamètre : de ${LIMITES.d[0]} à ${LIMITES.d[1]} mm.`;
  if (!(L >= LIMITES.L[0] && L <= LIMITES.L[1])) return `Longueur sortie : de ${LIMITES.L[0]} à ${LIMITES.L[1]} mm.`;
  const rc = o.type === 'plate' ? v('rc') : 0, ur = v('ur'), ul = v('ul');
  if (!(rc >= 0 && rc <= Math.min(LIMITES.rc[1], d / 2))) return `Rayon de coin : de 0 à ${+Math.min(LIMITES.rc[1], d / 2).toFixed(3)} mm.`;
  if (!(ur >= 0 && ur <= Math.min(LIMITES.ur[1], d / 4))) return `Usure au rayon : de 0 à ${+Math.min(LIMITES.ur[1], d / 4).toFixed(3)} mm.`;
  if (!(ul >= 0 && ul <= LIMITES.ul[1])) return `Usure en longueur : de 0 à ${LIMITES.ul[1]} mm.`;
  const t = { n, nom: nom || `${TYPES[o.type]} Ø${+d.toFixed(3)}`, type: o.type, d: +d.toFixed(3), L: +L.toFixed(3) };
  if (rc) t.rc = +rc.toFixed(3); if (ur) t.ur = +ur.toFixed(3); if (ul) t.ul = +ul.toFixed(3);
  return t;
}
// Changeur complet (sauvegarde) : palpeur T0 d'origine + postes 1 à 6 ; null si invalide
function changeurValide(l) {
  if (!Array.isArray(l) || l.length !== CONF.postes + 1) return null;
  const ok = [];
  for (const o of l.filter(t => t.n !== 0)) { const t = outilValide(o); if (typeof t === 'string') return null; ok.push(t); }
  ok.sort((a, b) => a.n - b.n);
  return ok.length === CONF.postes && ok.every((t, i) => t.n === i + 1) ? [{ ...OUTILS[0] }, ...ok] : null;
}
// Outil réel, usure comprise
const reel = t => t && (t.ur || t.ul) ? { ...t, d: t.d - 2 * (t.ur || 0), L: t.L - (t.ul || 0), rc: t.rc ? Math.min(t.rc, t.d / 2 - (t.ur || 0)) : t.rc } : t;

/* ---------- Montage ---------- */
// 3 axes : coin avant gauche du dessus du brut (coordonnées de pointe), brut posé à 10 × 10 mm de l'ancre 1
// (décalage proposé par défaut dans « Déf. Orig. » du logiciel)
const coin = b => [CONF.ancre1[0] + 10, CONF.ancre1[1] + 10, CONF.lit.z + b.z];
// 4 axes : pointe (machine) → repère de la barre (x depuis la face du mandrin, y z depuis l'axe)
const local4 = p => [p[0] - CONF.axe4.x, p[1] - CONF.axe4.y, p[2] - CONF.axe4.z];
// Origine pièce idéale : 3 axes, coin avant gauche du dessus ; 4 axes, bout libre de la barre sur l'axe, A0
const reglageIdeal = (mode, b) => mode === 4 ? [CONF.axe4.x + b.l, CONF.axe4.y, CONF.axe4.z, 0] : [...coin(b), 0];
// Hors course : { k, s, msg } ou null
function course(p) {
  for (let k = 0; k < 3; k++) { const ax = 'XYZ'[k];
    if (p[k] > CONF.max[k] + 1e-6) return { k, s: 1, msg: `Limite + ${ax} atteinte` };
    if (p[k] < CONF.min[k] - 1e-6) return { k, s: -1, msg: `Limite − ${ax} atteinte` }; }
  return null;
}
// Choc du nez de broche ou de la pince (Ø20 environ) avec le plateau, le brut ou le 4e axe ; pointe p (machine), outil t
function montage(mode, b, t, p) {
  const L = t ? t.L : 0, nez = p[2] + L, A = CONF.axe4;
  if (p[2] < CONF.lit.z - 0.01) return t ? 'L’outil touche le plateau' : 'Le nez de broche touche le plateau';
  if (nez < CONF.lit.z + 1) return 'Le nez de broche touche le plateau';
  if (mode === 3) { const c = coin(b); if (nez < c[2] + 1 && p[0] > c[0] - 10 && p[0] < c[0] + b.x + 10 && p[1] > c[1] - 10 && p[1] < c[1] + b.y + 10) return 'La pince touche la pièce (outil trop court)'; }
  else {
    if (nez < A.z + A.mors + 25 && p[0] < A.x + 8 && p[0] > A.x - 70 && Math.abs(p[1] - A.y) < 70) return 'La broche touche le mandrin du 4e axe';
    if (nez < A.z + 40 && p[0] > A.cp[0] - 10 && p[0] < A.cp[1] + 10 && Math.abs(p[1] - A.y) < 45) return 'La broche touche la contre-pointe du 4e axe';
    const r = b.c ? b.c / Math.SQRT2 : b.d / 2; // rayon extérieur de la barre (ronde ou carrée)
    if (nez < A.z + r + 1 && p[0] > A.x - 10 && p[0] < A.x + b.l + 10 && Math.abs(p[1] - A.y) < r + 10) return 'La pince touche la barre (outil trop court)';
  }
  return null;
}

/* ---------- Programmes d'exemple ---------- */
const f = v => (+v.toFixed(3)).toString();
function plaque() {
  const L = ['(PLAQUE 100 X 70 X 15 - 3 AXES)', '(ORIGINE : COIN AVANT GAUCHE DU DESSUS)', 'G21 G90 G17 G54', 'M6 T5 (FRAISE 2 DENTS D6)', 'M3 S12000', 'G0 Z5.', '(SURFACAGE DE 0,5 MM)', 'G0 X-4. Y3.'];
  L.push('G1 Z-0.5 F300');
  let s = 1; for (let y = 3; y <= 67.01; y += 4.5) { L.push(`G1 Y${f(y)} F900`, `G1 X${s > 0 ? 104 : -4}.`); s = -s; }
  L.push('G0 Z5.', 'M6 T1 (FRAISE 2 DENTS D3,175)', 'M3 S14000', '(POCHE 40 X 20, PROFONDEUR 3)', 'G0 X32. Y27.');
  for (let z = -1.5; z >= -3.5; z -= 1) { L.push(`G1 Z${f(z)} F200`); for (let y = 27; y <= 43.01; y += 2.4) L.push(`G1 Y${f(Math.min(y, 43))} F700`, `X${y % 4.8 < 2.3 ? 68 : 32}.`); L.push('G1 X32. Y27.', 'X68.', 'Y43.', 'X32.', 'Y27.'); }
  L.push('G0 Z5.', 'M6 T3 (CHANFREIN 90)', 'M3 S12000', '(CHANFREIN DU BORD DE LA POCHE)', 'G0 X30.4 Y25.4', 'G1 Z-1.3 F200', 'X69.6 F600', 'Y44.6', 'X30.4', 'Y25.4', 'G0 Z5.');
  L.push('M6 T4 (FORET D3)', 'M3 S8000', '(4 TROUS BORGNES DE 10 MM)');
  for (const [x, y] of [[10, 10], [90, 10], [90, 60], [10, 60]]) L.push(`G0 X${x}. Y${y}.`, 'G0 Z1.', 'G1 Z-5. F150', 'G0 Z1.', 'G1 Z-10. F150', 'G0 Z5.');
  L.push('M5', 'G0 Z30.', 'M30');
  return L.join('\n');
}
function hexagone() {
  const L = ['(BARRE D40 X 100 - 4 AXES)', '(ORIGINE : BOUT LIBRE DE LA BARRE, Y0 Z0 SUR L AXE, A0)', 'G21 G90 G54', 'M6 T5 (FRAISE 2 DENTS D6)', 'M3 S12000', 'G0 Z30.', '(SIX PANS DE 30 SUR PLATS, SUR 40 MM)'];
  for (let k = 0; k < 6; k++) { L.push(`G0 A${k * 60}.`); for (let y = -15; y <= 15.01; y += 5) L.push(`G0 X3. Y${f(y)}`, 'G0 Z22.', 'G1 Z15. F400', 'G1 X-40. F900', 'G0 Z22.'); L.push('G0 Z30.'); }
  L.push('G0 A0. Y0.', 'M6 T1 (FRAISE 2 DENTS D3,175)', 'M3 S14000', '(GORGE CIRCULAIRE A X-46)', 'G0 X-46. Z22.', 'G1 Z18. F200', 'G1 A360. F1500', 'G0 Z22.', '(RAINURE HELICOIDALE : X ET A ENSEMBLE)', 'G0 X-52. A0.', 'G1 Z19. F200', 'G1 X-88. A720. F1200', 'G0 Z30.', 'M5', 'G0 A0.', 'M30');
  return L.join('\n');
}
const EXEMPLES = [['Plaque : surfaçage, poche, chanfrein, perçages (3 axes)', plaque(), 3], ['Six pans, gorge et hélice (4 axes)', hexagone(), 4]];

return { CONF, TYPES, LIMITES, OUTILS, BRUTS, outilValide, changeurValide, reel, coin, local4, reglageIdeal, course, montage, EXEMPLES };
})();
export default CARVERA;
