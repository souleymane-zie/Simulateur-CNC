// Centre d'usinage VMC — outils communs de la page
// Module tiré du script de src/vmc.html (découpage du 19/12/2026).
import VMC from '../vmc-core.js';
import { $, copy, esc, f3, nb } from '../commun/page.js';

const C = VMC.CONF, MAG = VMC.MAGASIN, CLE = 'simu-vmc-v1', AX = 'XYZ', WCS = [54, 55, 56, 57, 58, 59];
const MAG0 = copy(MAG); // magasin d'origine (le magasin affiché peut être paramétré)
const pad = (v, n = 9) => f3(v).padStart(n);

export { $, AX, C, CLE, MAG, MAG0, WCS, copy, esc, f3, nb, pad };
