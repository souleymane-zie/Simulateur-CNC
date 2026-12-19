# Simulateur CNC

Simulateur pédagogique en français pour apprendre à manipuler les machines-outils à commande numérique :
un centre d'usinage vertical, un tour et une fraiseuse de bureau 4 axes, avec leur pupitre ou logiciel de pilotage, leur écran et une vue 3D réaliste (copeaux, arrosage).

## Utiliser

Quatre pages, à ouvrir dans un navigateur récent (WebGL 2 requis). Aucune installation, aucun serveur.

- `dist/vmc.html` : **centre d'usinage vertical (VMC-850) avec commande de type FANUC 0i-MF et pupitre redessiné d'après le ZF2-H8 de la machine**, pour apprendre à manipuler la machine.
  Mise sous tension, arrêt d'urgence, prise d'origine, JOG, INC, manivelle, MDI, édition mot à mot (INSERT, ALTER, DELETE),
  correcteurs H et D, origines G54 à G59, réglage au palpeur et à la touche (MESURE), cycle automatique, bloc à bloc,
  alarmes de course et de collision. Un guide pas à pas vérifie chaque étape.
- `dist/tour.html` : **tour à banc plat avec commande de type GSK 980TDc et tourelle électrique 4 postes côté opérateur**.
  Modes EDIT, AUTO, MDI, MACHINE ZERO, MPG, MANUAL ; édition plein écran (INS/ALT) ; correcteurs X Z par passe d'essai
  (dressage puis Z0 INPUT, chariotage, mesure au pied à coulisse puis X… INPUT) ; usure ; SINGLE, SKIP, DRY RUN,
  MACHINE LOCK, M.S.T LOCK ; écrans POS, PRG, OFT, ALM, SET, PAR, DGN, GRA. Un guide pas à pas vérifie chaque étape.
- `dist/carvera.html` : **fraiseuse de bureau type Carvera avec module 4e axe**, pilotée par une reproduction du logiciel
  du constructeur (CarveraController) : origine, changeur d'outils, palpeur, Déf. Orig., fichiers, console MDI, aperçu du trajet.
- `dist/index.html` : accueil, qui mène aux trois machines.

En ligne : Vercel construit et publie `dist/` à chaque push sur `main` (réglages dans `vercel.json`) :
`/`, `/vmc`, `/tour` et `/carvera`.
Seules les polices viennent d'internet ; sans connexion, des polices de secours les remplacent.
Le site public s'installe comme une application (« Ajouter à l'écran d'accueil ») et reste utilisable sans réseau après une première visite.

## Modifier

```
npm install       # une fois : esbuild (assemblage) et TypeScript (vérification), outils de développement seulement
npm run verifie   # vérifie les types du JavaScript de src/ (rien n'est compilé)
npm test          # teste le moteur, le VMC, le tour GSK et la Carvera (node --test, Node 18 ou plus)
npm run build     # assemble src/ dans dist/ (pages, manifeste, icônes, service worker)
npm run test:navigateur   # essaie les pages assemblées dans Chromium (Playwright installé sur la machine)
```

Le code est en modules JavaScript (`import` / `export`) : le moteur dans `src/*.js`, chaque page dans son dossier (`src/vmc/`, `src/tour/`, `src/carvera/`). Les pages publiées restent des fichiers uniques, sans dépendance.

Après une réorganisation du code sans changement voulu, comparer le comportement avec l'assemblage précédent (Chromium et Playwright nécessaires) :

```
npm run compare -- <ancien dossier dist> dist
```

Ne modifiez pas les fichiers de `dist/` à la main : ils sont régénérés.

Pour reprendre le projet, lire `AGENTS.md`.

## Avertissement

Outil d'apprentissage indépendant, sans lien avec FANUC, GSK ni Makera. Cotes et alarmes simplifiées.
Avant tout usinage réel : vérifier le programme dans le manuel de la machine, puis faire un essai à vide.

## Licence

Copyright (C) 2026 souleymane-zie

Ce programme est un logiciel libre : vous pouvez le redistribuer et le modifier selon les termes de la
Licence publique générale GNU (GNU GPL), version 3 ou (à votre choix) toute version ultérieure,
publiée par la Free Software Foundation. Il est distribué SANS AUCUNE GARANTIE. Texte complet : `LICENSE`.

Les photos de `docs/photos/` sont celles des machines de l'auteur : elles ne sont pas couvertes par cette licence.
Les noms FANUC, GSK, Makera et Carvera appartiennent à leurs propriétaires ; ce projet n'a aucun lien avec eux.
