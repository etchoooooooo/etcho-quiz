# Etcho Quiz

Jeu de quiz multijoueur pour la classe (OFPPT). Le cours M102 « La chaîne graphique » est intégré, et l'Atelier IA permet d'en créer d'autres.
Le formateur ouvre une salle sur le vidéoprojecteur, les stagiaires rejoignent avec un code à 4 chiffres depuis leur téléphone (connexion pair-à-pair avec PeerJS).

- **Cours M102 intégré** : 35 questions (parties 1, 2 et 3).
- **Atelier IA** : transforme n'importe quel cours (PowerPoint, PDF, Word ou texte) en quiz jouable avec ChatGPT, Gemini ou Claude, sans clé API.
- **Entraînement solo** contre 3 robots, sur le cours M102 ou sur tes quiz.

Le site est 100 % statique : pas de serveur à gérer, pas d'étape de compilation. Firebase (optionnel) rend le multijoueur plus fiable et sauvegarde les quiz en ligne.

---

## Publier le jeu avec GitHub Desktop

### 1. Mettre le dossier dans GitHub Desktop

1. Installe [GitHub Desktop](https://desktop.github.com) et connecte-toi : **File → Options → Accounts → Sign in**.
2. **File → Add local repository…** → choisis le dossier `etcho-quiz` (sur le Bureau).
3. GitHub Desktop dit que ce n'est pas encore un dépôt : clique sur le lien **create a repository**.
   - Name : `etcho-quiz` · Git ignore : **None** · License : **None** → **Create repository**.
   - Le fichier `.gitignore` du dossier exclut déjà ce qu'il ne faut pas envoyer (ancienne copie `ascension-m102/`, `.claude/`).

### 2. Publier (push) sur GitHub, en public

1. En haut, clique sur **Publish repository**.
2. **Décoche « Keep this code private »** : GitHub Pages gratuit demande un dépôt **public**.
3. Clique sur **Publish repository**. Le code est maintenant sur `github.com/TON-COMPTE/etcho-quiz`.

### 3. Activer GitHub Pages

1. Dans GitHub Desktop : **Repository → View on GitHub**.
2. Sur le site : **Settings** → **Pages** (menu de gauche).
3. **Build and deployment → Source** : **Deploy from a branch**. **Branch** : `main` et `/ (root)` → **Save**.
4. Après 1 à 2 minutes, l'adresse s'affiche en haut : `https://ton-compte.github.io/etcho-quiz/`

C'est ce lien que tu ouvres sur le vidéoprojecteur **et** que les stagiaires ouvrent sur leur téléphone.

### 4. Mettre à jour le site

1. Modifie les fichiers dans le dossier `etcho-quiz`.
2. Dans GitHub Desktop, les changements apparaissent à gauche. En bas à gauche, écris un résumé (ex. « Ajout de Firebase »), puis **Commit to main**.
3. Clique sur **Push origin** (en haut).

Le site se met à jour en 1 à 2 minutes. Sur les téléphones, recharge la page pour voir la nouvelle version.

---

## Activer Firebase (multijoueur fiable + quiz en ligne)

Sans Firebase, le jeu marche avec PeerJS (connexion directe entre appareils, parfois bloquée par les réseaux d'école) et les quiz restent dans un seul navigateur. Avec Firebase :
- les téléphones passent par Firebase Realtime Database : connexion plus fiable ;
- le formateur se connecte avec Google dans l'Atelier IA (« Mes quiz ») et retrouve ses quiz sur tous ses appareils.

Le plan gratuit **Spark** suffit pour une classe.

1. Va sur [console.firebase.google.com](https://console.firebase.google.com) → **Ajouter un projet** → nom `etcho-quiz` (Google Analytics : pas nécessaire).
2. **Créer → Realtime Database** → **Créer une base de données** → emplacement **Belgique (europe-west1)** → **Démarrer en mode verrouillé**.
3. Onglet **Règles** de la base : remplace tout par le contenu du fichier `database.rules.json` de ce dossier, puis **Publier**.
4. **Créer → Authentication** → **Commencer** → onglet **Mode de connexion** :
   - active **Anonyme** (pour les joueurs) ;
   - active **Google** (pour le formateur), choisis l'adresse e-mail d'assistance, **Enregistrer**.
5. **Authentication → Paramètres → Domaines autorisés** → **Ajouter un domaine** : `ton-compte.github.io`.
6. **Paramètres du projet** (roue dentée) → **Vos applications** → icône **Web `</>`** → nom `etcho-quiz` (sans Firebase Hosting) → **Enregistrer l'application**.
7. Copie l'objet `firebaseConfig` affiché et colle-le dans `js/firebase-config.js` à la place de `null`.
8. Commit + **Push origin** dans GitHub Desktop.

Pour revenir à PeerJS, remets `const FIREBASE_CONFIG = null;`.

---

## Utiliser l'Atelier IA

1. Accueil → **✨ Créer un quiz avec l'IA**.
2. **Le cours** : colle le texte, ou dépose un fichier `.pptx`, `.pdf`, `.docx` ou `.txt` (le texte est lu dans le navigateur, rien n'est envoyé ailleurs). Au-delà de 40 000 caractères, le cours est coupé.
3. **Réglages** : titre, nombre de questions (10, 15 ou 20), niveau, types de questions.
4. **Consigne** : clique sur **📋 Copier la consigne**, ouvre ChatGPT, Gemini ou Claude, colle, puis envoie.
5. **Réponse** : copie **toute** la réponse de l'IA, colle-la dans l'atelier, puis clique sur **Importer**. Les questions mal formées sont ignorées et le bilan te dit pourquoi.
6. **Aperçu** : modifie, supprime ou réordonne les questions, puis **▶ Tester en solo**, **💾 Enregistrer** ou **🏔️ Lancer une partie**.

Les quiz sont enregistrés **dans ce navigateur** (localStorage). Pour les garder ou les passer sur un autre ordinateur, utilise **⬇ Télécharger .json** puis **⬆ Importer .json** dans « Mes quiz ».

Pendant une partie, les stagiaires n'ont pas besoin d'avoir le quiz : l'écran du formateur leur envoie chaque question.

---

## Ouvrir le jeu sans Internet / en local

Double-clique sur `index.html` : le mode solo et l'Atelier IA fonctionnent (sauf la lecture des PDF, qui a besoin du site en ligne ou d'un serveur local : copie-colle alors le texte du PDF). Le mode multijoueur et la sauvegarde en ligne ont besoin d'Internet.

## Organisation des fichiers

```
index.html          squelette de la page
css/style.css       styles
js/characters.js    personnages, chaleur de série
js/data-m102.js     cours M102 intégré (questions) et images
js/core.js          outils, sons, confettis, correction, coffres, moteur de jeu
js/mountain.js      montagne animée
js/firebase-config.js  configuration Firebase (à remplir)
js/firebase.js      parties et quiz en ligne avec Firebase
js/net.js           connexion (room claude.ai, Firebase ou PeerJS)
database.rules.json règles de sécurité Firebase (à coller dans la console)
js/widgets.js       widgets des questions (dont « Chasse aux erreurs » dans un texte)
js/player.js        écrans stagiaire + solo
js/host.js          écrans formateur
js/ai-studio.js     Atelier IA
js/app.js           accueil, profil, démarrage
assets/             logo, mascottes
tests/              quiz d'exemple, test multijoueur (faux PeerJS), fichiers de cours d'exemple
```

## Tests

Servis depuis un serveur local (par ex. `npx serve ..` depuis ce dossier, puis ouvre le sous-dossier du jeu) :

- `tests/multijoueur.html` : simule 1 formateur + 2 stagiaires sur le quiz `tests/exemple-quiz.json` et vérifie que les questions arrivent bien chez les stagiaires. Ajoute `?m102` à l'adresse pour tester le cours intégré.
- `tests/exemple-quiz.json` : contient tous les types générables par l'IA + 1 question volontairement cassée (l'import doit dire « 9 questions importées, 1 ignorée »).
- `tests/exemple-cours.pptx`, `.pdf`, `.docx` : à déposer dans l'Atelier IA pour tester la lecture des fichiers.
