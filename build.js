// Assemble src/ en pages autonomes : dist/index.html (accueil), dist/vmc.html (centre d'usinage), dist/tour.html (tour GSK), dist/carvera.html (fraiseuse de bureau 4 axes).
// Les modules de chaque page (src/entrees/ : src/vmc/, src/tour/, src/carvera/) sont regroupés par esbuild en un seul script,
// inséré à la place de /*MODULES*/ ; les icônes Carvera y entrent par la constante ICONES_CARVERA :
// chaque page reste un fichier unique, sans dépendance, publiable tel quel.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import crypto from 'node:crypto';
import { png } from './src/pwa/icone.js';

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

// Site installable et hors ligne (src/pwa/) : manifeste, icônes et service worker, déclarés dans chaque page.
// L'inscription du service worker ne se fait qu'en http(s) et échoue sans bruit ailleurs (fichier local, page publiée dans claude.ai).
const PWA = '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#1d2330">'
  + '<link rel="icon" href="icone-192.png"><link rel="apple-touch-icon" href="icone-192.png">'
  + '<script>if(\'serviceWorker\' in navigator&&/^https?:$/.test(location.protocol))addEventListener(\'load\',()=>navigator.serviceWorker.register(\'sw.js\').catch(()=>{}))</script>';
const empreinte = crypto.createHash('sha256');

const pages = { 'index.html': ['accueil.html'], 'vmc.html': ['vmc.html', 'vmc.js'], 'tour.html': ['tour.html', 'tour.js'], 'carvera.html': ['carvera.html', 'carvera.js'] };
for (const [sortie, [modele, entree]] of Object.entries(pages)) {
  let html = src(modele);
  // Fonctions de remplacement : évite l'interprétation des $ dans le code
  if (entree) html = html.replace('/*MODULES*/', () => modules(entree));
  html = html.replace('/*COMMUN*/', () => src('commun/page.css'));   // disposition commune des machines
  if (html.includes('/*MODULES*/')) throw new Error(sortie + ' : marque non remplacée');
  if (!html.includes('</head>')) throw new Error(sortie + ' : </head> absent');
  html = html.replace('</head>', () => PWA + '</head>');
  empreinte.update(html);
  fs.writeFileSync(path.join(ici, 'dist', sortie), html);
  console.log('dist/' + sortie, Math.round(html.length / 1024) + ' ko');
}
fs.copyFileSync(path.join(ici, 'src', 'pwa', 'manifest.webmanifest'), path.join(ici, 'dist', 'manifest.webmanifest'));
for (const n of [192, 512]) fs.writeFileSync(path.join(ici, 'dist', 'icone-' + n + '.png'), png(n));
fs.writeFileSync(path.join(ici, 'dist', 'sw.js'), src('pwa/sw.js').replace('simu-cnc-VERSION', 'simu-cnc-' + empreinte.digest('hex').slice(0, 12)));
console.log('dist/sw.js, manifest.webmanifest, icone-192.png, icone-512.png');
