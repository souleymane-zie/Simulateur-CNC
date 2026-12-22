// Trois machines — onglets sous la vue 3D et bandeau d'état (22/12/2026)
// Téléphone : un onglet affiche une zone à la fois (attribut data-zone de <body>, voir page.css).
// Ordinateur : toutes les zones sont affichées, l'onglet y fait défiler la page.
import { $, esc } from './page.js';

const large = matchMedia('(min-width:1000px)');

/** @param {[string, string][]} L zones : [id de l'élément, libellé] */
function creeZones(L) {
  const z = $('zones');
  z.innerHTML = `<div class="rz">${L.map(([id, t]) => `<button data-z="${id}" data-keep="1">${t}</button>`).join('')}</div><div id="bande"></div>`;
  const marque = id => z.querySelectorAll('[data-z]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.z === id)));
  const choisit = id => {
    const avant = document.body.dataset.zone; document.body.dataset.zone = id; marque(id);
    if (large.matches) return $(id).scrollIntoView({ block: 'start' });
    // La nouvelle zone commence juste sous les onglets
    if (avant !== id) { const haut = $('vue').parentElement.offsetTop; if (scrollY > haut) scrollTo(0, haut); }
  };
  z.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) choisit(b.dataset.z); });
  // Ordinateur : l'onglet suit la zone lue
  addEventListener('scroll', () => { if (!large.matches) return; let id = '', haut = -1e9; for (const [k] of L) { const y = $(k).getBoundingClientRect().top; if (!id || y < innerHeight * .45 && y > haut + 60) id = k; haut = y; } marque(id); }, { passive: true });
  marque(large.matches ? L[0][0] : document.body.dataset.zone);

  // Bandeau : état, bloc en cours et message de la commande, sinon l'étape suivante du guide
  let prevu = false;
  const txt = s => { const e = document.querySelector(s); return e ? e.textContent.trim() : ''; };
  const maj = () => {
    prevu = false; const etat = [txt('#bMode'), txt('#page .exe')].filter(Boolean).join(' · '), m = txt('#msgBox'), pas = document.querySelector('#page .exe') ? '' : txt('#guide li:not(.ok) b');
    const h = (etat ? `<b>${esc(etat)}</b> ` : '') + esc(m || (pas ? 'À faire : ' + pas : '')); if ($('bande').innerHTML !== h) $('bande').innerHTML = h;
  };
  const plus = () => { if (!prevu) { prevu = true; requestAnimationFrame(maj); } }, obs = new MutationObserver(plus);
  for (const id of ['ecran', 'msgBox', 'guide']) if ($(id)) obs.observe($(id), { childList: true, subtree: true, characterData: true });
  maj();
}

export { creeZones };
