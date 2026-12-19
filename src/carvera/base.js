// Fraiseuse de bureau type Carvera — outils communs de la page
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).
import CARVERA from '../carvera-core.js';

const $ = i => /** @type {any} */ (document.getElementById(i)), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const C = CARVERA.CONF, K = CARVERA, CLE = 'simu-carvera-v1', AX = 'XYZA', RAD = Math.PI / 180;
const copy = o => JSON.parse(JSON.stringify(o)), nb = s => parseFloat(String(s).replace(',', '.')), f3 = v => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);

export { $, AX, C, CLE, K, RAD, copy, esc, f3, nb };
