// Fraiseuse de bureau type Carvera — Icônes du logiciel CarveraController (GPL v3, src/carvera-icones)
// Module tiré du script de src/carvera.html (découpage du 19/12/2026).

/* ---------- Icônes du logiciel CarveraController (GPL v3, src/carvera-icones) ----------
   Une seule couleur : dessinées en masque, teintées par la couleur du texte (actif, grisé, couleur d'état).
   « stop » est en couleurs : image telle quelle. */
const PNG = Object.assign({}, ICONES_CARVERA);  // remplacé à l’assemblage (build.js) par les icônes en base64
(() => { const st = document.createElement('style'); st.textContent = Object.entries(PNG).map(([n, u]) => `.i-${n}{--m:url(${u})}`).join(''); document.head.append(st); })();
const ico = n => n === 'stop' ? `<img class="ico" src="${PNG.stop || ''}" alt="" draggable="false">` : `<i class="ico i-${n}" aria-hidden="true"></i>`;
document.querySelectorAll('[data-i]').forEach(e => e.innerHTML = ico(e.dataset.i));

export { ico };
