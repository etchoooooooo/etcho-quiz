# Etcho Quiz · شرح بالواقع المعزز

## التجربة

افتح الموقع واختر «شرح بالواقع المعزز» من الصفحة الرئيسية أو القائمة الجانبية. في الحاسوب يمكن تشغيل الموقع محلياً من جذر المشروع بالأمر `python -m http.server 8000` ثم فتح [الصفحة الرئيسية](http://localhost:8000/). استعمل موقع HTTPS من الهاتف للكاميرا والمشاركة. عنوان localhost يخص جهازك وحده.

1. اكتب الدرس أو اختر ملفاً نصياً أو PDF أو DOCX أو PPTX. إذا كان المستند صوراً ممسوحة فقط فالصق النص يدوياً. اضبط المدة واللغة والمستوى والنبرة وسرعة الكلام والأمثلة.
2. انسخ التعليمة الأولى وأرسلها إلى أداة الذكاء الاصطناعي. الصق الرد مع وسوم النبرة والوقفات. انسخ النص إلى مولّد الصوت الذي تختاره أو سجّله بصوتك. استعمل النسخة بدون وسوم إذا كانت الأداة تنطقها.
3. اختر التسجيل النهائي. يفضّل MP3 بحد أقصى 50 ميغابايت. انسخ التعليمة الثانية وأرسل معها التسجيل إلى نفس المحادثة. إذا لم تستطع الأداة الاستماع فالنتيجة تقديرية. الصق JSON وراجع الحركات في المعاينة. يمكنك أيضاً تجربة أي تسجيل عبر «عندي الكود» ثم «اقتراح توقيت تجريبي».
4. اضغط على «حفظ الدرس». ستجد الصوت والنص والإعدادات والحركات في «Je suis formateur» ثم «Cours AR». افتح درساً محفوظاً للعرض أو التعديل أو المشاركة برمز جديد. يمكنك حفظ التعديل في درس جديد بواسطة «حفظ نسخة جديدة». تبقى الاختبارات في التبويب الأول.
5. اضغط على «إنشاء رمز QR» ثم «تكبير رمز QR» لعرض الرمز على الشاشة. امسح الرمز بالهاتف لفتح الدرس. اترك صفحة المرسل مفتوحة خلال المشاركة.
6. على هاتف متوافق مع WebXR اختر «فوق الطاولة» لتثبيت الروبوت الأصلي، أو «أي سطح» لتجربة الجدار أو سطح مائل. حرّك الهاتف ببطء لتظهر الحلقة. يمكن تقدير المسافة يدوياً في وضع «أي سطح» عند تعذّر اكتشاف السطح. الروبوت يطير عند التثبيت على سطح عمودي. دقة اكتشاف الأسطح غير المستوية تعتمد على الجهاز.
7. للتثبيت على iPhone اختر الواقع المعزّز بدون بطاقة وحرّك الجهاز ببطء. يمكنك أيضاً اختيار الكاميرا الحرة لتحريك الروبوت بإصبعك على الشاشة أو عرض 3D بلا كاميرا.

## الحفظ والنقل

الدروس محفوظة في IndexedDB في نفس المتصفح وعلى نفس عنوان الموقع، ويستطيع من يفتح نفس ملف المتصفح الوصول إليها. لحمايتها من ضياع بيانات المتصفح أو لنقلها لجهاز آخر، اضغط على «تصدير» واحفظ ملف .etcho. يشمل هذا الملف التسجيل ونص الدرس والوسوم والتوقيت والإعدادات. في المتصفح الثاني افتح «Cours AR» ثم «Importer un cours». اختر الملف ثم احفظه بعد المراجعة. لا يتغير حسابك أو إعدادات Firebase.

## المشاركة والخصوصية

يعتمد الاتصال على الإنترنت وخدمة PeerJS وWebRTC. قيود الشبكة قد تمنع النقل. كل مستلم يتلقى نسخة من الصوت والعنوان والحركات والترجمة. لا ترسل الرابط لغير المشاركين. لا تُرفع هذه الدروس إلى Firebase. إيقاف المشاركة يمنع استقبال نسخ جديدة. من استلم التسجيل يستطيع استكمال المشاهدة ما دامت الصفحة مفتوحة. يتحكم كل مستلم في تشغيل نسخته بشكل مستقل.

## Intégration et contrôle

Le dossier assets/ar contient les deux modèles. Le fichier js/ar-library.js est partagé entre la page principale et le studio. Seuls les fichiers de assets/ar sont nécessaires pour cette mise à jour. Le workflow existant copie déjà les ressources dans GitHub Pages à chaque mise à jour de main. Vérifier la version du dépôt avant de remplacer des fichiers modifiés en parallèle. Aucune modification des règles Firebase ou des identifiants.

Lancer `node --test tests/ar.test.cjs` avec Node 20 ou supérieur. Vérifier ensuite le transfert sur deux téléphones et les modes caméra en HTTPS. Le moteur utilise le temps du lecteur audio et l’amplitude du son pour la bouche. Les sous-titres suivent les gestes. Un exemple pour un enregistrement de 12 secondes suit.

```json
{"version":1,"duration":12,"cues":[{"at":0,"animation":"Greeting","caption":"Bonjour !"},{"at":3.2,"animation":"Explaining"},{"at":9,"animation":"Goodbye"}]}
```

Le modèle contient les animations du robot Etcho. Les bibliothèques locales sont Three.js 0.170.0 avec OrbitControls, GLTFLoader, DRACOLoader et KTX2Loader, PeerJS 1.5.4 et qrcode-generator 1.4.4. Voir les licences dans `assets/ar/vendor/`. L’extraction de documents réutilise l’atelier IA existant et ses dépendances chargées à la demande.

## AR sans carte sur iPhone (8th Wall)

Ce mode utilise le moteur distribué **8th Wall Engine Binary 1.0.0** (SLAM), et non WebXR ni le moteur MIT dépourvu de SLAM. Il est chargé seulement lorsque l'utilisateur choisit « AR sans carte · iPhone ». Le moteur et sa licence sont dans `assets/ar/vendor/8thwall/`, sans modification. Aucun compte, clé API, changement Firebase, serveur supplémentaire ou installation iOS n'est nécessaire. Les mises à jour restent publiées par le workflow GitHub Pages existant. Le moteur est sous [licence distincte de Niantic Spatial](https://github.com/8thwall/engine/blob/main/LICENSE), sans garantie ; voir le fichier LICENSE distribué. Ne pas le redistribuer seul.

### Test sur un véritable iPhone

1. Sur Safari (iOS 16.4 ou ultérieur), ouvrir le site HTTPS et un cours AR, par exemple via le QR.
2. Sélectionner « AR sans carte · iPhone » et attendre le chargement du moteur.
3. Appuyer sur « Activer la caméra » ; autoriser le mouvement et la caméra.
4. Bouger lentement le téléphone vers une scène avec des détails (bords de tableau, affiches, angles du mur) jusqu'à ce que le suivi soit normal. Viser avec le réticule, régler la distance approximative et confirmer « Placer ici ».
5. Bouger le téléphone latéralement et vérifier que le robot reste au même point du monde. Ajuster sa taille ou utiliser « Replacer ». Le modèle volant a les propulseurs, le modèle classique les retire.
6. Vérifier le son, les sous-titres et les gestes pendant le mouvement. Si le suivi est perdu, le robot est masqué et la lecture se met en pause ; une fois récupéré, la lecture reprend si elle était en cours.
7. Quitter puis tester le mode 3D et le mode caméra libre. Sur Android, essayer également WebXR « Sur la table » et « Toute surface ».

Les surfaces blanches uniformes et sombres sont difficiles à suivre. Le nouveau mode fixe un point 3D estimé à la distance choisie, pas une détection réelle de plans verticaux.

La compatibilité et la stabilité du suivi doivent être validées sur un appareil iOS physique avant une démonstration. Les tests automatisés ne reproduisent pas la caméra et les capteurs d'un iPhone réel.

## المجسّمات المتزامنة مع الدرس

تفتح مكتبة 3D من الخطوة الثانية. ابحث عن الشكل بالاسم أو المعرّف ودوّره باللمس. تضاف تعليمات المجسّمات إلى التعليمة الثانية عند تفعيل الخيار. بعد لصق رد الذكاء الاصطناعي في الخطوة الثالثة، يمكنك اختيار المقطع والمجسّم ثم الضغط على «تطبيق» و«تحقّق وعاين». الرسومات مبسّطة، راجعها قبل استعمالها في درس علمي.

يبقى تنسيق الدروس القديمة صالحاً. يظهر حقل `model` من بداية الحركة حتى بداية الحركة التالية. كرّر المعرّف لإطالة العرض. غياب الحقل يعيد الروبوت وحده. يوضح هذا المثال تسجيلًا مدته 12 ثانية.

```json
{"version":1,"duration":12,"cues":[
  {"at":0,"animation":"Greeting"},
  {"at":3,"animation":"Pointing","model":"earth"},
  {"at":7,"animation":"Explaining","model":"saturn"},
  {"at":11,"animation":"Goodbye"}
]}
```

يمكن تعريف مجسّمات جديدة في مصفوفة `models` في جذر JSON. يضم كل تعريف معرّفاً فريداً يبدأ بـ `m_` واسم العرض `label` وأجزاء `parts` حتى 48 شكلاً. كل جزء يحدد الشكل واللون والإحداثيات ثم الأبعاد، ويمكن إضافة ثلاث زوايا بالدرجات. تدعم المكتبة box وsphere وcylinder وcone وtorus وoctahedron وpyramid وprism. مثال لعنصر واحد داخل المصفوفة

```json
{"id":"m_table","label":"طاولة","parts":[["box","#C88944",0,1,0,3,0.2,2],["cylinder","#444477",0,0,0,0.25,2,0.25],["cylinder","#444477",0,-1,0,1.4,0.12,1.4]]}
```

## مجسّمات الإنترنت وجودة العرض

بعد وضع الصوت وJSON في الخطوة الثالثة اضغط «البحث عن مجسّمات الدرس». يبحث الموقع في فهرس الأسماء ويعرض صور النتائج. لا تُرسل كلمات البحث أو نص الدرس أو التسجيل إلى محرّك بحث. يتصل المتصفح بمضيفي الفهارس والصور والملفات، ويمكنهم معرفة عنوان IP والملفات المطلوبة.

- تضيف التعليمة الثانية حقل `search` بكل موضوع. استخدم عبارة إنجليزية قصيرة مثل `paper guillotine` أو `human heart`. يعمل البحث أيضاً مع الدروس السابقة عبر معرّفاتها. عند الحاجة، بدّل عبارة البحث يدوياً. يشترط وجود مقطع واحد على الأقل يحمل معرّف مجسّم.
- اختر «استعمال» لربط النتيجة بكل المقاطع التي تتشارك المعرّف. يمكن ربط النتائج ذات التطابق النصي الفريد دفعة واحدة. تحقّق من النتيجة في المعاينة قبل الحفظ لأن تطابق الكلمات لا يضمن الملاءمة العلمية. ينزّل المحرّر الملفات التي تختارها للتحقّق منها، بحدّ إجمالي 32 ميبيبايت للدفعة. يحدّث الروابط في JSON ويحافظ على الصوت وتوقيت الحركات. استخدم «تراجع» مباشرة بعد الاعتماد للعودة إلى ما قبل آخر تعديل.
- فعّل «تحميل النماذج الخارجية عند الحاجة» في المشغّل. يختار كل مشاهد ذلك على جهازه. يحفظ الدرس روابط الملفات فقط. عند عدم وجود ملف مطابق، يمكن ترك الرسم السابق إن كان مناسباً أو اختيار الروبوت وحده. هذه الميزة لا تُنشئ مجسّمات جديدة.
- يحوي `online-index.json` فهرس أسماء وبيانات مختصرة من [3DAssets.dev](https://3dassets.dev/docs/api) بتاريخ 26 ديسمبر 2026. تُجلب الصور والملفات من المصدر، وبعضها أُعدّ بمساعدة الذكاء الاصطناعي. يُضاف عند البحث فهرس [three.ws](https://three.ws/api/objects/library) لملفات Poly Haven المتاحة بترخيص CC0. قد تتغيّر الإتاحة بمرور الوقت. لم تُنسخ نماذج هذه المواقع في الحزمة.
- ما زال بالإمكان إضافة `url` مع `author` و`license` من CC0 أو CC BY 3.0 أو CC BY 4.0 وفقاً لترخيص الملف. يدعم المشغّل الملفات المباشرة المعتمدة من raw.githubusercontent.com وcdn.jsdelivr.net/gh إضافة إلى المسارات المحددة للمصدرين السابقين. تحقّق من الحقوق قبل النشر.
- أضف `liteUrl` و`hdUrl` إذا توفّرت نسختان بنفس المصدر والترخيص. أضف معرّفاً محلياً مثل `"fallback":"engine"` أو حقل `parts` للعرض دون اتصال بالمصدر. عند فشل التحميل يستمر الروبوت مع البديل المحلي إن وُجد.
- يفعّل كل مشاهد «تحميل النماذج الخارجية عند الحاجة» بنفسه. قد يظهر عنوان اتصاله لمضيف الملف. يُحمّل المشغّل المجسّم الحالي والتالي عند اقتراب موعده بأربع ثوان. وقت الانتظار يعتمد على الصبيب. لا يحتاج الموقع إلى قاعدة بيانات للمجسّمات.
- تفضّل «اقتصادية» النسخة الخفيفة بحدّ 5 ميبيبايت للملف. تفضّل «عالية HD» النسخة العالية بحدّ 20 ميبيبايت. يفحص الوضع التلقائي مؤشرات الشبكة والذاكرة والمعالج التي يتيحها المتصفح، ويختار حدّ 5 عند غيابها. إذا توفّر ملف واحد فقط فلن يُنشئ المشغّل نسخة أكثر تفصيلاً منه.
- يدعم المشغّل GLB 2.0 مستقلّاً بمثلثات وصور PNG أو JPEG أو WebP أو KTX2 Basis مضمّنة، ويدعم ضغط Draco. لا تُقبل الموارد الخارجية داخل الملف. قد تُرفض الملفات المعقدة حتى إن كان حجمها صغيراً، مثل ملف يتجاوز 400 ألف مثلث في HD أو 150 ألفاً في الوضع الاقتصادي. أقصى ضلع للصورة 4096 بكسل في HD و2048 في الوضع الاقتصادي.
- إذا احتوى الملف على حركة مدمجة، يعمل المقطع المحدد بحقل `clip` أو أول مقطع صالح، ويتكرّر حسب توقيت الصوت. يمكن تجميده. يبقى تفكيك القطع معطلاً للمجسّمات ذات الحركة المدمجة أو الهيكل العظمي كي لا تنفصل المفاصل. لا يضيف الضغط حركة لملف ثابت.

### تحضير ملفك قبل نشره

افتح مكتبة المجسّمات في الخطوة الثالثة ثم رابط ضغط GLB. يُفضّل الحاسوب للملفات الكبيرة. تختار أداة الضغط ملفاً محلياً غير مضغوط حتى 40 ميبيبايت، وتشغّل Draco للشكل وKTX2 للصور حسب اختيارك، وتتيح تنزيل نسخة جديدة إذا كانت مناسبة للمشغّل. تُصغّر الصور إلى 2048 بكسل كحدّ أقصى عند تفعيل KTX2. قارن الحجم والمظهر قبل نشر النسخة، فقد يزيد الحجم في بعض الملفات. لا ترفع الأداة الملفات إلى أي موقع. استضف الناتج بنفسك إن كان لديك إذن النشر، ثم أدرج الرابط والاعتمادات في الدرس واذكر التعديلات عند الاقتضاء.

## التدوير وملء الشاشة

- اسحب المجسّم التعليمي نفسه بإصبع واحد أو بالفأرة لتدويره أفقياً وعمودياً. اضغط «إعادة الاتجاه» للرجوع إلى البداية. يبقى اتجاه المجسّم عند تكراره في المقطع التالي ويعود للوضع الأصلي عند تغيير المجسّم.
- في «كاميرا حرة»، اسحب من خارج المجسّم لتحريك الروبوت. في عرض 3D، اسحب من خارجه لتغيير زاوية المشهد.
- بعد تشغيل الكاميرا اختر «ملء الشاشة»، ثم «إخفاء التحكّم» لإخلاء مساحة أكبر. اضغط «تصغير» للرجوع دون قطع الصوت. إذا تعذّر ملء شاشة الجهاز يستعمل العرض كامل مساحة صفحة المتصفح، وقد تبقى أشرطة المتصفح ظاهرة. وضع WebXR الغامر يشغل الشاشة مباشرة.
- تطلب التعليمة الثانية كتلة كود JSON واحدة. يقبل الموقع زر النسخ أو لصق الكتلة مع علاماتها.

## استكشاف المجسّمات والحركة

تضم المكتبة الآن 61 رسماً ثلاثي الأبعاد. جرّب من صفحة المكتبة آلة الطباعة بالأوفست، طيّ العلبة، المكبس أو الدارة الكهربائية. اعرض الآلية في المكتبة لمشاهدتها قبل تركيب الدرس. الحركات والأبعاد والألوان تقريبية لأغراض الشرح.

- حدّد «عالية HD» لرفع دقّة العرض في المشغّل، أو «اقتصادية» للأجهزة الأبطأ. الوضع التلقائي هو الافتراضي. تحدد جلسة WebXR الغامرة دقّة العرض الخاصة بها.
- اسحب لتدوير المجسّم أو ابدأ بإصبع فوقه وأضف الثاني للتكبير والتصغير. يتيح شريط التكبير تغيير الحجم بين 40% و300%.
- اختر «تحريك المكان» واسحب المجسّم مستقلاً عن الروبوت. اضغط الزر ثانية للعودة إلى التدوير. «المجسّم وحده» يخفي الروبوت ويضع المجسّم في الوسط ويستمر الصوت. تعيد «إعادة الضبط» الوضع الأصلي.
- في 52 مجسّماً متعدد الأجزاء، يُظهر زر «تفكيك» المكوّنات منفصلة ويثبّت الحركة حتى تضغط «تجميع». اضغط على الجزء أو اختره من القائمة. في 22 مجسّماً يوجد شرح خاص للأجزاء، وفي بقية التركيبات تظهر أرقام الأجزاء.
- تتبع 22 حركة محلية توقيت الشرح. يوقف «تجميد الحركة» حركة الآلية مستقلة عن الصوت. عند تكرار معرّف المجسّم في إشارتين متتاليتين تستمر الحركة. إذا حذفت المعرّف من الإشارة التالية، يعود الروبوت وحده.

مثال صالح لتسجيل من 16 ثانية

```json
{"version":1,"duration":16,"cues":[{"at":0,"animation":"Pointing","model":"offset"},{"at":4,"animation":"Explaining","model":"offset"},{"at":8,"animation":"Pointing","model":"foldingBox"},{"at":12,"animation":"Explaining","model":"foldingBox"}]}
```

يمكن للمجسّمات المحلية التي ينشئها الذكاء الاصطناعي تحديد مصفوفة اختيارية `details` مع `parts`. تتبع ترتيب القطع نفسه، ولكل قطعة `name` حتى 60 حرفاً و`role` حتى 140 حرفاً. تحقّق من الشرح ومطابقته للدرس. لا تنتقل هذه الأسماء تلقائياً إلى أجسام GLB الخارجية التي قد تختلف بنيتها.
