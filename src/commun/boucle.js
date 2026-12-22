// VMC et tour — boucle d'animation commune (mise en commun le 19/12/2026)
// Chaque image : cycle automatique, déplacement manuel continu, retour à l'origine, animations propres à la machine,
// son, copeaux et arrosage, ouverture des portes, puis dessin si quelque chose a changé.
import SON from '../son.js';
import { mesure } from './vue3d.js';

/**
 * Toutes les fonctions sont appelées à chaque image (jamais à la création) : elles peuvent venir de modules chargés plus tard.
 * @param {any} o réglages et fonctions de la machine :
 *   o.R état de la machine
 *   o.C configuration (`ref` : vitesse de retour à l'origine)
 *   o.RAP rapides réglés par le bouton RAPID (fractions)
 *   o.facteur multiplicateur de vitesse de l'axe k (2 pour X au tour : diamètre)
 *   o.ecart distance parcourue entre deux positions, pour le son des axes
 *   o.son réglages du son en plus de la vitesse des axes et de la coupe
 *   o.piece matière usinée (`v` change à chaque enlèvement)
 *   o.anime animations propres (broche, tourelle…)
 *   o.effets copeaux et jet d'arrosage
 */
function creeBoucle(o) {
  const { R, C, RAP } = o;
  let av = performance.now(), tui = 0, sonP = null, sonV = -1, vus = '';
  const majEcran = t => { if (t - tui > 90) { tui = t; o.affiche(); } };
  function sonImage(dt) { // vitesse des axes mesurée sur la position, coupe = la matière a changé
    const p = R.pos, v = sonP && dt > 0 ? o.ecart(p, sonP) / dt * 60 : 0; sonP = p.slice();
    const piece = o.piece(), pv = piece ? piece.v : 0, coupe = pv !== sonV && sonV !== -1; sonV = pv;
    SON.maj({ v, coupe, ...o.son() });
  }
  return function boucle(t) {
    const dt = Math.min(.1, (t - av) / 1000); av = t;
    if (R.etat === 'marche') { o.avance(R.vit ? dt * R.vit : 1e6); majEcran(t); o.salir(); }
    // Voyants et afficheurs du pupitre : redessinés dès que le programme change l'outil, la broche ou l'arrosage
    { const v = [R.tool && R.tool.n, R.mag, R.broche, R.arros].join(); if (v !== vus) { vus = v; o.tout(); } }
    if (R.jog && !o.refus(R.axe, R.jog)) { const b = R.pos.slice(); b[R.axe] += R.jog * o.vJog() / 60 * dt * Math.max(1, R.vit) * o.facteur(R.axe); if (!o.va(b, R.rapide)) R.jog = 0; majEcran(t); }
    if (R.retour >= 0) {
      const k = R.retour, b = R.pos.slice(), v = C.ref * RAP[R.rov] / 60 * dt * Math.max(1, R.vit) * o.facteur(k); b[k] = Math.min(0, b[k] + v);
      if (!o.va(b, true)) R.retour = -1; else if (b[k] >= 0) { R.ref[k] = true; R.retour = -1; o.msg(`Origine ${'XYZ'[k]} faite.`); o.garde(); o.tout(); }
      majEcran(t);
    }
    o.anime(dt, t); sonImage(dt); o.effets(dt);
    { const c = R.porte ? 1 : 0, a = o.porteA(); if (a !== c) { o.fixePorteA(c > a ? Math.min(1, a + dt * 1.6) : Math.max(0, a - dt * 1.6)); o.salir(); } }
    if (o.sale()) { o.fixeSale(false); o.dessine(); mesure(t); } requestAnimationFrame(boucle);
  };
}

export default creeBoucle;
