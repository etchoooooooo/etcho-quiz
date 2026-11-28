/* Etcho Quiz · barre du haut, accueil, profil, démarrage */
/* ================= TOP BAR ================= */
// VIEW est déclaré dans core.js (lu tôt par net.js)
// chaque changement d'écran passe par topbar() : on y coupe la musique (relancée par les écrans de question)
function topbar(extra=""){Music.stop();closeMenu();return `<div class="bar"><button class="ibtn" id="menu-btn" title="Menu" aria-label="Ouvrir le menu" aria-haspopup="true">☰</button><img src="${IMG.logo}" alt=""><div class="ttl">Etcho Quiz<small>Quiz multijoueur en classe</small></div><div class="sp"></div>${extra}
 <button class="ibtn" id="mute" title="Son" aria-label="Activer ou couper le son">${Snd.on?"🔊":"🔇"}</button></div>`}
function toggleSound(){Snd.on=!Snd.on;const m=$("#mute");if(m)m.textContent=Snd.on?"🔊":"🔇";
  if(Music.out&&Snd.ctx)Music.out.gain.setValueAtTime(Snd.on?.9:.0001,Snd.ctx.currentTime)}
function bindBar(){const m=$("#mute");if(m)m.onclick=toggleSound;const b=$("#menu-btn");if(b)b.onclick=openMenu}

/* ================= MENU LATÉRAL ================= */
// écrans où l'on est en pleine partie : on demande confirmation avant de partir
const IN_GAME=["pwait","pq","psent","prev","pend","hlobby","hq","hrev","hend"];
const MENU_ITEMS=[["home","🏠","Accueil"],["ai","✨","Créer un quiz avec l'IA"],["solo","🤖","Entraînement solo"],["join","🎒","Rejoindre une partie"],["host","🧑‍🏫","Créer une partie"]];
function menuEl(){let d=document.getElementById("drawer");if(d)return d;
  d=document.createElement("div");d.id="drawer";d.className="drawer";d.setAttribute("aria-hidden","true");
  d.innerHTML=`<div class="dr-back" data-close></div><nav class="dr-panel" role="dialog" aria-label="Menu">
    <div class="dr-head"><img src="${IMG.logo}" alt=""><b>Etcho Quiz</b><button class="dr-x" data-close aria-label="Fermer">✕</button></div>
    <div class="dr-list"></div><div class="dr-confirm hide"></div></nav>`;
  document.body.appendChild(d);
  d.addEventListener("click",e=>{if(e.target.closest("[data-close]")){closeMenu();return}
    const it=e.target.closest("[data-go]");if(it){Snd.tap();menuGo(it.dataset.go,false);return}
    const ok=e.target.closest("[data-ok]");if(ok){menuGo(ok.dataset.ok,true);return}
    if(e.target.closest("[data-cancel]")){d.querySelector(".dr-confirm").classList.add("hide")}
    if(e.target.closest("[data-sound]")){toggleSound();drawMenu()}
    if(e.target.closest("[data-lang]")){setLang(LANG==="ar"?"fr":"ar");drawMenu()}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu()});
  return d}
function drawMenu(){const d=menuEl();
  const multi=["ok","peer","fb"].includes(NET.status);
  d.querySelector(".dr-list").innerHTML=MENU_ITEMS.map(([k,ic,l])=>`<button class="dr-it ${k==="home"?"main":""}" data-go="${k}" ${(k==="join"||k==="host")&&!multi?"disabled":""}><span>${ic}</span>${l}</button>`).join("")+
    `<div class="dr-sep"></div><button class="dr-it" data-sound><span>${Snd.on?"🔊":"🔇"}</span>Son : ${Snd.on?"activé":"coupé"}</button>`+
    `<button class="dr-it" data-lang><span>🌐</span>${LANG==="ar"?"Français":"العربية"}</button>`+
    `<div class="dr-sep"></div><a class="dr-it" href="./a-propos.html"><span>ℹ️</span>À propos</a><a class="dr-it" href="./confidentialite.html"><span>🔒</span>Confidentialité</a><a class="dr-it" href="https://www.instagram.com/etcho.1/" target="_blank" rel="noopener"><span>📷</span>Instagram @etcho.1</a>`;
  d.querySelector(".dr-confirm").classList.add("hide")}
function openMenu(){Snd.tap();drawMenu();const d=menuEl();d.classList.add("open");d.setAttribute("aria-hidden","false");setTimeout(()=>d.querySelector(".dr-it")?.focus(),50)}
function closeMenu(){const d=document.getElementById("drawer");if(d){d.classList.remove("open");d.setAttribute("aria-hidden","true")}}
// quitte proprement la partie en cours (minuteries, musique, chaleur du fond)
function leaveGame(){try{if(P&&P.iv)clearInterval(P.iv)}catch(e){}try{if(H&&H.iv)clearInterval(H.iv);if(H&&H.r&&H.r.close)H.r.close()}catch(e){}
  P=null;H=null;Music.stop(true);applyHeat0();document.querySelectorAll(".cd,.hotb,.banner").forEach(x=>x.remove())}
function menuGo(k,confirmed){const d=menuEl();
  if(IN_GAME.includes(VIEW)&&!confirmed){const c=d.querySelector(".dr-confirm");const host=VIEW.startsWith("h");
    c.innerHTML=`<p><b>Quitter la partie ?</b><br>${host?"La partie s'arrêtera pour les stagiaires.":"Tu ne pourras plus répondre aux questions."}</p>
      <div class="dr-row"><button class="btn" data-ok="${k}">Oui, quitter</button><button class="btn ghost" data-cancel>Rester</button></div>`;
    c.classList.remove("hide");return}
  if(IN_GAME.includes(VIEW))leaveGame();
  closeMenu();
  ({home:renderHome,ai:renderStudio,solo:()=>renderProfile("solo"),join:renderJoin,host:renderHostSetup})[k]()}

function footerHTML(){return `<footer class="foot"><span>© 2026 Etcho</span><a href="./a-propos.html">À propos</a><a href="./confidentialite.html">Confidentialité</a><a href="https://www.instagram.com/etcho.1/" target="_blank" rel="noopener">Instagram @etcho.1</a></footer>`}

/* ================= HOME ================= */
function renderHome(){VIEW="home";
  const net=NET.status;const dis=!(net==="ok"||net==="peer"||net==="fb");
  const note=net==="pending"?"Connexion au mode multijoueur…":net==="none"?"Le mode multijoueur n'est pas disponible ici (pas de connexion). Le mode entraînement fonctionne partout.":"";
  app.innerHTML=topbar()+`<div class="wrap"><div class="home">
   <div class="hero">
     <img class="robot" src="${IMG.hero}" alt="">
     <h1>Grimpe la montagne du <span>savoir</span></h1>
     <p class="muted" style="font-weight:700">Réponds juste et vite pour grimper plus haut que les autres. Joue sur le cours M102 intégré, ou transforme n'importe quel cours en quiz avec l'IA.</p>
   </div>
   <div class="roles">
     <button class="role" id="r-join" ${dis?"disabled":""}><div class="ic">🎒</div><div><b>Je suis stagiaire</b><span>Rejoindre une partie avec le code du formateur</span></div></button>
     <button class="role" id="r-host" ${dis?"disabled":""}><div class="ic">🧑‍🏫</div><div><b>Je suis formateur</b><span>Créer une partie et l'afficher au vidéoprojecteur</span></div></button>
     <button class="role" id="r-solo"><div class="ic">🤖</div><div><b>Entraînement solo</b><span>S'entraîner contre 3 robots</span></div></button>
     <button class="role" id="r-ai"><div class="ic">✨</div><div><b>Créer un quiz avec l'IA</b><span>Transformer n'importe quel cours en quiz jouable</span></div></button>
     ${note?`<div class="netnote">${esc(note)}</div>`:""}
   </div></div></div>${footerHTML()}`;
  bindBar();
  $("#r-join").onclick=renderJoin;$("#r-host").onclick=renderHostSetup;$("#r-solo").onclick=()=>renderProfile("solo");$("#r-ai").onclick=()=>renderStudio();
}

/* ================= PROFILE / JOIN ================= */
function profileFields(needCode){
  const name=ls.get("m102name")||"";let av=ls.get("m102av");if(!CHARS[av])av=AV[Math.random()*AV.length|0];
  return `${needCode?`<label class="field">Code de la partie<input id="f-code" class="code-in" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····"></label>`:""}
  <label class="field">Ton prénom<input id="f-name" maxlength="14" autocomplete="off" value="${esc(name)}" placeholder="ex : Salma"></label>
  <div class="field">Choisis ton personnage : il grimpera et t'encouragera !
    <div class="pickrow"><div class="pickprev" id="f-prev">${charSVG(av,"happy")}</div><div class="pickinfo"><b id="f-pn">${CHARS[av].n}</b><span id="f-pt">${CHARS[av].tag}</span></div></div>
    <div class="avgrid chars" id="f-av">${AV.map(a=>`<button class="av ${a===av?"on":""}" data-a="${a}" title="${CHARS[a].n}">${charSVG(a,"idle")}<small>${CHARS[a].n}</small></button>`).join("")}</div></div>
  <div class="err" id="f-err"></div>`}
function bindProfile(){$("#f-av").onclick=e=>{const b=e.target.closest(".av");if(!b)return;Snd.tap();$("#f-av .on")?.classList.remove("on");b.classList.add("on");
    const a=b.dataset.a;$("#f-prev").innerHTML=charSVG(a,"happy");$("#f-pn").textContent=CHARS[a].n;$("#f-pt").textContent=CHARS[a].tag;$("#f-prev").classList.remove("jump");void $("#f-prev").offsetWidth;$("#f-prev").classList.add("jump")};
  const c=$("#f-code");if(c)c.oninput=()=>{c.value=c.value.replace(/\D/g,"").slice(0,4)}}
function readProfile(needCode){const n=clean($("#f-name").value),av=$("#f-av .on")?.dataset.a||AV[0];const code=needCode?$("#f-code").value:"";
  if(needCode&&!/^\d{4}$/.test(code)){$("#f-err").textContent="Le code contient 4 chiffres.";return null}
  if(!n){$("#f-err").textContent="Écris ton prénom.";return null}
  ls.set("m102name",n);ls.set("m102av",av);return {n,av,code}}
function renderJoin(){renderProfile("join")}
// pre (solo) : id d'un quiz enregistré, ou brouillon {id,title,questions} venant de l'Atelier IA
function renderProfile(mode,pre){VIEW="profile";const needCode=mode==="join";
  const quizzes=mode==="solo"?Quizzes.list():[];const draft=pre&&typeof pre==="object"?pre:null;
  if(draft){const i=quizzes.findIndex(z=>z.id===draft.id);if(i>=0)quizzes.splice(i,1);quizzes.unshift(draft)}
  const preId=draft?draft.id:pre;
  const srcSel=quizzes.length?`<label class="field">Quiz<select id="f-src"><option value="m102">Cours M102 (intégré)</option>${quizzes.map(z=>`<option value="${esc(z.id)}" ${z.id===preId?"selected":""}>✨ ${esc(z.title)}${z===draft?" (brouillon)":""} · ${z.questions.length} q.</option>`).join("")}</select></label>`:"";
  app.innerHTML=topbar()+`<div class="wrap"><div class="panel card">
    <button class="back" id="bk">← Retour</button>
    <h2 style="font-size:34px">${needCode?"Rejoindre la partie":"Entraînement solo"}</h2>
    ${srcSel}${profileFields(needCode)}
    <button class="btn big full" id="go">${needCode?"C'est parti !":"Commencer l'entraînement"}</button>
  </div></div>`;bindBar();bindProfile();$("#bk").onclick=renderHome;
  if(needCode)$("#f-code").focus();
  $("#go").onclick=async()=>{const p=readProfile(needCode);if(!p)return;Snd.start();
    if(mode==="solo"){const v=$("#f-src")?$("#f-src").value:"m102";const z=v==="m102"?null:quizzes.find(x=>x.id===v);
      startSolo(p,z?registerQuiz(z):null)}else startPlayer(p)}}

/* ================= START ================= */
new MutationObserver(()=>{document.querySelectorAll(".zbmp:empty").forEach(zoomBmp)}).observe(document.getElementById("app"),{childList:true,subtree:true});
renderHome();
