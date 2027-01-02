/* Public library: approved catalog only. Private editor contents are never uploaded.
   Firebase security rules own the publishing decision. A verified teacher can submit
   one item at a time; only a console-provisioned reviewer may approve it. */
const PublicLibrary=(()=>{
 "use strict";
 const categories={
  science:["Sciences","العلوم"],math:["Mathématiques","الرياضيات"],
  languages:["Langues","اللغات"],technology:["Informatique & technologie","المعلوميات والتكنولوجيا"],
  design:["Design & arts","التصميم والفنون"],humanities:["Sciences humaines","العلوم الإنسانية"],
  culture:["Culture & histoire","الثقافة والتاريخ"],professional:["Formation professionnelle","التكوين المهني"],
  other:["Autres","أخرى"]
 };
 const reasons={unsafe:["Contenu inapproprié","محتوى غير مناسب"],privacy:["Données privées","بيانات خاصة"],rights:["Droits d'auteur","حقوق المؤلف"],spam:["Spam ou publicité","إزعاج أو إعلانات"],error:["Erreur pédagogique","خطأ تعليمي"],other:["Autre","سبب آخر"]};
 const statusNames={pending:["En attente de modération","في انتظار المراجعة"],approved:["Approuvé","تم القبول"],rejected:["Refusé","تم الرفض"],withdrawn:["Retiré","سُحب الطلب"],unpublished:["Dépublié","أُلغي النشر"]};
 const maxQuiz=250000,maxAudio=4*1024*1024,maxAr=5800000,maxCues=600;
 const idOK=id=>typeof id==="string"&&/^[-_0-9A-Za-z]{20}$/.test(id);
 const wordRisk=/(?:https?:\/\/|ftp:\/\/|www\.|javascript\s*:|<\/?[a-z][a-z0-9-]*\b[^>]*>|[\w.+-]+@[\w.-]+\.[a-z]{2,})/i;
 const tr=(fr,ar)=>typeof dual==="function"?dual(fr,ar):fr;
 const fail=(fr,ar)=>{throw Error(tr(fr,ar))};
 function field(value,max,optional=false){
  if(typeof value!=="string")fail("Texte requis.","النص مطلوب.");
  const v=value.replace(/[\u0000-\u001f]/g," ").trim();
  if((!optional&&!v)||v.length>max)fail("Longueur de texte invalide.","طول النص غير صالح.");
  if(wordRisk.test(v))fail("Retire les liens, adresses e-mail et balises HTML.","احذف الروابط وعناوين البريد ووسوم HTML.");
  return v
 }
 function scan(value){
  if(typeof value==="string"){if(wordRisk.test(value))fail("Le cours contient un lien, un e-mail ou du HTML. Retire-le avant de publier.","يحتوي الدرس على رابط أو بريد أو HTML. احذفه قبل النشر.");return}
  if(Array.isArray(value))value.forEach(scan);
  else if(value&&typeof value==="object")Object.values(value).forEach(scan)
 }
 function quizPayload(quiz){
  if(!quiz||!Array.isArray(quiz.questions)||quiz.questions.length<1||quiz.questions.length>100)
   fail("Un quiz public doit contenir 1 à 100 questions.","الاختبار العام يجب أن يحتوي على 1 إلى 100 سؤال.");
  const questions=quiz.questions.map(q=>normQ(q,{shuffle:false}));
  questions.forEach(scan);
  const payload=JSON.stringify({version:1,kind:"quiz",questions});
  if(payload.length>maxQuiz)fail("Quiz trop volumineux.","حجم الاختبار كبير جداً.");
  return {payload,count:questions.length,duration:0}
 }
 const allowedAudio={"audio/mpeg":"mp3","audio/mp3":"mp3","audio/wav":"wav","audio/x-wav":"wav","audio/ogg":"ogg","audio/webm":"webm","audio/mp4":"m4a","audio/x-m4a":"m4a","audio/aac":"aac"};
 function sniff(bytes){
  const starts=(offset,...seq)=>seq.every((b,i)=>bytes[offset+i]===b);
  if(starts(0,0x49,0x44,0x33))return "mp3";
  if(bytes[0]===0xff&&(bytes[1]&0xf6)===0xf0)return "aac";
  if(bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0)return "mp3";
  if(starts(0,0x52,0x49,0x46,0x46)&&starts(8,0x57,0x41,0x56,0x45))return "wav";
  if(starts(0,0x4f,0x67,0x67,0x53))return "ogg";
  if(starts(0,0x1a,0x45,0xdf,0xa3))return "webm";
  if(starts(4,0x66,0x74,0x79,0x70))return "m4a";
  return ""
 }
 const mediaType={mp3:"audio/mpeg",aac:"audio/aac",wav:"audio/wav",ogg:"audio/ogg",webm:"audio/webm",m4a:"audio/mp4"};
 function audioCheck(blob,bytes){
  if(!blob||!bytes.length||bytes.length>maxAudio)fail("Enregistrement vide ou supérieur à 4 Mio.","الصوت فارغ أو يتجاوز 4 ميغابايت.");
  const ext=sniff(bytes);
  if(!ext||(blob.type&&allowedAudio[blob.type.toLowerCase()]&&allowedAudio[blob.type.toLowerCase()]!==ext)||blob.type&&!allowedAudio[blob.type.toLowerCase()])fail("Format audio non pris en charge. Utilise un MP3, M4A, OGG, WAV ou WebM.","صيغة الصوت غير مقبولة. استعمل MP3 أو M4A أو OGG أو WAV أو WebM.");
  return mediaType[ext]
 }
 function encode(bytes){
  let out="";for(let i=0;i<bytes.length;i+=16384)out+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(out)
 }
 function decode(base64){
  if(typeof base64!=="string"||base64.length>Math.ceil(maxAudio/3)*4||!base64.length||!(/^[a-zA-Z0-9+/]+={0,2}$/).test(base64)||base64.length%4!==0)fail("Audio invalide.","الصوت غير صالح.");
  const s=atob(base64), bytes=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
  return bytes
 }
 let lessonScript;
 async function lessonAPI(){
  if(typeof EtchoLesson!=="undefined")return EtchoLesson;
  if(!lessonScript)lessonScript=loadScriptOnce(["./assets/ar/lesson.js?v=__V__"]).catch(e=>{lessonScript=null;throw e});
  await lessonScript;return EtchoLesson
 }
 function publicPlan(plan,api){
  if(!plan||!Number.isFinite(plan.duration)||plan.duration<=0||plan.duration>600||!Array.isArray(plan.cues)||plan.cues.length<1||plan.cues.length>maxCues)
   fail("Un cours public AR doit durer au plus 10 minutes (600 gestes maximum).","درس AR العام: 10 دقائق و600 حركة على الأكثر.");
  const valid=api.parse(plan,plan.duration,(fr,ar)=>tr(fr,ar));
  const fallbacks=new Map((valid.models||[]).filter(m=>m.fallback&&Object.hasOwn(api.catalog,m.fallback)).map(m=>[m.id,m.fallback]));
  const cues=valid.cues.map(q=>{
   const model=Object.hasOwn(api.catalog,q.model||"")?q.model:fallbacks.get(q.model);
   return {at:q.at,animation:q.animation,caption:field(q.caption||"",180,true),...(model?{model}:{})}
  });
  return {version:1,duration:valid.duration,cues}
 }
 async function arPayload(item){
  const api=await lessonAPI();
  const plan=publicPlan(item.plan,api);
  if(!item.audio?.size||item.audio.size>maxAudio)fail("L'audio doit faire au plus 4 Mio (compresse le MP3).","حجم الصوت 4 ميغابايت على الأكثر؛ اضغط MP3.");
  const bytes=new Uint8Array(await item.audio.arrayBuffer()),type=audioCheck(item.audio,bytes);
  const payload=JSON.stringify({version:1,kind:"ar",plan,type,audio:encode(bytes)});
  if(payload.length>maxAr)fail("Cours public trop volumineux.","حجم الدرس العام كبير جداً.");
  return {payload,count:plan.cues.length,duration:plan.duration}
 }
 function metadata(meta){
  if(!meta||!idOK(meta.id)||!Object.hasOwn(categories,meta.category)||!["quiz","ar"].includes(meta.kind)||!Number.isInteger(meta.count)||meta.count<1||
   !Number.isFinite(meta.duration)||meta.duration<0||meta.duration>600||
   (meta.kind==="quiz"?(meta.count>100||meta.duration!==0):(meta.count>600||meta.duration<=0)))fail("Métadonnées invalides.","بيانات الدرس غير صالحة.");
  return {id:meta.id,kind:meta.kind,category:meta.category,title:field(meta.title,90),description:field(meta.description,400,true),author:field(meta.author,40),count:meta.count,duration:meta.duration}
 }
 async function validate(meta,payload){
  const m=metadata(meta);
  if(typeof payload!=="string"||payload.length>(m.kind==="quiz"?maxQuiz:maxAr))fail("Contenu invalide.","المحتوى غير صالح.");
  let data;try{data=JSON.parse(payload)}catch{fail("JSON invalide.","JSON غير صالح.")}
  if(!data||data.version!==1||data.kind!==m.kind)fail("Format incompatible.","صيغة غير متوافقة.");
  if(m.kind==="quiz"){
   const clean=quizPayload(data);
   if(clean.count!==m.count)fail("Nombre de questions incorrect.","عدد الأسئلة غير صحيح.");
   return {meta:m,payload:clean.payload,questions:JSON.parse(clean.payload).questions}
  }
  const api=await lessonAPI(),plan=publicPlan(data.plan,api);
  if(plan.cues.length!==m.count||Math.abs(plan.duration-m.duration)>.001)fail("Durée ou nombre de gestes incorrect.","المدة أو عدد الحركات غير صحيح.");
  // Never permit hidden editor fields, remote models or untyped files to circulate.
  const bytes=decode(data.audio),type=audioCheck({type:data.type},bytes);
  const audio=new Blob([bytes],{type});
  return {meta:m,payload:JSON.stringify({version:1,kind:"ar",plan,type,audio:encode(bytes)}),plan,audio}
 }
 const mk=(tag,text,className)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(className)e.className=className;return e};
 const button=(label,action,cls="sbtn")=>{const b=mk("button",label,cls);b.type="button";b.onclick=action;return b};
 const select=(list,placeholder)=>{const s=mk("select");if(placeholder){const o=mk("option",placeholder);o.value="";s.append(o)}for(const [v,label] of list){const o=mk("option",label);o.value=v;s.append(o)}return s};
 const label=(name,input)=>{const l=mk("label",name,"pl-label");l.append(input);return l};
 const catOptions=()=>Object.entries(categories).map(([k,v])=>[k,tr(...v)]);
 const reasonOptions=()=>Object.entries(reasons).map(([k,v])=>[k,tr(...v)]);
 const errorText=e=>/permission.denied|permission_denied/i.test(String(e?.code||e?.message||e))?tr("La bibliothèque ou cette action n’est pas autorisée. Vérifie ton compte et l’activation des règles de sécurité.","المكتبة أو هذه العملية غير مسموحة. تحقّق من حسابك ومن تفعيل قواعد الحماية."):String(e?.message||e||tr("Connexion indisponible.","الاتصال غير متاح.")).slice(0,240);
 const verified=()=>!!(typeof Cloud!=="undefined"&&Cloud.enabled()&&Cloud.user?.emailVerified);
 const mainDb=()=>{if(!verified())fail("Connecte-toi et vérifie ton adresse e-mail.","سجّل الدخول وأكّد بريدك الإلكتروني.");return FB.main.database()};
 async function readers(){
  for(let i=0;i<30;i++){if(typeof FB!=="undefined"&&FB.ready&&FB.playUid)return FB.play.database();await new Promise(r=>setTimeout(r,200))}
  fail("Bibliothèque en ligne indisponible. Réessaie avec une connexion.","المكتبة على الإنترنت غير متاحة. حاول عندما يتوفر الاتصال.")
 }
 const uid=()=>Cloud.user.uid;
 const stamp=()=>firebase.database.ServerValue.TIMESTAMP;
 async function isAdmin(){
  if(!verified())return false;
  const user=Cloud.user;
  try{
   const allowed=(await mainDb().ref("libraryAdmins/"+user.uid).get()).val()===true;
   return allowed&&verified()&&Cloud.user===user
  }catch{return false}
 }
 function date(at){return typeof at==="number"?new Date(at).toLocaleDateString(tr("fr","ar")):""}
 let chosen=null,currentTab="browse",currentRoot=null,currentPanel=null,currentTabs=null,sequence=0,objects=[];
 let unwatch=null;
 function endSession(){
  sequence++;revoke();chosen=null;
  if(currentRoot?.isConnected){currentRoot.replaceChildren();renderHome()}
  currentRoot=currentPanel=currentTabs=null
 }
 function revoke(){if(unwatch){unwatch();unwatch=null}objects.forEach(u=>URL.revokeObjectURL(u));objects=[]}
 function validView(seq,panel){return currentRoot?.isConnected&&currentPanel===panel&&sequence===seq}
 function err(panel,e){panel.append(mk("p",errorText(e),"pl-error"))}
 function busy(panel){const n=mk("p",tr("Chargement…","جارٍ التحميل…"),"pl-muted");panel.append(n);return ()=>n.remove()}
 function notice(panel,txt,cls="pl-notice"){panel.append(mk("p",txt,cls))}
 function loginPrompt(panel){
  notice(panel,tr("Un compte avec une adresse e-mail vérifiée est nécessaire pour proposer un cours ou le signaler.","يجب تأكيد البريد الإلكتروني لاقتراح درس أو الإبلاغ عنه."));
  panel.append(button(tr("Mon compte","حسابي"),()=>accountScreen(),"btn"))
 }
 function itemMeta(container,m){
  container.append(mk("div",(m.kind==="quiz"?"✦ Quiz":"◈ AR")+" · "+tr(...categories[m.category]),"pl-pill"),
    mk("h3",m.title,"pl-card-title"),mk("p",m.description||"", "pl-desc"),
    mk("div",m.author+" · "+(m.kind==="quiz"?m.count+" "+tr("questions","سؤال"):Math.ceil(m.duration/60)+" min")+" · "+date(m.publishedAt),"pl-muted"))
 }
 function copyLink(id){
  const url=new URL(location.pathname,location.href);url.search="?library="+encodeURIComponent(id);url.hash="";
  if(navigator.clipboard)navigator.clipboard.writeText(url.href).then(()=>toast(tr("Lien copié","تم نسخ الرابط"))).catch(()=>prompt(tr("Copie ce lien","انسخ الرابط"),url.href));
  else prompt(tr("Copie ce lien","انسخ الرابط"),url.href)
 }
 function publicCard(m){
  const card=mk("article",null,"card pl-card");itemMeta(card,m);
  const bar=mk("div",null,"pl-actions");
  bar.append(button(tr("Ouvrir","فتح"),()=>open(m.id),"btn"),button(tr("Copier le lien","نسخ الرابط"),()=>copyLink(m.id)));
  card.append(bar);return card
 }
 function start(id=null,tab="browse",quiz=null){
  chosen=quiz;sequence++;revoke();
  pagePlus(tr("Bibliothèque","المكتبة"),'<section class="pl-root" id="pl-root"><p class="pl-intro"></p><nav class="pl-tabs" id="pl-tabs"></nav><div id="pl-panel"></div></section>');
  currentRoot=document.getElementById("pl-root");currentTabs=document.getElementById("pl-tabs");currentPanel=document.getElementById("pl-panel");
  currentRoot.querySelector(".pl-intro").textContent=tr("Cours et quiz relus avant leur publication. Découvre, joue et partage.","دروس واختبارات تراجع قبل نشرها. اكتشف، تعلّم وشارك.");
  tabs(false);
  if(id&&idOK(id))open(id);else change(tab);
  const root=currentRoot;isAdmin().then(admin=>{if(admin&&currentRoot===root&&root.isConnected){tabs(true);highlight()}}).catch(()=>{})
 }
 function tabs(admin){
  currentTabs.replaceChildren(button(tr("Explorer","استكشف"),()=>change("browse")),
   button(tr("Proposer / Mes envois","اقترح / طلباتي"),()=>change("submit")));
  if(admin)currentTabs.append(button(tr("Modération","المراجعة"),()=>change("review")));
  [...currentTabs.children].forEach((b,i)=>b.dataset.tab=["browse","submit","review"][i]);highlight()
 }
 function highlight(){[...currentTabs.children].forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.tab===currentTab));b.classList.toggle("active",b.dataset.tab===currentTab)})}
 function change(tab){
  if(!currentRoot?.isConnected)return;
  const order=["browse","submit","review"];
  if(typeof EtchoMotion!=="undefined"&&(tab!==currentTab||currentPanel.hasAttribute("data-detail")))
   EtchoMotion.slide(currentPanel,currentPanel.hasAttribute("data-detail")||order.indexOf(tab)<order.indexOf(currentTab));
  currentPanel.removeAttribute("data-detail");
  currentTab=tab;highlight();sequence++;const s=sequence,current=currentPanel;revoke();current.replaceChildren();
  if(tab==="browse")browse(current,s);
  else if(tab==="submit")submitView(current,s);
  else reviewView(current,s)
 }
 async function browse(panel,seq){
  const controls=mk("section",null,"pl-filters");
  const search=mk("input");search.type="search";search.placeholder=tr("Chercher un cours…","ابحث عن درس…");
  search.setAttribute("aria-label",search.placeholder);
  const category=select(catOptions(),tr("Toutes les catégories","جميع الفئات"));category.setAttribute("aria-label",tr("Catégorie","الفئة"));
  const kind=select([["quiz","Quiz"],["ar","AR"]],tr("Tous les formats","جميع الأنواع"));kind.setAttribute("aria-label",tr("Format","النوع"));
  controls.append(search,category,kind);panel.append(controls);
  const grid=mk("div",null,"pl-grid");panel.append(grid);
  const done=busy(grid);
  try{
   const db=await readers(),[catSnap,setSnap]=await Promise.all([db.ref("libraryCatalog").orderByChild("publishedAt").limitToLast(100).get(),db.ref("librarySettings").get()]);
   const data=catSnap.val()||{},settings=setSnap.val()||{};
   if(!validView(seq,panel))return;
   done();if(settings.announcement){try{const n=mk("p",field(settings.announcement,240,true),"pl-notice");panel.prepend(n)}catch{}}const records=[];
   for(const [id,row] of Object.entries(data)){try{const m=metadata(row);if(m.id===id)records.push({...m,publishedAt:row.publishedAt})}catch{}}
   records.sort((a,b)=>(b.publishedAt||0)-(a.publishedAt||0));
   const render=()=>{
    const q=search.value.toLocaleLowerCase().trim();grid.replaceChildren();
    const rows=records.filter(m=>(!kind.value||m.kind===kind.value)&&(!category.value||m.category===category.value)&&(!q||[m.title,m.description,m.author,tr(...categories[m.category])].join(" ").toLocaleLowerCase().includes(q)));
    if(!rows.length)notice(grid,records.length?tr("Aucun résultat pour ces filtres.","لا توجد نتائج بهذه المرشحات."):tr("Pas encore de cours approuvé. Les enseignants peuvent proposer le premier.","لا توجد دروس معتمدة بعد. يمكن للأساتذة اقتراح أول درس."));
    rows.forEach(m=>grid.append(publicCard(m)))
   };
   search.oninput=category.onchange=kind.onchange=render;render()
  }catch(e){if(validView(seq,panel)){done();err(grid,e);grid.append(button(tr("Réessayer","أعد المحاولة"),()=>change("browse")))}}
 }
 function importedQuiz(data){
  return reId({id:Quizzes.newId(),title:data.meta.title,created:Date.now(),questions:JSON.parse(JSON.stringify(data.questions))})
 }
 async function playAR(data){
  const id=await ARLibrary.save({title:data.meta.title,plan:data.plan,audio:data.audio,filename:"Narration",form:{title:data.meta.title,language:"",course:"",script:"",notes:"",withModels:true}});
  location.assign("./assets/ar/index.html?lesson="+encodeURIComponent(id)+"&action=play&public=1")
 }
 function audioPreview(data,wrap){
  const url=URL.createObjectURL(data.audio);objects.push(url);
  const a=mk("audio");a.controls=true;a.preload="metadata";a.src=url;
  a.onloadedmetadata=()=>{if(!Number.isFinite(a.duration)||Math.abs(a.duration-data.plan.duration)>.6)err(wrap,Error(tr("Le minutage ne correspond pas à la durée audio.","توقيت الحركات لا يطابق مدة الصوت.")))};
  wrap.append(a);return a
 }
 function preview(data,wrap,review=false){
  const m=data.meta;
  if(m.kind==="quiz"){
   const ol=mk("ol",null,"pl-preview-list");
   const rows=review?data.questions:data.questions.slice(0,3);
   rows.forEach(q=>{
    const li=mk("li",null,"pl-question");li.append(mk("strong",q.q));
    if(review){
     // Show every normalized answer and explanation as plain text to the moderator.
     const detail=mk("pre",JSON.stringify(q,null,2),"pl-review-detail");li.append(detail)
    }
    ol.append(li)
   });wrap.append(ol);
   if(!review&&data.questions.length>3)wrap.append(mk("p",tr("… et les autres questions dans le quiz.","… وباقي الأسئلة داخل الاختبار."),"pl-muted"));
   return null
  }
  const a=audioPreview(data,wrap),ol=mk("ol",null,"pl-preview-list");
  data.plan.cues.slice(0,review?600:5).forEach(q=>ol.append(mk("li",q.at.toFixed(1)+" s · "+q.caption+(q.model?" · "+q.model:""))));
  wrap.append(ol);return a
 }
 async function open(id){
  currentTab="browse";highlight();sequence++;const seq=sequence,panel=currentPanel;revoke();panel.replaceChildren();
  panel.setAttribute("data-detail","");
  if(typeof EtchoMotion!=="undefined")EtchoMotion.slide(panel);
  panel.append(button(tr("← Bibliothèque","← المكتبة"),()=>change("browse")));const done=busy(panel);
  try{
   const db=await readers();if(!idOK(id))fail("Lien invalide.","رابط غير صالح.");
   const meta=(await db.ref("libraryCatalog/"+id).get()).val();
   if(!meta||meta.id!==id)fail("Ce cours est introuvable ou n’est plus publié.","الدرس غير موجود أو لم يعد منشوراً.");
   const data=await validate(meta,(await db.ref("libraryContent/"+id).get()).val());
   if(!validView(seq,panel))return;
   done();const section=mk("section",null,"card pl-detail");itemMeta(section,{...data.meta,publishedAt:meta.publishedAt});preview(data,section);
   const bar=mk("div",null,"pl-actions");
   if(data.meta.kind==="quiz"){
    bar.append(button(tr("Jouer en solo","العب فردياً"),()=>renderProfile("solo",importedQuiz(data)),"btn"),
     button(tr("Ajouter à mes quiz","أضف إلى اختباراتي"),()=>{
      if(Quizzes.upsert(importedQuiz(data)))toast(tr("Ajouté à tes quiz","أضيف لاختباراتك"));else toast(tr("Stockage plein","التخزين ممتلئ"))
     }),
     button(tr("Utiliser en classe","استعمل في القسم"),()=>{const z=importedQuiz(data);if(Quizzes.upsert(z))renderHostSetup(z.id);else toast(tr("Stockage plein","التخزين ممتلئ"))}))
   }else bar.append(button(tr("Regarder en AR","شاهد بـ AR"),async()=>{try{await playAR(data)}catch(e){err(section,e)}},"btn"));
   bar.append(button(tr("Copier le lien","نسخ الرابط"),()=>copyLink(id)),button(tr("Signaler","إبلاغ"),()=>reportForm(section,id)));
   section.append(bar);panel.append(section)
  }catch(e){if(validView(seq,panel)){done();err(panel,e)}}
 }
 function reportForm(host,id){
  host.querySelector(".pl-report")?.remove();const form=mk("form",null,"pl-report");
  if(!verified()){loginPrompt(form);host.append(form);return}
  const reason=select(reasonOptions(),tr("Motif du signalement","سبب الإبلاغ"));reason.required=true;
  const send=mk("button",tr("Envoyer au modérateur","أرسل للمراجع"),"btn");send.type="submit";form.append(label(tr("Motif","السبب"),reason),send);
  form.onsubmit=async e=>{e.preventDefault();send.disabled=true;
   try{if(!Object.hasOwn(reasons,reason.value))fail("Choisis un motif.","اختر السبب.");
    await mainDb().ref("libraryReports/"+id+"/"+uid()).set({reason:reason.value,at:stamp()});
    form.replaceChildren(mk("p",tr("Signalement envoyé. Merci.","تم إرسال الإبلاغ، شكراً."),"pl-notice"))
   }catch(e){send.disabled=false;err(form,e)}};
  host.append(form)
 }
 function statusBox(panel,record,refresh){
  if(!record||!record.meta||!Object.hasOwn(statusNames,record.status))return;
  const m=metadata(record.meta),box=mk("section",null,"card pl-status");box.append(mk("h3",tr("Dernier envoi","آخر طلب")),mk("strong",tr(...statusNames[record.status])),mk("p",m.title+" · "+date(record.submittedAt)));
  if(record.reason)box.append(mk("p",record.reason));
  if(record.status==="pending"){
   box.append(mk("p",tr("Ton cours n'est pas visible par les autres.","الدرس غير ظاهر للمستخدمين الآخرين.")));
   box.append(button(tr("Retirer ma proposition","سحب طلبي"),async()=>{
    if(!confirm(tr("Retirer cette proposition en attente ?","تريد سحب هذا الطلب؟")))return;
    try{await mainDb().ref().update({["libraryInbox/"+uid()]:{meta:m,submittedAt:record.submittedAt,status:"withdrawn",reason:""},["libraryPendingContent/"+uid()]:null});refresh()}catch(e){err(box,e)}
   }))
  }
  if(record.status==="approved")box.append(button(tr("Voir le cours publié","عرض الدرس المنشور"),()=>open(m.id),"btn"));
  panel.append(box)
 }
 async function submitView(panel,seq){
  if(!verified()){loginPrompt(panel);return}
  const done=busy(panel);
  try{
   const db=mainDb(),userId=uid(),ref=db.ref("libraryInbox/"+userId);
   const [latestValue,settingsValue]=await Promise.all([ref.get(),db.ref("librarySettings").get()]);
   const latest=latestValue.val(),settings=settingsValue.val()||{};
   if(!validView(seq,panel))return;
   done();statusBox(panel,latest,()=>change("submit"));
   if(latest?.status==="pending")return;
   if(settings.submissionsOpen===false){notice(panel,tr("Les propositions sont temporairement fermées par la modération.","أوقف المشرف استقبال الاقتراحات مؤقتاً."));return}
   const quizzes=Quizzes.list(),ars=await ARLibrary.list().catch(()=>[]);
   if(!validView(seq,panel))return;
   if(chosen?.questions&&!quizzes.some(z=>z.id===chosen.id))quizzes.unshift(chosen);
   const form=mk("form",null,"card pl-form");form.append(mk("h3",tr("Proposer un cours","اقتراح درس")));
   const kind=select([["quiz","Quiz"],["ar","AR"]]);let sources=[];
   const source=mk("select"),title=mk("input"),desc=mk("textarea"),author=mk("input");
   title.maxLength=90;title.required=true;desc.maxLength=400;desc.rows=3;author.maxLength=40;author.required=true;
   author.value=Cloud.user?.displayName&&!wordRisk.test(Cloud.user.displayName)?String(Cloud.user.displayName).slice(0,40):"";
   const category=select(catOptions(),tr("Choisir une catégorie…","اختر فئة…"));category.required=true;
   function sourceChange(){const item=sources[+source.value];title.value=item?String(item.title||"").slice(0,90):""}
   const sourceList=()=>{sources=kind.value==="quiz"?quizzes:ars;source.replaceChildren();sources.forEach((z,i)=>{const op=mk("option",String(z.title||tr("Sans titre","بدون عنوان")));op.value=i;source.append(op)});if(!sources.length){const op=mk("option",tr("Aucun cours enregistré","لا توجد دروس محفوظة"));op.value="";source.append(op)}source.disabled=!sources.length;sourceChange()};
   kind.onchange=sourceList;source.onchange=sourceChange;sourceList();
   if(chosen?.id){source.value=String(Math.max(0,quizzes.findIndex(z=>z.id===chosen.id)));sourceChange()}
   form.append(label(tr("Format","النوع"),kind),label(tr("Cours enregistré","الدرس المحفوظ"),source),
    label(tr("Titre public","العنوان العام"),title),label(tr("Catégorie","الفئة"),category),
    label(tr("Description (facultative)","وصف (اختياري)"),desc),label(tr("Nom public ou pseudonyme","الاسم العام أو المستعار"),author));
   notice(form,tr("Le quiz est publié avec ses questions et réponses. Pour AR, seules la narration (4 Mio maximum), les légendes, le minutage et les maquettes locales sont transmis. Les fichiers du cours, consignes privées et liens 3D externes sont exclus.","يُنشر الاختبار مع الأسئلة والأجوبة. في AR لا يُرسل إلا الصوت (4 ميغابايت كحد أقصى) والترجمة والتوقيت والمجسمات المحلية. لا تُرسل ملفات الدرس أو التعليمات الخاصة أو الروابط الخارجية."));
   const consent=mk("input");consent.type="checkbox";consent.required=true;const c=mk("label",null,"pl-consent");c.append(consent,mk("span",tr("J’ai les droits nécessaires, aucune donnée privée, et j’accepte la diffusion publique après validation.","لدي حقوق النشر اللازمة ولا توجد بيانات خاصة، وأوافق على النشر العام بعد المراجعة.")));
   const send=mk("button",tr("Envoyer pour modération","أرسل للمراجعة"),"btn");send.type="submit";form.append(c,send);
   form.onsubmit=async e=>{e.preventDefault();send.disabled=true;
    try{
     if(!consent.checked||!Object.hasOwn(categories,category.value)||source.disabled)fail("Choisis un cours, une catégorie et confirme les droits.","اختر درساً وفئة وأكد حقوق النشر.");
     const z=sources[Number(source.value)];if(!z)fail("Cours introuvable.","لم يُعثر على الدرس.");
     const file=kind.value==="quiz"?quizPayload(z):await arPayload(await ARLibrary.get(z.id));
     const m=metadata({id:db.ref("libraryCatalog").push().key,kind:kind.value,category:category.value,title:field(title.value,90),description:field(desc.value,400,true),author:field(author.value,40),count:file.count,duration:file.duration});
     // Verify the session has not changed while reading or encoding the lesson.
     if(db!==mainDb()||uid()!==userId)fail("Compte changé.","تغيّر الحساب.");
     await db.ref().update({["libraryInbox/"+userId]:{meta:m,submittedAt:stamp(),status:"pending",reason:""},["libraryPendingContent/"+userId]:file.payload});
     chosen=null;toast(tr("Proposition envoyée. Attends la modération.","تم إرسال الاقتراح. انتظر المراجعة."));change("submit")
    }catch(e){send.disabled=false;err(form,e)}
   };
   panel.append(form)
  }catch(e){if(validView(seq,panel)){done();err(panel,e);panel.append(button(tr("Réessayer","أعد المحاولة"),()=>change("submit")))}}
 }
 async function reviewView(panel,seq){
  const done=busy(panel);
  try{
   if(!await isAdmin()){
    done();notice(panel,tr("Tu n’es pas autorisé à modérer. Seul un administrateur Firebase peut accorder ce rôle.","ليست لديك صلاحية المراجعة. وحده مسؤول Firebase يستطيع منحها."),"pl-error");
    if(verified()&&typeof Account!=="undefined"&&Account.founder){
     const box=mk("section",null,"card pl-form");
     notice(box,tr("Pour configurer le rôle, copie ton identifiant Firebase (ce n’est ni un mot de passe ni un jeton). L’administrateur doit créer libraryAdmins/<UID> = true dans Realtime Database.","لتفعيل الصلاحية، انسخ معرّف Firebase (ليس كلمة مرور أو رمز دخول). يجب على مسؤول Firebase إضافة libraryAdmins/<UID> = true في Realtime Database."));
     const value=mk("input");value.value=uid();value.readOnly=true;value.dir="ltr";
     box.append(value,button(tr("Copier mon UID","نسخ معرّفي"),async()=>{try{await navigator.clipboard.writeText(value.value);toast(tr("UID copié","تم نسخ المعرّف"))}catch{value.select()}}),button(tr("Vérifier à nouveau","تحقق مجدداً"),()=>change("review")));panel.append(box)
    }else if(!verified())loginPrompt(panel);
    return
   }
   if(!validView(seq,panel))return;
   const db=mainDb(),user=Cloud.user,role=db.ref("libraryAdmins/"+user.uid);
   const check=s=>{if(!validView(seq,panel)){role.off("value",check);return}
    if(s?.val()!==true||!verified()||Cloud.user!==user)endSession()};
   role.on("value",check,()=>check(null));unwatch=()=>role.off("value",check);
   const [inbox,catalog,reports,settings]=await Promise.all([db.ref("libraryInbox").get(),db.ref("libraryCatalog").get(),db.ref("libraryReports").get(),db.ref("librarySettings").get()]);
   if(!validView(seq,panel))return;
   if(!await isAdmin()){if(validView(seq,panel))endSession();return}
   if(!validView(seq,panel))return;
   done();const submissions=inbox.val()||{},pub=catalog.val()||{},reps=reports.val()||{};
   adminSettings(panel,db,settings.val()||{},seq);
   panel.append(mk("h3",tr("Demandes à vérifier","طلبات للمراجعة")));
   let n=0;
   for(const [u,record] of Object.entries(submissions))if(record?.status==="pending"){n++;pendingCard(panel,db,u,record,seq)}
   if(!n)notice(panel,tr("Aucune demande en attente.","لا توجد طلبات معلقة."));
   panel.append(mk("h3",tr("Cours publiés et signalements","الدروس المنشورة والبلاغات")));
   if(!Object.keys(pub).length)notice(panel,tr("Rien à modérer.","لا توجد منشورات."));
   for(const [id,m0] of Object.entries(pub)){
    try{
     const m=metadata(m0),card=mk("article",null,"card pl-card");if(m.id!==id)continue;itemMeta(card,{...m,publishedAt:m0.publishedAt});
     const rr=Object.values(reps[id]||{});if(rr.length)card.append(mk("p",rr.length+" "+tr("signalement(s)","بلاغ")+": "+rr.map(x=>Object.hasOwn(reasons,x.reason)?tr(...reasons[x.reason]):"—").join(" · "),"pl-error"));
     const bar=mk("div",null,"pl-actions");bar.append(button(tr("Examiner","عرض"),()=>open(id)),button(tr("Dépublier","إلغاء النشر"),async()=>{
      if(!confirm(tr("Retirer ce cours de la bibliothèque publique ? Les copies déjà enregistrées ne pourront pas être retirées.","إزالة الدرس من المكتبة العامة؟ لن تُحذف النسخ التي حفظها المستخدمون.")))return;
      try{
       if(!await isAdmin())fail("Autorisations modifiées.","تغيّرت الصلاحيات.");
       const updates={["libraryCatalog/"+id]:null,["libraryContent/"+id]:null};
       const entry=Object.entries(submissions).find(([,r])=>r?.meta?.id===id&&r.status==="approved");
       if(entry)updates["libraryInbox/"+entry[0]]={meta:metadata(entry[1].meta),submittedAt:entry[1].submittedAt,status:"unpublished",reason:tr("Retiré de la bibliothèque.","أزيل من المكتبة.")};
       for(const reporter of Object.keys(reps[id]||{}))updates["libraryReports/"+id+"/"+reporter]=null;
       await db.ref().update(updates);change("review")
      }catch(e){err(card,e)}
     }));
     if(rr.length)bar.append(button(tr("Classer les signalements","إغلاق البلاغات"),async()=>{try{const upd={};for(const reporter of Object.keys(reps[id]))upd["libraryReports/"+id+"/"+reporter]=null;await db.ref().update(upd);change("review")}catch(e){err(card,e)}}));
     card.append(bar);panel.append(card)
    }catch(e){err(panel,e)}
   }
  }catch(e){if(validView(seq,panel)){done();err(panel,e)}}
 }
 function adminSettings(panel,db,settings,seq){
  const box=mk("section",null,"card pl-form");box.append(mk("h3",tr("Paramètres de la bibliothèque","إعدادات المكتبة")));
  const open=mk("input");open.type="checkbox";open.checked=settings.submissionsOpen!==false;
  const l=mk("label",null,"pl-consent");l.append(open,mk("span",tr("Autoriser les nouvelles propositions","السماح باقتراح دروس جديدة")));
  const ann=mk("textarea");ann.rows=2;ann.maxLength=240;ann.value=typeof settings.announcement==="string"?settings.announcement.slice(0,240):"";
  const save=button(tr("Enregistrer les paramètres","حفظ الإعدادات"),async()=>{
   save.disabled=true;
   try{
    if(!await isAdmin())fail("Autorisations modifiées.","تغيّرت الصلاحيات.");
    await db.ref("librarySettings").set({submissionsOpen:open.checked,announcement:field(ann.value,240,true)});
    toast(tr("Paramètres enregistrés.","تم حفظ الإعدادات."));change("review")
   }catch(e){save.disabled=false;err(box,e)}
  },"btn");
  box.append(l,label(tr("Annonce publique (facultative)","إعلان عام (اختياري)"),ann),save);panel.append(box);
  const stats=mk("section",null,"card pl-form");stats.append(mk("h3",tr("Activité anonyme · 14 derniers jours","النشاط المجهول · آخر 14 يوماً")));panel.append(stats);
  db.ref("stats").orderByKey().limitToLast(14).get().then(snap=>{
   if(!validView(seq,panel))return;
   const totals={};for(const row of Object.values(snap.val()||{}))for(const [k,v] of Object.entries(row||{}))if(/^[a-z_]{1,20}$/.test(k)&&typeof v==="number"&&v>=0)totals[k]=(totals[k]||0)+v;
   if(!Object.keys(totals).length){notice(stats,tr("Pas encore de compteurs disponibles.","لا توجد عدادات بعد."));return}
   const dl=mk("dl",null,"pl-counters");Object.entries(totals).sort().forEach(([k,v])=>{dl.append(mk("dt",k.replaceAll("_"," ")),mk("dd",v.toLocaleString()))});stats.append(dl)
  }).catch(e=>{if(validView(seq,panel))err(stats,e)})
 }
 function pendingCard(panel,db,u,r,seq){
  const card=mk("article",null,"card pl-card");panel.append(card);
  let m;try{m=metadata(r.meta);itemMeta(card,m)}catch(e){err(card,e);return}
  const openBtn=button(tr("Contrôler le contenu avant décision","افحص المحتوى قبل القرار"),async()=>{
   openBtn.disabled=true;const wait=busy(card);
   try{
    const payload=(await db.ref("libraryPendingContent/"+u).get()).val();
    const data=await validate(m,payload);if(!validView(seq,panel))return;wait();
    const a=preview(data,card,true);
    const checklist=mk("label",null,"pl-consent"),check=mk("input");check.type="checkbox";
    checklist.append(check,mk("span",tr("Je confirme avoir vérifié les réponses, le contenu, les droits et l’absence de données privées (écoute audio comprise pour AR).","أؤكد مراجعة الإجابات والمحتوى والحقوق وغياب البيانات الخاصة (مع الاستماع للصوت في AR).")));card.append(checklist);
    const bar=mk("div",null,"pl-actions"),why=mk("input");why.maxLength=400;why.placeholder=tr("Motif du refus","سبب الرفض");
    const approve=button(tr("Approuver et publier","قبول ونشر"),async()=>{
     approve.disabled=true;
     try{
      if(!await isAdmin()||!check.checked||a&&(!Number.isFinite(a.duration)||Math.abs(a.duration-data.plan.duration)>.6))fail("Vérifications incomplètes.","المراجعة غير مكتملة.");
      if((await db.ref("libraryCatalog/"+m.id).get()).exists())fail("Identifiant déjà publié. Demande un nouvel envoi.","المعرّف منشور سابقاً. اطلب إعادة الإرسال.");
      const updates={["libraryCatalog/"+m.id]:{...m,publishedAt:stamp()},["libraryContent/"+m.id]:data.payload,["libraryInbox/"+u]:{meta:m,submittedAt:r.submittedAt,status:"approved",reason:""},["libraryPendingContent/"+u]:null};
      await db.ref().update(updates);change("review")
     }catch(e){approve.disabled=false;err(card,e)}
    },"btn");approve.disabled=true;
    const gate=()=>approve.disabled=!check.checked||!!(a&&(!Number.isFinite(a.duration)||Math.abs(a.duration-data.plan.duration)>.6));check.onchange=gate;if(a)a.addEventListener("loadedmetadata",gate);gate();
    const reject=button(tr("Refuser","رفض"),async()=>{
     try{if(!validView(seq,panel)||!await isAdmin())return;const reason=field(why.value,400);await db.ref().update({["libraryInbox/"+u]:{meta:m,submittedAt:r.submittedAt,status:"rejected",reason},["libraryPendingContent/"+u]:null});change("review")}catch(e){err(card,e)}
    });
    bar.append(approve,why,reject);card.append(bar)
   }catch(e){wait();err(card,e);card.append(button(tr("Refuser le contenu invalide","رفض المحتوى غير الصالح"),async()=>{
    try{if(!validView(seq,panel)||!await isAdmin())return;await db.ref().update({["libraryInbox/"+u]:{meta:m,submittedAt:r.submittedAt,status:"rejected",reason:tr("Contenu ou format invalide.","المحتوى أو الصيغة غير صالح.")},["libraryPendingContent/"+u]:null});change("review")}catch(e){err(card,e)}
   }))}
  },"btn");card.append(openBtn)
 }
 return {start,endSession,quizPayload,arPayload,validate,metadata,publicPlan,audioCheck,decode,encode,categories,idOK,maxAudio}
})();
function openPublicLibrary(id){PublicLibrary.start(typeof id==="string"?id:null)}
function publicLibraryPublish(quiz){PublicLibrary.start(null,"submit",quiz)}
function openAdminDashboard(){PublicLibrary.start(null,"review")}
