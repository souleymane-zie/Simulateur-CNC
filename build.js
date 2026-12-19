// Assemble src/ en pages autonomes : dist/index.html (accueil), dist/vmc.html (centre d'usinage), dist/tour.html (tour GSK), dist/carvera.html (fraiseuse de bureau 4 axes).
// Les modules de chaque page (src/entrees/ : src/vmc/, src/tour/, src/carvera/) sont regroupés par esbuild en un seul script,
// inséré à la place de /*MODULES*/ ; les icônes Carvera y entrent par la constante ICONES_CARVERA :
// chaque page reste un fichier unique, sans dépendance, publiable tel quel.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const ici = path.dirname(fileURLToPath(import.meta.url));
const src = f => fs.readFileSync(path.join(ici, 'src', f), 'utf8');
fs.mkdirSync(path.join(ici, 'dist'), { recursive: true });

// Icônes du logiciel CarveraController (GPL v3) : { nom: 'data:image/png;base64,…' }
const dIco = path.join(ici, 'src', 'carvera-icones');
const icones = () => JSON.stringify(Object.fromEntries(fs.readdirSync(dIco).filter(f => f.endsWith('.png')).sort()
  .map(f => [f.slice(0, -4), 'data:image/png;base64,' + fs.readFileSync(path.join(dIco, f)).toString('base64')])));

// Regroupe les modules d'une page en un script classique (IIFE), lisible : ni minification, ni renommage
function modules(entree) {
  const r = buildSync({
    entryPoints: [path.join(ici, 'src', 'entrees', entree)], bundle: true, write: false,
    format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'inline', logLevel: 'warning',
    define: { ICONES_CARVERA: icones() },
  });
  return r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
}

const pages = { 'index.html': ['accueil.html'], 'vmc.html': ['vmc.html', 'vmc.js'], 'tour.html': ['tour.html', 'tour.js'], 'carvera.html': ['carvera.html', 'carvera.js'] };
for (const [sortie, [modele, entree]] of Object.entries(pages)) {
  let html = src(modele);
  // Fonctions de remplacement : évite l'interprétation des $ dans le code
  if (entree) html = html.replace('/*MODULES*/', () => modules(entree));
  if (html.includes('/*MODULES*/')) throw new Error(sortie + ' : marque non remplacée');
  fs.writeFileSync(path.join(ici, 'dist', sortie), html);
  console.log('dist/' + sortie, Math.round(html.length / 1024) + ' ko');
}
