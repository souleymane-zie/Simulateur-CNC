// Assemble src/ en pages autonomes : dist/index.html (tour, fraiseuse, découpe), dist/vmc.html (centre d'usinage), dist/tour.html (tour GSK)
const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
// Fonctions de remplacement : évite l'interprétation des $ dans le code
const pages = { 'index.html': 'page.html', 'vmc.html': 'vmc.html', 'tour.html': 'tour.html' };
for (const [sortie, modele] of Object.entries(pages)) {
  const html = src(modele).replace('/*ENGINE*/', () => src('engine.js')).replace('/*DATA*/', () => src('data.js')).replace('/*VMC*/', () => src('vmc-core.js')).replace('/*TOUR*/', () => src('tour-core.js')).replace('/*SON*/', () => src('son.js')).replace('/*RENDU*/', () => src('rendu.js'));
  fs.writeFileSync(path.join(__dirname, 'dist', sortie), html);
  console.log('dist/' + sortie, Math.round(html.length / 1024) + ' ko');
}
