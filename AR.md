# Etcho Quiz · شرح بالواقع المعزز

## التجربة

افتح الموقع واختر «شرح بالواقع المعزز» من الصفحة الرئيسية أو القائمة الجانبية. في الحاسوب يمكن تشغيل الموقع محلياً من جذر المشروع بالأمر `python -m http.server 8000` ثم فتح [الصفحة الرئيسية](http://localhost:8000/). استعمل موقع HTTPS من الهاتف للكاميرا والمشاركة. عنوان localhost يخص جهازك وحده.

1. اكتب الدرس أو اختر ملفاً نصياً أو PDF أو DOCX أو PPTX. إذا كان المستند صوراً ممسوحة فقط فالصق النص يدوياً. اضبط المدة واللغة والمستوى والنبرة وسرعة الكلام والأمثلة.
2. انسخ التعليمة الأولى وأرسلها إلى أداة الذكاء الاصطناعي. الصق الرد مع وسوم النبرة والوقفات. انسخ النص إلى مولّد الصوت الذي تختاره أو سجّله بصوتك. استعمل النسخة بدون وسوم إذا كانت الأداة تنطقها.
3. اختر التسجيل النهائي. يفضّل MP3 بحد أقصى 50 ميغابايت. انسخ التعليمة الثانية وأرسل معها التسجيل إلى نفس المحادثة. إذا لم تستطع الأداة الاستماع فالنتيجة تقديرية. الصق JSON وراجع الحركات في المعاينة. يمكنك أيضاً تجربة أي تسجيل عبر «عندي الكود» ثم «اقتراح توقيت تجريبي».
4. أنشئ الرمز واترك الصفحة نشطة حتى يكتمل النقل لكل مشارك. يفتح المشارك الرابط ويختار طريقة العرض ويضغط على تشغيل. لا يلزم حساب للمشاركة. يتحكم كل شخص في التوقيت بنفسه.
5. في جهاز متوافق مع WebXR اختر «فوق الطاولة». حرّك الهاتف حتى تظهر الحلقة ثم اضغط للتثبيت. على iPhone أو إذا لم يظهر الخيار، اطبع بطاقة الطاولة من رابط المساعدة أو اعرضها على جهاز آخر. ضعها أفقياً والسهم في اتجاهك، واختر «استعمال البطاقة». صوّرها بزاوية مائلة مع إبقائها كاملة داخل الإطار. رمز المشاركة يفتح الدرس والبطاقة المنفصلة تثبّت الروبوت. عند رفض الكاميرا اختر عرض 3D.

## المشاركة والخصوصية

يعتمد الاتصال على الإنترنت وخدمة PeerJS وWebRTC. قيود الشبكة قد تمنع النقل. كل مستلم يتلقى نسخة من الصوت والعنوان والحركات والترجمة. لا ترسل الرابط لغير المشاركين. لا تُرفع هذه الدروس إلى Firebase. إيقاف المشاركة يمنع استقبال نسخ جديدة. من استلم التسجيل يستطيع استكمال المشاهدة ما دامت الصفحة مفتوحة. لا يوجد حفظ دائم أو مزامنة جماعية لأزرار التشغيل.

## Intégration et contrôle

La mise à jour porte sur `assets/ar/`, `js/app.js`, `js/i18n.js` et `confidentialite.html`. Les tests et ce guide restent hors du site public. Le workflow existant copie déjà les ressources dans GitHub Pages à chaque mise à jour de main. Vérifier la version du dépôt avant de remplacer des fichiers modifiés en parallèle. Aucune modification des règles Firebase ou des identifiants.

Lancer `node --test tests/ar.test.cjs` avec Node 20 ou supérieur. Vérifier ensuite le transfert sur deux téléphones et les modes caméra en HTTPS. Le moteur utilise le temps du lecteur audio et l’amplitude du son pour la bouche. Les sous-titres suivent les gestes. Un exemple pour un enregistrement de 12 secondes suit.

```json
{"version":1,"duration":12,"cues":[{"at":0,"animation":"Greeting","caption":"Bonjour !"},{"at":3.2,"animation":"Explaining"},{"at":9,"animation":"Goodbye"}]}
```

Le modèle contient les animations du robot Etcho. Les bibliothèques locales sont Three.js 0.170.0 avec OrbitControls et GLTFLoader, js-aruco2 2.0.0, PeerJS 1.5.4 et qrcode-generator 1.4.4. Voir les licences dans `assets/ar/vendor/`. L’extraction de documents réutilise l’atelier IA existant et ses dépendances chargées à la demande.
