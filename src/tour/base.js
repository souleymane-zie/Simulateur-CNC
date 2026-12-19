// Tour GSK 980TDc — outils communs de la page
// Module tiré du script de src/tour.html (découpage du 19/12/2026).
import TOUR from '../tour-core.js';
import { EXEMPLES } from '../data.js';

const $ = i => /** @type {any} */ (document.getElementById(i)), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const C = TOUR.CONF, TUR = TOUR.TOURELLE, CLE = 'simu-tour-gsk-v1';
const copy = o => JSON.parse(JSON.stringify(o)), TUR0 = copy(TUR); // tourelle d'origine (les outils peuvent être paramétrés)
const nb = s => parseFloat(String(s).replace(',', '.')), f3 = v => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3), pad = (v, n = 10) => f3(v).padStart(n);
const EXT = () => EXEMPLES.tour.filter(([, t]) => !/T0?[5-9]\d\d/.test(t));

export { $, C, CLE, EXT, TUR, TUR0, copy, esc, f3, nb, pad };
