// Centre d'usinage vertical (VMC), commande de style FANUC 0i-MD : modèle de la machine, sans navigateur.
// Repère machine : X Y Z de la ligne de jauge de la broche, 0 au point de référence, courses négatives.
const VMC = (() => {
const CONF = {
  // Valeurs typiques d'un VMC-850 (courses 800 × 500 × 550, table 1000 × 500) : à corriger d'après la plaque de la machine
  min: [-800, -500, -550], max: [0, 0, 0],      // courses (mm)
  rapide: 24000,                                // avance rapide (mm/min)
  table: { z: -655, x: [-900, 100], y: [-500, 0] }, // dessus de table et étendue, repère machine
  cales: 10,                                    // hauteur des cales sous le brut
  centre: [-400, -250],                         // centre du brut sur la table
  nez: 50,                                      // rayon du nez de broche
  allumage: [-400, -250, -200],                 // position des axes à la mise sous tension
  ref: 6000,                                    // vitesse de retour à l'origine (mm/min)
  poches: 24                                    // magasin d'outils
};
// Magasin : n° d'outil, désignation, type d'arête, Ø, longueur de jauge L (du nez de broche à la pointe)
const MAGASIN = [
  { n: 1, nom: 'Fraise 2 tailles Ø10', type: 'plate', d: 10, L: 100 },
  { n: 2, nom: 'Fraise 2 tailles Ø6', type: 'plate', d: 6, L: 85 },
  { n: 3, nom: 'Fraise boule Ø6', type: 'boule', d: 6, L: 92 },
  { n: 4, nom: 'Foret Ø8', type: 'foret', d: 8, L: 135 },
  { n: 5, nom: 'Foret à pointer 90° Ø10', type: 'pointe', d: 10, L: 105 },
  { n: 6, nom: 'Fraise à surfacer Ø50', type: 'plate', d: 50, L: 95 },
  { n: 8, nom: 'Fraise 2 tailles Ø16', type: 'plate', d: 16, L: 112 },
  { n: 10, nom: 'Palpeur d’arête électronique Ø10', type: 'palpeur', d: 10, L: 120 }
];
// Paramétrage des outils par l'utilisateur : types reconnus par le moteur et limites de saisie
const TYPES = { plate: 'Fraise à bout plat', boule: 'Fraise boule', foret: 'Foret', pointe: 'Foret à pointer 90°', palpeur: 'Palpeur d’arête' };
const LIMITES = { d: [0.5, 80], L: [60, 250], rc: [0, 10], ur: [0, 1], ul: [0, 2] };
// Contrôle un outil saisi : renvoie l'outil nettoyé, ou une chaîne (message d'erreur). autres : outils déjà au magasin.
function outilValide(o, autres = []) {
  const n = +o.n, d = +o.d, L = +o.L, nom = String(o.nom || '').trim().slice(0, 40);
  if (!Number.isInteger(n) || n < 1 || n > CONF.poches) return `Numéro d’outil : entier de 1 à ${CONF.poches}.`;
  if (autres.some(t => t.n === n)) return `La poche T${n} est déjà occupée.`;
  if (!TYPES[o.type]) return 'Type d’outil inconnu.';
  if (!(d >= LIMITES.d[0] && d <= LIMITES.d[1])) return `Diamètre : de ${LIMITES.d[0]} à ${LIMITES.d[1]} mm.`;
  if (!(L >= LIMITES.L[0] && L <= LIMITES.L[1])) return `Longueur L : de ${LIMITES.L[0]} à ${LIMITES.L[1]} mm.`;
  // Facultatifs : rayon de coin (fraise à bout plat), usure au rayon et en longueur (l'outil réel est plus petit et plus court)
  const v = k => o[k] === undefined || o[k] === '' ? 0 : +o[k], rc = o.type === 'plate' ? v('rc') : 0, ur = v('ur'), ul = v('ul');
  if (!(rc >= 0 && rc <= Math.min(LIMITES.rc[1], d / 2))) return `Rayon de coin : de 0 à ${+Math.min(LIMITES.rc[1], d / 2).toFixed(3)} mm (au plus la moitié du diamètre).`;
  if (!(ur >= 0 && ur <= Math.min(LIMITES.ur[1], d / 4))) return `Usure au rayon : de 0 à ${+Math.min(LIMITES.ur[1], d / 4).toFixed(3)} mm.`;
  if (!(ul >= 0 && ul <= LIMITES.ul[1])) return `Usure en longueur : de 0 à ${LIMITES.ul[1]} mm.`;
  const t = { n, nom: nom || `${TYPES[o.type]} Ø${+d.toFixed(3)}`, type: o.type, d: +d.toFixed(3), L: +L.toFixed(3) };
  if (rc) t.rc = +rc.toFixed(3); if (ur) t.ur = +ur.toFixed(3); if (ul) t.ul = +ul.toFixed(3);
  return t;
}
// Outil réel, usure comprise : c'est lui qui coupe et qui touche (le magasin garde les cotes neuves)
const reel = t => t && (t.ur || t.ul) ? { ...t, d: t.d - 2 * (t.ur || 0), L: t.L - (t.ul || 0), rc: t.rc ? Math.min(t.rc, t.d / 2 - (t.ur || 0)) : t.rc } : t;
// Contrôle une liste entière (sauvegarde) : renvoie la liste triée par numéro, ou null si un outil est invalide
function magasinValide(liste) {
  if (!Array.isArray(liste) || !liste.length || liste.length > CONF.poches) return null;
  const ok = [];
  for (const o of liste) { const t = outilValide(o, ok); if (typeof t === 'string') return null; ok.push(t); }
  return ok.sort((a, b) => a.n - b.n);
}
// Vitesses de JOG selon la position du commutateur d'avance (mm/min) : échelle habituelle des pupitres
const JOG = [0, 2, 3.2, 5, 7.9, 12.6, 20, 32, 50, 79, 126, 200, 320, 500, 790, 1260];
const OVR = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150];

/* ---------- Brut et montage ---------- */
// Coin avant gauche du dessus du brut, en coordonnées machine de la pointe d'outil
const coin = b => [CONF.centre[0] - b.x / 2, CONF.centre[1] - b.y / 2, CONF.table.z + CONF.cales + b.z];
const brides = b => { const h = Math.min(8, b.z * 0.4); return [[-14, b.y * 0.25, -b.z, 0, b.y * 0.75, -b.z + h], [b.x, b.y * 0.25, -b.z, b.x + 14, b.y * 0.75, -b.z + h]]; };
// Réglages exacts : origine G54 au coin avant gauche du dessus du brut ; H = Z machine quand la pointe touche ce dessus
const reglageIdeal = (b, outils) => { const c = coin(b); return { g54: [c[0], c[1], 0], h: Object.fromEntries(outils.map(t => [t.n, +(c[2] + t.L).toFixed(3)])) }; };

// Distance d'un point à un rectangle (0 si dedans)
const distRect = (x, y, x0, y0, x1, y1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
// Plus haute matière sous un disque (repère du brut) ; null si aucune case
function hautSous(piece, x, y, r) {
  const i0 = Math.max(0, Math.ceil((x - r) / piece.rx)), i1 = Math.min(piece.nx - 1, Math.floor((x + r) / piece.rx)), j0 = Math.max(0, Math.ceil((y - r) / piece.ry)), j1 = Math.min(piece.ny - 1, Math.floor((y + r) / piece.ry));
  let m = null;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i * piece.rx - x, dy = j * piece.ry - y; if (dx * dx + dy * dy > r * r + 1e-6) continue; const h = piece.h[j * piece.nx + i]; if (h > -piece.z + 1e-6 && (m === null || h > m)) m = h; }
  return m;
}
// Jeu entre l'outil et la pièce (mm). Positif : écart ; proche de 0 : contact ; négatif : pénétration.
// p : pointe d'outil dans le repère du brut. L'outil est vu comme un cylindre ; chaque case de matière comme une colonne.
// Les cases du bord sont exactement sur les faces du brut : le contact latéral est précis à quelques microns.
function jeu(piece, outil, p) {
  const r = outil.d / 2, m = r + 0.6, x = p[0], y = p[1];
  const i0 = Math.max(0, Math.ceil((x - m) / piece.rx)), i1 = Math.min(piece.nx - 1, Math.floor((x + m) / piece.rx)), j0 = Math.max(0, Math.ceil((y - m) / piece.ry)), j1 = Math.min(piece.ny - 1, Math.floor((y + m) / piece.ry));
  let g = Infinity;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const h = piece.h[j * piece.nx + i]; if (h <= -piece.z + 1e-6) continue;
    const lg = Math.hypot(i * piece.rx - x, j * piece.ry - y) - r, vg = p[2] - h, s = lg > 0 && vg > 0 ? Math.hypot(lg, vg) : Math.max(lg, vg);
    if (s < g) g = s;
  }
  return g;
}
// Collisions avec le montage. p : pointe dans le repère du brut ; L : longueur d'outil. Renvoie un message ou null.
function montage(b, outil, p, L) {
  const r = outil ? outil.d / 2 : 0, nez = p[2] + (outil ? L : 0), c = coin(b);
  const sous = (x, y, rr) => distRect(x, y, CONF.table.x[0] - c[0], CONF.table.y[0] - c[1], CONF.table.x[1] - c[0], CONF.table.y[1] - c[1]) < rr;
  const zTable = CONF.table.z - c[2];
  if (outil && p[2] < zTable - 1e-6 && sous(p[0], p[1], r)) return 'Collision de l’outil avec la table';
  if (nez < zTable + 1e-6 && sous(p[0], p[1], CONF.nez)) return 'Collision du nez de broche avec la table';
  for (const q of brides(b)) {
    if (outil && p[2] < q[5] - 1e-6 && distRect(p[0], p[1], q[0], q[1], q[3], q[4]) < r) return 'Collision de l’outil avec une bride';
    if (nez < q[5] && distRect(p[0], p[1], q[0], q[1], q[3], q[4]) < CONF.nez) return 'Collision du nez de broche avec une bride';
  }
  if (nez < -1e-6 && nez > -b.z && distRect(p[0], p[1], 0, 0, b.x, b.y) < CONF.nez) return 'Collision du nez de broche avec la pièce : outil trop court ou Z trop bas';
  return null;
}
// Hors course : renvoie { no, msg } ou null. ref : axes dont l'origine est faite (limites logicielles actives).
function course(p, ref) {
  for (let k = 0; k < 3; k++) {
    const ax = 'XYZ'[k];
    if (p[k] > CONF.max[k] + 1e-6) return ref[k] ? { no: 'OT0500', msg: `Dépassement de course + ${ax} (limite logicielle)`, k, s: 1 } : { no: 'OT0506', msg: `Fin de course + ${ax} (contact de sécurité)`, k, s: 1 };
    if (p[k] < CONF.min[k] - 1e-6) return ref[k] ? { no: 'OT0501', msg: `Dépassement de course − ${ax} (limite logicielle)`, k, s: -1 } : { no: 'OT0507', msg: `Fin de course − ${ax} (contact de sécurité)`, k, s: -1 };
  }
  return null;
}

/* ---------- Éditeur mot à mot ---------- */
// Le curseur est sur un mot (l, w) ; w = nombre de mots de la ligne : curseur sur la fin de bloc « ; »
function mots(ligne) {
  const s = ligne.trim(); if (!s) return [];
  if (/[\[=#]/.test(s.replace(/\([^)]*\)?/g, '')) || /^(IF|WHILE|END|GOTO)/i.test(s)) return [s];
  return s.match(/\([^)]*\)?|[A-Za-z][-+.\d]*|[^\s(A-Za-z]+/g) || [];
}
const joint = w => w.join(' ');
class Editeur {
  constructor(texte) { this.charge(texte); }
  charge(texte) { this.L = String(texte).replace(/\r/g, '').split('\n').map(l => joint(mots(l))); while (this.L.length > 1 && this.L[this.L.length - 1] === '') this.L.pop(); this.l = 0; this.w = 0; }
  get texte() { return this.L.join('\n'); }
  W(l = this.l) { return mots(this.L[l] || ''); }
  mot() { const W = this.W(); return this.w < W.length ? W[this.w] : ';'; }
  fixe() { this.l = Math.max(0, Math.min(this.L.length - 1, this.l)); this.w = Math.max(0, Math.min(this.W().length, this.w)); }
  droite() { if (this.w < this.W().length) this.w++; else if (this.l < this.L.length - 1) { this.l++; this.w = 0; } }
  gauche() { if (this.w > 0) this.w--; else if (this.l > 0) { this.l--; this.w = this.W().length; } }
  bas(n = 1) { this.l = Math.min(this.L.length - 1, this.l + n); this.w = 0; }
  haut(n = 1) { this.l = Math.max(0, this.l - n); this.w = 0; }
  debut() { this.l = 0; this.w = 0; }
  // Cherche un mot vers le bas (ou vers le haut) ; renvoie vrai si trouvé
  cherche(m, sens = 1) {
    m = m.toUpperCase(); const n = this.L.length, num = /^[A-Z]-?[\d.]+$/.test(m);
    const ok = x => { x = x.toUpperCase(); if (x === m) return true; if (/^[A-Z]$/.test(m)) return x[0] === m; return num && x[0] === m[0] && /^[A-Z]-?[\d.]+$/.test(x) && +x.slice(1) === +m.slice(1); };
    for (let k = 1; k <= n; k++) { const l = (this.l + sens * k + n * 2) % n, i = this.W(l).findIndex(ok); if (i >= 0) { this.l = l; this.w = i; return true; } }
    return false;
  }
  insere(buf) {
    const seg = buf.split(';');
    seg.forEach((s, i) => {
      const ws = mots(s), fin = i < seg.length - 1; let W = this.W();
      if (ws.length) {
        let at;
        if (W.length && this.w >= W.length) { if (this.l === this.L.length - 1) this.L.push(''); this.l++; W = this.W(); at = 0; }
        else at = W.length ? this.w + 1 : 0;
        W.splice(at, 0, ...ws); this.L[this.l] = joint(W); this.w = at + ws.length - 1;
        if (fin) { const A = W.slice(0, this.w + 1), B = W.slice(this.w + 1); this.L[this.l] = joint(A); if (B.length) this.L.splice(this.l + 1, 0, joint(B)); this.w = A.length; }
      } else if (fin) {
        if (this.w >= W.length) { this.L.splice(this.l + 1, 0, ''); this.l++; this.w = 0; }
        else { const A = W.slice(0, this.w + 1), B = W.slice(this.w + 1); this.L[this.l] = joint(A); this.L.splice(this.l + 1, 0, joint(B)); this.w = A.length; }
      }
    });
    this.fixe();
  }
  remplace(buf) { const ws = mots(buf.replace(/;/g, '')); const W = this.W(); if (!ws.length) return false; if (this.w >= W.length) { this.insere(buf); return true; } W.splice(this.w, 1, ...ws); this.L[this.l] = joint(W); this.w += ws.length - 1; return true; }
  efface() {
    const W = this.W();
    if (this.w < W.length) { W.splice(this.w, 1); this.L[this.l] = joint(W); if (!W.length && this.L.length > 1) { this.L.splice(this.l, 1); this.w = 0; } }
    else if (this.l < this.L.length - 1) { const n = this.W(this.l + 1); this.L.splice(this.l, 2, joint(W.concat(n))); }
    this.fixe();
  }
}

/* ---------- Programmes ---------- */
const numero = t => { const m = /^\s*[O:](\d+)/i.exec(t); return m ? String(+m[1]).padStart(4, '0') : null; };
const nomProg = t => { const m = /^\s*[O:]\d+\s*\(([^)]*)\)/i.exec(t); return m ? m[1].trim() : ''; };
// Texte à lancer : le programme courant d'abord (à partir de la ligne du curseur), puis les autres pour les sous-programmes
function aLancer(progs, cur, ligne = 0) {
  const L = progs[cur].split('\n'); const debut = L.map((s, i) => i === 0 && /^\s*[O:]\d+/i.test(s) ? s.replace(/\(.*$/, '') : i < ligne ? '' : s);
  return [debut.join('\n'), ...Object.keys(progs).filter(k => k !== cur).map(k => progs[k])].join('\n');
}

return { CONF, MAGASIN, TYPES, LIMITES, outilValide, magasinValide, reel, JOG, OVR, coin, brides, reglageIdeal, hautSous, jeu, montage, course, mots, Editeur, numero, nomProg, aLancer, distRect };
})();
if (typeof module !== 'undefined') module.exports = VMC;
