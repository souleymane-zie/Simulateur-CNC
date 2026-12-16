// Assemble src/ en une seule page autonome : dist/index.html
const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
// Fonctions de remplacement : évite l'interprétation des $ dans le code
const html = src('page.html').replace('/*ENGINE*/', () => src('engine.js')).replace('/*DATA*/', () => src('data.js'));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
console.log('dist/index.html', Math.round(html.length / 1024) + ' ko');
