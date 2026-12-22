# Dossier de passation

Pour l'agent ou le développeur qui reprend le projet.

## Demande de l'utilisateur

- Un simulateur CNC proche des commandes réelles : FANUC, GSK (écrit « GSKD ») et « CMS ».
- Tous les types d'usinage : fraisage, tournage et autres.
- Il écrit en français et utilise surtout un téléphone.

Précision ultérieure : il veut d'abord **un VMC avec commande FANUC « 0i TD »**, en s'inspirant du logiciel SSCNC (Swansoft).
0i-TD est une commande de tour. Ses photos ont tranché :

- **Fraiseuse** : VMC-850 (Shandong The Dongs CNC), **FANUC Series 0i-MF**, pupitre opérateur ZF2-H8
  (sélecteur rotatif DNC/MDI/MEM/EDIT/MPG/JOG/RAPID/ZRN, potentiomètres avance 0–150 %, rapide F0/25/50/100, broche 50–120 %,
  touches d'axes en 3×3 avec OT REL au centre, SBK OPT DRN BDT MLK ZLK MST LK AUTO P.OFF AIR BLOW, groupe broche/magasin/arrosage,
  afficheurs MAG.TOOL SPD.TOOL MESSAGE, clé PROGRAM PROTECT, manivelle séparée OFF/X/Y/Z/4 et X1/X10/X100).
- **Tour** : commande **GSK 980TDc**, banc plat, tourelle électrique 4 postes **côté opérateur (avant)**.

Les pupitres sont redessinés d'après `docs/photos/` (disposition, inscriptions, couleurs), sans logo :

- `vmc.html` : pupitre ZF2-H8 en dessin de 900 × 540 (coordonnées relevées sur la photo), manivelle séparée, bloc 0i-MF (bandeau, 8 touches verticales décoratives, 12 touches logicielles, clavier MDI).
- `tour.html` : bloc 980TDc (écran, voyants, clavier 9 colonnes à lettres doubles) et pupitre en dessin de 1200 × 455, découpé en trois bandes empilées sur téléphone.

Sur téléphone, le pupitre VMC défile en largeur (« Voir tout le pupitre » le réduit) ; les bandes du pupitre du tour s'empilent (`GR`, champ `n`), et les touches de page de son clavier passent sur deux rangées pour rester lisibles. Les courses (800 × 500 × 550) sont des valeurs typiques d'un VMC-850 : à confirmer.

Points restés sans réponse :

1. « CMS » : Siemens SINUMERIK, ou les machines de la marque italienne CMS ?
2. Modèle exact de sa commande (0i-TF, 980TD…), avec photos du pupitre et manuel.
3. Licence : **GPL v3 ou ultérieure**, choisie par l'utilisateur le 18/12/2026 (`LICENSE`, `package.json`, `README.md`). Les photos de `docs/photos/` restent hors licence.

## État

Version 0.1, fonctionnelle. `npm test` passe. Pages publiées (privées, compte de l'utilisateur) :
https://claude.ai/artifact/TqULpJoRke7TVmtJj6NNn3 (accueil), https://claude.ai/artifact/PauYZeXkHR8MGc1qQbpFpg (VMC), https://claude.ai/artifact/GCsfYfpn6cj3ZwdgCj2usA (tour). https://claude.ai/artifact/79pyP4Se4nojsp98T7Pi1Z (fraiseuse de bureau Carvera).
Mises à jour le 22/12/2026 (même contenu que `main` au commit `4aeac1e`). Pour les refaire : partir de `dist/` après `npm run build`, retirer ce que `build.js` ajoute avant `</head>` (manifeste, icônes, service worker : claude.ai les refuse), remplacer les liens `index.html`, `vmc.html`, `tour.html`, `carvera.html` par les adresses ci-dessus avec `target="_top"`, puis republier chaque page à la même adresse.
Avant de remplacer une page, vérifier qu'elle n'a pas été modifiée à part : son empreinte SHA-256 (liste des fichiers de l'artifact) doit être celle d'une ancienne version de `dist/` transformée de la même façon. Ces pages ne suivent pas `main` toutes seules, contrairement à Vercel.
L'ancien simulateur général (tour, fraiseuse et découpe, `page.html`) a été retiré le 18/12/2026 à la demande de l'utilisateur ; le moteur garde ses fonctions de découpe, sans page.
Site public : Vercel, relié au dépôt, déploie `main` (branche par défaut du dépôt depuis le 17/12/2026) (`vercel.json` : tests, build, dossier `dist/`, adresses sans `.html`).

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/engine.js` | Moteur sans DOM : interprétation, cycles, G41/G42, matière, collisions |
| `src/data.js` | Outils, bruts, 8 programmes d'exemple, aide sur les codes |
| `src/accueil.html` | Page d'accueil (`/`) : choix entre le VMC et le tour |
| `src/vmc-core.js` | VMC sans DOM : courses, montage, contacts, éditeur mot à mot, programmes |
| `src/vmc.html` | VMC : page (disposition et styles) ; le script est dans `src/vmc/` |
| `src/vmc/` | VMC, un module par partie : `base` (outils communs), `donnees` (sauvegarde), `etat`, `vue3d` (la table bouge en X Y), `alarmes`, `manuel`, `cycle`, `boucle`, `ecran`, `touches-ecran`, `clavier` (MDI), `pupitre`, `vue`, `atelier`, `atelier-outils`, `demarrage` |
| `src/tour-core.js` | Tour GSK sans DOM : repère machine, tourelle, courses, mandrin, pied à coulisse, éditeur plein écran |
| `src/carvera-core.js` | Fraiseuse de bureau type Carvera sans DOM : courses, montage 3 et 4 axes, changeur, outils, exemples |
| `src/carvera.html` | Fraiseuse de bureau 4 axes : page ; le script est dans `src/carvera/` |
| `src/carvera/` | Carvera : `base`, `icones`, `donnees`, `vue3d`, `messages`, `deplacement`, `programmes`, `commandes`, puis le logiciel reproduit (`bandeau`, `menus`, `fenetres`, `fichier`, `pages`), `boucle`, `machine`, `atelier`, `guide`, `demarrage` |
| `tests/carvera.test.js` | Axe A, matière `Rotatif`, M6/M491, plaque 3 axes et six pans 4 axes complets |
| `src/tour.html` | Tour GSK 980TDc : page ; le script est dans `src/tour/` |
| `src/tour/` | Tour : mêmes parties que le VMC (`clavier` = clavier du 980TDc, `vue3d` = tourelle avant) |
| `src/son.js` | Effets sonores synthétisés (Web Audio) : broche, axes, coupe, arrosage, touches, alarmes, outils |
| `src/rendu.js` | Rendu 3D commun VMC et tour (WebGL 2) : matières, éclairage, reflets, ombres, construction des maillages |
| `build.js` | Regroupe avec esbuild les modules de chaque page (`src/entrees/`) en un script inséré à la place de `/*MODULES*/` ; les icônes Carvera entrent par la constante `ICONES_CARVERA` (option `define`) |
| `src/entrees/` | Un fichier par page : importe ses modules dans l'ordre d'origine du script |
| `src/types.d.ts` | Déclarations pour la vérification : `ICONES_CARVERA`, sélections du DOM typées en boutons et champs, `window.__vmc`… |
| `tsconfig.json` | Vérification des types du JavaScript de `src/` (`npm run verifie`, TypeScript, sans compilation) |
| `src/commun/` | Code commun au VMC et au tour (19/12/2026) : `page` ($, copy, nb, f3, esc, bouton à confirmer, sauvegarde), `alarmes` (alarme, msg, pret), `vue3d` (contexte WebGL, taille, gestes, surveillance de la toile), `boucle` (boucle d'animation), `vues` (boutons sous la vue, portes), `atelier` (guide, aide, onglets, cotes du brut) |
| `src/commun/page.css` | Disposition commune des trois machines, insérée par `build.js` à la place de `/*COMMUN*/` |
| `src/commun/zones.js` | Onglets sous la vue 3D (Écran, Pupitre, Manivelle, Guide) et bandeau d'état |
| `src/commun/relief.js` | Pupitres VMC et tour : dégradés et filtres SVG communs (boutons bombés, plaques, vis, grain, reflets) |
| `src/pwa/` | Site installable et hors ligne : `sw.js` (service worker), `manifest.webmanifest`, `icone.js` (icône dessinée sous Node par `build.js`, sans logo) |
| `tests/navigateur/fumee.cjs` | `npm run test:navigateur` : chaque page à 390 et 1280 px sans erreur, vues 3D, voyants pendant le cycle (VMC et tour), onglets, usinage complet jusqu'à la fin ; pages en parallèle, environ une minute |
| `tests/navigateur/compare.cjs` | Compare le comportement de deux assemblages dans Chromium : actions aléatoires sur tous les boutons, puis usinage complet |
| `src/carvera-icones/` | Icônes PNG du logiciel CarveraController (GPL v3), sans les logos |
| `tests/moteur.test.js` | Exemples, cotes, alarmes, cycles |
| `tests/vmc.test.js` | Éditeur, contacts, courses, montage, repère machine, O0101 complet |
| `tests/tour.test.js` | Tour GSK : repère, correcteurs, mandrin, éditeur, O0001 complet (aussi par pas de 0,3 mm) |
| `docs/photos/` | Photos des machines de l'utilisateur et relevé des touches (`README.md`) |

## Méthode (depuis le 19/12/2026)

- JavaScript sans bibliothèque à l'exécution, dans le navigateur. Choix confirmé à l'analyse : utilisable sur téléphone sans installation.
- `src/*.js` sont des **modules ES** (`export default CNC`, `export { OUTILS, … }`), `package.json` est en `"type": "module"` ; les tests les importent directement.
- Outils de développement seulement (`devDependencies`) : esbuild (assemblage) et TypeScript (vérification). `npm install` avant le premier `npm test`.
- `npm run verifie` : `tsc` en `checkJs` sur tout `src/`, pages comprises, avec les types du navigateur (`strict` désactivé, `noUnusedLocals` activé). Les tests ne sont pas vérifiés. Ajouter des annotations JSDoc plutôt que du TypeScript, pour que le code reste exécutable tel quel.
- Vercel lance `verifie`, `test` puis `build`.
- Pages découpées le 19/12/2026 : les fichiers HTML ne gardent que la disposition et les styles ; chaque partie du script (repérée par ses titres `/* ---------- … */`) est devenue un module de `src/vmc/`, `src/tour/` ou `src/carvera/`. Découpage fait par programme, d'après l'arbre syntaxique : le code de chaque partie est inchangé, sauf les imports et exports.
  - Un import ne peut pas être réaffecté : une variable modifiée depuis un autre module (`D`, `piece`, `G`, `sale`, `traj`…) l'est par sa fonction `fixeNom(valeur)`, déclarée dans le module d'origine (`fixeSale(true)` pour `sale = true`).
  - Ordre de chargement : esbuild suit l'ordre des modules ES, qui n'est pas celui de l'entrée quand un module en importe un plus loin. Vérifié au découpage : aucun module n'utilise au chargement un module chargé après lui. Garder cette règle (code exécuté au chargement : seulement ce qui vient des modules précédents).
  - Contrôle : `node tests/navigateur/compare.cjs <ancien dist> dist` a donné un comportement identique (375 états relevés au fil de 9 000 actions aléatoires, usinage complet des trois machines) et des captures identiques au pixel. À relancer après toute réorganisation sans changement voulu.
- Tests : `node --test` (chaque fichier de `tests/*.test.js` est un essai ; `process.exitCode = 1` le fait échouer). Les essais dans Chromium (`test:navigateur`, `compare`) ne tournent pas sur Vercel (pas de navigateur).
- Hors ligne (19/12/2026) : `build.js` ajoute dans chaque `<head>` le manifeste, les icônes et l'inscription du service worker (seulement en http(s), échec silencieux dans claude.ai ou en fichier local), et écrit `dist/sw.js` avec une version de cache tirée de l'empreinte des pages. Pages : réseau d'abord, cache sinon ; polices : cache d'abord. Vérifié dans Chromium hors ligne sur `/`, `/vmc`, `/tour`, `/carvera`.
- Mise en commun VMC / tour (19/12/2026) : `src/commun/` reçoit des **fabriques** (`alarmes({...})`, `creeBoucle({...})`, `boutonsVue({...})`, `creePorte`, `creeGuide`, `champsBrut`) auxquelles chaque machine passe son état et ses fonctions. Ces fonctions sont toujours enveloppées (`tout: () => tout()`) : elles viennent souvent d'un module chargé plus tard. Ce qui reste propre à chaque machine : écran, clavier, pupitre, cycle (`avance`), réglage des outils, effets (copeaux), scène 3D. Contrôle : `compare.cjs` identique (375 états, usinages complets), captures identiques au pixel, gestes identiques.
- Suites possibles : calcul du cycle dans un Web Worker (pas fait : tout le cycle est synchrone avec l'affichage) ; mettre en commun davantage (`etat`, `cycle.avance`, `ecran` : différences nombreuses entre FANUC et GSK, à séparer par configuration) ; durcir la vérification (`strictNullChecks`, environ 100 erreurs le 19/12/2026).

## Fonctionnement

1. `CNC.interpret(texte, options)` lit tout le programme et renvoie `{ ev, alarm, warn, etat }`.
2. `ev` est une liste d'événements : `mv` (mouvement), `dw` (temporisation), `tool`, `stop`, `end`.
   Un mouvement a `k` = `G0`, `G1` ou `TH` (filetage), ses points `a` et `b`, sa ligne source et un instantané `st` des modaux. Les arcs sont découpés en segments.
3. Une erreur de programme arrête la liste ; `alarm` se déclenche quand le cycle atteint ce point.
4. `avance(dt)` dans `src/vmc/cycle.js` et `src/tour/cycle.js` parcourt les événements et appelle `CNC.usiner()`, qui enlève la matière et renvoie un message en cas de choc.

Matière :

- `Barre` (tour) : rayon extérieur et intérieur tous les 0,1 mm en Z. La pièce est toujours de révolution.
- `Bloc` (fraiseuse, découpe) : une hauteur par case de 0,4 mm ou plus. Pas de contre-dépouille possible.

Conventions :

- Positions `[X, Y, Z]` en mm. Au tour, **X est un diamètre** partout dans les événements.
- Tour : Z0 sur la face finie, le brut dépasse de `sur`. Tourelle arrière, donc G02 horaire avec X vers le haut et Z vers la droite.
- Fraiseuse : zéro au coin avant gauche, dessus du brut.
- Les événements sont en coordonnées réelles ; `st.off` contient le décalage entre programme et réel.
- Sauvegarde : `localStorage`, clé `simu-cnc-v1`. Conserver le format ou le convertir.

## Centre d'usinage (vmc.html)

- Repère machine : X Y Z de la **ligne de jauge** de la broche, 0 au point de référence, courses négatives (`VMC.CONF`).
- Pointe d'outil = position machine − L (longueur de jauge de l'outil, `VMC.MAGASIN`). Dessus de table à Z −480 (pointe).
- Le moteur reçoit `home: [0,0,0]`, `hofs`, `dofs` (registres H et D) et `offInit` : ses événements sont alors en coordonnées machine.
  Pour enlever la matière, `loc()` les ramène dans le repère du brut (coin avant gauche du dessus, `VMC.coin`).
- Méthode de réglage enseignée : G54 X Y au palpeur, G54 Z = 0, H = Z machine quand la pointe touche le dessus.
- Avant la prise d'origine, la position machine affichée part de 0 à la mise sous tension et les limites logicielles sont inactives.
- Sauvegarde : `localStorage`, clé `simu-vmc-v1` (programmes, correcteurs, origines, brut, position, outil en broche, magasin `outils`).
- Paramétrage des outils (atelier, onglet « Brut et outils ») : ajouter, modifier (type, Ø, L, désignation), retirer, remettre les outils d’origine.
  Contrôle dans `VMC.outilValide` / `magasinValide` (`VMC.TYPES`, `VMC.LIMITES`) ; la page remplace le contenu de `VMC.MAGASIN` (même tableau, `MAG`). Refusé pendant le cycle ; l’outil en broche ne peut pas être retiré. Les correcteurs H et D ne sont pas recalculés : l’élève refait la mesure.
- Rayon de coin `rc` (fraise à bout plat torique, dans `Bloc.coupe`) ; usure `ur` (au rayon) et `ul` (longueur) : `VMC.reel(t)` donne l’outil réel qui coupe et touche (`reel()` dans la page). Réglages automatiques sur l’outil neuf.
- Non vérifié dans le manuel FANUC : sens exact de [MESURE] dans l'écran des correcteurs (ici H = Z machine − G54 Z − valeur tapée),
  numéros d'alarme, comportement de RESET (ici : arrêt broche et retour en début de programme), effacement du MDI après exécution.
- Présents depuis les photos : DRN (essai à vide, avance JOG), MLK (axes fixes, positions ABS/REL qui avancent), ZLK, MST LK, AUTO P.OFF, OT REL (fin de course matérielle OT0506/0507 à dégager), clé PROGRAM PROTECT, SHIFT du clavier 0i-F.
- Absents : DNC (message seulement), 4e axe (message), cycles de palpage, collision du porte-outil, écran SETTING complet, AIR BLOW/FLUSH/convoyeur sans effet visible.

## Tour GSK (tour.html)

- Repère machine : X (diamètre) et Z du **centre de la tourelle**, 0 au point de référence, courses négatives (`TOUR.CONF`).
  Repère réel : Z depuis la face avant des mors, X en diamètre depuis l'axe.
- Pointe = centre de tourelle − `tx` en X (diamètre) et + `tz` en Z (`TOUR.TOURELLE`) ; `TOUR.pointe()` ramène dans le repère du brut (moteur : Z0 face finie, mors à −l).
- Le moteur reçoit `home: [0,0,0]`, `tofs(n)` (correcteur n = géométrie + usure) et `offInit` : événements en coordonnées machine.
  `e.ph` (phase de filetage G76) doit être décalé comme Z.
- Correcteur par passe d'essai : X = X machine − Ø mesuré ; Z = Z machine − valeur tapée (Z0 sur la face).
- `CNC.usiner` au tour échantillonne chaque case de 0,1 mm traversée : la cote ne dépend pas du découpage du mouvement.
- Touches doubles du clavier (P/Q, H/Y…, − + espace, . < >, / * #) : un second appui dans la seconde remplace le caractère par le suivant.
- Bas du pupitre : boutons rouge et vert sans inscription, supposés arrêt et marche de la commande, puis du groupe hydraulique (`R.hyd`, sans effet sur l'usinage).
- Éditeur caractère par caractère (`TOUR.Texte`), INSERT/ALTER, EOB = nouvelle ligne. Sauvegarde : `localStorage`, clé `simu-tour-gsk-v1` (dont la tourelle `outils`).
- Paramétrage des outils (atelier) : pour chacun des 4 postes, type d’arête, désignation, largeur de gorge et position de la pointe (`tx`, `tz`).
  Contrôle dans `TOUR.outilValide` / `tourelleValide` (`TOUR.TYPES`, `TOUR.LIMITES`) ; la page remplace le contenu de `TOUR.TOURELLE` (`TUR`) et reconstruit la tourelle 3D. Correcteurs à refaire par l’élève.
- Non vérifié dans le manuel GSK : numéros d'alarme (ici ESP, ZRN, SL±, HL±, PS… du moteur, SIM), disposition exacte des touches,
  obligation du retour machine zéro (paramètre), effet de TOOL CHANGE sur le correcteur, contenu des écrans SET, PAR et DGN.
- Rayon de bec : `rb` de l'outil (forme réelle du bec dans `Barre.forme`, pointe fictive = coin des tangentes parallèles aux axes). G41/G42 au tour (`compTour` dans le moteur) : trajet du centre du bec calculé comme en fraisage dans le plan (Z, X/2), puis pointe fictive = centre + `POINTE[T]` × R, avec R et T du correcteur (option `tnr`). Pas de correction dans les cycles G71 à G76, G90, G92, G94 ; G70 est corrigé (retour au point de départ hors correction). Table des codes T 1 à 8 non vérifiée dans le manuel GSK (T3 extérieur, T2 intérieur).
- Usure physique de l'outil (`ux` au rayon, `uz`) : `TOUR.pointe` recule la pointe. Les réglages automatiques restent sur l'outil neuf : l'élève compense avec WEAR.
- Absents : PROGRAM ZERO (G50), MPG TRIAL CUT, PLC, DATA OUTPUT, CHANGE, ORIENTATION, avance pas à pas, contre-pointe et lunette, collision des outils non actifs, correction de bec dans G71/G72/G73.

## Fraiseuse de bureau type Carvera (carvera.html)

Demande : « Ajoute la machine Makera CNC de bureau Carvera avec l'option 4 axes » (18/12/2026). Aucun logo, avertissement « sans lien avec Makera ».

- Vérifié sur la fiche du constructeur et des revendeurs : zone 360 × 240 × 140 mm, broche 200 W de 1 000 à 15 000 tr/min, changeur 6 outils, palpeur sans fil T0, T-1 = broche vide, `M6 T1`, mesure de longueur M491, module 4e axe Ø92 × 240 mm, micrologiciel dérivé de Smoothieware.
- Logiciel de pilotage reproduit (18/12/2026, demande « fait des recherches pour avoir l'interface de contrôle ») d'après le code source du logiciel du constructeur, **CarveraController** (dépôt GitHub officiel `MakeraInc/CarveraController`, licence GPL v3, compatible avec celle du projet ; la version communautaire `Carvera-Community/Carvera_Controller`, en GPL-2.0, a seulement été consultée, rien n'en est repris) : `makera.kv` (disposition, tailles, couleurs), `makera.py` et `Controller.py` (commandes envoyées), `CNC.py` (ancres, dégagement, module 4 axes), `locales/fr/LC_MESSAGES/fr.po` (libellés français exacts ; ceux que le logiciel laisse en anglais restent en anglais : Probe..., Clearance, Value:…).
  Bandeau de tuiles (état, X Y Z A avec coordonnées de travail et machine, avance, broche, outil, laser, menu), page Fichier (lignes G-code, MDI, aperçu : rouge = rapide, vert = coupe, filtre T1–T8, lecture), page Commande (cercle XY, 3 × 3 du milieu, cercle Z/A, pas), barre du bas (fichier, Configurer et Exécuter, pause, arrêt, progression, stop rouge), fenêtres Déf. Orig. (Ancre1, Ancre2, Origine 4 Axes, Position Actuelle) et Distant/Local.
  Commandes interprétées : `$H`, `$X`, `reset`, `M6T#`, `M6T-1`, `M491`, `M493.2T#`, `G10L20P0`, `G10L2P0`, `M496.1` à `.5`, `M220 S`, `M223 S`, avance manuelle `G91G0`. États en anglais comme dans le logiciel (Idle, Run, Tool, Alarm, Home, Hold, Wait, Pause, N/A) avec les couleurs `STATECOLOR`.
  Icônes : **celles du logiciel**, copiées de `src/data/` du dépôt officiel dans `src/carvera-icones/` (provenance dans son `README.md`), intégrées en base64 par `build.js` (constante `ICONES_CARVERA` → `PNG`, dans `src/carvera/icones.js`). Affichées en masque CSS teinté par `currentColor`, sauf `stop` (image en couleurs). Logos exclus. Comme dans `makera.kv`, `zoom_out.png` (dessin « + ») agrandit. Le logiciel n'a pas pu être lancé (exécution refusée dans la session) : rien n'a été comparé à une capture d'écran réelle. Ancienne page imaginée gardée dans l'historique git.
- Valeurs de `CNC.py` reprises dans `CARVERA.CONF` : ancre 1 (−360,158 ; −234,568), ancre 2 à (+90 ; +45), dégagement (−75 ; −3 ; −3), origine 4 axes = ancre 1 + (−8 ; +37,5), mandrin à 11 mm et face à 51 mm de l'origine 4 axes, contre-pointe. Le brut 3 axes est posé à 10 × 10 mm de l'ancre 1 (décalages par défaut du logiciel).
- Supposé (sites makera.com et gitbook bloqués par le réseau de la session) : sens des axes (zéro en haut à l'arrière droit, courses négatives), A autour d'un axe parallèle à X, positions du changeur et du capteur, mesure automatique de la longueur à chaque M6, avance des degrés comptés comme des mm, capot obligatoire pour lancer, liaison USB/WiFi simulée.
- Repère machine : nez de broche ; pointe = nez − L. Le moteur reçoit `tlo(n, frais)` (longueur mesurée, appliquée sans G43) et `axeA` ; ses événements portent `aa`/`ab` (A de travail, la page ajoute `wcs[3]`).
- Matière 4 axes : `CNC.Rotatif`, rayon par case de 0,5 mm en X et 288 angles. Repère : x depuis la face du mandrin, A en degrés. Les flancs d'une rainure sont rayonnants (limite du modèle). `coupe` renvoie 99 pour un choc avec le mandrin.
- Le changement d'outil remonte Z à 0 ; le mouvement suivant part de la position réelle (`R.depuis`).
- Sauvegarde : `localStorage`, clé `simu-carvera-v1`.
- Absents : laser, aspiration, cycles de palpage automatique (le palpeur T0 s'utilise à la main), usinage avec contre-pointe (seule sa collision est contrôlée), Niv. Auto. et sondes 3D (messages), collision du porte-outil hors pince, autres codes M propres à la machine.

## Effets sonores (son.js, VMC et tour)

- Tout est synthétisé, sans fichier : `SON.maj()` à chaque image reçoit vitesse de broche, vitesse des axes (mesurée sur `R.pos`), coupe (`piece.v` a changé), arrosage, nombre d'alarmes, outil et rotation de tourelle.
- Sons courts : clic des touches, déclic de manivelle, bip d'alarme, arrêt d'urgence, changement d'outil (souffle + verrouillage), verrouillage de tourelle.
- Le contexte audio naît au premier toucher (règle des navigateurs). Bouton « Son » sous la vue ; choix gardé dans `localStorage`, clé `simu-son`.
- Sons imaginés, pas enregistrés sur les machines de l'utilisateur.

## Rendu 3D (rendu.js, VMC et tour)

- `RENDU.Maille` construit les triangles : position, normale (nulle = facette calculée dans le shader), couleur sRGB, numéro de matière (`RENDU.M`).
  Aides : `boite` (arêtes chanfreinées), `tourne` (révolution autour de Z ou de X, normales lisses), `prisme`, `ligne` ; `tf` = déplacement rigide (`rotZ`, `rotX`).
- Matières : peinture, fonte brunie, acier rectifié, chrome, carbure revêtu (goujures sur l'outil VMC), brut (calamine), usiné (stries de tournage selon X au tour, arcs de fraisage sur les faces planes du VMC), caoutchouc, sol (s'efface en bord).
- Éclairage : GGX + Fresnel, lumière principale avec carte d'ombre 2048 (cadrée sur la zone regardée), lumière d'appoint, reflets d'un atelier imaginaire (bandeaux au plafond, fenêtre), ACES et gamma.
- `RENDU.image(ctx, scène)` : objets `{ o, m, T, rx, rz, Sc, P }`. `m` : 0 solide, 2 matière en hauteurs (VMC), 4 lignes. `rx` fait tourner mors et pièce avec la broche (`R.bAng`), `rz` la tourelle (`R.tAng`) et l'outil du VMC (`rotB`), sans reconstruire les maillages. `Sc` étire les capots télescopiques du VMC.
- Géométrie imaginée d'après des machines courantes (VMC : socle, selle, capots, colonne, tête, porte-outil BT40, flexibles d'arrosage ; tour : socle, banc, poupée, mandrin et mors durs, contre-pointe, chariot, tourelle 4 postes avec plaquettes CNMG, VNMG, gorge, filetage), pas relevée sur les machines de l'utilisateur.
- Copeaux (`RENDU.Copeaux`) : émis à la pointe quand la matière change (`piece.v`) et que la broche tourne, environ 150 par seconde ; ils tombent, rebondissent et restent posés (1000 au plus, effacés avec un nouveau brut). Au VMC, ils vivent dans le repère de la table (`solTable` suit le dessus de la pièce) ; au tour, ils tombent sur le banc ou le bac.
- Jet d'arrosage (`RENDU.Jet`, quand `R.arros`) : gouttes translucides (matière 10, dessinées après les opaques) des deux flexibles de la tête (VMC) ou du flexible du chariot (tour) vers la pointe, éclaboussures au contact.
- Carénage (`RENDU.carter`, `carterObjs`) : tôles en vue en coupe (une paroi vue de l'extérieur est masquée), façade avec deux portes coulissantes vitrées (matière 11, verre). Les tôles ne portent pas d'ombre. Boutons « Porte » (`R.porte`, animation `porteA`) et « Carter » (`voirCarter`) sous la vue ; la vue Machine recule quand le carénage est affiché.
- Sécurité de porte (supposée, comme sur la plupart des machines récentes) : CYCLE START refusé porte ouverte ; ouvrir pendant le cycle fait un arrêt d'avance. Non vérifié dans les manuels ni sur les machines de l'utilisateur.
- `__vmc.cam` / `__tour.cam` et `vue()` servent aux captures d'essai.
- Retouche réaliste (19/12/2026, demande « le plus réaliste possible ») d'après `docs/photos/` :
  - Couleurs : VMC gris clair et crème, vitres ambrées, poignée longue ; tour carénage blanc, porte bleu nuit à grille, poupée orange, coffret de commande blanc.
  - `carter()` : options `cote`, `toit`, `vitre`, `poignee`, `poigneeC`, `grille: [nx, ny]` et `facade(maille)` (pupitre suspendu du VMC, `pupitreBras` ; façade du tour, `facadeTour`). `carterObjs(c, œil, ouv, proche)` masque la façade dans les vues rapprochées quand elle cacherait la pièce.
  - `tourne(..., { axe: 'y' })` ; verre teinté (matière 11 : la couleur donne la teinte, plus opaque si sombre).
  - Pupitres SVG : dégradés, ombres, grain et reflets de `src/commun/relief.js` ; touches CSS bombées, écran vitré, voyants en relief. Disposition inchangée.
  - La géométrie 3D reste approximative (machines courantes, pas relevées).

- Audit et corrections du 22/12/2026 (demande « Corrige tout, optimise tout ») :
  - Voyants : la boucle commune rappelle `tout()` dès que l'outil, la broche ou l'arrosage changent pendant le cycle (SPD.TOOL et S. STOP restaient figés). Contrôlé par `fumee.cjs`.
  - Arrosage (`RENDU.Jet`) : un filet continu par buse (tube), gouttes et éclaboussures fines ; `flexible()` pour les rotules, `tuyau()` et `bezier()` pour câbles et tuyaux, `dans()` et `oriente()` pour orienter une pièce.
  - Atelier (`RENDU.atelier`) d'après les photos : sol gris, allée jaune, caniveau, panneaux, pilier orange ; murs masqués vus de l'extérieur. VMC et tour seulement.
  - `carter()` : options `fen`, `unique`, `saillie`, `biseau`. VMC : petites vitres sombres, flancs gris, inscription du modèle (`modele()`, sans marque). Tour : une seule porte bleu nuit qui coulisse à gauche, grille d'aération, groupe hydraulique et pédale. En vue Machine toutes les tôles sont visibles ; en vue rapprochée la façade et les portes sont masquées dès que l'œil est devant.
  - Magasin du VMC (`meshMagasin`, 24 poches, `R.mag`) : type à disque et position supposés, la photo ne montre que son capot. Pas d'animation du bras de changement.
  - Carvera : poutre et platine reculées derrière la broche (elle était dessinée dans la poutre).
  - Finesse du dessin réduite toute seule sur un appareil lent (`mesure()` dans `src/commun/vue3d.js`), carte d'ombre de 1536 sur écran tactile.

## Disposition des pages (22/12/2026)

- Moins de 1000 px : vue 3D fixe en haut, boutons de vue sur une rangée qui défile, onglets, une zone à la fois (`data-zone` de `<body>`). Téléphone couché : vue à gauche, zone à droite.
- 1000 px et plus : vue 3D fixe à gauche, commande, pupitre et atelier défilent à droite ; les onglets y mènent.
- Bandeau sous les onglets : mode, bloc en cours, message de la commande ou prochaine étape du guide.
- Un pupitre masqué a une largeur nulle : `echelle()` ne fait rien et le `ResizeObserver` la rappelle à l'affichage.

## Ajouter un code G

1. L'ajouter à la liste `known` dans `block()`, sinon alarme PS0010.
2. Le traiter avec les modaux, ou dans `latheCycle()` / `drill()` pour un cycle.
3. Ajouter un test de cote, puis une ligne dans `CODES` (`data.js`).

## Limites connues

- Numéros d'alarme, messages et comportement par défaut du style GSK (G98 à la mise sous tension) écrits de mémoire, **non vérifiés dans les manuels**.
- Le style GSK ne change que l'écran et l'avance par défaut au tour.
- G71/G72 : profils monotones seulement (type I).
- Absents : `,C` `,R`, G10, G52, G68, axes 4 et 5, outils tournants, axe C, électroérosion, rectification, syntaxe Siemens.
- Pas de collision du porte-outil ni de la longueur de coupe ; seul l'outil est contrôlé. Les brides ne sont que décoratives.
- Les variables de macro vides valent 0 (pas de distinction `#0`).
- « Vérifier » contrôle la syntaxe, pas les collisions.
- Essayé sous Chromium seulement : reste à tester sur Safari, Firefox et de vrais téléphones.

## Suites proposées

0. VMC : vérifier écrans et procédures sur un manuel 0i-MF ; confirmer les courses réelles et le magasin (24 postes supposés).
0 bis. Tour GSK 980TDc (`tour.html`, faite) : vérifier sur un manuel 980TDc et des photos de près du pupitre (touches, écrans, alarmes) ; relever courses et cotes de tourelle.

1. Obtenir le modèle et le manuel, puis corriger alarmes, écrans et valeurs par défaut.
2. Usure progressive des outils avec la longueur coupée ; correction de bec dans les cycles G71/G72/G73.
3. Séparer les dialectes (FANUC, GSK, Siemens) en modules de configuration.
4. Ajouter outils tournants et axe C, puis 4e et 5e axes. Ces derniers exigent un autre modèle de matière.
5. Mettre en commun le reste du code en double du VMC et du tour (fait en partie le 19/12/2026 : `src/commun/`).

## Règles à garder

- Interface en français, utilisable à 360 px de large.
- Pupitres et claviers identiques aux photos de `docs/photos/` (disposition, inscriptions, couleurs), mais sans aucun logo de marque.
- Garder l'avertissement de sécurité visible.
- Toute cote ou tout cycle modifié doit avoir un test.
