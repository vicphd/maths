Agis en tant qu'architecte logiciel senior et développeur mobile full-stack. Je veux créer une application mobile (mobile-first, utilisable à une main, installable en PWA et prête à être empaquetée pour Android via Capacitor) dédiée à la révision des annales de mathématiques (CAPES / concours) sans avoir à taper sur le clavier du téléphone.

### Concept central : "Les Briques de démonstration" (Puzzle logique)
Pour chaque question d'un sujet, au lieu de demander à l'utilisateur de rédiger la réponse, l'application affiche l'énoncé et propose les étapes clés de la démonstration sous forme de cartes mélangées (avec éventuellement 1 ou 2 cartes "intrus" / pièges). L'utilisateur doit reconstituer l'ordre logique de la preuve en tapant simplement sur les cartes dans le bon ordre (ou en les réorganisant), puis peut consulter un indice et le corrigé complet rédigé.

### Contraintes techniques et Stack
1. **Stack :** React + Vite + TypeScript + Tailwind CSS (pour un rendu web ultra-fluide sur mobile et compatible Capacitor pour générer un APK plus tard).
2. **Rendu mathématique :** Utilise **KaTeX** (via `react-katex` ou un composant wrapper dédié) pour afficher proprement toutes les formules LaTeX en ligne (`$...$`) et en bloc (`$$...$$`) dans les énoncés, les cartes d'étapes, les indices et les corrigés. Attention à la gestion des retours à la ligne et du défilement horizontal si une équation est longue sur petit écran.
3. **Architecture pilotée par JSON distant + Cache hors-ligne :**
   - L'application doit charger un fichier d'index distant `catalogue.json` (configurable via une URL dans les paramètres, avec repli sur des fichiers locaux par défaut dans `/public/data/`).
   - `catalogue.json` liste les sujets disponibles (id, titre, session, épreuve, url du fichier JSON du sujet).
   - Chaque sujet est un fichier JSON indépendant contenant ses exercices et questions.
   - Implémente un système de cache local (`localStorage` ou `IndexedDB`) pour que les sujets déjà chargés restent accessibles hors-ligne, avec un bouton "Rafraîchir les sujets" pour récupérer les nouveautés ajoutées sur le serveur.

### Format du schéma JSON d'un sujet
Respecte strictement cette structure pour les données :

```json
{
  "id": "capes-2026-epreuve1",
  "titre": "CAPES Externe (Bac+3) - Session 2026 - Épreuve 1",
  "exercices": [
    {
      "id": "ex1",
      "titre": "Exercice 1 : Vrai/Faux",
      "contexte": "Texte introductif optionnel avec LaTeX...",
      "questions": [
        {
          "id": "q1",
          "enonce": "Énoncé précis de la question avec $LaTeX$...",
          "indice": "Une piste méthodologique courte.",
          "etapes_ordonnees": [
            "Étape 1 : ...",
            "Étape 2 : ...",
            "Étape 3 : ..."
          ],
          "intrus": [
            "Fausse piste ou erreur classique..."
          ],
          "correction_complete": "Rédaction rigoureuse complète avec $$LaTeX$$."
        }
      ]
    }
  ]
}
```

### Fonctionnalités et UX attendues (100% tactile, zéro clavier)
1. **Écran d'accueil :** Liste des sujets disponibles (issus du `catalogue.json`), barre de progression par sujet (ex. 4/12 questions validées), bouton de synchronisation et accès aux paramètres (pour changer l'URL du `catalogue.json` distant, par ex. un dépôt GitHub raw).
2. **Écran d'entraînement (Puzzle logique) :**
   - **Haut de l'écran :** Énoncé de la question + bouton discret "Indice" (affiche une modale ou un tiroir) + bouton "Voir le corrigé complet".
   - **Zone de construction (Haut/Milieu) :** Les emplacements numérotés (1, 2, 3...) où viennent se placer les cartes sélectionnées par l'utilisateur. Un tap sur une carte placée la retire.
   - **Réserve de briques (Bas de l'écran, accessible au pouce) :** Les cartes mélangées (étapes correctes + intrus). Un tap sur une carte l'envoie dans le prochain emplacement libre.
   - **Validation :** Un bouton "Vérifier l'enchaînement".
     - Si c'est juste : feedback visuel positif, déblocage automatique du corrigé complet et marquage de la question comme "Maîtrisée".
     - Si c'est faux : indique quelles étapes sont mal placées ou s'il y a un intrus, sans tout effacer brutalement, pour permettre de corriger.
3. **Suivi de progression local :** Sauvegarde dans `localStorage` du statut de chaque question (`non_fait`, `en_cours`, `maitrise`) et possibilité de filtrer uniquement les questions non maîtrisées.
4. **Design :** Interface épurée, mode sombre/clair automatique ou activable, typographie très lisible pour les mathématiques, cartes tactiles bien espacées avec animations fluides.

### Livrables attendus dès maintenant
1. Initialise l'architecture complète du projet (arborescence propre).
2. Crée le fichier `/public/data/catalogue.json` et deux fichiers JSON de démonstration riches et complets basés sur le **CAPES Externe Bac+3 Mathématiques 2026** (au moins 3-4 questions détaillées pour l'Épreuve 1 — ex. Vrai/Faux sur $\int_0^{n\pi}\sin^2(x)dx$, convergence de $\sum I_n$, puissances dans $\mathbb{Z}/n\mathbb{Z}$ — et 3-4 questions pour l'Épreuve 2 — ex. critique de copies sur $x^3+x^2+x+1=0$ et $(f(x))^2=1$, caractérisation des hyperplans par les noyaux de formes linéaires).
3. Implémente tous les composants fonctionnels, le moteur KaTeX, la gestion du cache JSON et la configuration PWA (`manifest.json` + service worker basique).
4. Fournis un `README.md` court expliquant comment lancer en local, comment héberger ses JSON sur GitHub gratuitement pour alimenter l'appli, et la commande pour exporter en APK avec Capacitor.