/* Etcho Quiz · barre du haut, accueil, profil, démarrage */
/* ================= TOP BAR ================= */
// VIEW est déclaré dans core.js (lu tôt par net.js)
// chaque changement d'écran passe par topbar() : on y coupe la musique (relancée par les écrans de question)
function uiIcon(name){
 const paths={
  home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',library:'M4 4h5v16H4zm8 0v16m3-15 4-1 3 15-4 1z',
  results:'M4 3v17h17M8 15v-3m5 3V6m5 9V9',user:'M4 21v-2a8 6 0 0 1 16 0v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  menu:'M3 6h18M3 12h18M3 18h18',next:'M4 12h16m-7-7 7 7-7 7',enter:'M4 12h14m-6-6 6 6-6 6',
  pin:'M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 10h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zm-6 6h4v4h-4z',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
  plus:'M12 4v16M4 12h16',play:'M6 3v18l14-9Z',host:'M3 4h18v13H3zm9 13v4m-4 0h8M9 8l6 3-6 3Z'
 };
 return '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
}
function topbar(extra=""){
 Music.stop();closeMenu();
 const game=!!extra||IN_GAME.includes(VIEW)||VIEW==="ci-live";
 const preview=ProfilePreview.read();
 const account=Account.user?Account.label():preview?esc(preview.name):dual("Connexion","دخول");
 const nav=[["home","Accueil","الرئيسية"],["library","Bibliothèque","المكتبة"],["results","Résultats","النتائج"]];
 return `<header class="bar shell ${game?"playing":""}"><button class="brand" data-route="home" aria-label="${dual("Accueil","الرئيسية")}"><img src="${IMG.logo}" alt=""><span dir="ltr" data-noi18n>Etcho <strong>Quiz</strong></span></button>
 ${game?`<div class="sp"></div>${extra}<button id="mute" class="ibtn" aria-label="${dual("Son","الصوت")}">${Snd.on?"🔊":"🔇"}</button>`:
 `<nav class="mainlinks">${nav.map(([k,f,a])=>`<button data-route="${k}" ${k===VIEW?'aria-current="page"':""}>${uiIcon(k)}${dual(f,a)}</button>`).join("")}</nav><div class="sp"></div>
 ${VIEW==="home"?`<button id="lang-top">${uiIcon("globe")}${dual("العربية","Français")}</button>`:""}
 <button id="accountTop" data-route="${Account.user||preview?"profile":"account"}">${uiIcon("user")}<span>${account}</span></button>`}
 <button id="menu-btn" class="ibtn" title="Menu" aria-label="${dual("Ouvrir le menu","فتح القائمة")}">${uiIcon("menu")}</button></header>`
}
function toggleSound(){Snd.on=!Snd.on;Snd.save();const m=$("#mute");if(m)m.textContent=Snd.on?"🔊":"🔇";musicLevel()}
function musicLevel(){if(Music.out&&Snd.ctx)Music.out.gain.setValueAtTime(Snd.on&&Snd.music?Math.max(.0001,.9*Snd.vol):.0001,Snd.ctx.currentTime)}
// texte plus grand (lisibilité, vidéoprojecteur éloigné)
function setBig(on){document.documentElement.toggleAttribute("data-big",!!on);try{localStorage.setItem("etcho_big",on?"1":"")}catch(e){}}
// Observe only full screen replacements. Changes to a score, a timer, a
// synced profile or a form must not slide the whole page again.
function watchNavigation(){
 const backControls='#bk,#returnPlus,#home,#quitGame,#ci-previous,#ci-prev-module,#ci-review,[data-route="home"],#drawer [data-go="home"],[data-page="login"],[data-page="manage"]';
 let previous='',direction=0;
 document.addEventListener('click',event=>{
  const el=event.target.closest?.('button,a');
  direction=el?.matches(backControls)?-1:1;
  if(el?.hasAttribute('data-ci-module')){
   const active=app.querySelector('[data-ci-module][aria-pressed=true]');
   if(active&&Number(el.dataset.ciModule)<Number(active.dataset.ciModule))direction=-1
  }
  // Reset unused intent after synchronous handlers, including cancelled clicks.
  setTimeout(()=>{direction=0},0)
 },true);
 function screen(){
  if(VIEW==='hsetup')return $('#ar-pane')?'ar':'host';
  if(VIEW==='results')return $('#csv')?'result-detail':'results';
  if(VIEW==='profile')return $('#f-code')?'join':'solo';
  if(VIEW==='learn'&&$('#pl-root'))return 'library';
  if(VIEW==='account')return 'account-'+($('.accountForm [data-page]')?.dataset.page||'manage')+($('#accountForm [name=nick]')?'join':'');
  if(VIEW==='course'){
   const root=$('#ci-root');
   return 'course-'+root?.querySelectorAll('.ci-stepper .complete').length+'-'+(root?.querySelector('[data-ci-module][aria-pressed=true]')?.dataset.ciModule??'')+'-'+!!root?.querySelector('.ci-summary')
  }
  return VIEW
 }
 // Only ordinary menu destinations belong in browser history. Keep private
 // data, form contents, live rooms and individual quiz questions out of it.
 const pages={home:'home',quiz:'quiz',ar:'ar',host:'host',studio:'ai',solo:'solo',
  library:'library',results:'results',collection:'profile'};
 function route(key){
  if(key.startsWith('course-'))return 'course';
  if(key.startsWith('account-'))return 'account';
  return Object.hasOwn(pages,key)?pages[key]:null
 }
 const trail=[];
 let index=-1,restoring=false;
 function record(from,to,back){
  if(!from||!to||from===to||!direction||location.hash||location.search)return;
  try{
   if(index<0||trail[index]!==from){
    trail.length=0;index=0;trail.push(from);
    history.replaceState({...history.state,etchoPage:from,etchoIndex:index},'')
   }
   if(back){
    const prior=trail.lastIndexOf(to,index-1);
    if(prior>=0&&prior<index){history.go(prior-index);return}
   }
   const next=back?index:index+1;
   history[back?'replaceState':'pushState']({etchoPage:to,etchoIndex:next},'');
   index=next;trail[index]=to;trail.length=index+1
  }catch{} // Sandboxed contexts can disable the history API.
 }
 addEventListener('popstate',event=>{
  const dest=event.state?.etchoPage,pos=event.state?.etchoIndex;
  if(!dest||!Number.isInteger(pos)||trail[pos]!==dest)return;
  const current=route(screen()),back=pos<index;
  index=pos;
  if(!current||dest===current)return;
  restoring=true;direction=back?-1:1;
  menuGo(dest).finally(()=>{restoring=false;direction=0})
 });
 function update(){
  const next=screen(),old=previous;previous=next;
  if(!old||next===old||IN_GAME.includes(VIEW)||VIEW==='ci-live')return;
  const target=app.querySelector(':scope > main,:scope > .wrap');
  const back=direction<0||next==='home';
  if(!restoring)record(route(old),route(next),back);
  if(typeof EtchoMotion!=='undefined')EtchoMotion.slide(target,back)
 }
 new MutationObserver(update).observe(app,{childList:true});
 update()
}
function bindActivityMotion(){
 if(typeof matchMedia!=="function"||!matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)").matches)return;
 for(const tile of app.querySelectorAll(".activity")){
  let frame=0,x,y;
  tile.onpointermove=e=>{
   if(e.pointerType!=="mouse")return;
   x=e.clientX;y=e.clientY;
   if(!frame)frame=requestAnimationFrame(()=>{
    frame=0;if(!tile.isConnected)return;
    const r=tile.getBoundingClientRect();
    tile.style.setProperty("--rx",((.5-(y-r.top)/r.height)*5)+"deg");
    tile.style.setProperty("--ry",(((x-r.left)/r.width-.5)*6)+"deg")
   })
  };
  tile.onpointerleave=tile.onpointercancel=()=>{
   cancelAnimationFrame(frame);frame=0;
   tile.style.removeProperty("--rx");tile.style.removeProperty("--ry")
  }
 }
}
function bindBar(){
 app.querySelectorAll("[data-route]").forEach(b=>b.onclick=()=>{
   if(IN_GAME.includes(VIEW)&&!document.querySelector('#drawer.open'))openMenu(false);
   menuGo(b.dataset.route)
 });
 const lang=$("#lang-top");
 if(lang)lang.onclick=()=>{setLang(LANG==="ar"?"fr":"ar");renderHome()};
 if(!IN_GAME.includes(VIEW))window.scrollTo(0,0);
 const m=$("#mute");if(m)m.onclick=toggleSound;const b=$("#menu-btn");if(b){b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-controls","drawer");b.setAttribute("aria-expanded","false");b.onclick=()=>openMenu()}}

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
 {label:["Activités","الأنشطة"],items:[
  ["quiz","solo","Quiz","اختبار"],
  ["ar","ar","AR","الواقع المعزّز"],
  ["course","course","Course Interactive","الدرس التفاعلي"]
 ]},
 {label:["Mon espace","فضائي"],items:[
  ["home","home","Accueil","الرئيسية"],
  ["library","library","Bibliothèque","المكتبة"],
  ["results","results","Résultats","النتائج"],
  ["profile","account","Mon profil","ملفي"]
 ]}
];
let menuDraw=0,menuPreviousFocus=null,menuConfirmFocus=null,menuAppInert=false;
function menuSection(label,contents,extra=""){return `<section class="dr-section ${extra}"><h3>${label}</h3>${contents}</section>`}
function menuItem(key,ic,label,active=false,disabled=false){return `<button type="button" class="dr-it${active?" active":""}" data-go="${key}" ${active?'aria-current="page"':""} ${disabled?"disabled":""}>${drawerIcon(ic)}<span class="dr-label">${label}</span><span class="dr-chevron">${drawerIcon("arrow")}</span></button>`}
function menuToggle(key,ic,label,state,caption=""){return `<button type="button" class="dr-it dr-toggle" data-${key} aria-pressed="${state}">${drawerIcon(ic)}<span class="dr-label">${label}${caption?`<small>${caption}</small>`:""}</span><span class="dr-switch" aria-hidden="true"><i></i></span></button>`}
function menuCurrent(){
 if(VIEW==="home")return "home";
 if(["studio","quiz","profile"].includes(VIEW))return "quiz";if(VIEW==="hsetup")return $("#ar-pane")?.hidden?"quiz":"ar";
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
 const routes={quiz:quizHub,account:()=>accountScreen(),profile:()=>showProfilePlus(),home:renderHome,library:homeLibrary,course:()=>openInteractiveCourse(false),ai:renderStudio,ar:()=>renderHostSetup(null,true),solo:()=>renderProfile("solo"),join:renderJoin,host:()=>renderHostSetup(),results:()=>renderResults(),about:()=>location.assign("./a-propos.html"),privacy:()=>location.assign("./confidentialite.html"),admin:()=>openAdminDashboard()};
 if(!Object.prototype.hasOwnProperty.call(routes,k))return;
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

// personnage au hasard (écrans formateur)
const randChar=()=>CHAR_IDS[Math.random()*CHAR_IDS.length|0];

/* ================= HOME ================= */
function openARStudio(){location.assign("./assets/ar/index.html")}
function homeLibrary(id){if(typeof openPublicLibrary==="function")return openPublicLibrary(id);toast(dual("La bibliothèque est momentanément indisponible.","المكتبة غير متاحة مؤقتاً."))}
function renderHome(){
  const entering=VIEW!=="home"||!$("#quick");
  VIEW="home";
  const pinFocus=document.activeElement?.id==="pin",oldPin=$("#pin")?.value||"";
  const net=NET.status;
  const note=net==="none"?dual("Hors connexion • Le mode solo est disponible.","بدون إنترنت • يمكنك اللعب الفردي."):"";
  const sh=typeof savedHost==="function"&&savedHost(),sp=typeof savedPlayer==="function"&&savedPlayer();
  const resume=(sh&&!sp)?`<div class="card resume-card"><div><b>⏯ Une partie est en cours</b><span>Code ${esc(sh.code)} · ${sh.e.ph==="lobby"?"salle d'attente":sh.e.ph==="end"?"podium":`question ${sh.e.qi+1}/${sh.e.sel.length}`}</span></div><button class="btn" id="rs-host">Reprendre</button><button class="btn ghost" id="rs-drop">Terminer</button></div>`
    :sp?`<div class="card resume-card"><div><b>🎒 Tu étais dans la partie ${esc(sp.code)}</b><span>${esc(sp.n)}</span></div><button class="btn" id="rs-pl">Rejoindre à nouveau</button><button class="btn ghost" id="rs-pdrop">Non merci</button></div>`:"";

  app.innerHTML=topbar()+`<main class="start">
  ${resume}
  <section class="join-banner">
   <div class="sky" aria-hidden="true"></div>
   <h1>${dual("Rejoindre une session","انضم إلى حصة")}</h1>
   <form id="quick">
    <label for="pin">${uiIcon("pin")}</label>
    <input id="pin" aria-label="${dual("Code à 4 chiffres","رمز من 4 أرقام")}" dir="ltr" inputmode="numeric" required autocomplete="off" maxlength="4" placeholder="${dual("Code à 4 chiffres","رمز من 4 أرقام")}" value="${esc(oldPin)}">
    <button id="r-join">${dual("Rejoindre","انضم")}${uiIcon("enter")}</button>
   </form>
   <span id="join-status" role="status">${note}</span>
  </section>
  <section class="activities">
    <h2>${dual("Choisis une activité","اختر نشاطاً")}</h2>
    <div class="activity-grid${entering?" reveal":""}">
     ${tile("quiz","Quiz","اختبار","Crée un quiz ou joue en solo.","أنشئ اختباراً أو العب بمفردك.")}
     ${tile("ar","AR","الواقع المعزّز","Explore un cours en 3D.","استكشف درساً ثلاثي الأبعاد.")}
     ${tile("course","Course Interactive","الدرس التفاعلي","Apprends étape par étape.","تعلّم خطوة بخطوة.")}
    </div>
  </section></main>${footerHTML()}`;
  bindBar();
  bindActivityMotion();
  if(pinFocus)$("#pin").focus({preventScroll:true});
  $("#quick").onsubmit=async e=>{
   e.preventDefault();const form=e.currentTarget,pin=$("#pin").value;
   const status=$("#join-status");
   if(!/^\d{4}$/.test(pin)){status.textContent=dual("Entre les 4 chiffres du code.","أدخل رمزاً من 4 أرقام.");$("#pin").focus();return}
   if(!["ok","peer","fb"].includes(NET.status)){status.textContent=dual("Connexion indisponible. Réessaie dans un instant.","الاتصال غير متاح. أعد المحاولة بعد لحظة.");return}
   const button=$("#r-join");button.disabled=true;status.textContent=dual("Connexion…","جارٍ الاتصال…");
   try{
    const course=await CourseClassroom.inspect(pin);
    if(!form.isConnected)return;
    if(course){CourseClassroom.joinDialog(pin,true);return}
    renderJoin();$("#f-code").value=pin;$("#f-name").focus()
   }catch{status.textContent=dual("Impossible de rejoindre la session.","تعذّر الانضمام للحصة.")}
   finally{button.disabled=false}
  };
  $("#pin").oninput=e=>{e.target.value=e.target.value.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[^0-9]/g,"");$("#join-status").textContent=note};
  const dis=!["ok","peer","fb"].includes(net);
  const rh=$("#rs-host");if(rh){rh.onclick=async()=>{if(dis){toast("Connexion en cours, réessaie dans un instant…");return}rh.disabled=true;rh.textContent="Reprise…";if(!(await resumeHost())){rh.disabled=false;rh.textContent="Reprendre"}};$("#rs-drop").onclick=()=>{clearHost();renderHome()}}
  const rp=$("#rs-pl");if(rp){rp.onclick=()=>{if(dis){toast("Connexion en cours, réessaie dans un instant…");return}const s=savedPlayer();rp.disabled=true;rp.textContent="Connexion…";startPlayer({n:s.n,av:s.av,code:s.code})};$("#rs-pdrop").onclick=()=>{clearPlayer();renderHome()}}

}
function tile(id,fr,ar,sub,subAr){
 return `<button class="activity ${id}" data-route="${id}"><img src="./assets/activity-${id}.svg" alt=""><span class="activity-label"><b>${dual(fr,ar)}</b><small>${dual(sub,subAr)}</small></span><span class="forward">${uiIcon("next")}</span></button>`
}
function quizHub(){
 VIEW="quiz";
 const count=Quizzes.list().length;
 const row=(key,icon,f,a,desc,ar)=>`<button class="hub-row" data-route="${key}"><span>${uiIcon(icon)}</span><span><b>${dual(f,a)}</b><small>${dual(desc,ar)}</small></span>${uiIcon("next")}</button>`;
 app.innerHTML=topbar()+`<main class="wrap hub">
 <button class="back" data-route="home">${dual("← Accueil","→ الرئيسية")}</button>
 <h1>${dual("Quiz","اختبار")}</h1>
 ${row("ai","plus","Créer un quiz","أنشئ اختباراً","À partir de ton cours ou d’un fichier JSON","انطلاقاً من درس أو ملف JSON")}
 ${row("host","host","Animer en classe","قدّم اختباراً للقسم","Choisis un quiz et partage le code.","اختر اختباراً وشارك الرمز.")}
 ${row("solo","play","Jouer en solo","تدرّب بمفردك","Entraîne-toi ou teste un quiz de démonstration.","تدرّب أو جرّب اختباراً جاهزاً.")}
 <div class="hub-bottom"><button class="sbtn" id="mine">${dual("Mes quiz","اختباراتي")} (${count})</button><button class="back" id="bin">${dual("Corbeille","المحذوفات")}</button></div></main>`;
 bindBar();$("#mine").onclick=()=>{renderStudio();asFocus(6)};$("#bin").onclick=restorePlus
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
  <details class="advanced"><summary>${dual("Choisir mon personnage","اختر شخصيتك")}</summary>
    <div class="pickrow"><div class="pickprev" id="f-prev">${charSVG(av,"happy")}</div><div class="pickinfo"><b id="f-pn">${esc(avatarName(av))}</b><span id="f-pt">${esc(avatarTag(av))}</span></div></div>
    <div class="avgrid chars" id="f-av">${avatarPickerHTML(av)}</div></details>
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
function chooseWorld(solo=false){
 return `<details class="advanced select-game"><summary>${dual("Mode de jeu","نمط اللعب")} · <span id="game-name">${worlds()[0][0]}</span></summary>${modePicker(solo)}</details>`
}
function bindWorld(){
 const box=app.querySelector(".select-game");
 if(box)box.addEventListener("change",()=>{box.querySelector("#game-name").textContent=worlds()[selectedWorld()][0]})
}
function renderProfile(mode,pre){VIEW="profile";const needCode=mode==="join";
  const quizzes=mode==="solo"?Quizzes.list():[];const draft=pre&&typeof pre==="object"?pre:null;
  if(draft){const i=quizzes.findIndex(z=>z.id===draft.id);if(i>=0)quizzes.splice(i,1);quizzes.unshift(draft)}
  const preId=draft?draft.id:pre;
  // solo : il faut au moins un quiz (plus de cours intégré)
  if(mode==="solo"&&!quizzes.length){VIEW="profile";app.innerHTML=topbar()+`<div class="wrap"><div class="panel card"><button class="back" id="bk">← Retour</button><h2 style="font-size:34px">Entraînement solo</h2><div class="empty-q"><div style="font-size:44px">✨</div><b>Aucun quiz pour l'instant</b><p>Crée ton premier quiz à partir de n'importe quel cours : il apparaîtra ici.</p><button class="btn" id="demoPlus">${dual("Essayer avec 6 questions","جرّب 6 أسئلة")}</button><button class="btn ghost" id="to-ai">✨ Créer un quiz avec l'IA</button></div></div></div>`;
    bindBar();$("#demoPlus").onclick=demoPlus;$("#bk").onclick=quizHub;$("#to-ai").onclick=()=>renderStudio();return}
  const srcSel=quizzes.length?`<label class="field">Quiz<select id="f-src">${quizzes.map(z=>`<option value="${esc(z.id)}" ${z.id===preId?"selected":""}>✨ ${esc(z.title)}${z===draft?" (brouillon)":""} · ${z.questions.length} q.</option>`).join("")}</select></label>`:"";
  app.innerHTML=topbar()+`<div class="wrap"><div class="panel card">
    <button class="back" id="bk">← Retour</button>
    <h2 style="font-size:34px">${needCode?"Rejoindre la partie":"Entraînement solo"}</h2>
    ${srcSel}${needCode?"":chooseWorld(true)}${profileFields(needCode)}
    <button class="btn big full" id="go">${needCode?"C'est parti !":"Commencer l'entraînement"}</button>
  </div></div>`;bindBar();bindProfile();bindWorld();$("#bk").onclick=needCode?renderHome:quizHub;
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

watchNavigation();
