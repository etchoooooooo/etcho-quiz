# Etcho Quiz

Jeu de quiz multijoueur pour la classe. Les quiz sont créés à partir de n'importe quel cours avec l'Atelier IA.
Le formateur ouvre une salle sur le vidéoprojecteur, les stagiaires rejoignent avec un code à 4 chiffres depuis leur téléphone (connexion pair-à-pair avec PeerJS).

- **Atelier IA** : transforme n'importe quel cours (PowerPoint, PDF, Word ou texte) en quiz jouable avec ChatGPT, Gemini ou Claude, sans clé API.
- **Entraînement solo** contre 3 robots, sur tes quiz.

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
3. **Build and deployment → Source** : **GitHub Actions** (le fichier `.github/workflows/pages.yml` publie le site à chaque push).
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
js/data.js          libellés des types de question, icône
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
js/app.js           accueil, profil, menu latéral, démarrage
js/i18n.js          interface en arabe
sw.js, manifest.webmanifest   application installable (PWA)
confidentialite.html, a-propos.html, 404.html   pages du site
assets/             logo, mascottes
tests/              quiz d'exemple, test multijoueur (faux PeerJS), fichiers de cours d'exemple
```

## Tests

Servis depuis un serveur local (par ex. `npx serve ..` depuis ce dossier, puis ouvre le sous-dossier du jeu) :

- `tests/multijoueur.html` : simule 1 formateur + 2 stagiaires sur le quiz `tests/exemple-quiz.json` et vérifie que les questions arrivent bien chez les stagiaires.
- `tests/exemple-quiz.json` : contient tous les types générables par l'IA + 1 question volontairement cassée (l'import doit dire « 9 questions importées, 1 ignorée »).
- `tests/exemple-cours.pptx`, `.pdf`, `.docx` : à déposer dans l'Atelier IA pour tester la lecture des fichiers.

---

## Publication automatique (GitHub Actions)

À chaque **Push origin**, le fichier `.github/workflows/pages.yml` publie le site :
- seuls les fichiers du site sont mis en ligne (pas `tests/`, ni le README, ni les documents de travail) ;
- `__V__` dans les liens des fichiers est remplacé par le numéro du commit : les téléphones chargent toujours la **dernière version** complète.

Suivi : onglet **Actions** du dépôt (une coche verte = site publié, en 1 à 2 minutes).
Réglage nécessaire une seule fois : **Settings → Pages → Source : GitHub Actions**.

## Statistiques (anonymes)

Firebase compte, par jour, le nombre de **parties**, de **joueurs**, d'**entraînements solo** et de **quiz créés**, sans aucune donnée personnelle.
Pour les voir : console Firebase → **Realtime Database → Données → `stats`**.

## App Check (protection contre les robots) — à faire par le propriétaire

App Check empêche d'autres sites d'utiliser votre base Firebase. La partie code est prête ; il reste la configuration, qui demande d'accepter les conditions reCAPTCHA et de copier une clé secrète :
1. [google.com/recaptcha/admin/create](https://www.google.com/recaptcha/admin/create) → type **reCAPTCHA v3**, domaines `etchoooooooo.github.io` et `localhost` → **Envoyer**. Note la **clé du site** et la **clé secrète**.
2. Console Firebase → **App Check** → application web `etcho-quiz` → **reCAPTCHA** → colle la **clé secrète** → **Enregistrer**.
3. Dans `js/firebase-config.js`, remplace `const RECAPTCHA_SITE_KEY = null;` par la **clé du site** entre guillemets, puis commit + push.
4. Après quelques jours, si l'onglet App Check montre surtout des requêtes « vérifiées », clique **Appliquer** (Enforce) pour **Realtime Database**.

## Interface en arabe

Menu ☰ → **🌐 العربية** : toute l'interface passe en arabe (de droite à gauche). Le contenu des quiz (questions, réponses) reste dans sa langue d'origine. Les traductions sont dans `js/i18n.js`.

## Installer comme une application

Sur téléphone : ouvrir le site → menu du navigateur → **Ajouter à l'écran d'accueil**. Le mode solo marche alors même sans connexion.

## Nouveautés

- **Logo** « degrés EQ » : `assets/logo.svg` (icônes de l'application dans `assets/icons/`).
- **📊 Résultats** (menu ☰) : à la fin de chaque partie en classe, qui a répondu quoi ; tableau stagiaires × questions, points à revoir, **export Excel** (CSV). Gardés dans le navigateur, et en ligne si le formateur est connecté avec Google.
- **QR code** dans la salle d'attente : les stagiaires le scannent et arrivent directement sur la page « Rejoindre » avec le code déjà rempli (`?code=1234`).
- **🔗 Partager un quiz** (« Mes quiz ») : crée un lien `?quiz=…` ; la personne qui l'ouvre peut ajouter le quiz à ses quiz en un clic. Copie, WhatsApp ou partage du téléphone.
- **Langue du quiz** (Atelier IA → Réglages) : français ou arabe ; en arabe, l'IA écrit tout le quiz en arabe standard (« Mot mystère » est alors retiré, car il utilise les lettres latines).
- **Mode équipes** (Créer une partie → Mode de jeu) : 2, 3 ou 4 équipes équilibrées automatiquement ; classement par score moyen.

Test des nouveautés (équipes, résultats, QR) : `tests/nouveautes.html` (ajoute `?fb` pour la vraie base Firebase, en local).

## Confort et robustesse

- **Reprendre une partie** : si la page du formateur est rechargée ou fermée par erreur, l'accueil propose « Reprendre » (même code, mêmes scores). Un stagiaire qui recharge sa page voit « Rejoindre à nouveau » et garde ses points.
- **Contrôle de la classe** : ✕ sur un prénom dans la salle d'attente pour exclure un joueur ; prénoms grossiers refusés ; ⏸ Pause pendant une question ; 🔒 pour verrouiller la partie (plus personne n'entre).
- **Connexion** : bandeau « Connexion perdue… » et messages d'erreur qui expliquent quoi faire.
- **Premier lancement** : carte de bienvenue en 3 étapes.
- **Menu ☰** : effets sonores, musique et volume séparés ; texte plus grand.
- **Atelier IA** : brouillon gardé automatiquement ; glisser-déposer des questions (ordinateur) ; « Annuler » après une suppression.
- **Excel** : le bouton télécharge un vrai fichier `.xlsx` mis en forme (feuilles Résultats, Questions, Équipes ; couleurs, %, en-tête figé, filtres). Exemple : `tests/exemple-resultats.xlsx`.

## Inspiré des concurrents (Kahoot, Quizizz/Wayground, Blooket)

- **📝 Devoirs** (Créer une partie → « Donner en devoir ») : un lien `?hw=…` avec une date limite (24 h à 14 jours) ; chaque stagiaire fait le quiz à son rythme, sans robots ; le formateur (connecté avec Google) voit les résultats dans 📊 Résultats → Devoirs, avec export Excel. Firebase : `hw/{id}` (le devoir), `hwr/{id}/{uid}` (résultats, lisibles par le formateur seulement), `users/{uid}/hw/{id}` (sa liste). Les règles sont dans `database.rules.json`.
- **✍️ Réponse libre** (type `text`) : le stagiaire écrit la réponse ; plusieurs réponses acceptées ; majuscules, accents, ponctuation, signes diacritiques arabes et petites fautes de frappe tolérés.
- **🗳️ Sondage** (type `poll`) : 2 à 4 choix, pas de bonne réponse ni de points ; le formateur voit les votes en barres. Non coché par défaut dans l'Atelier IA ; exclu des résultats et de l'Excel.
- **×2 Points doubles** : case à cocher dans l'éditeur d'une question (l'IA en met aussi sur 2 ou 3 questions importantes).
- **➕ Ajouter une question** à la main dans l'Atelier IA (choix rapide, vrai/faux, réponse libre, sondage).
- **🔈 Lecture à voix haute** de la question (synthèse vocale du navigateur, français ou arabe) sur le téléphone et au vidéoprojecteur.
- **🔀 Mélanger l'ordre des questions** au lancement d'une partie (et dans les devoirs).
- **🎲 Pseudo au hasard** sur l'écran du prénom.
- **Récap personnel** en fin de partie en classe aussi : chaque stagiaire revoit ses erreurs avec l'explication.
