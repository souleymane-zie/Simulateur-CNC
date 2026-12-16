# Simulateur CNC

Simulateur pédagogique en français : tour, fraiseuse 3 axes et découpe 2D (laser, plasma).
On écrit un programme G-code, on appuie sur Départ cycle et la pièce s'usine en 3D.

## Utiliser

Ouvrir `dist/index.html` dans un navigateur récent (WebGL 2 requis). Aucune installation, aucun serveur.
Seules les polices viennent d'internet ; sans connexion, des polices de secours les remplacent.

## Modifier

```
npm run build   # assemble src/ dans dist/index.html
npm test        # teste le moteur (Node 18 ou plus, aucune dépendance)
```

Ne modifiez pas `dist/index.html` à la main : il est régénéré.

Pour reprendre le projet, lire `AGENTS.md`.

## Avertissement

Outil d'apprentissage indépendant, sans lien avec FANUC ni GSK. Cotes et alarmes simplifiées.
Avant tout usinage réel : vérifier le programme dans le manuel de la machine, puis faire un essai à vide.
