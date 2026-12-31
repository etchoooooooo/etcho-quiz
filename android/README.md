# Etcho Quiz Android

Les invitations AR par QR, lien ou jeton conservent la connexion et le son de la salle dans la WebView. Le lecteur natif reçoit le plan et la position audio. Pour utiliser 8th Wall, ouvrir la même invitation dans le navigateur.

Le lanceur ouvre directement l’accueil Etcho Quiz. Le menu donne accès à la bibliothèque ARCore et au scanner. Le paquet ma.etcho.quiz.live possède son propre stockage.

Le workflow de la branche android-app prépare les ressources, lance les tests, compile et vérifie la signature de l’APK de débogage. Les données locales sont supprimées en cas de désinstallation. Conserver les fichiers originaux.

Pour Android Studio, cloner tout le dépôt de cette branche. Avec Node.js, npm et Python 3.10 ou supérieur, lancer `python -X utf8 android/prepare.py` à la racine avant d’ouvrir le projet `android`. Relancer cette commande après une modification des ressources Web.

## Construction sur Windows

1. Utiliser Android Studio compatible avec Android Gradle Plugin 8.13.2 et un JDK 17 ou 21. Le script cherche le JDK intégré à Android Studio.
2. Installer la plateforme Android SDK 36 et les outils de compilation dans SDK Manager. Ouvrir le dossier contenant settings.gradle.kts, synchroniser et accepter les licences requises. Le premier téléchargement nécessite Internet.
3. Lancer Build-APK.cmd. Il appelle le wrapper Gradle 8.13, demande les tests unitaires et la compilation de débogage, puis copie le résultat dans Etcho-Quiz-debug.apk. En cas d’erreur, lire le premier message de la console. Le chemin Gradle du résultat est app/build/outputs/apk/debug/app-debug.apk.
4. Pour tester sur un appareil Android 8 ou plus récent, utiliser Run dans Android Studio ou installer la version de débogage créée sur cet ordinateur. Ne pas publier ce fichier de test. Le projet ne contient pas de clé de publication.

Sur macOS ou Linux, exécuter depuis ce dossier

```sh
chmod +x gradlew
./gradlew :app:testDebugUnitTest :app:assembleDebug
```

## Parcours de test

- Ouvrir la démo native sur un appareil compatible ARCore avec Google Play Services pour RA à jour. Autoriser la caméra, viser une table éclairée et toucher le quadrillage. Vérifier la rotation, le zoom à deux doigts, la pause et Replacer. Le lecteur 3D reste accessible en cas d’échec.
- Importer un fichier .etcho de confiance dans la bibliothèque locale depuis le sélecteur Android. Le contenu du fichier est copié dans le répertoire privé de l’application. La suppression enlève cette copie. Une désinstallation supprime les données locales. Conserver les originaux.
- Tester les deux lecteurs depuis la même fiche. Le lecteur natif utilise le robot classique, les repères audio, les sous-titres et les modèles GLB simples embarqués sans textures ni extensions obligatoires. Il vise les tables horizontales. Le lecteur 3D intégré prend aussi en charge les objets externes ou plus complexes selon les limites du studio. Les objets externes nécessitent Internet.
- Ouvrir un fichier .etcho-ci depuis Cours interactifs puis Ouvrir un cours partagé. Pour partager un cours AR créé dans le studio, l’exporter puis l’importer dans la bibliothèque Android. Les deux espaces de stockage sont distincts.
- Scanner un QR Etcho Quiz depuis l’accueil et vérifier la connexion en direct. Les liens de classe visent l’adresse publique du site. Une caméra et une connexion sont nécessaires pour rejoindre une session.
- Tester le mode avion après installation. Les documents privés de l’utilisateur sont exclus du projet. Le robot, le moteur WebGL, les écrans locaux et les ressources de quiz sont dans app/src/main/assets/www. PDF.js, JSZip, ExcelJS et les polices sont embarqués. Firebase, la classe en direct, les vidéos distantes et les services d’IA peuvent demander Internet.
- La bibliothèque locale AR, la lecture ARCore/Filament, le scanner et la gestion des fichiers sont en Kotlin. Les écrans historiques de quiz, l’éditeur AR et Course Interactive réutilisent les fichiers embarqués du projet dans Android System WebView. La connexion Google ouvre le navigateur externe. Sa session ne revient pas dans l’application. La configuration Firebase du site est conservée, sans garantie de connexion sur l’origine locale. Les règles et identifiants administratifs n’ont pas été modifiés.
- La caméra libre est une superposition à l’écran. ARCore assure le suivi spatial dans le lecteur natif. Les services AR peuvent exiger une installation séparée. Le lecteur natif utilise ARCore. Aucun module 8th Wall n’est distribué dans l’application.

## Dépendances

Le wrapper Gradle est accompagné de sa licence. Les bibliothèques Web conservent les notices dans assets/www/assets/ar/vendor. Dépendances déclarées dans app/build.gradle.kts. Voir également

- https://developer.android.com/studio
- https://developers.google.com/ar/develop/java/enable-arcore
- https://github.com/sceneview/sceneview/tree/v2.3.5
- https://github.com/journeyapps/zxing-android-embedded
- https://developer.android.com/develop/ui/views/layout/webapps/load-local-content
