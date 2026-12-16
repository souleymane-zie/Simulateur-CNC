# Simulateur CNC

Simulateur pédagogique en français : tour, fraiseuse 3 axes et découpe 2D (laser, plasma).
On écrit un programme G-code, on appuie sur Départ cycle et la pièce s'usine en 3D.

## Utiliser

Deux pages, à ouvrir dans un navigateur récent (WebGL 2 requis). Aucune installation, aucun serveur.

- `dist/vmc.html` : **centre d'usinage vertical (VMC-850) avec commande de type FANUC 0i-MF et pupitre inspiré du ZF2-H8**, pour apprendre à manipuler la machine.
  Mise sous tension, arrêt d'urgence, prise d'origine, JOG, INC, manivelle, MDI, édition mot à mot (INSERT, ALTER, DELETE),
  correcteurs H et D, origines G54 à G59, réglage au palpeur et à la touche (MESURE), cycle automatique, bloc à bloc,
  alarmes de course et de collision. Un guide pas à pas vérifie chaque étape.
- `dist/index.html` : tour, fraiseuse simple et découpe 2D, pour écrire et tester des programmes.
Seules les polices viennent d'internet ; sans connexion, des polices de secours les remplacent.

## Modifier

```
npm run build   # assemble src/ dans dist/index.html et dist/vmc.html
npm test        # teste le moteur et le VMC (Node 18 ou plus, aucune dépendance)
```

Ne modifiez pas les fichiers de `dist/` à la main : ils sont régénérés.

Pour reprendre le projet, lire `AGENTS.md`.

## Avertissement

Outil d'apprentissage indépendant, sans lien avec FANUC ni GSK. Cotes et alarmes simplifiées.
Avant tout usinage réel : vérifier le programme dans le manuel de la machine, puis faire un essai à vide.
