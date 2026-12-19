// Tour GSK 980TDc — outils communs de la page
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import TOUR from '../tour-core.js';
import { EXEMPLES } from '../data.js';
import { $, copy, esc, f3, nb } from '../commun/page.js';

const C = TOUR.CONF, TUR = TOUR.TOURELLE, CLE = 'simu-tour-gsk-v1';
const TUR0 = copy(TUR); // tourelle d'origine (les outils peuvent être paramétrés)
const pad = (v, n = 10) => f3(v).padStart(n);
const EXT = () => EXEMPLES.tour.filter(([, t]) => !/T0?[5-9]\d\d/.test(t));

export { $, C, CLE, EXT, TUR, TUR0, copy, esc, f3, nb, pad };
