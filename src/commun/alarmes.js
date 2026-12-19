// VMC et tour — alarmes et messages communs (mis en commun le 19/12/2026)
// Les fonctions passées en paramètre viennent de modules qui peuvent être chargés après celui-ci : elles ne sont appelées qu'à l'usage.

/**
 * @param {object} o
 * @param {any} o.R état de la machine
 * @param {() => boolean} o.enMarche cycle en cours (marche ou pause)
 * @param {() => void} o.tout redessine l'écran et le pupitre
 * @param {(s: string) => void} o.affiche montre le message sous le pupitre
 * @param {string} o.urgence numéro de l'alarme d'arrêt d'urgence
 * @param {string} o.page écran des alarmes ; o.sous : son onglet
 * @param {string} o.sous
 * @param {string} o.voir nom de cet écran sur le clavier
 */
function alarmes({ R, enMarche, tout, affiche, urgence, page, sous, voir }) {
  const msg = s => { R.msg = s; affiche(s); };
  const EMG = () => ({ no: urgence, msg: 'Arrêt d’urgence enfoncé : tournez le bouton pour le déverrouiller', ligne: -1 });
  // Une alarme déjà présente n'est pas répétée ; elle arrête le cycle, les déplacements manuels et, pour une collision (SIM), la broche
  function alarme(no, texte, ligne = -1, x = {}) {
    if (R.alarmes.some(a => a.no === no && a.msg === texte)) return;
    const a = { no, msg: texte, ligne, h: new Date().toLocaleTimeString('fr-FR'), ...x }; R.alarmes.push(a); R.histo.unshift(a); R.histo.length = Math.min(R.histo.length, 30);
    if (enMarche()) R.etat = 'arret'; R.jog = 0; R.retour = -1; if (no === 'SIM') R.broche = 0; R.page = page; R.sous[page] = sous; tout();
  }
  const pret = () => { if (!R.on) return 'Machine hors tension.'; if (R.urg) return 'Arrêt d’urgence enfoncé.'; if (R.alarmes.length) return `Alarme en cours : supprimez la cause puis RESET (voir ${voir}).`; return ''; };
  return { msg, EMG, alarme, pret };
}

export default alarmes;
