// Founder profile and perks; database access remains scoped by Firebase UID.
// Public fingerprint only: the verified founder can copy it from their profile.
const FOUNDER_UID_SHA256="5ad4de038ffe919e982ac58656240cfc34f67248ee54ac3f2df7f85b8b161db7";
const YASSIR_EMAIL_SHA256="25da794b7cd8b490bf32bcba6c75addb90e7d30988532a588555b96d77ab5acc";
// A short-lived, read-only view for reloads in this tab. Never used for
// account keys, sync, privileges, purchases or writes to the game profile.
const ProfilePreview=(()=>{
 const key="etcho.preview.v1",logout="etcho.preview.logout";
 function clear(){try{sessionStorage.removeItem(key)}catch{}}
 function invalidate(){
  clear();
  try{localStorage.setItem(logout,String(Date.now()))}catch{}
 }
 function read(){
  if(Account.ready||Account.user)return null;
  try{
   const p=JSON.parse(sessionStorage.getItem(key));
   if(!p)return null;
   const age=Date.now()-p.at;
   if(!Number.isSafeInteger(p.at)||age<0||age>12*3600e3||p.at<=Number(localStorage.getItem(logout))||
      typeof p.name!=="string"||!p.name||p.name.length>14||p.name.includes("@")||
      ![p.xp,p.days,p.coins].every(n=>Number.isSafeInteger(n)&&n>=0)){clear();return null}
   return {name:p.name,avatar:allowedAvatar(p.avatar,false),xp:p.xp,days:p.days,coins:p.coins}
  }catch{return null}
 }
 function remember(){
  if(!Account.ready||!Cloud.enabled()||!Account.user||Account.user.isAnonymous)return;
  try{
   const {xp,days,coins}=profilePlus(),avatar=allowedAvatar(currentProfileAvatar(),false);
   const name=Account.user.displayName?.includes("@")?dual("Mon profil","ملفي"):clean(Account.name());
   sessionStorage.setItem(key,JSON.stringify({at:Date.now(),name,avatar,xp,days,coins}))
  }catch{}
 }
 if(typeof addEventListener==="function")addEventListener("storage",e=>{
  if(e.key!==logout)return;
  clear();
  if(!Account.ready&&typeof VIEW!=="undefined"){
   if(VIEW==="home")renderHome();
   else if(VIEW==="collection")showProfilePlus()
  }
 });
 return {read,remember,clear,invalidate}
})();
// Local UI backoff. Firebase enforces its own limits independently of this browser.
const AuthAttempts=(()=>{
 const key="etcho.auth.attempts.v1";
 let memory={};
 function reserve(action){
  const group=["reset","resetSelf","send"].includes(action)?"mail":"auth";
  const now=Date.now(),limit=group==="mail"?3:5;
  try{const raw=JSON.parse(localStorage.getItem(key));if(raw&&typeof raw==="object"&&!Array.isArray(raw))memory=raw}catch{}
  const recent=(Array.isArray(memory[group])?memory[group]:[]).filter(t=>Number.isSafeInteger(t)&&t<=now&&now-t<60000);
  if(recent.length>=limit)throw {code:"auth/too-many-requests"};
  memory[group]=[...recent,now];
  try{localStorage.setItem(key,JSON.stringify(memory))}catch{}
 }
 return {reserve}
})();
function validateCredentials(mode,email,pass){
 if(!["login","join","link","reset"].includes(mode))return;
 if(email.length>254||!/^([^@\s]+)@[^@\s]+$/.test(email))throw {code:"auth/invalid-email"};
 if(mode==="reset")return;
 if(!pass||pass.length>4096)throw {code:"auth/invalid-credential"};
 if(mode!=="login"&&(pass.length<12||pass.trim().length===0))throw {code:"auth/weak-password"};
}
const Account={
  founderName:"",
  founder:false,avatarFounder:false,ready:false,revision:0,working:false,
  get user(){return Cloud.user},
  key(k){return this.user?"account/"+this.user.uid+"/"+k:k},
  name(){return this.founder?this.founderName:clean(this.user?.displayName)||dual("Mon compte","حسابي")},
  badge(){return `<svg class="verified" role="img" aria-label="${dual("Compte vérifié","حساب موثّق")}" viewBox="0 0 24 24"><path fill="#198cff" stroke="white" stroke-width="1.2" d="M12 1 15 3 19 3.6 20.4 7 23 10 22 14 21 18 17 20 14 23 10 22 6 21 4 17 1 14 2 10 3 6 7 4Z"/><path d="m7 12 3.3 3.3L17 8.6" stroke="white" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`},
  label(){if(this.founder&&typeof displayNamePlate==="function")return displayNamePlate(this.name(),royalSettings());return `<bdi class="accountLabel">${esc(this.name())}${this.founder?this.badge():""}</bdi>`},
  async matches(u){return !!await this.verifiedName(u)},
  async verifiedName(u){
    if(!u?.emailVerified||!u.email||!crypto.subtle)return false;
    const bytes=new TextEncoder().encode("etcho-quiz/owner/v1:"+u.email.trim().toLowerCase());
    const hash=await crypto.subtle.digest("SHA-256",bytes);
    const key=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
    return key=== "7aab922343f3140ae123fc2916a8f477c1d9b3b59a16c7f74736c052663ba626"?"etcho":key===YASSIR_EMAIL_SHA256?"yassir youssfi":""
  },
  async uidFingerprint(uid){
    if(typeof uid!=="string"||!uid||!crypto.subtle)return "";
    const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("etcho-quiz/live-owner/v1:"+uid));
    return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("")
  },
  async matchesUid(uid){return !!FOUNDER_UID_SHA256&&await this.uidFingerprint(uid)===FOUNDER_UID_SHA256},
  async changed(u,previous){
    const rev=++this.revision;
    if(previous&&previous.uid!==u?.uid)ProfilePreview.invalidate();
    else if(!u)ProfilePreview.clear();
    // QR participation uses the separate anonymous play session. A late
    // restoration of the main account must not tear down a pupil's player.
    const joiningPupil=!previous&&typeof CourseClassroom!=="undefined"&&CourseClassroom.active&&!CourseClassroom.host;
    this.founderName="";this.founder=false;this.avatarFounder=false;this.ready=true;
    if(previous?.uid!==u?.uid){
      if(typeof ProfileSync!=="undefined")ProfileSync.detach();
      if(previous&&typeof PublicLibrary!=="undefined")PublicLibrary.endSession();
      if(previous&&typeof H!=="undefined"&&H){leaveGame();renderHome()}
      clearTimeout(AS._t);resetStudioAccount();if(typeof resetInteractiveCourse==="function")resetInteractiveCourse();if(!joiningPupil&&typeof CourseClassroom!=="undefined"&&CourseClassroom.active)CourseClassroom.end(false);applySkin();
    }
    const name=await this.verifiedName(u).catch(()=>"");
    const founder=!!name;
    const avatarFounder=founder&&(name==="yassir youssfi"||await this.matchesUid(u.uid).catch(()=>false));
    if(rev!==this.revision||this.user!==u)return;
    this.founderName=name;this.founder=founder;this.avatarFounder=avatarFounder;
    if(typeof ProfileSync!=="undefined")try{ProfileSync.attach(u)}catch(e){console.warn("Profile sync:",e)}
    if(founder&&u.displayName!==name)u.updateProfile({displayName:name}).catch(()=>{});
    this.paint();
    ProfilePreview.remember();
    if(VIEW==="home")renderHome();
    else if(VIEW==="studio"&&previous?.uid!==u?.uid)renderStudio();
    else if(VIEW==="account"&&!this.working&&u)showProfilePlus();
    else if(VIEW==="collection")showProfilePlus();
    else if(!joiningPupil&&["course","ci-live"].includes(VIEW)&&previous?.uid!==u?.uid)renderHome();
    else if(previous&&u?.uid!==previous.uid&&!IN_GAME.includes(VIEW))renderHome();
    const nick=$("#f-name");
    if(nick&&this.founder){nick.value=name;nick.readOnly=true;if($("#f-dice"))$("#f-dice").hidden=true;if(typeof refreshAvatarPicker==="function")refreshAvatarPicker()}
  },
  paint(){
    const root=document.documentElement;
    root.toggleAttribute("data-founder",this.founder);
    root.dataset.regalia=this.founder?this.choice("aura"):"";
  },
  choice(k){const i=Number(readPlus("regalia_"+k,0));return [0,1,2].includes(i)?i:0},
  title(){return [dual("Fondateur","المؤسس"),dual("Architecte des mondes","مهندس العوالم"),dual("Maître du temps","سيّد الزمن")][this.choice("title")]},
  async auth(){
    for(let i=0;!this.ready&&i<100;i++)await new Promise(resolve=>setTimeout(resolve,100));
    if(!this.ready||!FB.main)throw {code:"auth/network-request-failed"};
    return FB.main.auth()
  }
};
function accountError(e){
 const messages={
 "invalid-email":["Vérifie ton e-mail.","تحقق من البريد الإلكتروني."],
 "weak-password":["Choisis un mot de passe fort de 12 caractères ou plus.","اختر كلمة سر قوية من 12 حرفاً على الأقل."],
 "too-many-requests":["Trop de tentatives. Réessaie plus tard.","محاولات كثيرة، حاول لاحقاً."],
 "network-request-failed":["Connexion indisponible. Réessaie dans un instant.","تعذر الاتصال. حاول بعد قليل."],
 "operation-not-allowed":["La connexion par mot de passe est désactivée. Utilise Google.","الدخول بكلمة السر غير مفعّل. استعمل Google."],
 "requires-recent-login":["Reconnecte-toi avant de continuer.","أعد تسجيل الدخول للمتابعة."],
 "popup-closed-by-user":["Connexion annulée.","أُلغي تسجيل الدخول."],
 "popup-blocked":["Autorise l’ouverture de la fenêtre Google.","اسمح بفتح نافذة Google."],
 "provider-already-linked":["Ce mode de connexion est déjà associé.","طريقة الدخول مرتبطة بالحساب مسبقاً."],
 "unauthorized-domain":["Domaine non autorisé dans Firebase.","نطاق الموقع غير مفعّل في Firebase."]
 };
 const code=(e?.code||"").replace(/^auth\//,"");
 const k=/PASSWORD_LOGIN_DISABLED|OPERATION_NOT_ALLOWED/.test(e?.message||"")?"operation-not-allowed":code;
 return dual(...(messages[k]||["Connexion impossible. Vérifie les informations ou essaie Google.","تعذّر الدخول. تحقّق من المعلومات أو جرّب Google."]))
}
function accountScreen(mode="login",notice=""){
 const u=Account.user;
 if(u&&!["link","manage"].includes(mode))mode="manage";
 if(!u&&["link","manage"].includes(mode))mode="login";
 const join=mode==="join",manage=mode==="manage",link=mode==="link",reset=mode==="reset";
 const heading=dual(...({join:["Créer un compte","إنشاء حساب"],login:["Se connecter","تسجيل الدخول"],manage:["Mon compte","حسابي"],link:["Ajouter un mot de passe","إضافة كلمة سر"],reset:["Réinitialiser le mot de passe","استعادة كلمة السر"]})[mode]);
 const hasPassword=u?.providerData?.some(p=>p.providerId==="password");
 pagePlus(heading,`<section class="card accountForm">
 ${manage?`<h2>${Account.label()}</h2><bdi dir="ltr">${esc(u.email)}</bdi>
 ${!u.emailVerified?`<button data-do="send" class="btn">${dual("Envoyer la vérification","أرسل رابط التحقق")}</button><button data-do="refresh" class="sbtn">${dual("J’ai confirmé mon e-mail","أكّدت بريدي")}</button>`:""}
 ${hasPassword?`<button data-do="resetSelf" class="sbtn">${dual("Changer le mot de passe par e-mail","تغيير كلمة السر عبر البريد")}</button>`:`<button data-page="link" class="sbtn">${dual("Ajouter un mot de passe","إضافة كلمة سر")}</button>`}
 <button class="btn" data-do="profile">${dual("Mon profil","ملفي")}</button>
 <button class="sbtn" data-do="exit">${dual("Déconnexion","تسجيل الخروج")}</button>`:
 `${!link&&!reset?`<button class="btn" data-do="google"><b>G</b>　${dual("Continuer avec Google","المتابعة عبر Google")}</button>
 <span class="muted">${dual("ou par e-mail","أو عبر البريد الإلكتروني")}</span>`:""}
 <form id="accountForm" method="post">
 ${join?`<label>${dual("Pseudo","الاسم المستعار")}<input name="nick" autocomplete="nickname" required maxlength="14"></label>`:""}
 <label>${dual("Adresse e-mail","البريد الإلكتروني")}<input dir="ltr" autocomplete="username" name="email" type="email" maxlength="254" required value="${esc(u?.email||"")}" ${link?"readonly":""}></label>
 ${reset?"":`<label>${dual("Mot de passe","كلمة السر")}<input dir="ltr" name="pass" autocomplete="${join||link?"new":"current"}-password" type="password" required ${join||link?'minlength="12" placeholder="12+"':""}></label>`}
 <button class="btn" type="submit">${reset?dual("Envoyer le lien","إرسال الرابط"):heading}</button></form>
 ${mode==="login"?`<button class="back" data-page="reset">${dual("Mot de passe oublié ?","نسيت كلمة السر؟")}</button>`:""}
 <button class="sbtn" data-page="${link?"manage":mode==="login"?"join":"login"}">${link?dual("Annuler","إلغاء"):mode==="login"?dual("Créer un compte","إنشاء حساب"):dual("Se connecter","تسجيل الدخول")}</button>`}
 <div role="status" id="accountNotice">${esc(notice)}</div></section>`,()=>u?showProfilePlus():renderHome());
 VIEW="account";
 const box=$(".accountForm"),form=$("#accountForm"),status=$("#accountNotice");
 box.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>accountScreen(b.dataset.page));
 async function run(action){
  if(Account.working)return;
  if(action==="profile")return showProfilePlus();
  Account.working=true;status.textContent=dual("Un instant…","لحظة…");
  const controls=box.querySelectorAll("button,input");controls.forEach(x=>x.disabled=true);
  try{
   const auth=Account.ready?FB.main.auth():await Account.auth();
   if(!box.isConnected)return;
   const field=k=>form?.elements.namedItem(k)?.value||"";
   const email=field("email").trim(),pass=field("pass");
   if(form?.elements.pass)form.elements.pass.value="";
   validateCredentials(action,email,pass);
   if(["login","join","link","reset","send","resetSelf"].includes(action))AuthAttempts.reserve(action);
   if(action==="google"){await Cloud.signIn()}
   else if(action==="exit"){ProfilePreview.clear();await Cloud.signOut();return renderHome()}
   else if(action==="send"){await u.sendEmailVerification();status.textContent=dual("Lien envoyé. Vérifie ta boîte mail.","أُرسل الرابط. راجع بريدك.");return}
   else if(action==="refresh"){await u.reload();await u.getIdToken(true);await Account.changed(auth.currentUser,u);return accountScreen("manage",u.emailVerified?dual("Adresse vérifiée.","تم التحقق."):dual("Confirmation en attente.","ننتظر تأكيد البريد."))}
   else if(reset||action==="resetSelf"){
    try{await auth.sendPasswordResetEmail(u?.email||email)}catch(e){if(e.code!=="auth/user-not-found")throw e}
    status.textContent=dual("Si le compte le permet, un lien arrivera par e-mail.","سيصلك رابط عبر البريد إذا كان الحساب يتيح الاستعادة.");return
   }else if(link){
    await u.linkWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,pass));
    return accountScreen("manage",dual("Mot de passe ajouté.","أُضيفت كلمة السر."))
   }else if(join){
    const nick=clean(field("nick"));
    if(!nick||nick!==field("nick").trim()||isBadName(nick)){status.textContent=dual("Choisis un autre pseudo.","اختر اسماً آخر.");return}
    const cred=await auth.createUserWithEmailAndPassword(email,pass);
    await cred.user.updateProfile({displayName:nick});
    const sent=await cred.user.sendEmailVerification().then(()=>true,()=>false);
    return accountScreen("manage",sent?dual("Compte créé. Confirme le lien reçu par e-mail.","تم إنشاء الحساب. أكّد الرابط في بريدك."):dual("Compte créé. Renvoie le lien de vérification.","تم إنشاء الحساب. أعد إرسال رابط التحقق."))
   }else await auth.signInWithEmailAndPassword(email,pass);
   if(auth.currentUser&&box.isConnected){if(Cloud.user!==auth.currentUser)Cloud.onUser(auth.currentUser);showProfilePlus()}
  }catch(e){status.textContent=accountError(e)}
  finally{Account.working=false;controls.forEach(x=>x.disabled=false)}
 }
 if(form)form.onsubmit=e=>{e.preventDefault();run(mode)};
 box.querySelectorAll("[data-do]").forEach(b=>b.onclick=()=>run(b.dataset.do))
}

function founderCollection(av){
 const symbols=[
  "M12 38 8 16l12 9 8-16 8 16 12-9-4 22z M14 44h28",
  "M28 6 34 21 50 23 38 34 41 49 28 41 15 49 18 34 6 23 22 21z",
  "M14 8h28M14 48h28M18 9v8l20 22v8M38 9v8L18 39v8M23 42h10"
 ];
 const titles=[dual("Fondateur","المؤسس"),dual("Architecte des mondes","مهندس العوالم"),dual("Maître du temps","سيّد الزمن")];
 const auras=[dual("Éclipse","الكسوف"),dual("Aurore","الشفق"),dual("Supernova","المستعر")];
 return `<section class="regalia" aria-label="${esc(Account.name())}">
 <div class="edition"><span>${Account.name()==="etcho"?"ETCHO　 /　 001":"YASSIR YOUSSFI　 /　 002"}</span><span>✦　${dual("ÉDITION FONDATEUR","نسخة المؤسس")}</span></div>
 <div class="orbit ${Account.avatarFounder&&isRoyalAvatar(av)?"royal-avatar-orbit":""}"><div>${charSVG(av,"happy")}</div></div>
 ${Account.avatarFounder&&isRoyalAvatar(av)?`<div class="royal-avatar-edition">♛ ${esc(avatarName(av))+" · "+dual("Exclusif","حصري")}</div>`:""}
 <h2>${Account.label()}</h2><div class="founderTitle">${Account.title()}</div>
 <p>👑 ${dual("Bonus +0,25 (25 %)","Bonus +0.25 (25%)")} · ${dual("Entraînement","التدريب")}${Account.name()==="etcho"&&FOUNDER_UID_SHA256?dual(" et parties vérifiées"," والمباريات الموثّقة"):""}</p>
 <div class="tools"><button class="btn" id="founderAdmin">${dual("Administration","لوحة الإدارة")}</button><button class="sbtn" id="founderAdminUid">${dual("Copier mon UID d’administration","نسخ UID الإدارة الخاص بي")}</button></div>
 <p class="muted">${dual("UID de compte (pas un mot de passe). Les droits administrateur sont vérifiés par le serveur.","معرّف الحساب UID (ليس كلمة السر). صلاحيات الإدارة يتحقق منها الخادم.")}</p>
 <input id="founderAdminUidValue" aria-label="UID" dir="ltr" readonly hidden>
 ${Account.name()==="etcho"&&FOUNDER_UID_SHA256?"":`<button id="founderFingerprint" class="sbtn">${dual("Copier mon identifiant de vérification","نسخ معرّف التحقق الخاص بي")}</button><input id="founderFingerprintValue" aria-label="${dual("Identifiant de vérification","معرّف التحقق")}" dir="ltr" readonly hidden>`}
 ${royalCollectionPicker(av)}
 <div class="medals">${titles.map((title,i)=>`<button data-regal="title" data-choice="${i}" aria-pressed="${Account.choice("title")===i}"><svg viewBox="0 0 72 84" aria-hidden="true"><path d="M19 43 14 79l22-10 22 10-5-36" fill="currentColor" opacity=".55"/><path d="M36 2 65 18v32L36 67 7 50V18Z" stroke="currentColor" stroke-width="2" fill="#14162a"/><path d="${symbols[i]}" transform="translate(14 12) scale(.78)" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>${title}</button>`).join("")}</div>
 <h3>${dual("Cadre et emblème","الإطار والرمز")}</h3>${regaliaPicker()}<h3>${dual("Aura","الهالة")}</h3><div class="auras">${auras.map((name,i)=>`<button data-regal="aura" data-choice="${i}" aria-pressed="${Account.choice("aura")===i}">${name}</button>`).join("")}</div>
 </section>`
}
function bindRegalia(){
 if(!Account.founder)return;
 const verifiedFounder=async()=>{
  const uid=Account.user?.uid;
  return uid&&Account.user?.emailVerified&&await Account.matchesUid(uid).catch(()=>false)&&Account.founder&&Account.user?.uid===uid?uid:null
 };
 const admin=$("#founderAdmin");if(admin)admin.onclick=async()=>{
  if(!await verifiedFounder())return toast(dual("Compte fondateur non vérifié.","حساب المؤسس غير موثّق."));
  if(typeof openAdminDashboard!=="function")return toast(dual("Administration indisponible.","الإدارة غير متاحة."));
  openAdminDashboard()
 };
 const uidButton=$("#founderAdminUid");if(uidButton)uidButton.onclick=async()=>{
  const u=Account.user;
  if(!u?.emailVerified||!Account.founder||!uidButton.isConnected)return;
  const uid=u.uid;
  try{await navigator.clipboard.writeText(uid);toast(dual("UID copié","تم نسخ UID"))}
  catch{const field=$("#founderAdminUidValue");if(field){field.value=uid;field.hidden=false;field.select()}}
 };
 const copy=$("#founderFingerprint");if(copy)copy.onclick=async()=>{
  const uid=Account.user?.uid,value=await Account.uidFingerprint(uid);
  if(!value||!Account.founder||Account.user?.uid!==uid)return;
  const field=$("#founderFingerprintValue");field.value=value;field.hidden=false;field.select();
  try{await navigator.clipboard.writeText(value);toast(dual("Identifiant copié","تم نسخ المعرّف"))}catch{}
 };
 app.querySelectorAll("[data-regal]").forEach(b=>b.onclick=()=>{
  if(!Account.founder)return;
  if(!storePlus("regalia_"+b.dataset.regal,+b.dataset.choice))return;Account.paint();
  const top=scrollY;showProfilePlus();scrollTo(0,top)
 })
}
