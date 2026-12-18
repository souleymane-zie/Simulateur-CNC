// Assemble src/ en pages autonomes : dist/index.html (accueil), dist/vmc.html (centre d'usinage), dist/tour.html (tour GSK), dist/carvera.html (fraiseuse de bureau 4 axes)
const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
// Icônes du logiciel CarveraController (GPL v3) : { nom: 'data:image/png;base64,…' }
const dIco = path.join(__dirname, 'src', 'carvera-icones');
const icones = () => JSON.stringify(Object.fromEntries(fs.readdirSync(dIco).filter(f => f.endsWith('.png')).sort().map(f => [f.slice(0, -4), 'data:image/png;base64,' + fs.readFileSync(path.join(dIco, f)).toString('base64')])));
// Fonctions de remplacement : évite l'interprétation des $ dans le code
const pages = { 'index.html': 'accueil.html', 'vmc.html': 'vmc.html', 'tour.html': 'tour.html', 'carvera.html': 'carvera.html' };
for (const [sortie, modele] of Object.entries(pages)) {
  const html = src(modele).replace('/*ENGINE*/', () => src('engine.js')).replace('/*DATA*/', () => src('data.js')).replace('/*VMC*/', () => src('vmc-core.js')).replace('/*TOUR*/', () => src('tour-core.js')).replace('/*CARVERA*/', () => src('carvera-core.js')).replace('/*SON*/', () => src('son.js')).replace('/*RENDU*/', () => src('rendu.js')).replace('/*ICONES*/', icones);
  fs.writeFileSync(path.join(__dirname, 'dist', sortie), html);
  console.log('dist/' + sortie, Math.round(html.length / 1024) + ' ko');
}
