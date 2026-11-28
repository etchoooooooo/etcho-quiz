# Ascension M102 — Cahier des charges : Atelier IA + passage en projet multi-fichiers

> **Pour Claude Code.** Le fichier `index.html` de ce dossier est la version actuelle du jeu (V3).
> Lis-le en entier d'abord. **Ne repars pas de zéro et ne supprime aucune fonctionnalité existante.**
> Fais le travail en deux temps, dans l'ordre :
> 1. Restructuration en plusieurs fichiers (partie A), sans changer le comportement.
> 2. Ajout de l'Atelier IA (partie B).
>
> Vérifie après chaque étape que le jeu marche toujours (voir partie C).

---

## Contexte

« Ascension M102 » est un jeu de quiz multijoueur pour une classe (module M102 « La chaîne graphique », OFPPT).

Le prof ouvre une salle sur le vidéoprojecteur. Les élèves rejoignent avec un code à 4 chiffres depuis leur téléphone. La connexion se fait en peer-to-peer avec **PeerJS** (CDN jsdelivr, repli unpkg).

Le jeu sera hébergé sur **GitHub Pages** : site statique, sans backend, sans étape de build.

Fonctionnalités existantes à conserver :
- 35 questions intégrées (parties 1, 2 et 3), dans 15 types de widgets interactifs.
- Personnages compagnons en SVG avec humeurs.
- Série (streak) qui chauffe le fond de l'écran du blanc au rouge, et couleur de profil visible sur le projecteur.
- Coffres bois / argent / or / légendaire selon la série.
- Joker, réactions emoji, montagne animée, podium, « Points à revoir ».
- Mode solo contre des robots.
- Transport « room » de claude.ai : à garder tel quel, ce n'est pas grave s'il n'est jamais utilisé sur GitHub.

---

## Partie A — Restructuration en plusieurs fichiers

Objectif : un code plus lisible, à comportement identique.

### Structure proposée

```
/index.html            ← squelette HTML + balises <link> / <script>
/css/style.css
/js/data-m102.js       ← QUESTIONS, QBY, PLAY_ORDER, TYPELABEL (cours intégré)
/js/characters.js      ← CHARS, charSVG, avHTML, HEAT…
/js/core.js            ← helpers, sons, confetti, grade, points, coffres, Engine
/js/mountain.js
/js/net.js             ← transport room + PeerJS
/js/widgets.js         ← buildWidget*, answerHTML*, hostPreview*, flyerSVG, dialSVG…
/js/player.js          ← écrans élève + solo
/js/host.js            ← écrans formateur
/js/ai-studio.js       ← NOUVEAU (partie B)
/js/app.js             ← démarrage (renderHome)
/assets/               ← mascotte, logo : extraire les images base64 en fichiers .webp
/README.md             ← comment publier sur GitHub Pages
/.nojekyll
```

### Règles

- Utilise des **scripts classiques** (`<script src="…">` dans le bon ordre), **pas d'ES modules**. Le jeu doit continuer à s'ouvrir en double-cliquant sur `index.html` en local (file://), au moins en mode solo.
- Garde uniquement des chemins relatifs (`./js/…`), compatibles avec GitHub Pages dans un sous-dossier (`https://user.github.io/ascension-m102/`).
- Ne renomme pas les fonctions existantes.
- Le README explique en français : créer le dépôt, pousser les fichiers, activer Pages (Settings → Pages → branche `main` / root), et mettre à jour le site.

---

## Partie B — Atelier IA (sans clé API, par copier-coller)

Le prof transforme **n'importe quel cours** en quiz jouable avec un chatbot gratuit : ChatGPT, Gemini ou Claude. Aucune clé API, aucun backend.

### B1. Accueil

Ajouter une 4e carte **« ✨ Créer un quiz avec l'IA »**, dans le même style que les autres cartes.

### B2. Atelier : 5 étapes sur une page, avec un stepper

**a) Le cours**
- Une zone de texte pour coller le cours, **ou** un upload de fichier `.pptx`, `.pdf`, `.docx` ou `.txt`. Le glisser-déposer doit aussi marcher.
- Extraction du texte dans le navigateur. Charger les librairies à la demande depuis un CDN :
  - **JSZip 3.10.1** pour PPTX et DOCX.
    - PPTX : lire `ppt/slides/slideN.xml` dans l'ordre numérique, récupérer les `<a:t>`, préfixer chaque diapo par « Diapo N : ».
    - DOCX : lire `word/document.xml` (`<w:t>`, un saut de ligne à chaque `</w:p>`).
  - **pdf.js** (`pdfjs-dist`, import dynamique ESM depuis jsdelivr, avec le worker). Préfixer chaque page par « Page N : ».
- Afficher le nombre de caractères. Couper vers 40 000 caractères avec un avertissement.

**b) Réglages**
- Titre du quiz.
- Nombre de questions : 10 / 15 / 20.
- Niveau : facile / moyen / difficile.
- Types à inclure : des chips cochables, tous cochés par défaut.

**c) Consigne**
- Bouton **« 📋 Copier la consigne »** : il construit le prompt (voir B4) avec le cours et les réglages, puis le copie dans le presse-papiers. Si la copie échoue, afficher la consigne dans une textarea sélectionnée.
- Liens vers `chatgpt.com`, `gemini.google.com` et `claude.ai`, qui s'ouvrent dans un nouvel onglet.

**d) Réponse**
- Une grande textarea **« Colle ici la réponse de l'IA »** et un bouton **« Importer »**.

**e) Aperçu et édition**
- Une carte par question : chip du type, texte, résumé de la bonne réponse.
- Boutons sur chaque carte : modifier (texte, options, explication), supprimer, monter, descendre.
- En bas : **« ▶ Tester en solo »**, **« 💾 Enregistrer »**, **« 🏔️ Lancer une partie »**.

### B3. Types générés par l'IA

Les questions doivent être aussi variées que le jeu actuel.

**Réutiliser tels quels** les widgets existants pour : `mcq`, `tfset`, `order`, `match`, `sort`, `word`, `num`, `slider`.

**NOUVEAU type `errtext` (« Chasse aux erreurs »)**
- Données :
  ```
  {type:"errtext", q:"…", text:"un paragraphe court",
   errors:[{w:"motFaux", fix:"motCorrect", why:"…"}, …]}
  ```
  avec **exactement 3 erreurs**.
- Widget élève : le paragraphe découpé en mots cliquables. L'élève marque 3 mots (toucher à nouveau un mot l'enlève), puis « Valider ». La valeur envoyée `v` est la liste des index des mots marqués.
- `grade` = nombre de mots fautifs trouvés / 3. Repérer les mots fautifs en comparant au tableau `errors`, sans tenir compte de la ponctuation ni de la casse.
- Joker : entoure une erreur.
- Correction : erreurs surlignées en vert, avec `fix` et `why`.
- Aperçu projecteur : le paragraphe affiché sans les réponses.
- Ajouter aussi les cases `grade`, `randomAnswer` et `TYPELABEL`.

**Jamais générés** (réservés au cours M102, car ils dépendent de dessins spécifiques) : `mix`, `spot`, `zoom`, `angle`.

### B4. Le prompt (en français)

Le prompt doit exiger **uniquement un JSON valide, sans texte autour** :

```
{"title":"…","questions":[…]}
```

Il donne un exemple exact pour **chaque** type :

| Type | Contenu attendu |
|---|---|
| `mcq` | `opts` avec 4 choix ; `a` = index de la bonne réponse, en variant sa position |
| `tfset` | 4 affirmations `[texte, true/false, explication]` |
| `order` | `items` `{t, s}` dans le **bon** ordre |
| `match` | 4 paires correctes |
| `sort` | 2 à 4 `bins`, 6 à 8 `items` `[texte, indexBin]` |
| `word` | MAJUSCULES sans accents, 4 à 11 lettres, plus `decoys` |
| `num` | `a`, `unit`, `help` |
| `slider` | `min`, `max`, `step`, `a`, `tol`, `unit` |
| `errtext` | voir B3 |

Champs communs à toutes les questions :
- `q`
- `ex` : explication courte
- `sl` : numéro de diapo ou de page, si connu
- `t` : durée en secondes

**Répartition imposée.** Exemple pour 15 questions : 4 mcq, 2 tfset, 2 order, 2 match, 2 sort, 1 word, 1 num ou slider, 1 errtext. Recalculer la répartition selon le nombre de questions et les types cochés.

Règles de contenu : uniquement des questions fidèles au cours, le niveau demandé est respecté, aucun guillemet `"` dans les textes (utiliser « »).

### B5. Import robuste

- Extraire le JSON même s'il est entouré de ```` ```json ```` ou de texte : prendre du premier `{` au dernier `}`. Retirer les virgules finales, puis `JSON.parse`.
- Valider et normaliser chaque question :
  - vérifier que les champs requis sont présents ;
  - mettre un `t` par défaut selon le type ;
  - mélanger les options des mcq et recalculer `a` ;
  - pour `word` : majuscules, sans accents, `decoys` générés s'ils manquent ;
  - vérifier que les bornes du slider sont cohérentes ;
  - mettre un `hint` par défaut selon le type.
- Ignorer les questions invalides et afficher un bilan, par exemple : « 13 questions importées, 2 ignorées (raison) ».
- Donner des ids uniques en chaîne, préfixés par le quiz : `"qz3-1"`, `"qz3-2"`…
- `explainHTML` : n'afficher « Diapo N » que si `sl` existe.

### B6. Sauvegarde

- `localStorage`, clé `"m102_quizzes"` : `[{id, title, created, questions}]`.
- Section **« Mes quiz »** dans l'atelier, avec ces actions :
  - ouvrir ;
  - dupliquer ;
  - supprimer, avec une confirmation intégrée à la page (pas de `confirm()`) ;
  - **« ⬇ Télécharger .json »** ;
  - **« ⬆ Importer .json »**.

### B7. Intégration au jeu

- **Configuration de la partie** (`renderHostSetup`) : ajouter un sélecteur **« Source »** avec « Cours M102 (intégré) » et chacun de mes quiz. Les choix de parties 1/2/3 ne s'affichent que pour le cours M102. Afficher le nombre de questions et la durée estimée.
- **Au lancement** : enregistrer les questions du quiz dans `QBY` ; `sel` = leurs ids.
- **IMPORTANT — les élèves n'ont pas le quiz.**
  - Côté hôte : ajouter dans `Engine.state()` un champ `cq` contenant l'objet question courant, quand l'id n'est pas une question intégrée.
  - Côté élève : remplacer **toutes** les lectures `QBY[st.sel[st.qi]]` par `qOf(st) = st.cq || QBY[st.sel[st.qi]]`.
- **Solo** : sur l'écran de profil solo, ajouter un sélecteur du quiz s'il existe des quiz enregistrés.
- Tout le reste doit marcher pareil avec un quiz IA : personnages, série et chaleur, coffres, joker, montagne, podium, « Points à revoir ».

### B8. Ergonomie

- Toute l'interface en français.
- Le personnage de l'utilisateur (Pixel par défaut) guide l'atelier avec des bulles courtes, en français avec quelques mots de darija.
- Ajouter `unicode-bidi: plaintext` sur les textes de questions et d'options, pour que l'arabe s'affiche correctement.
- L'atelier doit être utilisable sur ordinateur **et** sur téléphone.

---

## Partie C — Tests avant de me rendre le travail

1. **Après la partie A** : jouer le cours M102 intégré en solo (les 35 questions) sans aucune erreur dans la console.
2. Créer un fichier `tests/exemple-quiz.json` qui contient tous les types générables **plus 1 question volontairement cassée**. Vérifier que l'import le rapporte correctement.
3. Jouer ce quiz en solo de bout en bout.
4. Simuler une partie avec un hôte et 2 élèves (par exemple un mock PeerJS par BroadcastChannel) : vérifier que les élèves reçoivent les questions via `cq`.
5. Extraire le texte d'un vrai `.pptx`.
6. Vérifier que le site marche servi depuis un sous-dossier (simulation de GitHub Pages) et en ouvrant `index.html` en local.

À la fin, donne-moi la liste des fichiers modifiés ou créés, et les étapes pour publier sur GitHub Pages.
