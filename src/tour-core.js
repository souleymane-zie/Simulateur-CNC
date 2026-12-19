// Tour à banc plat, commande de style GSK 980TDc, tourelle électrique 4 postes côté opérateur : modèle sans navigateur.
// Repère machine : X (en diamètre) et Z du centre de la tourelle, 0 au point de référence, courses négatives.
// Repère réel : Z depuis la face avant des mors (positif vers la contre-pointe), X en diamètre depuis l'axe de broche.
const TOUR = (() => {
const CONF = {
  // Valeurs typiques d'un tour à banc plat de Ø400 : à corriger d'après la machine
  min: [-300, 0, -600], max: [0, 0, 0],   // courses (mm, X en diamètre)
  XR: 440, ZR: 520,                       // centre de tourelle au point de référence : Ø 440 (rayon 220), Z 520 devant les mors
  rapide: 6000, ref: 3000, smax: 2000,    // rapide (mm/min), retour à l'origine (mm/min), vitesse broche maxi (tr/min)
  mandrin: 100, mors: 25,                 // rayon du mandrin (Ø200), longueur des mors
  tourelle: 65,                           // demi-côté de la tourelle carrée
  allumage: [-120, 0, -200],              // position à la mise sous tension
  postes: 4
};
// Tourelle : poste, désignation, type d'arête (moteur), position de la pointe par rapport au centre de tourelle :
// tx = 2 × distance radiale (en diamètre), tz = décalage en Z (négatif : côté mandrin ; la pointe dépasse la tourelle de 15 à 20 mm)
const TOURELLE = [
  { n: 1, nom: 'Ébauche extérieure 80° (CNMG)', type: 'ebauche', tx: 190, tz: -80, rb: 0.8 },
  { n: 2, nom: 'Finition extérieure 35° (VNMG)', type: 'finition', tx: 186.4, tz: -83.2, rb: 0.4 },
  { n: 3, nom: 'Gorge / tronçonnage 3 mm', type: 'gorge', w: 3, tx: 196.8, tz: -78.5, rb: 0.2 },
  { n: 4, nom: 'Filetage extérieur 60°', type: 'filetage', tx: 192.2, tz: -86 }
];
// Paramétrage des outils : 4 postes fixes ; type d'arête, largeur de gorge et position de la pointe modifiables.
// Limites : la plaquette doit sortir de la tourelle (tx) et rester devant sa face (tz).
const TYPES = { ebauche: 'Ébauche extérieure 80° (CNMG)', finition: 'Finition extérieure 35° (VNMG)', gorge: 'Gorge / tronçonnage', filetage: 'Filetage extérieur 60°' };
const LIMITES = { tx: [160, 220], tz: [-100, -60], w: [1, 6], rb: [0, 2.4], ux: [0, 1], uz: [0, 1] };
// Contrôle un outil saisi : renvoie l'outil nettoyé, ou une chaîne (message d'erreur)
function outilValide(o) {
  const n = +o.n, tx = +o.tx, tz = +o.tz, w = +o.w, nom = String(o.nom || '').trim().slice(0, 40);
  if (!Number.isInteger(n) || n < 1 || n > CONF.postes) return `Poste : entier de 1 à ${CONF.postes}.`;
  if (!TYPES[o.type]) return 'Type d’outil inconnu.';
  if (!(tx >= LIMITES.tx[0] && tx <= LIMITES.tx[1])) return `Position X de la pointe : de ${LIMITES.tx[0]} à ${LIMITES.tx[1]} mm (en diamètre).`;
  if (!(tz >= LIMITES.tz[0] && tz <= LIMITES.tz[1])) return `Position Z de la pointe : de ${LIMITES.tz[0]} à ${LIMITES.tz[1]} mm.`;
  const t = { n, nom: nom || TYPES[o.type], type: o.type, tx: +tx.toFixed(3), tz: +tz.toFixed(3) };
  if (o.type === 'gorge') { if (!(w >= LIMITES.w[0] && w <= LIMITES.w[1])) return `Largeur de gorge : de ${LIMITES.w[0]} à ${LIMITES.w[1]} mm.`; t.w = +w.toFixed(3); }
  // Facultatifs : rayon de bec (sans objet pour l'outil à fileter), usure en X (au rayon) et en Z
  const v = k => o[k] === undefined || o[k] === '' ? 0 : +o[k], rb = o.type === 'filetage' ? 0 : v('rb'), ux = v('ux'), uz = v('uz'), rbMax = o.type === 'gorge' ? Math.min(LIMITES.rb[1], t.w / 2) : LIMITES.rb[1];
  if (!(rb >= 0 && rb <= rbMax)) return `Rayon de bec : de 0 à ${+rbMax.toFixed(3)} mm${o.type === 'gorge' ? ' (au plus la moitié de la largeur)' : ''}.`;
  if (!(ux >= 0 && ux <= LIMITES.ux[1])) return `Usure en X : de 0 à ${LIMITES.ux[1]} mm (au rayon).`;
  if (!(uz >= 0 && uz <= LIMITES.uz[1])) return `Usure en Z : de 0 à ${LIMITES.uz[1]} mm.`;
  if (rb) t.rb = +rb.toFixed(3); if (ux) t.ux = +ux.toFixed(3); if (uz) t.uz = +uz.toFixed(3);
  return t;
}
// Contrôle la tourelle entière (sauvegarde) : un outil par poste, triés ; null si invalide
function tourelleValide(liste) {
  if (!Array.isArray(liste) || liste.length !== CONF.postes) return null;
  const ok = [];
  for (const o of liste) { const t = outilValide(o); if (typeof t === 'string') return null; ok.push(t); }
  ok.sort((a, b) => a.n - b.n);
  return ok.every((t, i) => t.n === i + 1) ? ok : null;
}
const JOG = [0, 2, 3.2, 5, 7.9, 12.6, 20, 32, 50, 79, 126, 200, 320, 500, 790, 1260];
const OVR = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150];

// Pointe réelle de l'outil dans le repère de la pièce (moteur : X diamètre, Z0 sur la face finie, mors à Z = −l).
// L'usure recule la pointe : ux l'éloigne de l'axe (au rayon), uz l'éloigne du mandrin.
const pointe = (p, t, b) => [p[0] + CONF.XR - t.tx + 2 * (t.ux || 0), 0, p[2] + CONF.ZR + t.tz - b.l + (t.uz || 0)];
// Position machine qui met la pointe au point q du repère pièce
const machine = (q, t, b) => [q[0] - CONF.XR + t.tx - 2 * (t.ux || 0), 0, q[2] - CONF.ZR - t.tz + b.l - (t.uz || 0)];
// Correcteurs exacts : X = X machine quand la pointe est sur l'axe, Z = Z machine quand la pointe est sur la face Z0
const reglageIdeal = (b, outils) => Object.fromEntries(outils.map(t => [t.n, [+(t.tx - CONF.XR).toFixed(3), +(b.l - CONF.ZR - t.tz).toFixed(3)]]));

// Hors course : renvoie { no, msg, k, s } ou null. ref : axes dont l'origine est faite (limites logicielles actives).
function course(p, ref) {
  for (const k of [0, 2]) {
    const ax = 'XYZ'[k];
    if (p[k] > CONF.max[k] + 1e-6) return ref[k] ? { no: 'SL+' + ax, msg: `Limite logicielle + ${ax} dépassée`, k, s: 1 } : { no: 'HL+' + ax, msg: `Fin de course + ${ax} (contact de sécurité)`, k, s: 1 };
    if (p[k] < CONF.min[k] - 1e-6) return ref[k] ? { no: 'SL-' + ax, msg: `Limite logicielle − ${ax} dépassée`, k, s: -1 } : { no: 'HL-' + ax, msg: `Fin de course − ${ax} (contact de sécurité)`, k, s: -1 };
  }
  return null;
}
// Collisions avec le mandrin. p : position machine ; t : outil actif ; b : brut. Renvoie un message ou null.
function montage(p, t, b) {
  const q = pointe(p, t, b), z = q[2] + b.l, r = Math.abs(q[0]) / 2;
  if (z < -1e-6 && r < CONF.mandrin) return z > -CONF.mors && r > b.d / 2 ? 'Collision de l’outil avec un mors du mandrin' : 'Collision de l’outil avec le mandrin';
  const zt = p[2] + CONF.ZR - CONF.tourelle, rt = (p[0] + CONF.XR) / 2 - CONF.tourelle;
  if (zt < 0 && rt < CONF.mandrin) return 'Collision de la tourelle avec le mandrin';
  return null;
}
// Mesure au pied à coulisse : diamètres extérieurs successifs depuis le bout de la pièce, arrondis au centième
function mesure(piece) {
  const out = []; let i = piece.n - 1; while (i >= 0 && piece.r[i] <= piece.ri[i] + 1e-3) i--;
  while (i >= 0 && out.length < 8) {
    const d = piece.r[i] * 2; let j = i; while (j > 0 && Math.abs(piece.r[j - 1] * 2 - d) < 0.006) j--;
    const z1 = piece.z0 + i * piece.res, z0 = piece.z0 + j * piece.res;
    if (z1 - z0 >= 0.5) out.push({ d: Math.round(d * 100) / 100, z0: +z0.toFixed(1), z1: +z1.toFixed(1) });
    i = j - 1;
  }
  return out;
}
// Profil de la pièce pour le rendu : [z, rayon extérieur, rayon intérieur], en ne gardant que les changements
function profil(piece) {
  const P = [], { r, ri, n, z0, res } = piece;
  for (let i = 0; i < n; i++) if (i === 0 || i === n - 1 || r[i] !== r[i - 1] || r[i] !== r[i + 1] || ri[i] !== ri[i - 1] || ri[i] !== ri[i + 1]) P.push([z0 + i * res, r[i], ri[i]]);
  return P;
}

/* ---------- Éditeur caractère par caractère (édition plein écran) ---------- */
class Texte {
  constructor(t) { this.charge(t); }
  charge(t) { this.L = String(t).replace(/\r/g, '').split('\n').map(s => s.replace(/;\s*$/, '').trimEnd()); while (this.L.length > 1 && this.L[this.L.length - 1] === '') this.L.pop(); this.l = 0; this.c = 0; }
  get texte() { return this.L.join('\n'); }
  fixe() { this.l = Math.max(0, Math.min(this.L.length - 1, this.l)); this.c = Math.max(0, Math.min(this.L[this.l].length, this.c)); }
  tape(s, ecrase) { const x = this.L[this.l]; this.L[this.l] = x.slice(0, this.c) + s + x.slice(this.c + (ecrase ? s.length : 0)); this.c += s.length; }
  eob() { const x = this.L[this.l]; this.L.splice(this.l, 1, x.slice(0, this.c), x.slice(this.c)); this.l++; this.c = 0; }
  suppr() { const x = this.L[this.l]; if (this.c < x.length) this.L[this.l] = x.slice(0, this.c) + x.slice(this.c + 1); else if (this.l < this.L.length - 1) this.L.splice(this.l, 2, x + this.L[this.l + 1]); }
  retour() { if (this.c > 0) { this.c--; this.suppr(); } else if (this.l > 0) { this.l--; this.c = this.L[this.l].length; this.suppr(); } }
  droite() { if (this.c < this.L[this.l].length) this.c++; else if (this.l < this.L.length - 1) { this.l++; this.c = 0; } }
  gauche() { if (this.c > 0) this.c--; else if (this.l > 0) { this.l--; this.c = this.L[this.l].length; } }
  bas(n = 1) { this.l += n; this.fixe(); }
  haut(n = 1) { this.l -= n; this.fixe(); }
  debut() { this.l = 0; this.c = 0; }
}

return { CONF, TOURELLE, TYPES, LIMITES, outilValide, tourelleValide, JOG, OVR, pointe, machine, reglageIdeal, course, montage, mesure, profil, Texte };
})();
export default TOUR;
