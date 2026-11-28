/* Etcho Quiz · barre du haut, accueil, profil, démarrage */
/* ================= TOP BAR ================= */
// VIEW est déclaré dans core.js (lu tôt par net.js)
// chaque changement d'écran passe par topbar() : on y coupe la musique (relancée par les écrans de question)
function topbar(extra=""){Music.stop();return `<div class="bar"><img src="${IMG.logo}" alt=""><div class="ttl">Etcho Quiz<small>Quiz multijoueur en classe</small></div><div class="sp"></div>${extra}
 <button class="ibtn" id="mute" title="Son">${Snd.on?"🔊":"🔇"}</button></div>`}
function bindBar(){const m=$("#mute");if(m)m.onclick=()=>{Snd.on=!Snd.on;m.textContent=Snd.on?"🔊":"🔇";if(!Snd.on&&Music.out)Music.out.gain.setValueAtTime(.0001,Snd.ctx.currentTime);else if(Music.out)Music.out.gain.setValueAtTime(.9,Snd.ctx.currentTime)}}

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
   </div></div></div>`;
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
