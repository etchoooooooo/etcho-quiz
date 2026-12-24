# Etcho Quiz · شرح بالواقع المعزز

## التجربة

افتح الموقع واختر «شرح بالواقع المعزز» من الصفحة الرئيسية أو القائمة الجانبية. في الحاسوب يمكن تشغيل الموقع محلياً من جذر المشروع بالأمر `python -m http.server 8000` ثم فتح [الصفحة الرئيسية](http://localhost:8000/). استعمل موقع HTTPS من الهاتف للكاميرا والمشاركة. عنوان localhost يخص جهازك وحده.

1. اكتب الدرس أو اختر ملفاً نصياً أو PDF أو DOCX أو PPTX. إذا كان المستند صوراً ممسوحة فقط فالصق النص يدوياً. اضبط المدة واللغة والمستوى والنبرة وسرعة الكلام والأمثلة.
2. انسخ التعليمة الأولى وأرسلها إلى أداة الذكاء الاصطناعي. الصق الرد مع وسوم النبرة والوقفات. انسخ النص إلى مولّد الصوت الذي تختاره أو سجّله بصوتك. استعمل النسخة بدون وسوم إذا كانت الأداة تنطقها.
3. اختر التسجيل النهائي. يفضّل MP3 بحد أقصى 50 ميغابايت. انسخ التعليمة الثانية وأرسل معها التسجيل إلى نفس المحادثة. إذا لم تستطع الأداة الاستماع فالنتيجة تقديرية. الصق JSON وراجع الحركات في المعاينة. يمكنك أيضاً تجربة أي تسجيل عبر «عندي الكود» ثم «اقتراح توقيت تجريبي».
4. اضغط على «حفظ الدرس». ستجد الصوت والنص والإعدادات والحركات في «Je suis formateur» ثم «Cours AR». افتح درساً محفوظاً للعرض أو التعديل أو المشاركة برمز جديد. يمكنك حفظ التعديل في درس جديد بواسطة «حفظ نسخة جديدة». تبقى الاختبارات في التبويب الأول.
5. للمشاركة من شاشة الحاسوب اضغط على «إنشاء رمز QR» ثم «عرض الكادر وQR». امسح الرمز على اليمين من الهاتف، وافتح الرابط واضغط على «الروبوت الطائر في الكادر». اسمح بالكاميرا، صوّر المربع على اليسار كاملاً ثم شغّل الصوت. اترك شاشة المرسل مفتوحة طوال الشرح. عند فقدان المربع يتوقف الدرس مؤقتاً إلى أن يعود إلى الإطار.
6. على هاتف متوافق مع WebXR اختر «فوق الطاولة» لتثبيت الروبوت الأصلي، أو «أي سطح» لتجربة الجدار أو سطح مائل. حرّك الهاتف ببطء لتظهر الحلقة. يمكن تقدير المسافة يدوياً في وضع «أي سطح» عند تعذّر اكتشاف السطح. الروبوت يطير عند التثبيت على سطح عمودي. دقة اكتشاف الأسطح غير المستوية تعتمد على الجهاز.
7. على iPhone أو دون WebXR، اطبع البطاقة أو اعرضها على شاشة أخرى. اختر «بالبطاقة». للروبوت الأصلي ضع البطاقة على الطاولة والسهم نحوك وصوّرها من زاوية مائلة. للنسخة الطائرة علّقها على الصبورة والسهم نحو الأسفل واختر «الكادر أو الصبورة». «كاميرا حرة» تحرك الروبوت بإصبعك على صورة الكاميرا دون تتبع مكانه الحقيقي. يتاح أيضاً عرض ثلاثي الأبعاد دون كاميرا.

## الحفظ والنقل

الدروس محفوظة في IndexedDB في نفس المتصفح وعلى نفس عنوان الموقع، ويستطيع من يفتح نفس ملف المتصفح الوصول إليها. لحمايتها من ضياع بيانات المتصفح أو لنقلها لجهاز آخر، اضغط على «تصدير» واحفظ ملف .etcho. يشمل هذا الملف التسجيل ونص الدرس والوسوم والتوقيت والإعدادات. في المتصفح الثاني افتح «Cours AR» ثم «Importer un cours». اختر الملف ثم احفظه بعد المراجعة. لا يتغير حسابك أو إعدادات Firebase.

## المشاركة والخصوصية

يعتمد الاتصال على الإنترنت وخدمة PeerJS وWebRTC. قيود الشبكة قد تمنع النقل. كل مستلم يتلقى نسخة من الصوت والعنوان والحركات والترجمة. لا ترسل الرابط لغير المشاركين. لا تُرفع هذه الدروس إلى Firebase. إيقاف المشاركة يمنع استقبال نسخ جديدة. من استلم التسجيل يستطيع استكمال المشاهدة ما دامت الصفحة مفتوحة. يتحكم كل مستلم في تشغيل نسخته بشكل مستقل.

## Intégration et contrôle

Le dossier assets/ar contient les deux modèles. Le fichier js/ar-library.js est partagé entre la page principale et le studio. Les tests et ce guide restent hors du site public. Le workflow existant copie déjà les ressources dans GitHub Pages à chaque mise à jour de main. Vérifier la version du dépôt avant de remplacer des fichiers modifiés en parallèle. Aucune modification des règles Firebase ou des identifiants.

Lancer `node --test tests/ar.test.cjs` avec Node 20 ou supérieur. Vérifier ensuite le transfert sur deux téléphones et les modes caméra en HTTPS. Le moteur utilise le temps du lecteur audio et l’amplitude du son pour la bouche. Les sous-titres suivent les gestes. Un exemple pour un enregistrement de 12 secondes suit.

```json
{"version":1,"duration":12,"cues":[{"at":0,"animation":"Greeting","caption":"Bonjour !"},{"at":3.2,"animation":"Explaining"},{"at":9,"animation":"Goodbye"}]}
```

Le modèle contient les animations du robot Etcho. Les bibliothèques locales sont Three.js 0.170.0 avec OrbitControls et GLTFLoader, js-aruco2 2.0.0, PeerJS 1.5.4 et qrcode-generator 1.4.4. Voir les licences dans `assets/ar/vendor/`. L’extraction de documents réutilise l’atelier IA existant et ses dépendances chargées à la demande.
