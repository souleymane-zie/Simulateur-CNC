// VMC et tour — petits outils communs des pages (mis en commun le 19/12/2026)

const $ = i => /** @type {any} */ (document.getElementById(i)), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const copy = o => JSON.parse(JSON.stringify(o)), nb = s => parseFloat(String(s).replace(',', '.'));
const f3 = v => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);

/** Bouton à double appui : le premier demande confirmation pendant 4 s, le second renvoie vrai. */
function confirme(b, question, libelle) {
  if (b.dataset.ok) return true;
  b.dataset.ok = 1; b.textContent = question; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = libelle; } }, 4000);
  return false;
}

/** Sauvegarde dans localStorage : `maj(D)` complète les données avant l'écriture ; les erreurs (stockage plein ou interdit) sont ignorées. */
const sauvegarde = (cle, donnees, maj) => () => { try { const D = donnees(); maj(D); localStorage.setItem(cle, JSON.stringify(D)); } catch {} };

export { $, confirme, copy, esc, f3, nb, sauvegarde };
