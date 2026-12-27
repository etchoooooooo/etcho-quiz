# Etcho Quiz — Bibliothèque publique et administration

## Déploiement (nécessaire avant utilisation)

La bibliothèque échoue fermée si les nouvelles règles ne sont pas publiées. Le code
n'ouvre pas automatiquement l'accès et aucun compte ne devient modérateur parce
qu'il affiche l'étiquette « fondateur ».

1. Dans **le projet Firebase existant**, sauvegarder les règles Realtime Database
   actives. Comparer ces règles à `database.rules.json` avant de publier la version
   intégrée. Ne pas écraser les règles d'un autre projet ou les modifications
   plus récentes non présentes dans le dépôt.
2. Publier les règles vérifiées dans Realtime Database → Rules. Puis ouvrir
   **Authentication → Users**, sélectionner l'utilisateur du fondateur avec son
   e-mail déjà vérifié et copier son UID exact (pas le mot de passe, pas le hash
   d'identité du jeu). La page Administration affiche également l'UID au fondateur
   vérifié en cas de rôle absent.
3. Dans **Realtime Database → Data**, créer au moyen de la console Firebase
   (pas depuis l'application) le nœud `libraryAdmins/<UID-exact>` avec la
   valeur booléenne `true`, pas le texte "true". Ne jamais rendre ce chemin
   accessible en écriture à un client. La console seule est le point
   d'administration de ce rôle; il faut supprimer la valeur pour le révoquer.
4. Se connecter comme fondateur vérifié et ouvrir Administration. Vérifier
   qu'une session ordinaire n'obtient ni menu de modération, ni lecture des
   demandes privées ou statistiques. Tester avec un petit quiz de démonstration
   : soumettre, contrôler toutes les questions/réponses, approuver et ouvrir
   depuis un autre appareil. Puis retirer ce quiz de démonstration. Ne publier
   aucun cours sans examen explicite.

Les règles ajoutées n'altèrent pas les permissions des parties existantes. Les
compteurs statistiques existants sont consultables uniquement par un modérateur
validé, via une requête bornée aux 14 dernières journées. Aucun accès aux mots de
passe, jetons, dossiers d'autres comptes, ni aux données individuelles des élèves.

## Expérience

- Une page unique avec recherche et catégories; les 100 derniers cours approuvés
  sont listés (sans leurs gros contenus). Le lien direct
  `?library=<id>` ouvre aussi un cours approuvé qui n'est pas dans cette liste.
- Un enseignant authentifié avec un e-mail vérifié propose **un cours à la fois**,
  choisit une catégorie et confirme ses droits et l'absence de données privées.
  Il peut consulter le dernier état (en attente, accepté, refusé ou retiré) et
  retirer une demande non examinée. Un nouvel envoi est possible après décision
  précédente avec un délai minimum de 15 secondes.
- La file privée ne contient que les métadonnées. Le contenu privé, borné, est
  chargé par le modérateur uniquement lorsqu'il ouvre la demande; l'approbation
  et le transfert public se font dans une seule mise à jour atomique. Un contenu
  refusé/retiré est supprimé. Un cours approuvé peut être signalé une fois par
  compte vérifié, puis dépublié par un modérateur. Les copies déjà téléchargées
  par d'autres personnes ne peuvent pas être rappelées.
- Le modérateur doit lire les réponses et explications, écouter l'audio entier,
  vérifier les droits et éviter les informations privées. Un filtre de texte
  bloque les liens, e-mails et balises HTML; les données sont validées et
  rendues en texte, jamais exécutées. **Ce n'est pas une IA de modération** :
  l'examen humain demeure indispensable, les utilisateurs peuvent tenter de
  contourner un filtre textuel.
- Les réglages permettent de fermer les nouvelles demandes côté serveur
  (par défaut ouvertes), ajouter une courte annonce publique, consulter les
  signalements et les agrégats anonymes. Les demandes antérieures peuvent
  toujours être examinées lorsqu'on ferme les envois.
- Quizzes : 1 à 100 questions, 250 000 caractères maximum, revalidation par le
  normaliseur du jeu; pas de fichier source ni de script. Toutes les bonnes
  réponses seront publiées : ne pas publier un contrôle confidentiel.
- AR : audio ≤ 4 Mio, ≤ 10 minutes, ≤ 600 gestes; seuls les sous-titres,
  minutages, audio et modèles du catalogue local sont transmis. Les fichiers GLB
  externes, URL, modèles personnalisés, source privée, prompts et script de
  voix sont exclus. Le fichier est vérifié au chargement et la durée est
  contrôlée avant approbation. Un cours public AR est copié localement pour le
  lecteur. Le moteur AR ne lance pas de recherche 3D automatique depuis la copie
  publique. Le cours local original de l'auteur est inchangé.
- Les limites protègent le stockage et le réseau, mais ne garantissent pas un
  coût nul à fort trafic : surveiller l'usage Firebase et modérer rapidement.
