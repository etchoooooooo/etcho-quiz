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
function bindBar(){const m=$("#mute");if(m)m.onclick=toggleSound;const b=$("#menu-btn");if(b)b.onclick=openMenu}

/* ================= MENU LATÉRAL ================= */
// écrans où l'on est en pleine partie : on demande confirmation avant de partir
const IN_GAME=["pwait","pq","psent","prev","pend","hlobby","hq","hrev","hend"];
const MENU_ITEMS=[["account","◎","Mon compte"],["home","🏠","Accueil"],["ai","✨","Créer un quiz avec l'IA"],["ar","🤖","Explication en AR"],["solo","🎯","Entraînement solo"],["join","🎒","Rejoindre une partie"],["host","🧑‍🏫","Créer une partie"],["results","📊","Résultats"]];
function menuEl(){let d=document.getElementById("drawer");if(d)return d;
  d=document.createElement("div");d.id="drawer";d.className="drawer";d.setAttribute("aria-hidden","true");
  d.innerHTML=`<div class="dr-back" data-close></div><nav class="dr-panel" role="dialog" aria-label="Menu">
    <div class="dr-head"><img src="${IMG.logo}" alt=""><b>Etcho Quiz</b><button class="dr-x" data-close aria-label="Fermer">✕</button></div>
    <div class="dr-list"></div><div class="dr-confirm hide"></div></nav>`;
  document.body.appendChild(d);
  d.addEventListener("input",e=>{if(e.target.matches("[data-vol]")){Snd.vol=+e.target.value/100;Snd.save();musicLevel()}});
  d.addEventListener("change",e=>{if(e.target.matches("[data-vol]"))Snd.tap()});
  d.addEventListener("click",e=>{if(e.target.closest("[data-close]")){closeMenu();return}
    const it=e.target.closest("[data-go]");if(it){Snd.tap();menuGo(it.dataset.go,false);return}
    const ok=e.target.closest("[data-ok]");if(ok){menuGo(ok.dataset.ok,true);return}
    if(e.target.closest("[data-cancel]")){d.querySelector(".dr-confirm").classList.add("hide")}
    if(e.target.closest("[data-sound]")){toggleSound();drawMenu()}
    if(e.target.closest("[data-fx]")){Snd.fx=!Snd.fx;Snd.save();Snd.tap();drawMenu()}
    if(e.target.closest("[data-music]")){Snd.music=!Snd.music;Snd.save();musicLevel();drawMenu()}
    if(e.target.closest("[data-big]")){setBig(!document.documentElement.hasAttribute("data-big"));drawMenu()}
    if(e.target.closest("[data-lang]")){setLang(LANG==="ar"?"fr":"ar");drawMenu()}
    if(e.target.closest("[data-theme-btn]")){setTheme(THEME==="dark"?"light":"dark");drawMenu()}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu()});
  return d}
function drawMenu(){const d=menuEl();
  const multi=["ok","peer","fb"].includes(NET.status);
  d.querySelector(".dr-list").innerHTML=MENU_ITEMS.map(([k,ic,l])=>`<button class="dr-it ${k==="home"?"main":""}" data-go="${k}" ${k==="join"&&!multi?"disabled":""}><span>${ic}</span>${l}</button>`).join("")+
    `<div class="dr-sep"></div><button class="dr-it" data-sound><span>${Snd.on?"🔊":"🔇"}</span>Son : ${Snd.on?"activé":"coupé"}</button>`+
    `<button class="dr-it sub" data-fx><span>🔔</span>Effets sonores : ${Snd.fx?"oui":"non"}</button><button class="dr-it sub" data-music><span>🎵</span>Musique : ${Snd.music?"oui":"non"}</button>`+
    `<label class="dr-vol"><span>🔉 Volume</span><input type="range" min="0" max="100" step="5" value="${Math.round(Snd.vol*100)}" data-vol aria-label="Volume"></label>`+
    `<button class="dr-it" data-big><span>🔠</span>${document.documentElement.hasAttribute("data-big")?"Texte normal":"Texte plus grand"}</button>`+
    `<button class="dr-it" data-lang><span>🌐</span>${LANG==="ar"?"Français":"العربية"}</button>`+
    `<button class="dr-it" data-theme-btn><span>${THEME==="dark"?"☀️":"🌙"}</span>${THEME==="dark"?"Mode clair":"Mode sombre"}</button>`+
    `<div class="dr-sep"></div><a class="dr-it" href="./a-propos.html"><span>ℹ️</span>À propos</a><a class="dr-it" href="./confidentialite.html"><span>🔒</span>Confidentialité</a><a class="dr-it" href="https://www.instagram.com/etchomind/" target="_blank" rel="noopener"><span>📷</span>Instagram <bdi dir="ltr">@etchomind</bdi></a><a class="dr-it" href="https://www.instagram.com/yassir_youssfi/" target="_blank" rel="noopener"><span>📷</span>Instagram <bdi dir="ltr">@yassir_youssfi</bdi></a>`;
  d.querySelector(".dr-confirm").classList.add("hide")}
function openMenu(){Snd.tap();drawMenu();const d=menuEl();d.classList.add("open");d.setAttribute("aria-hidden","false");setTimeout(()=>d.querySelector(".dr-it")?.focus(),50)}
function closeMenu(){const d=document.getElementById("drawer");if(d){d.classList.remove("open");d.setAttribute("aria-hidden","true")}}
// quitte proprement la partie en cours (minuteries, musique, chaleur du fond)
function leaveGame(){try{clearHost();clearPlayer();pauseOverlay(0)}catch(e){}try{if(P&&P.iv)clearInterval(P.iv)}catch(e){}try{if(H&&H.iv)clearInterval(H.iv);if(H&&H.r&&H.r.close)H.r.close()}catch(e){}
  P=null;H=null;Music.stop(true);applyHeat0();document.querySelectorAll(".cd,.hotb,.banner").forEach(x=>x.remove())}
function menuGo(k,confirmed){const d=menuEl();
  if(IN_GAME.includes(VIEW)&&!confirmed){const c=d.querySelector(".dr-confirm");const host=VIEW.startsWith("h");
    c.innerHTML=`<p><b>Quitter la partie ?</b><br>${host?"La partie s'arrêtera pour les stagiaires.":"Tu ne pourras plus répondre aux questions."}</p>
      <div class="dr-row"><button class="btn" data-ok="${k}">Oui, quitter</button><button class="btn ghost" data-cancel>Rester</button></div>`;
    c.classList.remove("hide");return}
  if(IN_GAME.includes(VIEW))leaveGame();
  closeMenu();
  ({account:()=>accountScreen(),home:renderHome,ai:renderStudio,ar:openARStudio,solo:()=>renderProfile("solo"),join:renderJoin,host:renderHostSetup,results:()=>renderResults()})[k]()}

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
    const chosen=ls.get(Account.key("m102av"));
    box.innerHTML=charSVG(AV.includes(chosen)?chosen:"pixel","happy");return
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
function renderHome(){VIEW="home";
  const net=NET.status;const dis=!(net==="ok"||net==="peer"||net==="fb");
  const note=net==="pending"?"Connexion au mode multijoueur…":net==="none"?"Le mode multijoueur n'est pas disponible ici (pas de connexion). Le mode entraînement fonctionne partout.":"";
  const sh=typeof savedHost==="function"&&savedHost(),sp=typeof savedPlayer==="function"&&savedPlayer();
  const resume=(sh&&!sp)?`<div class="card resume-card"><div><b>⏯ Une partie est en cours</b><span>Code ${esc(sh.code)} · ${sh.e.ph==="lobby"?"salle d'attente":sh.e.ph==="end"?"podium":`question ${sh.e.qi+1}/${sh.e.sel.length}`}</span></div><button class="btn" id="rs-host">Reprendre</button><button class="btn ghost" id="rs-drop">Terminer</button></div>`
    :sp?`<div class="card resume-card"><div><b>🎒 Tu étais dans la partie ${esc(sp.code)}</b><span>${esc(sp.n)}</span></div><button class="btn" id="rs-pl">Rejoindre à nouveau</button><button class="btn ghost" id="rs-pdrop">Non merci</button></div>`:"";
  const progress=profilePlus();
  app.innerHTML=topbar(`<button id="accountTop">${Account.user?Account.label():dual("Connexion","دخول")}</button>`)+`<div class="wrap landing">${resume}
   <div class="home">
   <div class="hero">
    <button class="hero-char" id="hero-char" aria-label="Changer de personnage"></button>
    <h1>${dual("Apprendre en <span>jouant.</span>","تعلّم <span>باللعب.</span>")}</h1>
    <button id="profilePlus">${Account.founder?Account.label():dual("Mon profil","ملفي")} · ${progress.xp} XP　🔥 ${progress.days}</button>
   </div>
   <div class="roles">
    <form id="quick" class="card"><label for="pin">${dual("Rejoindre une partie","انضم للعبة")}</label><div><input id="pin" dir="ltr" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="1234" value="${esc($("#pin")?.value||"")}"><button class="btn" id="r-join" ${dis?"disabled":""}>${dual("Entrer","دخول")}</button></div>${note?`<small class="muted">${esc(note)}</small>`:""}</form>
    <button class="role" id="r-host"><div class="ic">✎</div><div><b>Je suis formateur</b><span>${dual("Quiz, cours AR, examens et médias","اختبارات ودروس AR وامتحانات ووسائط")}</span></div></button>
    <button class="role" id="r-solo"><div class="ic">▶</div><div><b>Entraînement solo</b><span>Boss Battle · Escape Room · Bomb Mode</span></div></button>
    <details class="student"><summary>${dual("Espace stagiaire · Réviser","فضاء المتدرب · المراجعة")}</summary>${toolsBar(false)}</details>
   </div></div></div>${footerHTML()}`;
  bindBar();heroStart();bindTools(false);
  $(".landing").onpointermove=e=>e.currentTarget.style.setProperty("--lightX",Math.round(e.clientX/innerWidth*100)+"%");
  $("#profilePlus").onclick=showProfilePlus;
  $("#accountTop").onclick=()=>Account.user?showProfilePlus():accountScreen();
  $("#quick").onsubmit=e=>{e.preventDefault();if(dis)return;const pin=$("#pin").value;renderJoin();$("#f-code").value=pin;if(pin)$("#f-name").focus()};
  $("#pin").oninput=e=>e.target.value=e.target.value.replace(/[^0-9]/g,"");
  const rh=$("#rs-host");if(rh){rh.onclick=async()=>{if(dis){toast("Connexion en cours, réessaie dans un instant…");return}rh.disabled=true;rh.textContent="Reprise…";if(!(await resumeHost())){rh.disabled=false;rh.textContent="Reprendre"}};$("#rs-drop").onclick=()=>{clearHost();renderHome()}}
  const rp=$("#rs-pl");if(rp){rp.onclick=()=>{if(dis){toast("Connexion en cours, réessaie dans un instant…");return}const s=savedPlayer();rp.disabled=true;rp.textContent="Connexion…";startPlayer({n:s.n,av:s.av,code:s.code})};$("#rs-pdrop").onclick=()=>{clearPlayer();renderHome()}}
  $("#r-host").onclick=renderHostSetup;$("#r-solo").onclick=()=>renderProfile("solo");
}

/* ================= PROFILE / JOIN ================= */
// pseudo au hasard (bouton 🎲) : animal + qualité, 14 caractères au plus
const NICK_A=["Lynx","Aigle","Panda","Renard","Koala","Tigre","Faucon","Dauphin","Hibou","Loup","Lion","Gazelle","Castor","Zèbre","Fennec","Chamois"];
const NICK_B=["Agile","Rapide","Malin","Génial","Futé","Zen","Cool","Sage","Brave","Vif","Rusé","Joyeux","Super","Turbo"];
function randNick(){for(let i=0;i<30;i++){const n=NICK_A[Math.random()*NICK_A.length|0]+" "+NICK_B[Math.random()*NICK_B.length|0];if(n.length<=14)return n}return "Lynx Agile"}
function profileFields(needCode){
  const name=Account.founder?"etcho":ls.get(Account.key("m102name"))||clean(Account.user?.displayName);let av=ls.get(Account.key("m102av"));if(!CHARS[av])av=AV[Math.random()*AV.length|0];
  return `${needCode?`<label class="field">Code de la partie<input id="f-code" class="code-in" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····"></label>`:""}
  ${Account.founder?Account.label():""}<label class="field">Ton prénom<span class="namerow"><input id="f-name" ${Account.founder?"readonly":""} maxlength="14" autocomplete="off" value="${esc(name)}" placeholder="ex : Salma"><button type="button" class="sbtn dice" id="f-dice" ${Account.founder?"hidden":""} title="Pseudo au hasard" aria-label="Pseudo au hasard">🎲</button></span></label>
  <div class="field">Choisis ton personnage : il grimpera et t'encouragera !
    <div class="pickrow"><div class="pickprev" id="f-prev">${charSVG(av,"happy")}</div><div class="pickinfo"><b id="f-pn">${CHARS[av].n}</b><span id="f-pt">${CHARS[av].tag}</span></div></div>
    <div class="avgrid chars" id="f-av">${AV.map(a=>`<button class="av ${a===av?"on":""}" data-a="${a}" title="${CHARS[a].n}">${charSVG(a,"idle")}<small>${CHARS[a].n}</small></button>`).join("")}</div></div>
  <div class="err" id="f-err"></div>`}
function bindProfile(){$("#f-av").onclick=e=>{const b=e.target.closest(".av");if(!b)return;Snd.tap();$("#f-av .on")?.classList.remove("on");b.classList.add("on");
    const a=b.dataset.a;$("#f-prev").innerHTML=charSVG(a,"happy");$("#f-pn").textContent=CHARS[a].n;$("#f-pt").textContent=CHARS[a].tag;$("#f-prev").classList.remove("jump");void $("#f-prev").offsetWidth;$("#f-prev").classList.add("jump")};
  const dz=$("#f-dice");if(dz)dz.onclick=e=>{e.preventDefault();Snd.tap();const n=$("#f-name");n.value=randNick();n.classList.remove("jump");void n.offsetWidth;n.classList.add("jump")};
  const c=$("#f-code");if(c)c.oninput=()=>{c.value=c.value.replace(/\D/g,"").slice(0,4)}}
function readProfile(needCode){const n=Account.founder?"etcho":clean($("#f-name").value),av=$("#f-av .on")?.dataset.a||AV[0];const code=needCode?$("#f-code").value:"";
  if(needCode&&!/^\d{4}$/.test(code)){$("#f-err").textContent="Le code contient 4 chiffres.";return null}
  if(!n){$("#f-err").textContent="Écris ton prénom.";return null}
  if(isBadName(n)){$("#f-err").textContent="Ce prénom n'est pas accepté. Choisis-en un autre.";return null}
  ls.set(Account.key("m102name"),n);ls.set(Account.key("m102av"),av);return {n,av,code}}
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
(function(){const q=new URLSearchParams(location.search),code=q.get("code"),share=q.get("quiz"),hw=q.get("hw");
  if(hw)openHw(hw);
  if(code&&/^\d{4}$/.test(code)){renderProfile("join");const c=$("#f-code");if(c)c.value=code;const n=$("#f-name");if(n)n.focus()}
  if(share)importShared(share);
  if(q.get("host")==="ar"&&!code&&!share&&!hw){renderHostSetup(null,true);history.replaceState(null,"",location.pathname)}
  if(code||share||hw)history.replaceState(null,"",location.pathname)})();

if(location.hash==="#account"&&!location.search){
  accountScreen();
  history.replaceState(null,"",location.pathname)
}
