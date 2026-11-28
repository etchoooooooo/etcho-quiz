/* Etcho Quiz · configuration Firebase
   Colle ici l'objet "firebaseConfig" donné par la console Firebase
   (Paramètres du projet → Vos applications → application Web → Configuration du SDK → "Config").
   Ces valeurs ne sont pas secrètes : la sécurité vient des règles (fichier database.rules.json).
   Tant que la valeur est null, le jeu utilise PeerJS pour le multijoueur et garde les quiz dans le navigateur.

   Exemple :
   const FIREBASE_CONFIG = {
     apiKey: "AIza...",
     authDomain: "etcho-quiz.firebaseapp.com",
     databaseURL: "https://etcho-quiz-default-rtdb.europe-west1.firebasedatabase.app",
     projectId: "etcho-quiz",
     storageBucket: "etcho-quiz.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123"
   };
*/
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDvVTQ_-vEmAekXbbzJ72zB2tC_-Z0U0l0",
  authDomain: "etcho-quiz.firebaseapp.com",
  databaseURL: "https://etcho-quiz-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "etcho-quiz",
  storageBucket: "etcho-quiz.firebasestorage.app",
  messagingSenderId: "915569218666",
  appId: "1:915569218666:web:bce68f28eb82d8da5b2613"
};

/* App Check (protection contre les robots) : colle ici la CLÉ DU SITE reCAPTCHA v3 (publique)
   une fois l'App Check configuré dans la console Firebase (voir README, section « App Check »).
   Tant que la valeur est null, App Check est désactivé. */
const RECAPTCHA_SITE_KEY = null;
