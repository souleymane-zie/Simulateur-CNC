// Matières des pupitres dessinés en SVG (VMC et tour) : dégradés, grain de la tôle peinte, ombres portées, vis.
// Les dégradés sont déclarés une fois dans la page ; les dessins et les styles s'y réfèrent par url(#…).
const DEFS = `<svg id="reliefDefs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<radialGradient id="rBouton" cx="36%" cy="28%" r="78%"><stop offset="0" stop-color="#6a6d72"/><stop offset=".3" stop-color="#2a2c2f"/><stop offset=".85" stop-color="#0b0b0c"/><stop offset="1" stop-color="#000"/></radialGradient>
<radialGradient id="rBoutonClair" cx="36%" cy="28%" r="78%"><stop offset="0" stop-color="#5a5d61"/><stop offset=".35" stop-color="#1d1e20"/><stop offset="1" stop-color="#000"/></radialGradient>
<linearGradient id="lPoignee" x1="0" x2="1"><stop offset="0" stop-color="#121314"/><stop offset=".42" stop-color="#46494e"/><stop offset=".58" stop-color="#2b2d30"/><stop offset="1" stop-color="#040405"/></linearGradient>
<linearGradient id="lPlaque" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#45484c"/><stop offset=".5" stop-color="#3a3c3f"/><stop offset="1" stop-color="#2f3134"/></linearGradient>
<linearGradient id="lPlaqueGsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5154"/><stop offset="1" stop-color="#363b3e"/></linearGradient>
<linearGradient id="lCadre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2b2d"/><stop offset="1" stop-color="#0c0c0d"/></linearGradient>
<linearGradient id="lJaune" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd83a"/><stop offset="1" stop-color="#d9a80f"/></linearGradient>
<radialGradient id="rVis" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#e4e6e9"/><stop offset=".55" stop-color="#8f9297"/><stop offset="1" stop-color="#45484d"/></radialGradient>
<radialGradient id="rRoue" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#3a3c40"/><stop offset=".6" stop-color="#151617"/><stop offset="1" stop-color="#050505"/></radialGradient>
<filter id="fGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .9 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="fOmbre" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="3.5" stdDeviation="2.4" flood-color="#000" flood-opacity=".7"/></filter>
</defs></svg>`;
document.body.insertAdjacentHTML('afterbegin', DEFS);

// Vis à tête fendue (coins des plaques)
const vis = (x, y, r = 4.5, a = 30) => `<g class="vis" aria-hidden="true"><circle cx="${x}" cy="${y}" r="${r + 1}" fill="#00000066"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#rVis)"/><path d="M${x - r * .7} ${y}h${r * 1.4}" stroke="#34363a" stroke-width="1.3" transform="rotate(${a} ${x} ${y})"/></g>`;
// Grain de peinture poudre, superposé à une surface
const grain = (x, y, w, h, rx = 0, op = .16) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="#808080" filter="url(#fGrain)" opacity="${op}" style="mix-blend-mode:overlay" pointer-events="none"/>`;
// Reflet doux en haut d'une plaque (éclairage de l'atelier)
const reflet = (x, y, w, h, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#lReflet)" pointer-events="none"/>`;
document.getElementById('reliefDefs').querySelector('defs').insertAdjacentHTML('beforeend', '<linearGradient id="lReflet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".09"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>');

export { vis, grain, reflet };
