/* Etcho Quiz · barre du haut, accueil, profil, démarrage */
/* ================= TOP BAR ================= */
// VIEW est déclaré dans core.js (lu tôt par net.js)
// chaque changement d'écran passe par topbar() : on y coupe la musique (relancée par les écrans de question)
function topbar(extra=""){Music.stop();closeMenu();return `<div class="bar"><button class="ibtn" id="menu-btn" title="Menu" aria-label="Ouvrir le menu" aria-haspopup="true">☰</button><img src="${IMG.logo}" alt=""><div class="ttl">Etcho Quiz<small>Quiz multijoueur en classe</small></div><div class="sp"></div>${extra}
 <button class="ibtn" id="mute" title="Son" aria-label="Activer ou couper le son">${Snd.on?"🔊":"🔇"}</button></div>`}
function toggleSound(){Snd.on=!Snd.on;Snd.save();const m=$("#mute");if(m)m.textContent=Snd.on?"🔊":"🔇";musicLevel()}
function musicLevel(){if(Music.out&&Snd.ctx)Music.out.gain.setValueAtTime(Snd.on&&Snd.music?Math.max(.0001,.9*Snd.vol):.0001,Snd.ctx.currentTime)}
// texte plus grand (lisibilité, vidéoprojecteur éloigné)
function setBig(on){document.documentElement.toggleAttribute("data-big",!!on);try{localStorage.setItem("etcho_big",on?"1":"")}catch(e){}}
function bindBar(){const m=$("#mute");if(m)m.onclick=toggleSound;const b=$("#menu-btn");if(b){b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-controls","drawer");b.setAttribute("aria-expanded","false");b.onclick=()=>openMenu()}}

/* ================= MENU LATÉRAL ================= */
// Navigation pendant une partie : confirmation avant tout départ, y compris les pages d'aide.
const IN_GAME=["pwait","pq","psent","prev","pend","hlobby","hq","hrev","hend"];
const DRAWER_ICONS={
 home:'<path d="m3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10"/>',
 course:'<path d="M4 5h16v14H4zM8 3v4m8-4v4M9 9l6 3-6 3z"/>',
 library:'<path d="M4 5h4v14H4zM10 5h4v14h-4zM17 6l3 1-2 12-3-1z"/>',
 join:'<path d="M7 8H4v3m13-3h3v3M7 16H4v-3m13 3h3v-3M9 9h6v6H9z"/>',
 solo:'<path d="m8 5 11 7-11 7z"/>',
 ai:'<path d="m12 2 2.3 6.7L21 11l-6.7 2.3L12 20l-2.3-6.7L3 11l6.7-2.3zM20 2v4m-2-2h4"/>',
 ar:'<path d="m12 3 9 5v8l-9 5-9-5V8zm0 10 9-5m-9 5v8m0-8L3 8"/>',
 host:'<path d="M4 5h16v12H4zM8 21h8m-4-4v4M8 10h8m-8 3h5"/>',
 results:'<path d="M4 20h16M6 16v-5h3v5m2 0V7h3v9m2 0V3h3v13"/>',
 account:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
 crown:'<path d="m3 6 4 5 5-7 5 7 4-5-2 12H5zM6 21h12"/>',
 admin:'<path d="M12 3 21 7v6a9 9 0 0 1-9 8 9 9 0 0 1-9-8V7zM8 12l3 3 5-6"/>',
 sound:'<path d="M3 10v4h4l5 4V6l-5 4zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
 muted:'<path d="M3 10v4h4l5 4V6l-5 4zM16 9l5 6m0-6-5 6"/>',
 fx:'<path d="M12 20a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2ZM6 9a6 6 0 0 1 12 0v5l2 3H4l2-3z"/>',
 music:'<path d="M9 17V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="17" rx="3" ry="2"/>',
 volume:'<path d="M4 10v4h4l5 4V6l-5 4zM17 10v4m3-7v10"/>',
 lang:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
 moon:'<path d="M20 15a8 8 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z"/>',
 text:'<path d="M3 18 8 6l5 12M5 14h6m3-4 4 8 4-8m-7 5h6"/>',
 about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
 privacy:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
 instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
 arrow:'<path d="m9 6 6 6-6 6"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>'
};
const drawerIcon=key=>`<span class="dr-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${DRAWER_ICONS[key]||""}</svg></span>`;
const MENU_GROUPS=[
 {label:["Explorer","استكشف"],items:[
  ["home","home","Accueil","الرئيسية"],
  ["library","library","Bibliothèque","المكتبة"],
  ["course","course","Course Interactive","الدرس التفاعلي"],
  ["join","join","Rejoindre une partie","انضم للعبة"],
  ["solo","solo","Entraînement solo","التدريب الفردي"]
 ]},
 {label:["Créer & gérer","أنشئ وأدر"],items:[
  ["host","host","Créer une partie","أنشئ لعبة"],
  ["ai","ai","Créer un quiz avec l’IA","أنشئ اختباراً بالذكاء الاصطناعي"],
  ["ar","ar","Studio AR","استوديو الواقع المعزز"],
  ["results","results","Résultats","النتائج"]
 ]}
];
let menuDraw=0,menuPreviousFocus=null,menuConfirmFocus=null,menuAppInert=false;
function menuSection(label,contents,extra=""){return `<section class="dr-section ${extra}"><h3>${label}</h3>${contents}</section>`}
function menuItem(key,ic,label,active=false,disabled=false){return `<button type="button" class="dr-it${active?" active":""}" data-go="${key}" ${active?'aria-current="page"':""} ${disabled?"disabled":""}>${drawerIcon(ic)}<span class="dr-label">${label}</span><span class="dr-chevron">${drawerIcon("arrow")}</span></button>`}
function menuToggle(key,ic,label,state,caption=""){return `<button type="button" class="dr-it dr-toggle" data-${key} aria-pressed="${state}">${drawerIcon(ic)}<span class="dr-label">${label}${caption?`<small>${caption}</small>`:""}</span><span class="dr-switch" aria-hidden="true"><i></i></span></button>`}
function menuCurrent(){
 if(VIEW==="home")return "home";
 if(VIEW==="studio")return "ai";
 if(["course","ci-live","ci-join"].includes(VIEW))return "course";
 if(VIEW==="hsetup"||["hlobby","hq","hrev","hend"].includes(VIEW))return "host";
 if(VIEW==="collection")return "profile";
 if(VIEW==="account")return "account";
 if(VIEW==="results")return "results";
 if(VIEW==="learn"&&$("#pl-root"))return "library";
 return "";
}
async function menuAdminAllowed(){
 // A signed-in verified founder plus the server-managed admin marker; no local nickname can grant access.
 const u=Account.user;
 if(!u?.uid||!u.emailVerified||!Account.founder||!Account.avatarFounder||typeof openAdminDashboard!=="function"||typeof Account.matchesUid!=="function")return false;
 try{
  if(!await Account.matchesUid(u.uid)||!Cloud.enabled()||Account.user!==u)return false;
  const db=FB.main.database();
  return (await db.ref("libraryAdmins/"+u.uid).get()).val()===true&&Account.user===u&&Account.founder&&Account.avatarFounder&&u.emailVerified&&Cloud.enabled()&&FB.main.database()===db
 }catch{return false}
}
function menuEl(){let d=document.getElementById("drawer");if(d)return d;
 d=document.createElement("div");d.id="drawer";d.className="drawer";d.setAttribute("aria-hidden","true");d.inert=true;
 d.innerHTML=`<div class="dr-back" data-close aria-hidden="true"></div><div class="dr-panel" role="dialog" aria-modal="true" aria-labelledby="dr-title" tabindex="-1">
   <header class="dr-head"><img src="${IMG.logo}" alt=""><div class="dr-brand"><b id="dr-title">Etcho Quiz</b><small id="dr-subtitle"></small></div><button type="button" class="dr-x" data-close aria-label="Fermer">${drawerIcon("x")}</button></header>
   <nav class="dr-list" aria-label="Navigation"></nav><div class="dr-confirm hide" role="alertdialog" aria-modal="true" aria-labelledby="dr-confirm-title" aria-describedby="dr-confirm-note"></div></div>`;
 document.body.appendChild(d);
 d.addEventListener("input",e=>{if(e.target.matches("[data-vol]")){Snd.vol=+e.target.value/100;Snd.save();musicLevel();const value=d.querySelector("#dr-volume-value");if(value)value.textContent=e.target.value+"%"}});
 d.addEventListener("change",e=>{if(e.target.matches("[data-vol]"))Snd.tap()});
 d.addEventListener("click",e=>{
  if(e.target.closest("[data-close]")){closeMenu(true);return}
  const it=e.target.closest("[data-go]");if(it){if(it.disabled)return;Snd.tap();menuGo(it.dataset.go,false);return}
  const ok=e.target.closest("[data-ok]");if(ok){menuGo(ok.dataset.ok,true);return}
  if(e.target.closest("[data-cancel]")){menuCancel();return}
  if(e.target.closest("[data-sound]")){toggleSound();drawMenu(false,"[data-sound]");return}
  if(e.target.closest("[data-fx]")){Snd.fx=!Snd.fx;Snd.save();Snd.tap();drawMenu(false,"[data-fx]");return}
  if(e.target.closest("[data-music]")){Snd.music=!Snd.music;Snd.save();musicLevel();drawMenu(false,"[data-music]");return}
  if(e.target.closest("[data-big]")){setBig(!document.documentElement.hasAttribute("data-big"));drawMenu(false,"[data-big]");return}
  if(e.target.closest("[data-lang]")){
   const pos=d.querySelector(".dr-list").scrollTop;setLang(LANG==="ar"?"fr":"ar");
   if(VIEW==="home"){renderHome();openMenu(false,pos,"[data-lang]")}else drawMenu(false,"[data-lang]");
   return
  }
  if(e.target.closest("[data-theme-btn]")){setTheme(THEME==="dark"?"light":"dark");drawMenu(false,"[data-theme-btn]")}
 });
 document.addEventListener("keydown",e=>{
  if(!d.classList.contains("open"))return;
  if(e.key==="Escape"){e.preventDefault();if(!d.querySelector(".dr-confirm").classList.contains("hide"))menuCancel();else closeMenu(true);return}
  if(e.key!=="Tab")return;
  const confirmation=d.querySelector(".dr-confirm"),area=confirmation.classList.contains("hide")?d.querySelector(".dr-panel"):confirmation;
  const controls=[...area.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]')].filter(x=>x.getClientRects().length&&!x.closest("[inert]"));
  const first=controls[0],last=controls[controls.length-1];if(!first){e.preventDefault();area.focus();return}
  if(e.shiftKey&&(document.activeElement===first||!area.contains(document.activeElement))){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&(document.activeElement===last||!area.contains(document.activeElement))){e.preventDefault();first.focus()}
 });
 return d
}
function drawerAccountAvatar(preview){const avatar=preview?.avatar||(typeof currentProfileAvatar==="function"?currentProfileAvatar():"pixel");const royal=!!Account.avatarFounder&&typeof isRoyalAvatar==="function"&&isRoyalAvatar(avatar);return `<span class="dr-account-avatar ${royal?"dr-royal-avatar":""}" aria-hidden="true">${charSVG(typeof allowedAvatar==="function"?allowedAvatar(avatar,!!Account.avatarFounder):"pixel","idle")}</span>`}
function drawMenu(reset=false,focusSelector="",scrollTop=null){const d=menuEl(),v=++menuDraw,list=d.querySelector(".dr-list");
 const scroll=scrollTop??(reset?0:list.scrollTop),current=menuCurrent(),u=Account.user,preview=ProfilePreview.read(),multi=["ok","peer","fb"].includes(NET.status);
 d.querySelector("#dr-subtitle").textContent=dual("Ton espace d’apprentissage","فضاؤك للتعلّم");
 d.querySelector(".dr-x").setAttribute("aria-label",dual("Fermer le menu","إغلاق القائمة"));
 list.setAttribute("aria-label",dual("Navigation","التنقّل"));
 list.innerHTML=`<div class="dr-account-card${Account.avatarFounder&&u?.emailVerified?" dr-founder":""}">
  <button class="dr-account" type="button" data-go="${u||preview?"profile":"account"}">${drawerAccountAvatar(preview)}
   <span class="dr-account-copy"><b>${u?Account.label():preview?esc(preview.name):dual("Bienvenue !","مرحباً!")}</b><small>${u?(Account.avatarFounder&&u.emailVerified?dual("Fondateur · Mon profil","المؤسس · ملفي"):dual("Mon profil","ملفي")):preview?dual("Synchronisation…","جارٍ التحديث…"):dual("Connecte-toi pour retrouver tes progrès","سجّل الدخول لحفظ تقدمك")}</small></span><span class="dr-chevron">${drawerIcon("arrow")}</span></button>
  ${u?menuItem("account","account",dual("Gérer mon compte","إدارة حسابي"),current==="account"):""}
  <div class="dr-admin-slot" data-admin-slot hidden></div></div>`+
 MENU_GROUPS.map(group=>menuSection(dual(...group.label),group.items.map(([k,ic,fr,ar])=>menuItem(k,ic,dual(fr,ar),current===k,k==="join"&&!multi)).join(""))).join("")+
 menuSection(dual("Réglages","الإعدادات"),
  menuToggle("sound",Snd.on?"sound":"muted",dual("Son","الصوت"),Snd.on,dual(Snd.on?"Activé":"Coupé",Snd.on?"مفعّل":"مكتوم"))+
  menuToggle("fx","fx",dual("Effets sonores","المؤثرات الصوتية"),Snd.fx)+
  menuToggle("music","music",dual("Musique","الموسيقى"),Snd.music)+
  `<label class="dr-vol"><span class="dr-vol-head">${drawerIcon("volume")}<span>${dual("Volume","مستوى الصوت")}</span><output id="dr-volume-value">${Math.round(Snd.vol*100)}%</output></span><input type="range" min="0" max="100" step="5" value="${Math.round(Snd.vol*100)}" data-vol aria-label="${dual("Volume","مستوى الصوت")}"></label>`+
  `<button type="button" class="dr-it" data-lang>${drawerIcon("lang")}<span class="dr-label">${dual("Langue","اللغة")}</span><span class="dr-value">${LANG==="ar"?"Français":"العربية"}</span></button>
   <button type="button" class="dr-it" data-theme-btn>${drawerIcon(THEME==="dark"?"sun":"moon")}<span class="dr-label">${dual("Apparence","المظهر")}</span><span class="dr-value">${THEME==="dark"?dual("Clair","فاتح"):dual("Sombre","داكن")}</span></button>`+
   menuToggle("big","text",dual("Texte plus grand","تكبير النص"),document.documentElement.hasAttribute("data-big")),"dr-settings")+
 menuSection(dual("À propos & aide","حول التطبيق والمساعدة"),
  menuItem("about","about",dual("À propos","حول التطبيق"))+menuItem("privacy","privacy",dual("Confidentialité","الخصوصية"))+
  `<a class="dr-it" href="https://www.instagram.com/etchomind/" target="_blank" rel="noopener">${drawerIcon("instagram")}<span class="dr-label"><bdi dir="ltr">@etchomind</bdi></span><span class="dr-value">Instagram</span></a><a class="dr-it" href="https://www.instagram.com/yassir_youssfi/" target="_blank" rel="noopener">${drawerIcon("instagram")}<span class="dr-label"><bdi dir="ltr">@yassir_youssfi</bdi></span><span class="dr-value">Instagram</span></a>`)+
 `<div class="dr-foot">Etcho Quiz · © 2026</div>`;
 list.inert=false;d.querySelector(".dr-confirm").classList.add("hide");list.scrollTop=scroll;
 if(focusSelector)list.querySelector(focusSelector)?.focus({preventScroll:true});
 menuAdminAllowed().then(allowed=>{
  if(!allowed||v!==menuDraw||!d.classList.contains("open"))return;
  const slot=list.querySelector("[data-admin-slot]");if(!slot)return;
  slot.innerHTML=menuItem("admin","admin",dual("Administration","لوحة الإدارة"));slot.hidden=false
 });
}
function openMenu(sound=true,scrollTop=0,focusSelector=""){if(sound)Snd.tap();const d=menuEl();if(d.classList.contains("open"))return;
 menuPreviousFocus=document.activeElement;menuAppInert=!!app.inert;d.inert=false;d.classList.add("open");d.setAttribute("aria-hidden","false");app.inert=true;document.body.classList.add("menu-open");
 $("#menu-btn")?.setAttribute("aria-expanded","true");drawMenu(true,focusSelector,scrollTop);
 if(!focusSelector)d.querySelector(".dr-x")?.focus({preventScroll:true})
}
function closeMenu(restoreFocus=false){const d=document.getElementById("drawer");if(!d||!d.classList.contains("open"))return;
 ++menuDraw;app.inert=menuAppInert;document.body.classList.remove("menu-open");$("#menu-btn")?.setAttribute("aria-expanded","false");
 if(restoreFocus){const returnTo=menuPreviousFocus?.isConnected&&menuPreviousFocus!==document.body?menuPreviousFocus:$("#menu-btn");returnTo?.focus({preventScroll:true})}
 else if(d.contains(document.activeElement))document.activeElement.blur();
 d.classList.remove("open");d.inert=true;d.setAttribute("aria-hidden","true");
 d.querySelector(".dr-list").inert=false;d.querySelector(".dr-confirm").classList.add("hide");menuConfirmFocus=null;menuPreviousFocus=null
}
function menuCancel(){const d=menuEl();d.querySelector(".dr-confirm").classList.add("hide");d.querySelector(".dr-list").inert=false;
 (menuConfirmFocus?.isConnected?menuConfirmFocus:d.querySelector(".dr-x"))?.focus({preventScroll:true});menuConfirmFocus=null
}
// quitte proprement la partie en cours (minuteries, musique, chaleur du fond)
function leaveGame(){try{clearHost();clearPlayer();pauseOverlay(0)}catch(e){}try{if(P&&P.iv)clearInterval(P.iv)}catch(e){}try{if(H&&H.iv)clearInterval(H.iv);if(H&&H.r&&H.r.close)H.r.close()}catch(e){}
 P=null;H=null;Music.stop(true);applyHeat0();document.querySelectorAll(".cd,.hotb,.banner").forEach(x=>x.remove())}
async function menuGo(k,confirmed){const d=menuEl();
 const routes={account:()=>accountScreen(),profile:()=>showProfilePlus(),home:renderHome,library:homeLibrary,course:()=>openInteractiveCourse(false),ai:renderStudio,ar:openARStudio,solo:()=>renderProfile("solo"),join:renderJoin,host:()=>renderHostSetup(),results:()=>renderResults(),about:()=>location.assign("./a-propos.html"),privacy:()=>location.assign("./confidentialite.html"),admin:()=>openAdminDashboard()};
 if(!Object.hasOwn(routes,k))return;
 if(VIEW==="ci-live"&&CourseClassroom.active){if(CourseClassroom.host&&!confirm(dual("Fermer la classe et quitter ?","إنهاء القسم والخروج؟")))return;CourseClassroom.end(false)}
 if(k==="admin"){const generation=menuDraw;if(!await menuAdminAllowed()||generation!==menuDraw||!d.classList.contains("open")){toast(dual("Administration non autorisée.","صلاحية الإدارة غير متاحة."));return}}
 if(IN_GAME.includes(VIEW)&&!confirmed){const c=d.querySelector(".dr-confirm"),host=VIEW.startsWith("h");menuConfirmFocus=document.activeElement;
  c.innerHTML=`<p><b id="dr-confirm-title">${dual("Quitter la partie ?","مغادرة اللعبة؟")}</b><br><span id="dr-confirm-note">${host?dual("La partie s’arrêtera pour les stagiaires.","ستتوقّف اللعبة بالنسبة للمتدربين."):dual("Tu ne pourras plus répondre aux questions.","لن تتمكّن من متابعة الإجابة.")}</span></p>
   <div class="dr-row"><button type="button" class="btn ghost" data-cancel>${dual("Rester","البقاء")}</button><button type="button" class="btn" data-ok="${k}">${dual("Oui, quitter","نعم، غادر")}</button></div>`;
  c.classList.remove("hide");d.querySelector(".dr-list").inert=true;c.querySelector("[data-cancel]").focus({preventScroll:true});return
 }
 if(IN_GAME.includes(VIEW))leaveGame();
 closeMenu(false);routes[k]()
}

function footerHTML(){return `<footer class="foot"><span>© 2026 Etcho</span><a href="./a-propos.html">À propos</a><a href="./confidentialite.html">Confidentialité</a><a href="https://www.instagram.com/etchomind/" target="_blank" rel="noopener">Instagram <bdi dir="ltr">@etchomind</bdi></a><a href="https://www.instagram.com/yassir_youssfi/" target="_blank" rel="noopener">Instagram <bdi dir="ltr">@yassir_youssfi</bdi></a></footer>`}

/* ================= BANDEAU « CONNEXION PERDUE » ================= */
setInterval(()=>{let bad=!navigator.onLine;
  if(!bad&&typeof P!=="undefined"&&P&&P.mode==="net"&&P.lastSt&&!P.kicked&&!["pend","home","kicked"].includes(VIEW)&&now()-P.lastSt>9000)bad=true;
  if(!bad&&typeof H!=="undefined"&&H&&NET.status==="fb"&&FB.ready&&!FB.online)bad=true;
  const b=document.getElementById("netban");
  if(bad&&!b){const d=document.createElement("div");d.id="netban";d.className="netban";d.setAttribute("role","status");d.textContent="📡 Connexion perdue… reconnexion en cours";document.body.appendChild(d)}
  else if(!bad&&b)b.remove()},1500);

/* ================= THÈME (blanc & violet / noir & violet) ================= */
// THEME est fixé dès le chargement par le petit script du <head> (pas de flash de couleur)
let THEME=document.documentElement.dataset.theme==="dark"?"dark":"light";
function setTheme(t){THEME=t==="dark"?"dark":"light";document.documentElement.dataset.theme=THEME;try{localStorage.setItem("etcho_theme",THEME)}catch(e){}
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=THEME==="dark"?"#130D22":"#2E1065";
  if(document.body.dataset.heat&&document.body.dataset.heat!=="0"&&typeof P!=="undefined"&&P)applyHeat(P.heat||0)}

/* ================= PERSONNAGE D'ACCUEIL (aléatoire, change tout seul) ================= */
const HERO_MOODS=["happy","idle","think","happy","fire"];let HERO={id:null,t:null};
function heroNext(){const box=$("#hero-char");if(!box){clearInterval(HERO.t);HERO.t=null;return}
  if(Account.founder){
    const chosen=currentProfileAvatar();
    box.innerHTML=charSVG(chosen,"happy",0,isRoyalAvatar(chosen)?"hero-sovereign":"");return
  }
  let id;do{id=CHAR_IDS[Math.random()*CHAR_IDS.length|0]}while(id===HERO.id&&CHAR_IDS.length>1);HERO.id=id;
  box.innerHTML=charSVG(id,HERO_MOODS[Math.random()*HERO_MOODS.length|0]);box.classList.remove("swap");void box.offsetWidth;box.classList.add("swap");
  const c=$("#hero-cap");if(c)c.innerHTML=`<b>${esc(CHARS[id].n)}</b> · ${esc(CHARS[id].tag)}`}
function heroStart(){clearInterval(HERO.t);heroNext();if(Account.founder){$("#hero-char").onclick=showProfilePlus;return}HERO.t=setInterval(()=>{if(VIEW!=="home"||document.hidden)return;heroNext()},5000);
  const b=$("#hero-char");if(b)b.onclick=()=>{Snd.tap();heroNext()}}
// personnage au hasard (écrans formateur)
const randChar=()=>CHAR_IDS[Math.random()*CHAR_IDS.length|0];

/* ================= HOME ================= */
function openARStudio(){location.assign("./assets/ar/index.html")}
function homeLibrary(id){if(typeof openPublicLibrary==="function")return openPublicLibrary(id);toast(dual("La bibliothèque est momentanément indisponible.","المكتبة غير متاحة مؤقتاً."))}
const HOME_ICONS={
 teacher:'<path d="M4 6h16v11H4zM8 21h8m-4-4v4M8 10h8m-8 3h5"/>',
 play:'<path d="M8 5l11 7-11 7z"/>',
 library:'<path d="M4 5h4v14H4zM10 5h4v14h-4zM17 6l3 1-2 12-3-1z"/>',
 arrow:'<path d="M9 6l6 6-6 6"/>',
 code:'<path d="M7 8H4v3m13-3h3v3M7 16H4v-3m13 3h3v-3M9 9h6v6H9z"/>'
};
const homeIcon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HOME_ICONS[k]||""}</svg>`;
function renderHome(){VIEW="home";
  const oldPin=$("#pin")?.value||"",oldStudy=$(".home-study")?.open||false;
  const net=NET.status;const dis=!(net==="ok"||net==="peer"||net==="fb");
  const note=net==="pending"?dual("Connexion au mode multijoueur…","جارٍ الاتصال باللعب الجماعي…"):net==="none"?dual("Hors connexion. L'entraînement solo reste disponible.","لا يوجد اتصال. التدريب الفردي متاح."): "";
  const sh=typeof savedHost==="function"&&savedHost(),sp=typeof savedPlayer==="function"&&savedPlayer();
  const resume=(sh&&!sp)?`<div class="card resume-card"><div><b>⏯ Une partie est en cours</b><span>Code ${esc(sh.code)} · ${sh.e.ph==="lobby"?"salle d'attente":sh.e.ph==="end"?"podium":`question ${sh.e.qi+1}/${sh.e.sel.length}`}</span></div><button class="btn" id="rs-host">Reprendre</button><button class="btn ghost" id="rs-drop">Terminer</button></div>`
    :sp?`<div class="card resume-card"><div><b>🎒 Tu étais dans la partie ${esc(sp.code)}</b><span>${esc(sp.n)}</span></div><button class="btn" id="rs-pl">Rejoindre à nouveau</button><button class="btn ghost" id="rs-pdrop">Non merci</button></div>`:"";
  const preview=ProfilePreview.read(),progress=preview||profilePlus();
  app.innerHTML=topbar(`<button id="accountTop">${Account.user?Account.label():preview?esc(preview.name)+" …":dual("Connexion","دخول")}</button>`)+`<main class="wrap landing compact-home">${resume}
   <div class="home">
    <section class="hero home-intro" aria-labelledby="home-title">
      <div class="home-intro-copy">
       <p class="home-eyebrow">${dual("APPRENDRE · CRÉER · JOUER","تعلّم · أنشئ · العب")}</p>
       <h1 id="home-title">${dual("Apprendre en <span>jouant.</span>","تعلّم <span>باللعب.</span>")}</h1>
       <p class="home-tagline">${dual("Quiz interactifs, leçons immersives et défis en classe.","اختبارات تفاعلية ودروس غامرة وتحديات في القسم.")}</p>
       <button id="profilePlus" aria-label="${dual("Ouvrir mon profil","فتح ملفي")}"><span>${Account.founder?Account.label():preview?dual("Synchronisation…","جارٍ التحديث…"):dual("Mon profil","ملفي")}</span><span class="home-progress"><bdi>${progress.xp} XP</bdi> <bdi>🔥 ${progress.days}</bdi></span></button>
      </div>
      <button class="hero-char" id="hero-char" aria-label="${Account.founder?dual("Mon profil","ملفي"):dual("Changer de personnage","تغيير الشخصية")}"></button>
    </section>
    <section class="roles home-actions" aria-label="${dual("Choisir une activité","اختر نشاطاً")}">
      <div class="home-section-title"><h2>${dual("À toi de jouer","حان دورك")}</h2><span>${dual("Choisis une activité","اختر نشاطاً")}</span></div>
      <form id="quick" class="card home-join">
        <div class="home-join-title"><span class="home-tool-icon">${homeIcon("code")}</span><div><label for="pin">${dual("Rejoindre une partie","انضم للعبة")}</label><p>${dual("Entre le code à 4 chiffres du formateur.","أدخل رمز المكوّن المكوّن من 4 أرقام.")}</p></div></div>
        <div class="home-join-row"><input id="pin" aria-label="${dual("Code à 4 chiffres","الرمز من 4 أرقام")}" dir="ltr" inputmode="numeric" autocomplete="off" maxlength="4" pattern="[0-9]{4}" placeholder="1234" value="${esc(oldPin)}"><button class="btn" id="r-join" ${dis?"disabled":""}>${dual("Entrer","دخول")} <span class="home-arrow">${homeIcon("arrow")}</span></button></div>
        ${note?`<small class="muted home-network" role="status">${esc(note)}</small>`:""}
      </form>
      <div class="home-role-grid">
       <button class="role home-role" id="r-host"><span class="ic">${homeIcon("teacher")}</span><span class="home-role-copy"><b>${dual("Formateur","المكوّن")}</b><span>${dual("Quiz, AR, examens","اختبارات ودروس AR")}</span></span><span class="home-arrow">${homeIcon("arrow")}</span></button>
       <button class="role home-role" id="r-solo"><span class="ic">${homeIcon("play")}</span><span class="home-role-copy"><b>${dual("En solo","فردي")}</b><span>${dual("S'entraîner et jouer","تدرّب والعب")}</span></span><span class="home-arrow">${homeIcon("arrow")}</span></button>
      </div>
      <button class="role home-library" id="r-library"><span class="ic">${homeIcon("library")}</span><span class="home-role-copy"><b>${dual("Bibliothèque","المكتبة")}</b><span>${dual("Découvre et partage des leçons par catégorie.","اكتشف الدروس وشاركها حسب الفئة.")}</span></span><span class="home-arrow">${homeIcon("arrow")}</span></button>
      <details class="student home-study" ${oldStudy?"open":""}><summary>${dual("Espace stagiaire · Réviser","فضاء المتدرب · المراجعة")}</summary>${toolsBar(false)}</details>
    </section>
   </div></main>${footerHTML()}`;
  bindBar();heroStart();bindTools(false);
  if(matchMedia("(pointer:fine) and (prefers-reduced-motion:no-preference)").matches)$(".landing").onpointermove=e=>e.currentTarget.style.setProperty("--lightX",Math.round(e.clientX/innerWidth*100)+"%");
  $("#profilePlus").onclick=showProfilePlus;
  $("#accountTop").onclick=()=>Account.user||ProfilePreview.read()?showProfilePlus():accountScreen();
  $("#quick").onsubmit=async e=>{e.preventDefault();if(dis)return;const pin=$("#pin").value;if(!/^\d{4}$/.test(pin)){toast(dual("Le code contient 4 chiffres.","الرمز يتكون من 4 أرقام."));$("#pin").focus();return}const form=e.currentTarget,button=$("#r-join");button.disabled=true;const course=await CourseClassroom.inspect(pin);if(!form.isConnected)return;button.disabled=false;if(course){CourseClassroom.joinDialog(pin);return}renderJoin();$("#f-code").value=pin;$("#f-name").focus()};
  $("#pin").oninput=e=>e.target.value=e.target.value.replace(/[^0-9]/g,"");
  const rh=$("#rs-host");if(rh){rh.onclick=async()=>{if(dis){toast("Connexion en cours, réessaie dans un instant…");return}rh.disabled=true;rh.textContent="Reprise…";if(!(await resumeHost())){rh.disabled=false;rh.textContent="Reprendre"}};$("#rs-drop").onclick=()=>{clearHost();renderHome()}}
  const rp=$("#rs-pl");if(rp){rp.onclick=()=>{if(dis){toast("Connexion en cours, réessaie dans un instant…");return}const s=savedPlayer();rp.disabled=true;rp.textContent="Connexion…";startPlayer({n:s.n,av:s.av,code:s.code})};$("#rs-pdrop").onclick=()=>{clearPlayer();renderHome()}}
  $("#r-host").onclick=()=>renderHostSetup();$("#r-solo").onclick=()=>renderProfile("solo");$("#r-library").onclick=()=>homeLibrary();
}

/* ================= PROFILE / JOIN ================= */
// pseudo au hasard (bouton 🎲) : animal + qualité, 14 caractères au plus
const NICK_A=["Lynx","Aigle","Panda","Renard","Koala","Tigre","Faucon","Dauphin","Hibou","Loup","Lion","Gazelle","Castor","Zèbre","Fennec","Chamois"];
const NICK_B=["Agile","Rapide","Malin","Génial","Futé","Zen","Cool","Sage","Brave","Vif","Rusé","Joyeux","Super","Turbo"];
function randNick(){for(let i=0;i<30;i++){const n=NICK_A[Math.random()*NICK_A.length|0]+" "+NICK_B[Math.random()*NICK_B.length|0];if(n.length<=14)return n}return "Lynx Agile"}
function avatarPickerHTML(av){
  const card=a=>`<button type="button" class="av ${a===av?"on":""} ${isRoyalAvatar(a)?"royal-avatar-option":""}" data-a="${a}" title="${esc(avatarName(a))}" aria-label="${esc(avatarName(a))}" aria-pressed="${a===av}">${charSVG(a,"idle")}<small>${esc(avatarName(a))}</small>${isRoyalAvatar(a)?`<span class="founder-card-tag">♛ ${dual("Exclusif","حصري")}</span>`:""}</button>`;
  return (Account.avatarFounder?`<div class="avatar-group-heading"><span>♛</span> ${dual("Collection royale · 5 exclusifs","المجموعة الملكية · 5 حصرية")}</div>${ROYAL_AVATARS.map(card).join("")}<div class="avatar-group-heading standard">${dual("Personnages classiques","الشخصيات العادية")}</div>`:"")+CHAR_IDS.map(card).join("")
}
function refreshAvatarPicker(){
  const grid=$("#f-av");if(!grid)return;const av=currentProfileAvatar();grid.innerHTML=avatarPickerHTML(av);
  $("#f-prev").innerHTML=charSVG(av,"happy");$("#f-pn").textContent=avatarName(av);$("#f-pt").textContent=avatarTag(av)
}
function profileFields(needCode){
  const name=Account.founder?Account.name():ls.get(Account.key("m102name"))||clean(Account.user?.displayName);const av=currentProfileAvatar(AV[Math.random()*AV.length|0]);
  return `${needCode?`<label class="field">Code de la partie<input id="f-code" class="code-in" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····"></label>`:""}
  ${Account.founder?Account.label():""}<label class="field">Ton prénom<span class="namerow"><input id="f-name" ${Account.founder?"readonly":""} maxlength="14" autocomplete="off" value="${esc(name)}" placeholder="ex : Salma"><button type="button" class="sbtn dice" id="f-dice" ${Account.founder?"hidden":""} title="Pseudo au hasard" aria-label="Pseudo au hasard">🎲</button></span></label>
  <div class="field">Choisis ton personnage : il grimpera et t'encouragera !
    <div class="pickrow"><div class="pickprev" id="f-prev">${charSVG(av,"happy")}</div><div class="pickinfo"><b id="f-pn">${esc(avatarName(av))}</b><span id="f-pt">${esc(avatarTag(av))}</span></div></div>
    <div class="avgrid chars" id="f-av">${avatarPickerHTML(av)}</div></div>
  <div class="err" id="f-err"></div>`}
function bindProfile(){$("#f-av").onclick=e=>{const b=e.target.closest(".av");if(!b)return;const a=b.dataset.a;if(allowedAvatar(a,!!Account.avatarFounder)!==a)return;Snd.tap();const last=$("#f-av .on");last?.classList.remove("on");last?.setAttribute("aria-pressed","false");b.classList.add("on");b.setAttribute("aria-pressed","true");
    $("#f-prev").innerHTML=charSVG(a,"happy");$("#f-pn").textContent=avatarName(a);$("#f-pt").textContent=avatarTag(a);$("#f-prev").classList.remove("jump");void $("#f-prev").offsetWidth;$("#f-prev").classList.add("jump")};
  const dz=$("#f-dice");if(dz)dz.onclick=e=>{e.preventDefault();Snd.tap();const n=$("#f-name");n.value=randNick();n.classList.remove("jump");void n.offsetWidth;n.classList.add("jump")};
  const c=$("#f-code");if(c)c.oninput=()=>{c.value=c.value.replace(/\D/g,"").slice(0,4)}}
function readProfile(needCode){const n=Account.founder?Account.name():clean($("#f-name").value),av=allowedAvatar($("#f-av .on")?.dataset.a||currentProfileAvatar(),!!Account.avatarFounder);const code=needCode?$("#f-code").value:"";
  if(needCode&&!/^\d{4}$/.test(code)){$("#f-err").textContent="Le code contient 4 chiffres.";return null}
  if(!n){$("#f-err").textContent="Écris ton prénom.";return null}
  if(isBadName(n)){$("#f-err").textContent="Ce prénom n'est pas accepté. Choisis-en un autre.";return null}
  ls.set(Account.key("m102name"),n);if(typeof setProfileAvatar==="function")setProfileAvatar(av);else ls.set(Account.key("m102av"),av);return {n,av,code}}
function renderJoin(){renderProfile("join")}
// pre (solo) : id d'un quiz enregistré, ou brouillon {id,title,questions} venant de l'Atelier IA
function renderProfile(mode,pre){VIEW="profile";const needCode=mode==="join";
  const quizzes=mode==="solo"?Quizzes.list():[];const draft=pre&&typeof pre==="object"?pre:null;
  if(draft){const i=quizzes.findIndex(z=>z.id===draft.id);if(i>=0)quizzes.splice(i,1);quizzes.unshift(draft)}
  const preId=draft?draft.id:pre;
  // solo : il faut au moins un quiz (plus de cours intégré)
  if(mode==="solo"&&!quizzes.length){VIEW="profile";app.innerHTML=topbar()+`<div class="wrap"><div class="panel card"><button class="back" id="bk">← Retour</button><h2 style="font-size:34px">Entraînement solo</h2><div class="empty-q"><div style="font-size:44px">✨</div><b>Aucun quiz pour l'instant</b><p>Crée ton premier quiz à partir de n'importe quel cours : il apparaîtra ici.</p><button class="btn" id="demoPlus">${dual("Essayer avec 6 questions","جرّب 6 أسئلة")}</button><button class="btn ghost" id="to-ai">✨ Créer un quiz avec l'IA</button></div></div></div>`;
    bindBar();$("#demoPlus").onclick=demoPlus;$("#bk").onclick=renderHome;$("#to-ai").onclick=()=>renderStudio();return}
  const srcSel=quizzes.length?`<label class="field">Quiz<select id="f-src">${quizzes.map(z=>`<option value="${esc(z.id)}" ${z.id===preId?"selected":""}>✨ ${esc(z.title)}${z===draft?" (brouillon)":""} · ${z.questions.length} q.</option>`).join("")}</select></label>`:"";
  app.innerHTML=topbar()+`<div class="wrap"><div class="panel card">
    <button class="back" id="bk">← Retour</button>
    <h2 style="font-size:34px">${needCode?"Rejoindre la partie":"Entraînement solo"}</h2>
    ${srcSel}${needCode?"":modePicker(true)}${profileFields(needCode)}
    <button class="btn big full" id="go">${needCode?"C'est parti !":"Commencer l'entraînement"}</button>
  </div></div>`;bindBar();bindProfile();$("#bk").onclick=renderHome;
  if(needCode)$("#f-code").focus();
  $("#go").onclick=async()=>{const p=readProfile(needCode);if(!p)return;Snd.start();
    if(mode==="solo"){const v=$("#f-src").value;const z=quizzes.find(x=>x.id===v)||quizzes[0];
      startSolo(p,registerQuiz(z),{world:selectedWorld()})}else startPlayer(p)}}

/* ================= START ================= */
new MutationObserver(()=>{document.querySelectorAll(".zbmp:empty").forEach(zoomBmp)}).observe(document.getElementById("app"),{childList:true,subtree:true});
renderHome();checkProof();
// liens directs : ?code=1234 (QR code du formateur) et ?quiz=… (quiz partagé)
(function(){const q=new URLSearchParams(location.search),code=q.get("code"),share=q.get("quiz"),hw=q.get("hw"),library=q.get("library"),hostAR=q.get("host")==="ar";
  const courseCode=q.get("course");if(courseCode&&/^\d{4}$/.test(courseCode)){CourseClassroom.joinDialog(courseCode,true);history.replaceState(null,"",location.pathname);return}
  if(hw)openHw(hw);
  if(code&&/^\d{4}$/.test(code)){renderProfile("join");const c=$("#f-code");if(c)c.value=code;const n=$("#f-name");if(n)n.focus()}
  if(share)importShared(share);
  if(hostAR&&!code&&!share&&!hw){renderHostSetup(null,true);history.replaceState(null,"",location.pathname)}
  if(code||share||hw){history.replaceState(null,"",location.pathname);return}
  if(hostAR)return;
  if(library&&/^[-_a-zA-Z0-9]{20}$/.test(library)){homeLibrary(library);return}
  if(location.hash==="#library"){homeLibrary();return}
  if(location.hash==="#account"){accountScreen();history.replaceState(null,"",location.pathname+location.search)}
})();
