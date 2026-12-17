# Simulateur CNC

Simulateur pédagogique en français : tour, fraiseuse 3 axes et découpe 2D (laser, plasma).
On écrit un programme G-code, on appuie sur Départ cycle et la pièce s'usine en 3D.

## Utiliser

Trois pages, à ouvrir dans un navigateur récent (WebGL 2 requis). Aucune installation, aucun serveur.

- `dist/vmc.html` : **centre d'usinage vertical (VMC-850) avec commande de type FANUC 0i-MF et pupitre inspiré du ZF2-H8**, pour apprendre à manipuler la machine.
  Mise sous tension, arrêt d'urgence, prise d'origine, JOG, INC, manivelle, MDI, édition mot à mot (INSERT, ALTER, DELETE),
  correcteurs H et D, origines G54 à G59, réglage au palpeur et à la touche (MESURE), cycle automatique, bloc à bloc,
  alarmes de course et de collision. Un guide pas à pas vérifie chaque étape.
- `dist/tour.html` : **tour à banc plat avec commande de type GSK 980TDc et tourelle électrique 4 postes côté opérateur**.
  Modes EDIT, AUTO, MDI, MACHINE ZERO, MPG, MANUAL ; édition plein écran (INS/ALT) ; correcteurs X Z par passe d'essai
  (dressage puis Z0 INPUT, chariotage, mesure au pied à coulisse puis X… INPUT) ; usure ; SINGLE, SKIP, DRY RUN,
  MACHINE LOCK, M.S.T LOCK ; écrans POS, PRG, OFT, ALM, SET, PAR, DGN, GRA. Un guide pas à pas vérifie chaque étape.
- `dist/index.html` : tour, fraiseuse simple et découpe 2D, pour écrire et tester des programmes.

En ligne : le workflow `.github/workflows/pages.yml` publie `dist/` sur GitHub Pages à chaque push sur `main`
(Pages doit être activé dans les réglages du dépôt, source « GitHub Actions »).
Seules les polices viennent d'internet ; sans connexion, des polices de secours les remplacent.

## Modifier

```
npm run build   # assemble src/ dans dist/index.html, dist/vmc.html et dist/tour.html
npm test        # teste le moteur, le VMC et le tour GSK (Node 18 ou plus, aucune dépendance)
```

Ne modifiez pas les fichiers de `dist/` à la main : ils sont régénérés.

Pour reprendre le projet, lire `AGENTS.md`.

## Avertissement

Outil d'apprentissage indépendant, sans lien avec FANUC ni GSK. Cotes et alarmes simplifiées.
Avant tout usinage réel : vérifier le programme dans le manuel de la machine, puis faire un essai à vide.
