const signedProfile=()=>typeof ProfileSync!=="undefined"&&ProfileSync.use();
const readPlus=(key,initial)=>{
 if(signedProfile()){
  if(key==="favorites")return ProfileSync.favorites();
  if(key.startsWith("regalia_"))return ProfileSync.pref(key,initial)
 }
 try{return JSON.parse(ls.get(Account.key("plus_"+key)))??initial}catch{return initial}
};
// Localized labels for the founder's cosmetic collection; IDs remain stable.
function avatarName(id){
 const ar={sovereign:"إيتشو الملك",onyx:"حارس الأونيكس",astral:"رحّال النجوم",emerald:"حكيم الزمرد",phoenix:"العنقاء الملكية"};
 return isRoyalAvatar(id)?dual(CHARS[id].n,ar[id]||CHARS[id].n):CHARS[id].n
}
function avatarTag(id){
 const ar={sovereign:"سيّد الممالك · درع مخملي وتاج ذهبي",onyx:"حارس الأونيكس · قوة وهيبة",astral:"رحّال النجوم · نور المجرات",emerald:"حكيم الزمرد · حكمة ووقار",phoenix:"العنقاء الملكية · بريق النار"};
 return isRoyalAvatar(id)?dual(CHARS[id].tag,ar[id]||"شخصية حصرية للمؤسس"):CHARS[id].tag
}
function royalCollectionPicker(av){
 if(!Account.avatarFounder)return "";
 return `<div class="royal-gallery"><div class="royal-gallery-head"><span>♛</span><div><h3>${dual("Collection royale","المجموعة الملكية")}</h3><p>${dual("5 personnages exclusifs au fondateur","5 شخصيات حصرية للمؤسس")}</p></div><span class="royal-gallery-count">05</span></div>
 <div class="royal-gallery-grid" aria-label="${dual("Personnages exclusifs","الشخصيات الحصرية")}">${ROYAL_AVATARS.map(id=>`<button type="button" data-avplus="${id}" class="royal-gallery-card" aria-pressed="${id===av}" aria-label="${esc(avatarName(id))}" title="${esc(avatarName(id))}" style="--avatar-accent:${CHARS[id].c}"><span class="royal-gallery-art">${charSVG(id,id===av?"happy":"idle")}</span><b>${esc(avatarName(id))}</b><small>${id===av?dual("✓ Sélectionné","✓ مختار"):dual("Exclusif","حصري")}</small></button>`).join("")}</div></div>`
}
function currentProfileAvatar(fallback="pixel"){
 const owner=!!Account.avatarFounder, key=owner?"founder_avatar":"avatar";
 const local=ls.get(Account.key(owner?"m102founderav":"m102av"));
 const value=signedProfile()?ProfileSync.pref(key,local||(owner?ROYAL_AVATAR:fallback)):local||(owner?ROYAL_AVATAR:fallback);
 return allowedAvatar(value,owner)
}
function setProfileAvatar(value){
 const owner=!!Account.avatarFounder;
 if(allowedAvatar(value,owner)!==value)return false;
 if(signedProfile()){if(!ProfileSync.setAvatar(value)){toast(dual("Impossible de sauvegarder ce choix.","تعذّر حفظ اختيارك."));return false}return true}
 ls.set(Account.key(owner?"m102founderav":"m102av"),value);return true
}
function storePlus(key,data){
 if(signedProfile()&&key.startsWith("regalia_")){
  if(ProfileSync.setPref(key,data))return true;
  toast(dual("Impossible de sauvegarder ce choix.","تعذّر حفظ اختيارك."));return false
 }
 try{localStorage.setItem(Account.key("plus_"+key),JSON.stringify(data));return true}
 catch{toast(dual("Stockage plein. Sauvegarde impossible.","مساحة التخزين ممتلئة."));return false}
}
const FOUNDER_PROGRESS=999999;
const profilePlus=()=>{
 if(signedProfile())return ProfileSync.view();
 const p=readPlus("progress",{xp:0,coins:0,days:0,seen:[],skins:[0],skin:0,wins:[]});
 if(Account.founder&&Account.user){p.xp=Math.max(FOUNDER_PROGRESS,Number(p.xp)||0);p.days=Math.max(FOUNDER_PROGRESS,Number(p.days)||0)}
 return p
};
const skins=["#189aa7","#955ae9","#db3977","#dd8722","#2574ea"];
function earn(st,r,profileUid=Account.user?.uid||null){
 if(!r||profileUid!==(Account.user?.uid||null))return "";
 const p=profilePlus();if(p.seen.includes(st.g))return "";
 const a=st.quest;
 const win=a&&(a.m===2?!!actor(r.p).place:a.m===5?a.value===2:a.m===7?r.p[20]===a.cup?.champion:a.m>=4?r.i===0&&!actor(r.p).out:won(a));
 const amount=10+Math.floor(r.p[3]/100)+(win?25:0);
 if(signedProfile()){
  // Consistent UTC day for the same account on different devices.
  if(!ProfileSync.award(st.g,amount,Math.floor(Date.now()/86400000),win?st.quest.m:null))return "";
  const next=profilePlus();
  return `<b class="plusReward">+${amount} XP　🔥 ${next.days}　◆ ${next.coins}</b>`
 }
 const day=new Date(),today=Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/86400000;
 if(today!==p.last){p.days=today===p.last+1?p.days+1:1;if(Account.founder&&Account.user)p.days=Math.max(FOUNDER_PROGRESS,p.days);p.last=today}
 if(win&&!p.wins.includes(st.quest.m))p.wins.push(st.quest.m);
 p.xp+=amount;p.coins+=Math.ceil(amount/5);p.seen=[st.g,...p.seen].slice(0,100);
 return storePlus("progress",p)?`<b class="plusReward">+${amount} XP　🔥 ${p.days}　◆ ${p.coins}</b>`:""
}
function profileSyncNote(){
 if(!signedProfile())return dual("Connecte-toi pour retrouver ta progression sur tes autres appareils.","سجّل الدخول لمزامنة تقدمك بين أجهزتك.");
 const state=ProfileSync.status(),labels={
  ready:dual("☁ Synchronisé avec ton compte.","☁ تمّت المزامنة مع حسابك."),
  offline:dual("Hors ligne : les changements seront envoyés à la reconnexion.","غير متصل: ستُرسل التغييرات عند عودة الإنترنت."),
  pending:dual("☁ Changements locaux en attente de synchronisation.","☁ تغييرات محلية في انتظار المزامنة."),
  error:dual("Synchronisation indisponible. Les changements restent sur cet appareil.","المزامنة غير متاحة. التغييرات محفوظة على هذا الجهاز."),
  storage:dual("Stockage plein : libère de l’espace pour synchroniser.","التخزين ممتلئ: حرّر مساحة للمزامنة."),
  loading:dual("☁ Chargement de ton compte…","☁ جارٍ تحميل حسابك…")
 };
 return labels[state]||labels.loading
}
let installEvent;
addEventListener("beforeinstallprompt",event=>{event.preventDefault();installEvent=event});
function pagePlus(title,content,back=renderHome){
 VIEW="learn";app.innerHTML=topbar()+`<main class="wrap plus"><button class="back" id="returnPlus">← Retour</button><h2>${esc(title)}</h2>${content}</main>`;
 bindBar();$("#returnPlus").onclick=back;scrollTo(0,0)
}
function showProfilePlus(){
 const preview=ProfilePreview.read();
 if(preview){
  pagePlus(dual("Mon profil","ملفي"),`<section class="card center">
   <h2>${esc(preview.name)}</h2><div class="portrait">${charSVG(preview.avatar,"happy")}</div>
   <b>${preview.xp} XP · 🔥 ${preview.days} · ◆ ${preview.coins}</b>
   <p class="muted" role="status">${dual("Aperçu enregistré sur cet appareil. Connexion en cours…","معاينة محفوظة على هذا الجهاز. جارٍ الاتصال…")}</p>
   <button class="sbtn" id="accountOpen">${dual("Se connecter","تسجيل الدخول")}</button></section>`);
  VIEW="collection";$("#accountOpen").onclick=()=>accountScreen();return
 }
 const p=profilePlus(),av=currentProfileAvatar();
 const badges=[p.xp&&"🏅 "+dual("Premier quiz","أول اختبار"),p.days>=3&&"🔥 3 "+dual("jours","أيام"),...p.wins.map(m=>"★ "+worlds()[m][0])].filter(Boolean);
 pagePlus(dual("Mon profil","ملفي"),`${Account.founder?founderCollection(av):""}
 <section class="card center">
 <div class="tools"><button id="accountOpen">${Account.user?dual("Gérer mon compte","إدارة حسابي"):dual("Se connecter","دخول")}</button>
 ${Account.user?"":`<button id="accountJoin">${dual("Créer un compte","إنشاء حساب")}</button>`}</div>
 ${Account.user&&!Account.founder?`<h2>${Account.label()}</h2>`:""}
 <div ${Account.founder?"hidden":""} class="portrait" style="background:${skins[p.skin]}">${charSVG(av,"happy")}</div>
 <b>${dual("Niveau","المستوى")} ${1+Math.floor(p.xp/200)} · ${p.xp} XP · 🔥 ${p.days} ${dual("jours","أيام")} · ◆ ${p.coins}</b>
 <p>${badges.join("　")||dual("Termine un quiz pour gagner ton premier badge.","أكمل اختباراً لتحصل على شارتك الأولى.")}</p>
 ${Account.avatarFounder?`<h3 class="standard-avatar-heading">${dual("Personnages classiques","الشخصيات العادية")}</h3>`:""}
 <div class="tools profile-avatar-options">${CHAR_IDS.map(a=>`<button type="button" data-avplus="${a}" aria-pressed="${a===av}" aria-label="${esc(avatarName(a))}" title="${esc(avatarName(a))}">${charSVG(a,"idle")}</button>`).join("")}</div>
 <h3>${dual("Couleur du profil et de l’interface","لون الملف والواجهة")}</h3>
 <div class="tools">${skins.map((s,i)=>`<button data-skin="${i}" style="background:${s};color:white">${p.skin===i?"✓":p.skins.includes(i)||Account.founder?"●":"20 ◆"}</button>`).join("")}</div>
 <p class="muted" role="status">${profileSyncNote()}</p><p class="muted">${dual("Ton compte synchronise ta progression et tes préférences.","عند تسجيل الدخول تتزامن نقاط الخبرة والأيام المتتالية والإضافات والمفضلة الخاصة. الملاحظات والوسائط تبقى على هذا الجهاز.")}</p>
 <button class="btn" id="installer">${dual("Installer Etcho Quiz","ثبّت التطبيق")}</button><p id="installTip"></p></section>`);
 VIEW="collection";bindRegalia();
 $("#accountOpen").onclick=()=>accountScreen();
 if($("#accountJoin"))$("#accountJoin").onclick=()=>accountScreen("join");
 app.querySelectorAll("[data-avplus]").forEach(b=>b.onclick=()=>{
  const before=b.getBoundingClientRect().top,id=b.dataset.avplus;
  if(setProfileAvatar(id)){showProfilePlus();const replacement=app.querySelector(`[data-avplus="${id}"]`);if(replacement){scrollBy(0,replacement.getBoundingClientRect().top-before);replacement.focus({preventScroll:true})}}
 });
 app.querySelectorAll("[data-skin]").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.skin;
  if(signedProfile()){
   const result=ProfileSync.chooseSkin(i);
   if(result==="poor")return toast(dual("Il faut 20 ◆","تحتاج إلى 20 ◆"));
   if(result!=="ok")return toast(dual("Impossible de sauvegarder ce choix.","تعذّر حفظ اختيارك."));
   applySkin();showProfilePlus();return
  }
  if(!Account.founder&&!p.skins.includes(i)){if(p.coins<20)return toast(dual("Il faut 20 ◆","تحتاج إلى 20 ◆"));p.coins-=20;p.skins.push(i)}
  p.skin=i;storePlus("progress",p);applySkin();showProfilePlus()
 });
 $("#installer").onclick=()=>{if(installEvent){installEvent.prompt();installEvent=null}else $("#installTip").textContent=dual("Menu du navigateur → Installer l’application ou Partager → Sur l’écran d’accueil sur iPhone.","من قائمة المتصفح اختر تثبيت التطبيق أو من مشاركة على آيفون اختر إضافة للشاشة الرئيسية.")}
}
function applySkin(){document.documentElement.style.setProperty("--accentPlus",skins[profilePlus().skin]||skins[0])}
applySkin();
function restorePlus(){
 const list=readPlus("bin",[]);
 pagePlus(dual("Corbeille · 20 derniers quiz","آخر 20 اختباراً محذوفاً"),list.map((z,i)=>`<button class="role" data-restore="${i}">↺ ${esc(z.title)}</button>`).join("")||dual("Corbeille vide","لا توجد اختبارات محذوفة"),quizHub);
 if(list.length){
 const clear=document.createElement("button");clear.className="sbtn";clear.textContent=dual("Vider la corbeille","إفراغ المحذوفات");
 clear.onclick=()=>{if(confirm(dual("Supprimer définitivement ces quiz ?","حذف نهائي؟"))){storePlus("bin",[]);restorePlus()}};$(".plus").append(clear)}
 app.querySelectorAll("[data-restore]").forEach(b=>b.onclick=()=>{
 const i=+b.dataset.restore,z=list[i];if(Quizzes.get(z.id))z.id=Quizzes.newId();
 if(Quizzes.upsert(reId(z))){list.splice(i,1);storePlus("bin",list);restorePlus()}
 })
}
function insights(r,rates){
 if(!rates.length||!r.players.length)return "";
 const avg=rates.reduce((a,b)=>a+b,0)/rates.length;
 const weak=rates.map((x,i)=>x<.6?i:-1).filter(i=>i>=0);
 return `<section class="card"><h3>${dual("Bilan de classe","حصيلة القسم")}</h3>
 <p>${dual("Moyenne","المعدل")} ${(avg*20).toFixed(1)}/20 · ≥ 10/20 : ${pct(r.players.filter(p=>playerRate(p)>=.5).length/r.players.length)}</p>
 ${weak.length?`<p>${dual("À reprendre (moins de 60 %)","للمراجعة (أقل من 60٪)")} : ${weak.map(i=>"Q"+(i+1)).join(", ")}</p>${r.review?'<button class="btn" id="remediate">'+dual("Créer un quiz de révision","أنشئ اختبار مراجعة")+'</button>':""}`:dual("Toutes les questions atteignent 60 %.","بلغت كل الأسئلة 60٪.")}</section>`
}
function weeklyPlus(list){
 const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7);
 const board=new Map();
 for(const game of list)if(game.date>=start)for(const p of game.players){const id=JSON.stringify([p.n,!!p.royal]);board.set(id,{p,total:(board.get(id)?.total||0)+p.score})}
 return board.size?`<section class="card"><h3>${dual("Cette semaine · cumul par pseudo","ترتيب الأسبوع حسب الاسم المستعار")}</h3><ol>${[...board.values()].sort((x,y)=>y.total-x.total).slice(0,10).map(({p,total})=>`<li>${displayNamePlate(p.n,p.royal)} · ${Number(total)} pts</li>`).join("")}</ol></section>`:""
}
async function certificatePlus(r,i){
 const p=r?.players[i];if(!p||playerRate(p)<.5)return;
 const ref=r.id+"-"+i;
 pagePlus(dual("Attestation de réussite","شهادة نجاح"),`<section class="paper certificate"><h3>Etcho Quiz</h3><h1>${dual("Attestation de réussite","شهادة نجاح")}</h1><h2>${displayNamePlate(p.n,p.royal)}</h2><p>${esc(r.quiz)}</p><b>${pct(playerRate(p))} · ${new Date(r.date).toLocaleDateString()}</b><div id="proof"></div><small>${esc(ref)} · ${dual("Vérification sur l’appareil du formateur","التحقق على جهاز المكوّن")}</small></section><div class="tools"><button id="printCert">${dual("Imprimer","طباعة")}</button></div>`,()=>renderResults(r.id));
 $("#printCert").onclick=()=>print();
 try{
 if(!window.qrcode)await loadScriptOnce(["./assets/ar/vendor/qrcode.js","https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js","https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"]);
 const qr=qrcode(0,"M");qr.addData(location.origin+location.pathname+"#cert="+encodeURIComponent(ref));qr.make();
 if($("#proof"))$("#proof").innerHTML=qr.createSvgTag({cellSize:3,margin:4})
 }catch{}
}
function checkProof(){
 const match=location.hash.match(/^#cert=(r[a-z0-9]+)-(\d+)$/);if(!match)return;
 const r=Results.get(match[1]);if(!r?.players[+match[2]])return toast(dual("Vérifie ce code depuis les résultats du formateur.","تحقق من الرمز على جهاز المكوّن."),6000);
 certificatePlus(r,+match[2])
}
addEventListener("hashchange",checkProof);
function demoPlus(){
 const data=[
 [dual("Quelle est la capitale du Maroc ?","ما عاصمة المغرب؟"),["Rabat","Fès","Agadir","Casablanca"]],
 [dual("Combien de minutes dans une heure ?","كم دقيقة في الساعة؟"),["60","90","45","100"]],
 [dual("Quel nombre est premier ?","ما العدد الأولي؟"),["7","8","10","9"]],
 [dual("Quelle planète est la plus proche du Soleil ?","ما أقرب كوكب للشمس؟"),dual(["Mercure","Terre","Mars","Vénus"],["عطارد","الأرض","المريخ","الزهرة"])],
 [dual("Quelle couleur obtient-on avec de la lumière rouge et verte ?","ما لون مزج الضوء الأحمر والأخضر؟"),dual(["Jaune","Bleu","Noir","Cyan"],["أصفر","أزرق","أسود","سماوي"])],
 [dual("Combien de côtés a un hexagone ?","كم ضلعاً للشكل السداسي؟"),["6","4","8","5"]]
 ];
 const questions=data.map(([q,opts])=>normQ({type:"mcq",q,opts,a:0,ex:q+" — "+opts[0]}));
 renderProfile("solo",reId({id:"tryEtcho",title:dual("Découverte · Culture générale","تجربة · ثقافة عامة"),questions}))
}
