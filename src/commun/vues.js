// VMC et tour — boutons sous la vue 3D et portes du carénage (mis en commun le 19/12/2026)
import SON from '../son.js';
import { $ } from './page.js';

/**
 * Boutons de la barre `vues` : son, porte, carénage, caméras (data-c), trajet, vitesse de simulation.
 * @param {any} o réglages et fonctions de la machine :
 *   o.clic branche un gestionnaire de clic sur un conteneur
 *   o.angle inclinaison et rotation de la caméra choisie [p, y]
 *   o.autre boutons propres à la machine, avant celui de la vitesse
 */
function boutonsVue(o) {
  const { R, cam } = o;
  $('vSon').setAttribute('aria-pressed', String(SON.actif)); $('vSon').onclick = () => $('vSon').setAttribute('aria-pressed', String(SON.bascule()));
  o.clic('vues', b => {
    if (b.id === 'vPorte') return o.porte(!R.porte);
    if (b.id === 'vCarter') { o.fixeVoirCarter(!o.voirCarter()); b.setAttribute('aria-pressed', o.voirCarter()); o.salir(); return; }
    if (b.dataset.c) { cam.m = b.dataset.c; cam.d = 1; if (b.dataset.c === 'dessus') { cam.p = 1.57; cam.y = 0; cam.m = 'piece'; } else [cam.p, cam.y] = o.angle(b.dataset.c); o.salir(); return o.tout(); }
    if (b.id === 'vTraj') { o.fixeVoirTraj(!o.voirTraj()); o.salir(); o.tout(); }
    if (o.autre) o.autre(b);
    if (b.id === 'vVit') { const v = [1, 5, 20, 0]; R.vit = v[(v.indexOf(R.vit) + 1) % 4]; o.tout(); }
  });
  document.querySelectorAll('#vues button').forEach(b => /** @type {HTMLElement} */ (b).dataset.keep = '1');
}

/** Portes du carénage : les ouvrir pendant le cycle fait un arrêt d'avance (CYCLE START est refusé porte ouverte). */
const creePorte = ({ R, salir, msg, tout }) => function porte(ouvre) {
  R.porte = ouvre; $('vPorte').setAttribute('aria-pressed', ouvre); salir();
  if (ouvre && R.etat === 'marche') { R.etat = 'pause'; msg('Porte ouverte : arrêt d’avance de sécurité. Fermez la porte puis CYCLE START pour reprendre.'); }
  else msg(ouvre ? 'Porte ouverte.' : 'Porte fermée.');
  tout();
};

export { boutonsVue, creePorte };
