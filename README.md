# Briques CAPES Maths

Application mobile-first (PWA + prête pour Android via Capacitor) dédiée à la révision des annales du CAPES de mathématiques **sans clavier**, grâce au concept de **briques de démonstration** (puzzle logique).

---

## 1. Lancer en local

Assurez-vous d'avoir **Node.js** (v18+) installé, puis exécutez :

```bash
npm install
npm run dev
```

Ouvrez ensuite l'URL affichée (ex. `http://localhost:5173`) dans votre navigateur ou en mode émulation mobile (DevTools).

Pour tester la version de production (avec Service Worker PWA activé) :

```bash
npm run build
npm run preview
```

---

## 2. Héberger vos sujets JSON gratuitement sur GitHub

L'application charge un fichier d'index `catalogue.json` (par défaut `./data/catalogue.json`) et met chaque sujet en cache localement (IndexedDB) pour une utilisation hors-ligne.

Pour alimenter l'application à distance gratuitement :

1. Créez un dépôt GitHub public (ex. `capes-maths-annales`).
2. Placez-y votre fichier `catalogue.json` et vos fichiers de sujets (ex. `capes-2026-epreuve1.json`), en respectant le format de `/public/data/`.
   - Dans `catalogue.json`, vous pouvez utiliser des URLs relatives (`./capes-2026-epreuve1.json`) ou des URLs `raw.githubusercontent.com` complètes.
3. Récupérez l'URL **Raw** de votre `catalogue.json`, par exemple :
   `https://raw.githubusercontent.com/<votre-compte>/capes-maths-annales/main/catalogue.json`
4. Dans l'application, ouvrez les **Paramètres** (icône engrenage), collez cette URL, enregistrez, puis appuyez sur **Rafraîchir**.

---

## 3. Exporter en APK Android avec Capacitor

1. Construisez le bundle web et initialisez la plateforme Android (une seule fois) :

```bash
npm run build
npx cap add android
```

2. Synchronisez les fichiers web vers le projet Android après chaque modification :

```bash
npm run build
npx cap sync android
```

3. Ouvrez le projet dans Android Studio pour générer l'APK (ou compilez en ligne de commande via Gradle) :

```bash
npx cap open android
```

Dans Android Studio : **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
(Ou en CLI dans le dossier `android/` : `./gradlew assembleDebug`.)
