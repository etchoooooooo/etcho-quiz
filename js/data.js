/* Etcho Quiz · données communes (plus de cours intégré : les quiz viennent de l'Atelier IA) */
const IMG = {logo:"./assets/logo.svg"}; // logo Etcho Quiz (degrés EQ)

const TYPELABEL = {zoom:"Zoom détective",num:"Calcul express",angle:"Cadran",sort:"Trie les cartes",spot:"Chasse aux erreurs",word:"Mot mystère",mcq:"Choix rapide",tf:"Vrai ou faux",order:"Remets dans l'ordre",match:"Relie",mix:"Mélange d'encres",slider:"Vise juste",tfset:"Rafale vrai/faux",errtext:"Chasse aux erreurs",text:"Réponse libre",poll:"Sondage"};

// plus de cours intégré : toutes les questions viennent des quiz créés dans l'Atelier IA
const QUESTIONS = [];
const QBY = {};              // questions jouables (remplies par registerQuiz)
const BUILTIN_IDS = new Set(); // gardé pour compatibilité : aucune question intégrée
const PLAY_ORDER = [];
