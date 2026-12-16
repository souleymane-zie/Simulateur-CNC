# Dossier de passation

Pour l'agent ou le développeur qui reprend le projet.

## Demande de l'utilisateur

- Un simulateur CNC proche des commandes réelles : FANUC, GSK (écrit « GSKD ») et « CMS ».
- Tous les types d'usinage : fraisage, tournage et autres.
- Il écrit en français et utilise surtout un téléphone.

Points restés sans réponse :

1. « CMS » : Siemens SINUMERIK, ou les machines de la marque italienne CMS ?
2. Modèle exact de sa commande (0i-TF, 980TD…), avec photos du pupitre et manuel.
3. Licence : aucune n'est choisie. À décider avec lui avant toute publication en open source.

## État

Version 0.1, fonctionnelle. `npm test` passe. Page publiée (privée, compte de l'utilisateur) :
https://claude.ai/artifact/TqULpJoRke7TVmtJj6NNn3

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/engine.js` | Moteur sans DOM : interprétation, cycles, G41/G42, matière, collisions |
| `src/data.js` | Outils, bruts, 8 programmes d'exemple, aide sur les codes |
| `src/page.html` | Interface, styles, rendu WebGL 2, marche du cycle |
| `build.js` | Insère moteur et données dans la page |
| `tests/moteur.test.js` | Exemples, cotes, alarmes, cycles |
| `tests/interface.py` | Essais et captures avec Playwright |

## Fonctionnement

1. `CNC.interpret(texte, options)` lit tout le programme et renvoie `{ ev, alarm, warn, etat }`.
2. `ev` est une liste d'événements : `mv` (mouvement), `dw` (temporisation), `tool`, `stop`, `end`.
   Un mouvement a `k` = `G0`, `G1` ou `TH` (filetage), ses points `a` et `b`, sa ligne source et un instantané `st` des modaux. Les arcs sont découpés en segments.
3. Une erreur de programme arrête la liste ; `alarm` se déclenche quand le cycle atteint ce point.
4. `avance(dt)` dans `page.html` parcourt les événements et appelle `CNC.usiner()`, qui enlève la matière et renvoie un message en cas de choc.

Matière :

- `Barre` (tour) : rayon extérieur et intérieur tous les 0,1 mm en Z. La pièce est toujours de révolution.
- `Bloc` (fraiseuse, découpe) : une hauteur par case de 0,4 mm ou plus. Pas de contre-dépouille possible.

Conventions :

- Positions `[X, Y, Z]` en mm. Au tour, **X est un diamètre** partout dans les événements.
- Tour : Z0 sur la face finie, le brut dépasse de `sur`. Tourelle arrière, donc G02 horaire avec X vers le haut et Z vers la droite.
- Fraiseuse : zéro au coin avant gauche, dessus du brut.
- Les événements sont en coordonnées réelles ; `st.off` contient le décalage entre programme et réel.
- Sauvegarde : `localStorage`, clé `simu-cnc-v1`. Conserver le format ou le convertir.

## Ajouter un code G

1. L'ajouter à la liste `known` dans `block()`, sinon alarme PS0010.
2. Le traiter avec les modaux, ou dans `latheCycle()` / `drill()` pour un cycle.
3. Ajouter un test de cote, puis une ligne dans `CODES` (`data.js`).

## Limites connues

- Numéros d'alarme, messages et comportement par défaut du style GSK (G98 à la mise sous tension) écrits de mémoire, **non vérifiés dans les manuels**.
- Le style GSK ne change que l'écran et l'avance par défaut au tour.
- G41/G42 sans effet au tour : le rayon de bec n'est pas simulé.
- G71/G72 : profils monotones seulement (type I).
- Absents : `,C` `,R`, G10, G52, G68, axes 4 et 5, outils tournants, axe C, électroérosion, rectification, syntaxe Siemens.
- Pas de collision du porte-outil ni de la longueur de coupe ; seul l'outil est contrôlé. Les brides ne sont que décoratives.
- Les variables de macro vides valent 0 (pas de distinction `#0`).
- « Vérifier » contrôle la syntaxe, pas les collisions.
- Essayé sous Chromium seulement : reste à tester sur Safari, Firefox et de vrais téléphones.

## Suites proposées

1. Obtenir le modèle et le manuel, puis corriger alarmes, écrans et valeurs par défaut.
2. Simuler le rayon de bec et G41/G42 au tour.
3. Séparer les dialectes (FANUC, GSK, Siemens) en modules de configuration.
4. Ajouter outils tournants et axe C, puis 4e et 5e axes. Ces derniers exigent un autre modèle de matière.
5. Découper `page.html`, dont le script est dense, en modules.

## Règles à garder

- Interface en français, utilisable à 360 px de large.
- Ni logo ni copie exacte d'un pupitre de marque.
- Garder l'avertissement de sécurité visible.
- Toute cote ou tout cycle modifié doit avoir un test.
