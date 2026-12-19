// Déclarations pour la vérification des types (npm run verifie) ; rien de ce fichier n'est exécuté.

// Icônes du logiciel CarveraController, insérées par build.js (option define d'esbuild) : { nom: 'data:image/png;base64,…' }
declare const ICONES_CARVERA: Record<string, string>;

// Les pages sélectionnent surtout des boutons et des champs de saisie : sélection typée en conséquence.
interface ParentNode {
  querySelectorAll(selectors: string): NodeListOf<HTMLButtonElement & HTMLInputElement>;
  querySelector(selectors: string): (HTMLButtonElement & HTMLInputElement) | null;
}

// Accès réservés aux essais automatiques (captures, contrôles dans le navigateur)
interface Window { __vmc: any; __tour: any; __carvera: any; }
