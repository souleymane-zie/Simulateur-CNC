// VMC et tour — atelier : guide pas à pas, aide du pupitre, onglets et brut (mis en commun le 19/12/2026)
import { $, nb } from './page.js';

/** Liste d'aide : [titre, explication] → <dl>. */
const listeAide = L => L.map(([a, b]) => `<dt><b>${a}</b></dt><dd style="margin:0">${b}</dd>`).join('');

/** Guide pas à pas : chaque étape [titre, texte, faite()] ; l'essai bloc à bloc est vu quand le cycle tourne en bloc à bloc dans `modeAuto`. */
function creeGuide(R, GUIDE, modeAuto) {
  return function guide() {
    const el = $('guide'); if (!el) return; if (R.etat !== 'repos' && R.sbk && R.mode === modeAuto) GUIDE.vu = true;
    const h = GUIDE.map(([t, d, f]) => `<li class="${f() ? 'ok' : ''}"><b>${t}</b><p>${d}</p></li>`).join('');
    if (el.dataset.h !== h) { el.innerHTML = '<ol>' + h + '</ol>'; el.dataset.h = h; }
  };
}

/** Onglets de l'atelier (guide, brut et outils, aide) ; vrai si le bouton en est un. */
function onglet(b) {
  if (!b.dataset.o) return false;
  document.querySelectorAll('.onglets button').forEach(x => x.setAttribute('aria-selected', String(x === b))); ['guide', 'brut', 'aide'].forEach(o => $('o-' + o).hidden = o !== b.dataset.o);
  return true;
}

/** Cotes du brut (champs b-…) : refusées pendant le cycle ou hors limites, sinon `applique()` remet un brut neuf. */
function champsBrut({ D, enMarche, pageBrut, msg, garde, applique }) {
  $('o-brut').addEventListener('change', e => {
    const i = e.target, v = nb(i.value); if (!i.id || !i.id.startsWith('b-')) return;
    if (enMarche()) { pageBrut(); return; }
    if (!(v >= +i.dataset.a && v <= +i.dataset.z)) { pageBrut(); return msg(`Brut : entre ${i.dataset.a} et ${i.dataset.z} mm.`); }
    D()[i.id.slice(2)] = v; garde(); applique();
  });
}

export { champsBrut, creeGuide, listeAide, onglet };
