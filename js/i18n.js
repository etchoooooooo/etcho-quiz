/* Etcho Quiz · interface en arabe
   Le jeu est écrit en français. En mode arabe, une couche de traduction remplace les textes de l'interface
   (boutons, menus, messages) au moment où ils s'affichent, et passe la page de droite à gauche.
   Le CONTENU des quiz (questions, réponses, explications, prénoms) n'est jamais traduit : voir I18N_SKIP.
   Pour ajouter une traduction : une ligne dans AR (texte exact) ou dans AR_PAT (texte avec nombres / prénoms). */

let LANG=(()=>{try{return localStorage.getItem("etcho_lang")==="ar"?"ar":"fr"}catch(e){return "fr"}})();

// zones de contenu à ne jamais traduire
const I18N_SKIP=[".pq",".qtext",".qhint",".hintline",".tile .sh~*",".ptiles .tile",".tiles .tile",".tfcard",".slot",".mrow",".pool",".st",".answer-box",
  ".explain",".seq",".etext",".rv",".qc-q",".qc-a",".qc-edit",".sortans",".pv",".wslot",".wtiles",".bin b",".flyer",".zoomgrid",".numdisp",".yr",".ticks",
  ".pchip",".row .nm",".hchip",".pod .nm",".climber","#f-src","#s-src",".myq .it>b",".as-ta","textarea","code",".swatch",".ink",".stlist","[data-noi18n]"].join(",");

const AR={
  "Mon compte":"حسابي",
  // barre, menu, pied de page
  "Quiz multijoueur en classe":"اختبار جماعي في القسم","Accueil":"الرئيسية","Créer un quiz avec l'IA":"أنشئ اختبارًا بالذكاء الاصطناعي",
  "Entraînement solo":"تدريب فردي","Rejoindre une partie":"الانضمام إلى لعبة","Créer une partie":"إنشاء لعبة","À propos":"من نحن",
  "Confidentialité":"الخصوصية","Quitter la partie ?":"مغادرة اللعبة؟","Oui, quitter":"نعم، غادر","Rester":"البقاء",
  "Tu ne pourras plus répondre aux questions.":"لن تستطيع الإجابة عن الأسئلة بعد الآن.","La partie s'arrêtera pour les stagiaires.":"ستتوقف اللعبة عند المتدربين.",
  "Son : activé":"الصوت: مفعّل","Son : coupé":"الصوت: مقطوع","Ouvrir le menu":"فتح القائمة","Fermer":"إغلاق","Menu":"القائمة","Son":"الصوت",
  "Activer ou couper le son":"تشغيل الصوت أو إيقافه","Plein écran":"ملء الشاشة",
  // accueil
  "Grimpe la montagne du":"اصعد جبل","savoir":"المعرفة",
  "Réponds juste et vite pour grimper plus haut que les autres. Transforme n'importe quel cours en quiz avec l'IA, puis joue en classe ou en solo.":"أجب بسرعة وبشكل صحيح لتصعد أعلى من الآخرين. حوّل أي درس إلى اختبار بالذكاء الاصطناعي، ثم العب في القسم أو وحدك.",
  "Aucun quiz pour l'instant":"لا يوجد اختبار بعد","Crée ton premier quiz à partir de n'importe quel cours : il apparaîtra ici.":"أنشئ أول اختبار لك من أي درس: سيظهر هنا.",
  "Mode sombre":"الوضع الداكن","Mode clair":"الوضع الفاتح","Changer de personnage":"تغيير الشخصية",
  "Je suis stagiaire":"أنا متدرّب","Rejoindre une partie avec le code du formateur":"انضم إلى لعبة برمز الأستاذ","Je suis formateur":"أنا أستاذ",
  "Créer une partie et l'afficher au vidéoprojecteur":"أنشئ لعبة واعرضها على جهاز العرض","S'entraîner contre 3 robots":"تدرّب ضد 3 روبوتات",
  "Transformer n'importe quel cours en quiz jouable":"حوّل أي درس إلى اختبار قابل للعب","Connexion au mode multijoueur…":"جارٍ الاتصال بوضع اللعب الجماعي…",
  "Le mode multijoueur n'est pas disponible ici (pas de connexion). Le mode entraînement fonctionne partout.":"وضع اللعب الجماعي غير متاح هنا (لا يوجد اتصال). التدريب الفردي يعمل في كل مكان.",
  // profil
  "← Retour":"→ رجوع","Code de la partie":"رمز اللعبة","Ton prénom":"اسمك","ex : Salma":"مثال: سلمى","Quiz":"الاختبار","Cours M102 (intégré)":"درس M102 (مدمج)",
  "Choisis ton personnage : il grimpera et t'encouragera !":"اختر شخصيتك: ستصعد معك وتشجّعك!","Le code contient 4 chiffres.":"الرمز يتكوّن من 4 أرقام.",
  "Écris ton prénom.":"اكتب اسمك.","C'est parti !":"هيا بنا!","Commencer l'entraînement":"ابدأ التدريب","Connexion…":"جارٍ الاتصال…",
  "Aucune partie ouverte avec ce code. Vérifie le code affiché au tableau.":"لا توجد لعبة مفتوحة بهذا الرمز. تحقق من الرمز المعروض على السبورة.",
  "Connexion impossible. Vérifie Internet et réessaie.":"تعذّر الاتصال. تحقق من الإنترنت وحاول مجددًا.",
  // attente, question, réponse
  "Tu es dans la partie !":"أنت داخل اللعبة!","Le formateur va lancer la course":"سيبدأ الأستاذ السباق قريبًا",
  "🔥 Enchaîne les bonnes réponses : ton écran chauffe du blanc au":"🔥 تابع الإجابات الصحيحة: شاشتك تسخن من الأبيض إلى","rouge":"الأحمر",
  ", et toute la classe le voit sur le grand écran !":"، والقسم كله يرى ذلك على الشاشة الكبيرة!","🎁 Plus ta série est chaude, plus tes":"🎁 كلما سخنت سلسلتك، صارت",
  "coffres":"صناديقك","sont puissants : bois → argent → or → légendaire":"أقوى: خشب ← فضة ← ذهب ← أسطوري","💡 Ton personnage a":"💡 شخصيتك تملك",
  "1 joker":"مساعدة واحدة","pour t'aider sur une question (−25 % des points)":"لتساعدك في سؤال (−25٪ من النقاط)",
  "🌨️ Avalanches, ⛈️ tempêtes, 🪝 grappins, 🛡️ boucliers… attention !":"🌨️ انهيارات، ⛈️ عواصف، 🪝 خطافات، 🛡️ دروع… انتبه!",
  "Prêts ?":"مستعدون؟","🛡️ Protégé":"🛡️ محمي","💡 Joker":"💡 مساعدة","💡 Joker utilisé":"💡 استُعملت المساعدة","Valider ✔":"تأكيد ✔","Temps écoulé ⏰":"انتهى الوقت ⏰",
  "Regarde l'écran du formateur…":"انظر إلى شاشة الأستاذ…","Réponse envoyée ✔":"أُرسلت الإجابة ✔","On attend les autres grimpeurs":"ننتظر باقي المتسلقين",
  "Voir la correction":"عرض التصحيح","Voir le classement 🏁":"عرض الترتيب 🏁","Question suivante ▶":"السؤال التالي ▶","Regarde l'écran : la montagne bouge !":"انظر إلى الشاشة: الجبل يتحرك!",
  "Pas de réponse…":"لا توجد إجابة…","Bravo ! 🎉":"أحسنت! 🎉","STREAK MAX ! 🔥":"أقصى سلسلة! 🔥","Presque ! 👍":"اقتربت! 👍","Raté… 😬":"خطأ… 😬",
  "Pas de coffre cette fois : réponds juste pour en gagner un !":"لا صندوق هذه المرة: أجب بشكل صحيح لتربح واحدًا!",
  "Course terminée !":"انتهى السباق!","Tu as atteint le sommet ! 🏔️":"وصلت إلى القمة! 🏔️","Ton récap":"ملخّصك","Rejouer 🔁":"العب مجددًا 🔁",
  "Bravo à tous ! Le formateur affiche le podium.":"أحسنتم جميعًا! الأستاذ يعرض منصة التتويج.","Astuce : glisse la carte ← faux · vrai →":"نصيحة: اسحب البطاقة ← خطأ · صح →",
  "✗ FAUX":"✗ خطأ","✓ VRAI":"✓ صح","VRAI":"صح","FAUX":"خطأ","ERREUR":"خطأ","ta réponse":"إجابتك","Ton mélange":"مزيجك","Vectoriel : reste net":"شعاعي: يبقى واضحًا",
  "Bitmap : on voit les pixels":"نقطي: تظهر البكسلات",
  // types de questions
  "Choix rapide":"اختيار سريع","Rafale vrai/faux":"صح أو خطأ متتالية","Remets dans l'ordre":"رتّب","Relie":"اربط","Trie les cartes":"صنّف البطاقات",
  "Mot mystère":"الكلمة الغامضة","Calcul express":"حساب سريع","Vise juste":"صوّب بدقة","Chasse aux erreurs":"اصطد الأخطاء","Zoom détective":"المكبّر",
  "Cadran":"القرص","Vrai ou faux":"صح أو خطأ","Mélange d'encres":"خلط الأحبار",
  // personnage (bulles)
  "Concentre-toi, tu gères !":"ركّز، أنت قادر!","Lis bien la question 👀":"اقرأ السؤال جيدًا 👀","Allez, on y va !":"هيا بنا!","Yallah, tu peux le faire !":"يلا، تقدر عليها!",
  "Respire… et réponds !":"تنفّس… وأجب!","Je crois en toi 💪":"أنا أثق بك 💪","Tu es chaud 🔥 garde le rythme !":"أنت في قمة التركيز 🔥 حافظ على الإيقاع!",
  "Encore une et on monte d'un cran !":"واحدة أخرى ونرتفع درجة!","Ne lâche rien, la série continue !":"لا تستسلم، السلسلة مستمرة!",
  "On est EN FEU 🔥🔥 ne t'arrête pas !":"نحن مشتعلون 🔥🔥 لا تتوقف!","Niveau max ! Montre-leur !":"المستوى الأقصى! أرِهم قدراتك!","Vite, vite ! ⏰":"بسرعة، بسرعة! ⏰",
  "Dernières secondes !":"الثواني الأخيرة!","Croisons les doigts 🤞":"لنتمنَّ الخير 🤞","Réponse envoyée ! On attend les autres…":"أُرسلت الإجابة! ننتظر الآخرين…",
  "J'ai un bon pressentiment…":"عندي شعور جيد…","Zwin bzaf ! Trop fort !":"زوين بزاف! رائع!","Excellent, on grimpe !":"ممتاز، نحن نصعد!",
  "Parfait, continue comme ça !":"ممتاز، واصل هكذا!","Presque ! Regarde la correction 👇":"اقتربت! انظر التصحيح 👇","Pas loin du tout !":"لم تكن بعيدًا أبدًا!",
  "Bien essayé, il manque un détail.":"محاولة جيدة، ينقص تفصيل صغير.","Ma3lich, la prochaine est pour toi !":"معليش، القادمة لك!","Pas grave, on apprend ! 💪":"لا بأس، نحن نتعلم! 💪",
  "On se relève et on continue !":"ننهض ونواصل!","Le temps a filé… on se rattrape !":"مرّ الوقت بسرعة… سنعوّض!","Bof… la prochaine sera meilleure !":"لا بأس… القادمة أفضل!",
  "Quelle tempête ! ⚡":"يا لها من عاصفة! ⚡","Direction le sommet ! 🚡":"نحو القمة! 🚡","Je garde ce joker pour toi 💡":"أحتفظ بهذه المساعدة لك 💡","Super cadeau ! 🎁":"هدية رائعة! 🎁",
  "On est EN FEU !! Le coffre légendaire t'attend 👑":"نحن مشتعلون!! الصندوق الأسطوري ينتظرك 👑","ON A ATTEINT LE SOMMET !! 🏔️":"وصلنا إلى القمة!! 🏔️",
  "Sur le podium, bravo à nous !":"على منصة التتويج، أحسنّا!","Belle course ! On fera encore mieux la prochaine fois 💪":"سباق جميل! سنفعل أفضل في المرة القادمة 💪",
  "J'ai retiré 2 mauvaises réponses !":"حذفت إجابتين خاطئتين!","Je range cette carte pour toi !":"رتّبت هذه البطاقة لك!","Je t'entoure une erreur !":"حدّدت لك خطأً!",
  "Je te donne les 2 premières lettres !":"أعطيك الحرفين الأولين!","Je zoome au maximum : regarde bien les bords !":"كبّرت إلى الأقصى: انظر جيدًا إلى الحواف!",
  "Je t'aide ! (−25 % des points)":"أساعدك! (−25٪ من النقاط)",
  // coffres
  "Coffre en bois":"صندوق خشبي","Coffre d'argent":"صندوق فضي","Coffre d'or":"صندوق ذهبي","Coffre légendaire":"صندوق أسطوري","Pépite d'or":"قطعة ذهب",
  "Jetpack ×2":"حقيبة طيران ×2","Super jetpack ×3":"حقيبة طيران خارقة ×3","Bouclier":"درع","Avalanche":"انهيار ثلجي","Grappin":"خطاف","Caillou":"حجر",
  "Téléphérique":"تلفريك","Tempête":"عاصفة","Joker":"مساعدة","Ta prochaine bonne réponse comptera double !":"إجابتك الصحيحة القادمة ستُحسب مضاعفة!",
  "Ta prochaine bonne réponse comptera TRIPLE !":"إجابتك الصحيحة القادمة ستُحسب ثلاث مرات!","Tu es protégé contre la prochaine attaque.":"أنت محمي من الهجوم القادم.",
  "+1 joker : ton personnage pourra t'aider sur une question !":"+1 مساعدة: ستساعدك شخصيتك في سؤال!","Pas de chance : juste un caillou.":"لا حظ: مجرد حجر.",
  // formateur
  "Source":"المصدر","Contenu (choisis une ou plusieurs parties)":"المحتوى (اختر جزءًا أو أكثر)","Historique":"التاريخ","Fabrication":"التصنيع",
  "Préparation des documents":"تحضير الوثائق","Rythme":"الإيقاع","⏱ 1 min par question":"⏱ دقيقة لكل سؤال","Selon la question":"حسب السؤال",
  "Détendu (+50 % de temps)":"مريح (+50٪ من الوقت)","Ouvrir la salle 🏔️":"افتح القاعة 🏔️","Ouverture…":"جارٍ الفتح…","Choisis au moins une partie":"اختر جزءًا واحدًا على الأقل",
  "Ce quiz est vide":"هذا الاختبار فارغ","CODE DE LA PARTIE":"رمز اللعبة","Ouvrez le même lien que cette page sur votre téléphone":"افتحوا نفس رابط هذه الصفحة على هواتفكم",
  "Touchez « Je suis stagiaire »":"اضغطوا «أنا متدرّب»","Entrez le code":"أدخلوا الرمز",", votre prénom et votre grimpeur":"، واسمكم وشخصيتكم",
  "Lancer la course ▶":"ابدأ السباق ▶","Au camp de base":"في المخيم","En attente des grimpeurs":"في انتظار المتسلقين","Révéler ⏭":"كشف الإجابة ⏭","Réponses":"الإجابات",
  "Les bonnes réponses ouvrent des coffres… 🎁":"الإجابات الصحيحة تفتح صناديق… 🎁","Aucun joueur":"لا يوجد لاعبون","Podium final 🏁":"منصة التتويج 🏁",
  "Qui atteint le sommet ?":"من سيصل إلى القمة؟","Nouvelle partie 🔁":"لعبة جديدة 🔁","📌 Points à revoir ensemble":"📌 نقاط نراجعها معًا","🔥 Séries en cours":"🔥 السلاسل الجارية",
  "📱 Remettez les cartes dans l'ordre sur votre téléphone":"📱 رتّبوا البطاقات على هواتفكم","📱 Quelles encres faut-il mélanger ?":"📱 أي الأحبار يجب خلطها؟",
  "📱 Vrai ou faux ? Répondez sur votre téléphone":"📱 صح أو خطأ؟ أجيبوا على هواتفكم","📱 Tapez votre réponse sur le clavier du téléphone":"📱 اكتبوا إجابتكم على لوحة مفاتيح الهاتف",
  "📱 Tournez le cadran sur votre téléphone.":"📱 أديروا القرص على هواتفكم.","📱 Estimez le pourcentage de surface encrée sur votre téléphone":"📱 قدّروا نسبة المساحة المطبوعة على هواتفكم",
  "📱 Touchez les 3 erreurs sur votre téléphone.":"📱 المسوا الأخطاء الثلاثة على هواتفكم.","Le trait rose = marge de sécurité.":"الخط الوردي = هامش الأمان.",
  "Les traits aux coins = traits de coupe.":"الخطوط في الزوايا = علامات القص.","📱 Visez la bonne année : plus vous êtes proches, plus vous grimpez":"📱 صوّبوا نحو السنة الصحيحة: كلما اقتربتم صعدتم أكثر",
  "📱 Visez la bonne valeur : plus vous êtes proches, plus vous grimpez":"📱 صوّبوا نحو القيمة الصحيحة: كلما اقتربتم صعدتم أكثر",
  "📱 Deux images identiques… en apparence. Zoomez sur votre téléphone pour trouver le bitmap !":"📱 صورتان متطابقتان… في الظاهر. كبّروا على هواتفكم لتجدوا الصورة النقطية!",
  "Rappel : chaque couleur a son angle de trame pour éviter le moirage.":"تذكير: لكل لون زاوية تنقيط لتفادي التموّج.","Quiz IA":"اختبار بالذكاء الاصطناعي",
  // atelier IA
  "← Accueil":"→ الرئيسية","✨ Créer un quiz avec l'IA":"✨ أنشئ اختبارًا بالذكاء الاصطناعي","Le cours":"الدرس","Réglages":"الإعدادات","Consigne":"التعليمة","Réponse":"الإجابة",
  "Aperçu":"المعاينة","Glisse ton fichier ici ou":"اسحب ملفك هنا أو","choisis un fichier":"اختر ملفًا","PowerPoint (.pptx), PDF, Word (.docx) ou texte (.txt)":"PowerPoint ‏(.pptx) أو PDF أو Word ‏(.docx) أو نص (.txt)",
  "… ou colle ici le texte du cours":"… أو الصق هنا نص الدرس","Titre du quiz":"عنوان الاختبار","Nombre de questions":"عدد الأسئلة","Niveau":"المستوى","Facile":"سهل","Moyen":"متوسط","Difficile":"صعب",
  "Types de questions à inclure":"أنواع الأسئلة المطلوبة","Consigne pour l'IA":"التعليمة للذكاء الاصطناعي",
  "Copie la consigne, colle-la dans un chatbot gratuit, attends la réponse complète, puis copie toute sa réponse.":"انسخ التعليمة، والصقها في روبوت محادثة مجاني، وانتظر الإجابة كاملة، ثم انسخ إجابته كلها.",
  "📋 Copier la consigne":"📋 انسخ التعليمة","Réponse de l'IA":"إجابة الذكاء الاصطناعي","Colle ici la réponse de l'IA":"الصق هنا إجابة الذكاء الاصطناعي","Importer":"استيراد",
  "Aperçu et édition":"المعاينة والتعديل","📚 Mes quiz":"📚 اختباراتي","Titre":"العنوان","▶ Tester en solo":"▶ جرّب فرديًا","💾 Enregistrer":"💾 حفظ","🏔️ Lancer une partie":"🏔️ ابدأ لعبة",
  "Importe la réponse de l'IA (étape 4) ou ouvre un quiz de « Mes quiz » : les questions apparaîtront ici.":"استورد إجابة الذكاء الاصطناعي (الخطوة 4) أو افتح اختبارًا من «اختباراتي»: ستظهر الأسئلة هنا.",
  "Le mode multijoueur n'est pas disponible ici (pas de connexion) : le test en solo marche partout.":"اللعب الجماعي غير متاح هنا (لا يوجد اتصال): التجربة الفردية تعمل في كل مكان.",
  "💾 Tes quiz sont enregistrés dans ce navigateur. Pense à les télécharger en .json pour les garder.":"💾 اختباراتك محفوظة في هذا المتصفح. حمّلها بصيغة ‎.json للاحتفاظ بها.",
  "☁️ Connecte-toi pour retrouver tes quiz sur tous tes appareils.":"☁️ سجّل الدخول لتجد اختباراتك على كل أجهزتك.","Se connecter avec Google":"تسجيل الدخول بـ Google",
  "↻ Synchroniser":"↻ مزامنة","Se déconnecter":"تسجيل الخروج","Supprimer définitivement ?":"حذف نهائي؟","Oui, supprimer":"نعم، احذف","Annuler":"إلغاء","Ouvrir":"فتح",
  "Dupliquer":"نسخ","⬇ Télécharger .json":"⬇ تحميل ‎.json","🗑 Supprimer":"🗑 حذف","Aucun quiz enregistré pour l'instant.":"لا توجد اختبارات محفوظة بعد.","⬆ Importer .json":"⬆ استيراد ‎.json",
  "Question":"السؤال","Explication":"الشرح","Durée (s)":"المدة (ث)","Diapo / page":"الشريحة / الصفحة","✔ Enregistrer la question":"✔ حفظ السؤال","Modifier":"تعديل","Monter":"أعلى",
  "Descendre":"أسفل","Supprimer":"حذف","Quiz enregistré ✔":"حُفظ الاختبار ✔","Quiz dupliqué ✔":"نُسخ الاختبار ✔","Quiz supprimé":"حُذف الاختبار","Quiz synchronisés ✔":"تمت مزامنة الاختبارات ✔",
  "Salam ! Colle ton cours ou dépose un fichier, ana m3ak 💪":"السلام! الصق درسك أو ضع ملفًا، أنا معك 💪","Je lis ton fichier… chwiya sbar ⏳":"أقرأ ملفك… شوية صبر ⏳",
  "Copié ! Colle-la dans ChatGPT, Gemini ou Claude, puis reviens avec la réponse. Yallah !":"نُسخت! الصقها في ChatGPT أو Gemini أو Claude، ثم ارجع بالإجابة. يلا!",
  "Hmm, je n'arrive pas à lire cette réponse. Copie bien TOUTE la réponse de l'IA.":"همم، لا أستطيع قراءة هذه الإجابة. انسخ إجابة الذكاء الاصطناعي كلها.",
  "C'est enregistré ! Tu le retrouves dans « Mes quiz ».":"تم الحفظ! ستجده في «اختباراتي».","Question modifiée, top !":"عُدّل السؤال، ممتاز!",
  "Il me faut le cours d'abord 😉":"أحتاج الدرس أولًا 😉","Ajoute d'abord le cours (étape 1).":"أضف الدرس أولًا (الخطوة 1).",
  "Garde au moins un type de question, sinon pas de quiz 😅":"احتفظ بنوع واحد من الأسئلة على الأقل، وإلا فلا اختبار 😅",
  "Colle d'abord la réponse de l'IA dans la zone ci-dessus.":"الصق أولًا إجابة الذكاء الاصطناعي في الخانة أعلاه.",
  "Touche la bonne réponse":"المس الإجابة الصحيحة","Vrai ou faux ? Réponds vite à chaque affirmation":"صح أو خطأ؟ أجب بسرعة عن كل عبارة","Touche les cartes dans le bon ordre":"المس البطاقات بالترتيب الصحيح",
  "Touche un élément, puis ce qui lui correspond":"المس عنصرًا، ثم ما يقابله","Une carte à la fois : touche la bonne catégorie":"بطاقة واحدة في كل مرة: المس الفئة الصحيحة",
  "Touche les lettres dans l'ordre":"المس الحروف بالترتيب","Tape ta réponse sur le clavier":"اكتب إجابتك على لوحة المفاتيح","Fais glisser le curseur sur la bonne valeur":"حرّك المؤشر إلى القيمة الصحيحة",
  "Touche les 3 mots faux dans le texte":"المس الكلمات الثلاث الخاطئة في النص",
  // équipes, résultats, QR, partage, images
  "Mode de jeu":"نمط اللعب","👤 Chacun pour soi":"👤 كل واحد لنفسه","2 équipes":"فريقان","3 équipes":"3 فرق","4 équipes":"4 فرق",
  "🏁 Classement des équipes":"🏁 ترتيب الفرق","Score moyen par joueur":"متوسط النقاط لكل لاعب","Violets":"البنفسجيون","Roses":"الورديون","Bleus":"الزرق","Oranges":"البرتقاليون",
  "📊 Résultats":"📊 النتائج","Résultats":"النتائج","📊 Résultats des parties":"📊 نتائج الألعاب","Pas encore de résultats":"لا توجد نتائج بعد",
  "Les résultats apparaissent ici à la fin de chaque partie en classe.":"تظهر النتائج هنا في نهاية كل لعبة في القسم.","Voir":"عرض","⬇ Excel":"⬇ إكسل",
  "⬇ Télécharger pour Excel":"⬇ تحميل لإكسل","Points à revoir":"نقاط للمراجعة","Stagiaires × questions":"المتدربون × الأسئلة","Questions":"الأسئلة","Prénom":"الاسم",
  "Équipe":"الفريق","Score":"النقاط","Réussite":"النجاح","Tous les résultats":"كل النتائج","Supprimer ?":"حذف؟","Fichier Excel téléchargé ✔":"تم تحميل ملف إكسل ✔",
  "Scannez le QR code avec l'appareil photo du téléphone":"امسحوا رمز QR بكاميرا الهاتف","Ou ouvrez ce site et touchez « Je suis stagiaire », puis entrez le code":"أو افتحوا هذا الموقع، والمسوا «أنا متدرّب»، ثم أدخلوا الرمز",
  "Choisissez votre prénom et votre grimpeur":"اختاروا اسمكم وشخصيتكم","QR code pour rejoindre la partie":"رمز QR للانضمام إلى اللعبة",
  "🔗 Partager":"🔗 مشاركة","📋 Copier":"📋 نسخ","Partager…":"مشاركة…","Lien copié ✔":"نُسخ الرابط ✔","📥 Quiz partagé avec toi":"📥 اختبار شاركه معك أحدهم",
  "Ajouter à mes quiz":"أضفه إلى اختباراتي","Ignorer":"تجاهل","Quiz ajouté à « Mes quiz » ✔":"أُضيف الاختبار إلى «اختباراتي» ✔","Lien de partage":"رابط المشاركة",
  "Langue du quiz":"لغة الاختبار","Français":"الفرنسية","Choisis au moins un type de question":"اختر نوعًا واحدًا على الأقل من الأسئلة",
  "Choisis au moins un type de question utilisable dans cette langue.":"اختر نوعًا واحدًا على الأقل يناسب هذه اللغة.",
  // reprise, pause, verrouillage, exclusion, connexion, accueil, réglages, atelier
  "⏯ Une partie est en cours":"⏯ هناك لعبة جارية","Reprendre":"استئناف","Terminer":"إنهاء","Rejoindre à nouveau":"الانضمام من جديد","Non merci":"لا، شكرًا",
  "Reprise…":"جارٍ الاستئناف…","Partie reprise ✔ Les stagiaires reviennent automatiquement.":"استؤنفت اللعبة ✔ سيعود المتدربون تلقائيًا.",
  "Connexion en cours, réessaie dans un instant…":"الاتصال جارٍ، أعد المحاولة بعد لحظة…","salle d'attente":"قاعة الانتظار","podium":"منصة التتويج",
  "⏸ Pause":"⏸ إيقاف مؤقت","▶ Reprendre":"▶ استئناف","⏸ Partie en pause · le chrono est arrêté":"⏸ اللعبة متوقفة · المؤقت متوقف","Pause":"توقف",
  "Le formateur a mis la partie en pause":"أوقف الأستاذ اللعبة مؤقتًا","🔒 Partie verrouillée : plus personne ne peut entrer":"🔒 اللعبة مقفلة: لا يمكن لأحد الدخول",
  "🔓 Partie ouverte":"🔓 اللعبة مفتوحة","Partie verrouillée : personne ne peut plus entrer":"اللعبة مقفلة: لا يمكن لأحد الدخول","Partie ouverte : cliquer pour verrouiller":"اللعبة مفتوحة: اضغط للقفل",
  "Verrouiller ou ouvrir la partie":"قفل اللعبة أو فتحها","🔒 La partie est verrouillée par le formateur : impossible d'entrer.":"🔒 أقفل الأستاذ اللعبة: لا يمكن الدخول.",
  "Exclure":"إخراج","Le formateur t'a retiré de la partie":"أخرجك الأستاذ من اللعبة","Choisis un prénom correct si tu veux rejouer.":"اختر اسمًا لائقًا إذا أردت اللعب من جديد.",
  "Ce prénom n'est pas accepté. Choisis-en un autre.":"هذا الاسم غير مقبول. اختر اسمًا آخر.","📡 Connexion perdue… reconnexion en cours":"📡 انقطع الاتصال… جارٍ إعادة الاتصال",
  "Ce téléphone n'est pas connecté à Internet. Active le Wi-Fi ou les données mobiles.":"هذا الهاتف غير متصل بالإنترنت. فعّل الواي فاي أو بيانات الهاتف.",
  "Aucune partie ouverte avec ce code. Vérifie le code affiché au tableau : la partie est peut-être terminée.":"لا توجد لعبة بهذا الرمز. تحقق من الرمز على السبورة: ربما انتهت اللعبة.",
  "Le réseau ne répond pas. Sur le Wi-Fi de l'école, essaie avec les données mobiles (4G).":"الشبكة لا تستجيب. إذا كنت على واي فاي المدرسة، جرّب بيانات الهاتف (4G).",
  "👋 Bienvenue sur Etcho Quiz !":"👋 مرحبًا بك في Etcho Quiz!","Crée un quiz":"أنشئ اختبارًا","à partir de ton cours avec l'IA (2 minutes)":"من درسك بالذكاء الاصطناعي (دقيقتان)",
  "Ouvre une partie":"افتح لعبة","et affiche-la au vidéoprojecteur":"واعرضها على جهاز العرض","Les stagiaires scannent le QR code":"المتدربون يمسحون رمز QR",
  "et jouent sur leur téléphone":"ويلعبون على هواتفهم","✨ Créer mon premier quiz":"✨ أنشئ أول اختبار لي","J'ai compris":"فهمت",
  "Effets sonores : oui":"المؤثرات الصوتية: نعم","Effets sonores : non":"المؤثرات الصوتية: لا","Musique : oui":"الموسيقى: نعم","Musique : non":"الموسيقى: لا",
  "🔉 Volume":"🔉 مستوى الصوت","Volume":"مستوى الصوت","Texte plus grand":"نص أكبر","Texte normal":"نص عادي","Question supprimée":"حُذف السؤال","↩ Annuler":"↩ تراجع",
  "✔ enregistré":"✔ محفوظ","pas encore enregistré":"غير محفوظ بعد",
  // personnages
  "Goutte":"قطرة","Pixel":"بكسل","Crayon":"قلم","Bulle":"فقاعة","Rouleau":"أسطوانة","Feuille":"ورقة","Kéo":"كيو","Tampon":"ختم",
  "Une goutte d'encre cyan, rapide comme l'éclair":"قطرة حبر زرقاء، سريعة كالبرق","Un petit robot qui adore les calculs":"روبوت صغير يحب الحساب",
  "Un crayon créatif, toujours prêt à dessiner":"قلم مبدع، مستعد دائمًا للرسم","Une bulle magenta pleine de bonne humeur":"فقاعة أرجوانية مليئة بالمرح",
  "Un rouleau encreur qui ne lâche jamais rien":"أسطوانة حبر لا تستسلم أبدًا","Une feuille calme qui retient tout":"ورقة هادئة تحفظ كل شيء",
  "K comme Key : le noir de la quadri, mystérieux":"K مثل Key: الأسود الغامض في الطباعة الرباعية","Un tampon qui laisse sa marque partout":"ختم يترك بصمته في كل مكان",
  // chaleur de la série
  "Série : 0":"السلسلة: 0","🔥 Ça chauffe":"🔥 بدأت تسخن","🔥 Chaud":"🔥 ساخن","🔥 Brûlant":"🔥 حارق","🔥 Incandescent":"🔥 متوهّج","🔥 EN FEU":"🔥 مشتعل",
  "Ça chauffe":"بدأت تسخن","Chaud":"ساخن","Brûlant":"حارق","Incandescent":"متوهّج","EN FEU":"مشتعل"};

// textes avec nombres ou prénoms
const AR_PAT=[
  [/^Question (\d+)\/(\d+) · (.+)$/,(m,a,b,c)=>`السؤال ${a}/${b} · ${trAr(c)||c}`],
  [/^Question (\d+) \/ (\d+)$/,(m,a,b)=>`السؤال ${a} / ${b}`],
  [/^Question (\d+)$/,(m,a)=>`السؤال ${a}`],
  [/^(\d+) s$/,(m,a)=>`${a} ث`],
  [/^(\d+)\/(\d+) ont répondu$/,(m,a,b)=>`أجاب ${a} من ${b}`],
  [/^(\d+) grimpeurs? au camp de base$/,(m,a)=>`${a} في المخيم`],
  [/^(\d+) connectés?$/,(m,a)=>`${a} متصل`],
  [/^(\d+) questions · environ (\d+) min$/,(m,a,b)=>`${a} سؤال · حوالي ${b} دقيقة`],
  [/^\+(\d+) pts(.*)$/,(m,a,b)=>`+${a} نقطة${b}`],
  [/^(\d+) pts$/,(m,a)=>`${a} نقطة`],
  [/^(\d+) points$/,(m,a)=>`${a} نقطة`],
  [/^(\d+)(?:er|e) sur (\d+) · (\d+) pts$/,(m,a,b,c)=>`المرتبة ${a} من ${b} · ${c} نقطة`],
  [/^(\d+)(?:er|e) \/ (\d+)$/,(m,a,b)=>`المرتبة ${a} / ${b}`],
  [/^🔥 Meilleure série : (\d+)$/,(m,a)=>`🔥 أفضل سلسلة: ${a}`],
  [/^🔥 Série de (\d+) : \+(\d+) bonus$/,(m,a,b)=>`🔥 سلسلة ${a}: +${b} مكافأة`],
  [/^(\d+) % de réussite$/,(m,a)=>`نسبة النجاح ${a}٪`],
  [/^CODE (\d+)$/,(m,a)=>`الرمز ${a}`],
  [/^Partie (\d) · (.+)$/,(m,a,b)=>`الجزء ${a} · ${trAr(b)||b}`],
  [/^Partie (\d)$/,(m,a)=>`الجزء ${a}`],
  [/^Diapo (\d+)(?: du cours)?$/,(m,a)=>`الشريحة ${a}`],
  [/^Salut (.+) ! On grimpe ensemble \?$/,(m,n)=>`مرحبًا ${n}! نصعد معًا؟`],
  [/^Prêt·e (.+) \? Moi je suis chaud !$/,(m,n)=>`مستعد يا ${n}؟ أنا متحمّس!`],
  [/^Yallah (.+), on va tout donner !$/,(m,n)=>`يلا يا ${n}، سنعطي كل ما عندنا!`],
  [/^Notre série de (\d+) s'arrête… on la relance \?$/,(m,a)=>`توقفت سلسلتنا عند ${a}… نعيدها؟`],
  [/^Oh non, la série de (\d+) est tombée ! On repart !$/,(m,a)=>`للأسف، سقطت سلسلة ${a}! ننطلق من جديد!`],
  [/^Niveau (.+) débloqué ! 🔥$/,(m,a)=>`فُتح مستوى ${a}! 🔥`],
  [/^(👑|🎁) (.+) ! Choisis-en un$/,(m,a,b)=>`${a} ${trAr(b)||b}! اختر واحدًا`],
  [/^Ouverture du (.+)…$/,(m,a)=>`فتح ${trAr(a.charAt(0).toUpperCase()+a.slice(1))||a}…`],
  [/^Ta série de (\d+) rend tes coffres plus puissants$/,(m,a)=>`سلسلتك ${a} تجعل صناديقك أقوى`],
  [/^\+(\d+) points !$/,(m,a)=>`+${a} نقطة!`],
  [/^Le téléphérique te monte de (\d+) points !$/,(m,a)=>`التلفريك يرفعك ${a} نقطة!`],
  [/^Tu prends (\d+) points à (.+) !$/,(m,a,b)=>`تأخذ ${a} نقطة من ${b}!`],
  [/^(.+) glisse de (\d+) points !$/,(m,a,b)=>`${a} ينزلق ${b} نقطة!`],
  [/^(\d+) questions? importées?(.*)$/,(m,a,b)=>`استُورد ${a} سؤال${b?" "+b:""}`],
  [/^(\d+) questions · (.+)$/,(m,a,b)=>`${a} سؤال · ${b}`],
  [/^(\d[\d\s ]*) caractères(.*)$/,(m,a,b)=>`${a} حرف${b?" "+b:""}`],
  [/^Répartition demandée : (.+?)( · « Mot mystère » n'est pas proposé en arabe \(lettres latines\))?$/,(m,a,b)=>`التوزيع المطلوب: ${a}${b?" · «الكلمة الغامضة» غير متاحة بالعربية (حروف لاتينية)":""}`],
  [/^🔥 (\d+) · (.+)$/,(m,a,b)=>`🔥 ${a} · ${trAr(b)||b}`],
  // fil des événements (coffres) : un emoji peut précéder le message
  [/^(\S+ )?(.+?) trouve une pépite : \+(\d+)$/,(m,e,a,v)=>`${e||""}${a} وجد قطعة ذهب: +${v}`],
  [/^(\S+ )?(.+?) lance un grappin sur (.+?) et lui prend (\d+)$/,(m,e,a,b,v)=>`${e||""}${a} رمى خطافًا على ${b} وأخذ منه ${v}`],
  [/^(\S+ )?Le grappin de (.+?) rebondit sur le bouclier de (.+?) !$/,(m,e,a,b)=>`${e||""}ارتد خطاف ${a} عن درع ${b}!`],
  [/^(\S+ )?(.+?) s'équipe d'un jetpack \(×2 au prochain coup\)$/,(m,e,a)=>`${e||""}${a} يلبس حقيبة طيران (×2 في الإجابة القادمة)`],
  [/^(\S+ )?(.+?) s'équipe d'un super jetpack \(×3 !\)$/,(m,e,a)=>`${e||""}${a} يلبس حقيبة طيران خارقة (×3!)`],
  [/^(\S+ )?(.+?) se protège avec un bouclier$/,(m,e,a)=>`${e||""}${a} يحمي نفسه بدرع`],
  [/^(\S+ )?(.+?) déclenche une avalanche sur (.+?) : −(\d+)$/,(m,e,a,b,v)=>`${e||""}${a} يُطلق انهيارًا ثلجيًا على ${b}: −${v}`],
  [/^(\S+ )?(.+?) déclenche une avalanche… bloquée par le bouclier de (.+?) !$/,(m,e,a,b)=>`${e||""}${a} يُطلق انهيارًا… أوقفه درع ${b}!`],
  [/^(\S+ )?(.+?) prend le téléphérique : \+(\d+) !$/,(m,e,a,v)=>`${e||""}${a} يركب التلفريك: +${v}!`],
  [/^(\S+ )?⚡ (.+?) déclenche une TEMPÊTE sur (\d+) grimpeurs? : −(\d+) chacun !$/,(m,e,a,n,v)=>`${e||""}⚡ ${a} يُطلق عاصفة على ${n} متسلق: −${v} لكل واحد!`],
  [/^(\S+ )?(.+?) gagne un joker$/,(m,e,a)=>`${e||""}${a} يربح مساعدة`],
  [/^(\S+ )?(.+?) ouvre un coffre… un caillou !$/,(m,e,a)=>`${e||""}${a} يفتح صندوقًا… حجر!`],
  [/^(\S+ )?Avalanche sur (.+?)… mais son bouclier l'a protégé !$/,(m,e,a)=>`${e||""}انهيار على ${a}… لكن درعه حماه!`],
  [/^(\S+ )?Grappin sur (.+?)… bloqué par son bouclier !$/,(m,e,a)=>`${e||""}خطاف على ${a}… أوقفه درعه!`],
  [/^(\S+ )?Tempête sur (\d+) grimpeurs? devant toi \(−(\d+) chacun\) !$/,(m,e,n,v)=>`${e||""}عاصفة على ${n} متسلق أمامك (−${v} لكل واحد)!`],
  [/^🎁 Coffres ouverts : (\d+)\/(\d+)$/,(m,a,b)=>`🎁 صناديق مفتوحة: ${a}/${b}`],
  [/^Série de (\d+)$/,(m,a)=>`سلسلة ${a}`],[/^STREAK MAX$/,()=>"أقصى سلسلة"],
  [/^(.+?) enchaîne (\d+) bonnes réponses !$/,(m,a,n)=>`${a} يحقق ${n} إجابات صحيحة متتالية!`],
  [/^(.+?) est EN FEU !$/,(m,a)=>`${a} مشتعل!`],
  [/^(.+?) atteint le sommet ! 🏔️$/,(m,a)=>`${a} يصل إلى القمة! 🏔️`],
  [/^📱 (\d+) cartes à trier sur votre téléphone, le plus vite possible !$/,(m,n)=>`📱 ${n} بطاقات للتصنيف على هواتفكم، بأسرع ما يمكن!`],
  [/^📱 (\d+) lettres à remettre dans l'ordre \(attention aux lettres pièges !\)$/,(m,n)=>`📱 ${n} حروف للترتيب (انتبهوا للحروف الخادعة!)`],
  [/^📱 Trouvez les (\d+) mots faux sur votre téléphone$/,(m,n)=>`📱 اعثروا على الكلمات الخاطئة (${n}) على هواتفكم`],
  [/^(\d+) \/ (\d+) mots marqués · touche un mot marqué pour l'enlever$/,(m,a,b)=>`${a} / ${b} كلمات محدّدة · المس كلمة محدّدة لإزالتها`],
  [/^(\d+) \/ (\d+) erreurs marquées · touche une zone marquée pour l'enlever$/,(m,a,b)=>`${a} / ${b} أخطاء محدّدة · المس منطقة محدّدة لإزالتها`],
  [/^Réponses de la classe :$/,()=>"إجابات القسم:"],
  [/^Moyenne de la classe : (.+?) · (\d+) pile dans le mille$/,(m,a,n)=>`معدل القسم: ${a} · ${n} في الهدف تمامًا`],
  [/^record 🔥(\d+)$/,(m,a)=>`الرقم القياسي 🔥${a}`],
  [/^Équipe (.+)$/,(m,a)=>`فريق ${trAr(a)||a}`],
  [/^(\d+) joueurs?$/,(m,a)=>`${a} لاعب`],
  [/^Code (\d+) · (.+)$/,(m,a,b)=>`الرمز ${a} · ${trAr(b)||b.replace(/^question (\d+)\/(\d+)$/,"السؤال $1/$2")}`],
  [/^🎒 Tu étais dans la partie (\d+)$/,(m,a)=>`🎒 كنت في اللعبة ${a}`],
  [/^(.+) a été exclu de la partie$/,(m,a)=>`أُخرج ${a} من اللعبة`],
  [/^Exclure (.+)$/,(m,a)=>`إخراج ${a}`],
  [/^(\d+) questions? importées?, (\d+) ignorées? \((.+)\)(.*)$/,(m,a,b,c,d)=>`استُورد ${a} سؤال، وتُجوهل ${b} (${c})${d?" "+d:""}`],
  [/^(\d+) questions · environ (\d+) min · (.+)$/,(m,a,b,c)=>`${a} سؤال · حوالي ${b} دقيقة · ${trAr(c.replace(/^✔ /,"✔ "))||c}`],
  [/^✔ Consigne copiée \((.+) caractères\)\. Colle-la dans le chatbot avec Ctrl\+V\.$/,(m,a)=>`✔ نُسخت التعليمة (${a} حرف). الصقها في روبوت المحادثة بـ Ctrl+V.`],
  [/^Visez (.+)$/,null]];

function trAr(s){const k=String(s).replace(/\s+/g," ").trim();if(!k)return null;if(AR[k])return AR[k];
  for(const [re,f] of AR_PAT){if(!f)continue;const m=k.match(re);if(m)return f(...m)}return null}

const I18N_ORIG=new WeakMap();const I18N_ATTRS=["placeholder","title","aria-label"];
function i18nText(n){const p=n.parentElement;if(!p||p.closest(I18N_SKIP)||p.closest("script,style"))return;
  const orig=I18N_ORIG.has(n)?I18N_ORIG.get(n):n.data;const t=trAr(orig);if(t==null)return;
  if(!I18N_ORIG.has(n))I18N_ORIG.set(n,n.data);const nv=orig.match(/^\s*/)[0]+t+orig.match(/\s*$/)[0];if(n.data!==nv)n.data=nv}
function i18nEl(el){if(el.nodeType===3){i18nText(el);return}if(el.nodeType!==1||el.closest(I18N_SKIP))return;
  for(const a of I18N_ATTRS){const v=el.getAttribute&&el.getAttribute(a);if(v){const o=el.getAttribute("data-fr-"+a)||v;const t=trAr(o);if(t){el.setAttribute("data-fr-"+a,o);el.setAttribute(a,t)}}}
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n;
  while((n=w.nextNode())){if(n.nodeType===3)i18nText(n);else for(const a of I18N_ATTRS){const v=n.getAttribute(a);if(v&&!n.closest(I18N_SKIP)){const o=n.getAttribute("data-fr-"+a)||v;const t=trAr(o);if(t){n.setAttribute("data-fr-"+a,o);n.setAttribute(a,t)}}}}}
function i18nRevert(){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(I18N_ORIG.has(n)){n.data=I18N_ORIG.get(n);I18N_ORIG.delete(n)}}
  document.querySelectorAll("[data-fr-placeholder],[data-fr-title],[data-fr-aria-label]").forEach(el=>{for(const a of I18N_ATTRS){const o=el.getAttribute("data-fr-"+a);if(o!=null){el.setAttribute(a,o);el.removeAttribute("data-fr-"+a)}}})}
let I18N_OBS=null;
function applyLang(){const ar=LANG==="ar",h=document.documentElement;h.lang=ar?"ar":"fr";h.dir=ar?"rtl":"ltr";
  if(ar&&!document.getElementById("ar-fonts")){const l=document.createElement("link");l.id="ar-fonts";l.rel="stylesheet";
    l.href="https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@600;800&family=Cairo:wght@600;700;800&display=swap";document.head.appendChild(l)}
  if(!document.body)return;
  if(ar){i18nEl(document.body);if(!I18N_OBS){I18N_OBS=new MutationObserver(ms=>{if(LANG!=="ar")return;for(const m of ms)for(const n of m.addedNodes)i18nEl(n)});
      I18N_OBS.observe(document.body,{childList:true,subtree:true})}}
  else i18nRevert()}
function setLang(l){LANG=l==="ar"?"ar":"fr";try{localStorage.setItem("etcho_lang",LANG)}catch(e){}applyLang()}
if(document.body)applyLang();else document.addEventListener("DOMContentLoaded",applyLang);

/* ---- nouveautés : réponse libre, sondage, points doubles, lecture à voix haute, devoirs, pseudo 🎲 ---- */
Object.assign(AR,{
  "Réponse libre":"إجابة حرّة","Sondage":"استطلاع رأي","×2 points":"×2 نقاط","×2":"×2","🔈 Lire":"🔈 اقرأ","Lire la question à voix haute":"قراءة السؤال بصوت عالٍ","Lire à voix haute":"قراءة بصوت عالٍ",
  "🔀 Mélanger l'ordre des questions":"🔀 خلط ترتيب الأسئلة","ou":"أو","📝 Donner en devoir (chacun à son rythme, avec date limite)":"📝 إعطاؤه كواجب منزلي (كلٌّ بإيقاعه، مع موعد نهائي)",
  "Écris ta réponse…":"اكتب إجابتك…","🗳️ Sondage : pas de bonne ou de mauvaise réponse":"🗳️ استطلاع: لا توجد إجابة صحيحة أو خاطئة","📱 Écrivez votre réponse sur votre téléphone":"📱 اكتبوا إجابتكم على هواتفكم",
  "🗳️ Sondage : votez sur votre téléphone":"🗳️ استطلاع: صوّتوا على هواتفكم","Merci pour ton vote ! 🗳️":"شكرًا على تصويتك! 🗳️","Pas de vote…":"لا يوجد تصويت…","Sondage : pas de points":"استطلاع: بدون نقاط",
  "Ton avis compte !":"رأيك مهم!","Regarde l'écran : les résultats du sondage s'affichent !":"انظر إلى الشاشة: نتائج الاستطلاع تظهر!","🗳️ Sondage : toutes les réponses comptent":"🗳️ استطلاع: كل الإجابات مقبولة",
  "Ton récap":"ملخّصك","Pseudo au hasard":"اسم مستعار عشوائي",
  "📝 Donner en devoir":"📝 إعطاؤه كواجب منزلي","Les stagiaires ouvrent le lien et font le quiz chacun à son rythme (sans robots, 1 minute par question), avant la date limite. Tu retrouves leurs résultats dans 📊 Résultats.":"يفتح المتدربون الرابط ويحلّون الاختبار كلٌّ بإيقاعه (بدون روبوتات، دقيقة لكل سؤال) قبل الموعد النهائي. تجد نتائجهم في 📊 النتائج.",
  "Les devoirs ont besoin de la connexion en ligne. Vérifie Internet puis réessaie.":"الواجبات تحتاج إلى الاتصال بالإنترنت. تحقّق من الاتصال ثم أعد المحاولة.",
  "Connecte-toi avec Google":"سجّل الدخول بحساب Google","Pour recevoir les résultats de tes stagiaires et les retrouver sur tous tes appareils.":"لتستقبل نتائج متدربيك وتجدها على كل أجهزتك.","Se connecter avec Google":"تسجيل الدخول بـ Google",
  "À rendre dans":"يُسلَّم خلال","24 h":"24 ساعة","3 jours":"3 أيام","7 jours":"7 أيام","14 jours":"14 يومًا","🔀 Questions dans un ordre différent pour chaque stagiaire":"🔀 ترتيب مختلف للأسئلة لكل متدرّب",
  "Créer le lien du devoir 🔗":"إنشاء رابط الواجب 🔗","Création…":"جارٍ الإنشاء…","✔ Devoir créé":"✔ أُنشئ الواجب","Envoie ce lien à tes stagiaires (WhatsApp, Classroom…) :":"أرسل هذا الرابط إلى متدربيك (واتساب، Classroom…):",
  "📊 Voir les résultats":"📊 عرض النتائج","Chargement du devoir…":"جارٍ تحميل الواجب…","Devoir introuvable":"الواجب غير موجود","Le devoir est terminé":"انتهى الواجب","Devoir illisible":"الواجب غير مقروء","Devoir vide":"الواجب فارغ",
  "Le lien est peut-être incomplet, ou le formateur a supprimé ce devoir. Vérifie aussi ta connexion Internet.":"ربما الرابط ناقص، أو حذف الأستاذ هذا الواجب. تحقّق أيضًا من اتصالك بالإنترنت.",
  "Demande à ton formateur de recréer le lien.":"اطلب من أستاذك إعادة إنشاء الرابط.","Ce devoir ne contient aucune question.":"هذا الواجب لا يحتوي على أي سؤال.",
  "⏱ 1 min par question":"⏱ دقيقة لكل سؤال","Commencer le devoir ▶":"ابدأ الواجب ▶","Envoi de ton devoir au formateur":"جارٍ إرسال واجبك إلى الأستاذ",
  "✔ Devoir rendu : ton formateur a reçu ton résultat.":"✔ سُلّم الواجب: استلم أستاذك نتيجتك.","Le devoir n'est plus ouvert (date limite passée) : ton résultat n'a pas pu être envoyé.":"الواجب لم يعد مفتوحًا (انتهى الموعد): لم تُرسل نتيجتك.",
  "Envoi impossible (pas de connexion).":"تعذّر الإرسال (لا يوجد اتصال).","Réessayer":"أعد المحاولة","📝 Devoirs":"📝 الواجبات","Chargement":"جارٍ التحميل","Résultats":"النتائج","🔗 Lien":"🔗 الرابط","Supprimer ?":"حذف؟",
  "Connecte-toi avec Google (Atelier IA → Mes quiz) pour donner des quiz en devoir et voir les résultats ici.":"سجّل الدخول بـ Google (ورشة الذكاء الاصطناعي ← اختباراتي) لتعطي اختبارات كواجب وترى النتائج هنا.",
  "Aucun devoir pour l'instant. Dans « Créer une partie », choisis « 📝 Donner en devoir ».":"لا توجد واجبات بعد. في « إنشاء لعبة » اختر « 📝 إعطاؤه كواجب منزلي ».",
  "Aucun stagiaire n'a encore rendu ce devoir.":"لم يسلّم أي متدرّب هذا الواجب بعد.","Lien du devoir copié ✔":"نُسخ رابط الواجب ✔","Devoir supprimé":"حُذف الواجب","Lien copié ✔":"نُسخ الرابط ✔",
  "➕ Ajouter une question":"➕ إضافة سؤال","Vrai ou faux":"صحيح أو خطأ","Choix rapide":"اختيار سريع","Rafale vrai/faux":"سلسلة صحيح/خطأ"});
AR_PAT.unshift(
  [/^🗳️ (\d+) votes?$/,(m,a)=>`🗳️ ${a} صوت`],
  [/^Date limite : (.+)$/,(m,a)=>`الموعد النهائي: ${a}`],
  [/^à rendre avant le (.+)$/,(m,a)=>`يُسلَّم قبل ${a}`],
  [/^· à rendre avant le (.+)$/,(m,a)=>`· يُسلَّم قبل ${a}`],
  [/^📅 avant le (.+)$/,(m,a)=>`📅 قبل ${a}`],
  [/^❓ (\d+) questions$/,(m,a)=>`❓ ${a} سؤال`],
  [/^📝 Devoir : (.+)$/,(m,a)=>`📝 واجب: ${a}`],
  [/^La date limite \((.+)\) est passée\. Demande à ton formateur s'il peut en ouvrir un nouveau\.$/,(m,a)=>`انتهى الموعد النهائي (${a}). اسأل أستاذك إن كان يستطيع فتح واجب جديد.`],
  [/^✔ Tu as déjà rendu ce devoir \((\d+) points\)\. Tu peux le refaire : le formateur verra ta nouvelle tentative\.$/,(m,a)=>`✔ سلّمت هذا الواجب من قبل (${a} نقطة). يمكنك إعادته: سيرى الأستاذ محاولتك الجديدة.`],
  [/^Ton choix : (.+)$/,(m,a)=>`اختيارك: ${a}`],
  [/^Indice : ça commence par « (.+) » et ça fait (\d+) caractères\.$/,(m,a,b)=>`تلميح: تبدأ بـ « ${a} » وفيها ${b} حرفًا.`],
  [/^(Terminé|Ouvert) · à rendre avant le (.+)$/,(m,a,b)=>`${a==="Terminé"?"منتهٍ":"مفتوح"} · يُسلَّم قبل ${b}`]);
Object.assign(AR,{"à":"إلى","Tout":"الكل","Mzyan ! Tout le cours est repris 👌":"مزيان! أخذنا الدرس كاملاً 👌","Aucune page dans cet intervalle, vérifie les numéros 🤔":"لا توجد صفحات في هذا المجال، تحقق من الأرقام 🤔"});
AR_PAT.unshift(
  [/^📑 (Pages|Diapos) du cours : de$/,(m,a)=>`📑 ${a==="Pages"?"صفحات":"شرائح"} الدرس: من`],
  [/^\(sur (\d+)\)$/,(m,a)=>`(من أصل ${a})`],
  [/^Mzyan ! Le quiz portera sur les (pages|diapos) (\d+) à (\d+) 👌$/,(m,a,b,c)=>`مزيان! الاختبار سيكون على ${a==="pages"?"الصفحات":"الشرائح"} من ${b} إلى ${c} 👌`]);

Object.assign(AR,{"Explication en AR":"شرح بالواقع المعزز","Anime ton cours avec le robot et partage-le par QR code":"خلّي الروبوت يشرح الدرس وشاركه برمز QR"});
Object.assign(AR,{
 "Quiz classiques":"الاختبارات العادية","Cours AR":"دروس AR","Mes cours AR":"دروسي بالواقع المعزز",
 "Enregistrés dans ce navigateur. Exporte une copie pour changer d’appareil.":"محفوظة في هذا المتصفح. صدّر نسخة لنقل الدرس إلى جهاز آخر.",
 "Créer un cours AR":"إنشاء درس AR","Importer un cours":"استيراد درس","Aucun cours AR enregistré pour le moment.":"لم تحفظ أي درس بالواقع المعزز بعد.",
 "Partager par QR":"مشاركة عبر QR","Voir":"عرض","Modifier":"تعديل","Exporter":"تصدير","Supprimer":"حذف"
});
