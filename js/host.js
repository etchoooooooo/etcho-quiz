/* Etcho Quiz · écrans formateur */
/* ================= HOST (formateur) ================= */
let H=null;
// fermeture de l'onglet du formateur : on efface la salle Firebase (au mieux)
addEventListener("pagehide",()=>{try{if(H&&H.r&&H.r.close)H.r.close()}catch(e){}});
function renderHostSetup(pre,initialAR=false){VIEW="hsetup";
  const quizzes=Quizzes.list();const src0=pre&&quizzes.some(z=>z.id===pre)?pre:(quizzes[0]&&quizzes[0].id);
  if(!quizzes.length){app.innerHTML=topbar()+`<div class="wrap"><div class="panel card"><button class="back" id="bk">← Retour</button><h2 style="font-size:34px">Créer une partie</h2><div class="empty-q"><div style="font-size:44px">✨</div><b>Aucun quiz pour l'instant</b><p>Crée ton premier quiz à partir de n'importe quel cours : il apparaîtra ici.</p><button class="btn" id="to-ai">Créer un quiz</button><button class="sbtn" id="to-public-library">${dual("Ouvrir la bibliothèque","افتح المكتبة")}</button></div></div></div>`;
    bindBar();bindHostTabs(initialAR);$("#bk").onclick=initialAR?renderHome:quizHub;$("#to-ai").onclick=()=>renderStudio();$("#to-public-library").onclick=()=>homeLibrary();return}
  app.innerHTML=topbar()+`<div class="wrap"><div class="panel card">
   <button class="back" id="bk">← Retour</button>
   <h2 style="font-size:34px">Créer une partie</h2>
   <label class="field">Quiz<select id="s-src">${quizzes.map(z=>`<option value="${esc(z.id)}" ${z.id===src0?"selected":""}>✨ ${esc(z.title)} (${z.questions.length} q.)</option>`).join("")}</select></label>
   <div class="tools"><button id="to-public-library" class="sbtn">${dual("Bibliothèque","المكتبة")}</button><button id="publishQuiz" class="sbtn">${dual("Proposer à la bibliothèque","اقترح النشر في المكتبة")}</button><button id="shareDirect" class="sbtn">${dual("Partager par lien","مشاركة برابط")}</button></div><input id="directUrl" readonly hidden aria-label="Lien">
   <div class="muted" id="s-count" style="font-weight:800"></div>
   ${chooseWorld()}<div class="field">${dual("Équipes","الفرق")}<div class="seg" id="s-teams"><button data-v="0" class="on">👤 Chacun pour soi</button><button data-v="2">2 équipes</button><button data-v="3">3 équipes</button><button data-v="4">4 équipes</button></div></div>
   <div class="field">Rythme<div class="seg" id="s-pace"><button data-v="0" class="on">⏱ 1 min par question</button><button data-v="1">Selon la question</button><button data-v="1.5">Détendu (+50 % de temps)</button></div></div>
   <label class="chk"><input type="checkbox" id="s-shuf"> 🔀 Mélanger l'ordre des questions</label>
   <div class="err" id="f-err"></div>
   <button class="btn big full" id="go">${dual("Ouvrir la salle","افتح الغرفة")}</button>
   <div class="or-sep"><span>ou</span></div>
   <button class="btn ghost full" id="hw">${dual("Donner en devoir","إرسال كواجب")}</button></div></div>`;bindBar();
  bindHostTabs(initialAR);bindWorld();
  document.querySelectorAll(".seg").forEach(s=>s.onclick=e=>{const b=e.target.closest("button");if(!b)return;s.querySelector(".on")?.classList.remove("on");b.classList.add("on")});
  const src=()=>$("#s-src").value;
  const pickQs=()=>{const z=Quizzes.get(src());return z?z.questions:[]};
  const count=()=>{const qs=pickQs();const pv=+$("#s-pace .on").dataset.v,mult=pv||1;
    const min=Math.round(qs.reduce((a,q,i)=>a+(selectedWorld()===3?[30,22,15][Math.floor(i*3/qs.length)]:pv?q.t*mult:QUESTION_TIME)+20,0)/60);$("#s-count").textContent=qs.length?`${qs.length} question${qs.length>1?"s":""} · environ ${min} min`:"Ce quiz est vide";$("#go").disabled=!qs.length};
  $("#s-src").onchange=()=>{$("#directUrl").hidden=true;count()};
  $("#to-public-library").onclick=()=>homeLibrary();
  $("#publishQuiz").onclick=()=>{const q=Quizzes.get(src());if(q){if(typeof publicLibraryPublish==="function")publicLibraryPublish(q);else homeLibrary()}};
  $("#shareDirect").onclick=async()=>{
   const z=Quizzes.get(src()),out=$("#directUrl");
   if(!confirm(dual("Toute personne ayant le lien pourra lire le quiz et ses réponses. Continuer ?","يمكن لكل من لديه الرابط قراءة الأسئلة والأجوبة. متابعة؟")))return;
   try{const link=await shareQuiz(z);if(src()!==z.id)return;out.value=link;out.hidden=false;out.select();try{await navigator.clipboard.writeText(link);toast(dual("Lien copié","تم نسخ الرابط"))}catch{}}
   catch{toast(dual("Connexion requise pour le partage.","تحتاج للاتصال للمشاركة."))}
  };
  app.querySelectorAll("[name=world]").forEach(b=>b.onchange=()=>{
   const m=selectedWorld();
   $("#s-pace").parentElement.hidden=m===3;
   $("#s-teams").parentElement.hidden=m>=4&&m!==7;
   if(m===7&&!+$("#s-teams .on").dataset.v)$("#s-teams [data-v='2']").click();
   $("#go").textContent=dual("Ouvrir la salle","افتح الغرفة")+" · "+worlds()[m][0];count()
  });
  $("#s-pace").addEventListener("click",()=>setTimeout(count));count();
  $("#bk").onclick=initialAR?renderHome:quizHub;
  $("#hw").onclick=()=>{Snd.tap();const z=Quizzes.get(src());if(z)renderHwCreate(z,$("#s-shuf").checked)};
  $("#go").onclick=async()=>{if(!["ok","peer","fb"].includes(NET.status)){$("#f-err").textContent=LANG==="ar"?"تحقق من الاتصال وأعد المحاولة.":"Vérifie la connexion et réessaie.";return}Snd.start();const pv=+$("#s-pace .on").dataset.v,mult=pv||1,fixT=pv?0:QUESTION_TIME,teams=+$("#s-teams .on").dataset.v;
    const world=selectedWorld();const z=Quizzes.get(src());let sel=registerQuiz(z);const title=z.title;if($("#s-shuf").checked||selectedWorld()===8)sel=shuffle(sel);
    $("#go").disabled=true;$("#go").textContent="Ouverture…";
    let code,conn=null,lastErr=null;
    for(let tries=0;tries<4&&!conn;tries++){code=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);
      try{conn=await openGameRoom(code,true)}catch(e){lastErr=e;conn=null}}
    if(!conn){$("#f-err").textContent="Impossible d'ouvrir la salle ("+esc((lastErr&&lastErr.type)||"réseau")+"). Vérifie la connexion Internet et réessaie.";$("#go").disabled=false;$("#go").textContent=dual("Ouvrir la salle","افتح الغرفة");return}
    if(!conn.peer){try{await conn.r.emit("st",{v:0,c:code,ping:1})}catch(e){
      if(e&&e.code==="not_permitted"){$("#f-err").textContent="Seul le propriétaire (ou un éditeur) de cette page peut animer une partie. Utilise ton propre compte formateur.";$("#go").disabled=false;$("#go").textContent=dual("Ouvrir la salle","افتح الغرفة");return}}}
    startHost(code,sel,mult,conn,title,fixT,world===7?(teams||2):world>=4?0:teams,world)}}

function startHost(code,sel,mult,conn,title,fixT,teams,world=0){
  H={ownerKey:hostKey(),world,code,sel,mult,r:conn.r,filter:conn.filter,engine:null,mtn:null,lastEmit:0,title:title||"",fixT:fixT||0,teams:teams||0};
  newEngine();wireHost();renderHostLobby()}
function wireHost(){const code=H.code;
  H.r.presence({r:"h",c:code}).catch(()=>{});
  H.r.onPeers(ch=>{syncPeers(ch.peers);if(ch.joined.length)emitState()});
  H.iv=setInterval(()=>{H.engine.tick();syncPeers(H.r.peers());emitState();hostTick();saveHost()},1000);
}
// lien direct pour rejoindre (le code est prérempli) et son QR code
const joinURL=()=>location.origin+location.pathname+"?code="+H.code;
async function drawJoinQR(){const box=$("#qr");if(!box)return;
  try{if(!window.qrcode)await loadScriptOnce(["./assets/ar/vendor/qrcode.js","https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js","https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"]);
    const q=qrcode(0,"M");q.addData(joinURL());q.make();if($("#qr")===box)box.innerHTML=q.createSvgTag({cellSize:5,margin:2,scalable:true})}catch(e){box.remove()}}
function newEngine(e0){const e=e0||new Engine(H.sel,H.mult,H.code);if(!e0)e.quest=mission(e,H.world);H.world=e.quest?.m||0;e.fixT=H.fixT||0;e.teams=H.teams||0;H.engine=e;H.evSeen=0;
  // One presence snapshot can contain a full class. Draw and publish it once.
  let pending=false;
  e.onChange=k=>{
    if(k==="players"||k==="answer"||k==="chest"){
      if(pending)return;
      pending=true;
      queueMicrotask(()=>{
        if(!pending||H?.engine!==e)return;
        pending=false;
        if(VIEW==="hlobby")drawLobbyPlayers();
        if(VIEW==="hq")hostAnswerCount();
        if(VIEW==="hrev")updHostReveal();
        emitState();saveHost()
      });
      return
    }
    if(k==="phase"){pending=false;emitState();renderHostPhase()}
    else if(k==="pause"){emitState();updPauseUI()}
    saveHost()
  };
  if(H.r)syncPeers(H.r.peers())}
// pause : bouton et bandeau
function updPauseUI(){const e=H.engine,b=$("#pause"),z=$("#pz");if(b)b.textContent=e.paused?"▶ Reprendre":"⏸ Pause";if(z)z.classList.toggle("hide",!e.paused)}
// exclusion depuis la salle d'attente
function kickPlayer(id){const e=H.engine,p=e.players.get(id);if(!p)return;e.kick(id);toast(`${p.n} a été exclu de la partie`);emitState();if(VIEW==="hlobby")drawLobbyPlayers()}
/* ---------- reprise après rechargement de la page du formateur ---------- */
const hostKey=()=>Account.key("etcho_host_v2");
function saveHost(){if(!H||!H.engine)return;try{sessionStorage.setItem(H.ownerKey,JSON.stringify({v:1,at:Date.now(),code:H.code,mult:H.mult,fixT:H.fixT,teams:H.teams,title:H.title,
  qs:H.engine.sel.map(id=>QBY[id]).filter(Boolean),e:H.engine.toJSON()}))}catch(e){}}
function savedHost(){try{const o=JSON.parse(sessionStorage.getItem(hostKey())||"null");return o&&o.v===1&&Date.now()-o.at<3*3600e3?o:null}catch(e){return null}}
function clearHost(){try{sessionStorage.removeItem(H?.ownerKey||hostKey())}catch(e){}}
async function resumeHost(){const key=hostKey(),o=savedHost();if(!o)return false;for(const q of o.qs)QBY[q.id]=q;
  let conn=null,err=null;for(let i=0;i<8&&!conn;i++){try{conn=await openGameRoom(o.code,true,{resume:true})}catch(e){err=e;await new Promise(r=>setTimeout(r,2000))}}
  if(!conn){toast("Impossible de reprendre la partie ("+esc((err&&err.type)||"réseau")+"). Crée une nouvelle partie.",5000);return false}
  if(key!==hostKey()){conn.r.close?.();return false}
  H={ownerKey:key,code:o.code,sel:o.e.sel,mult:o.mult,r:conn.r,filter:conn.filter,engine:null,mtn:null,lastEmit:0,title:o.title,fixT:o.fixT,teams:o.teams};
  newEngine(Engine.fromJSON(o.e));wireHost();renderHostPhase();toast("Partie reprise ✔ Les stagiaires reviennent automatiquement.",4000);return true}
function syncPeers(peers){const e=H.engine;const present=new Set();
  for(const pr of peers){const ps=pr.presence||{};if(ps.r!=="p"||String(ps.c)!==H.code||pr.kind!=="viewer")continue;
    const n=safeName(clean(ps.n)||"Grimpeur");if(e.isBanned(pr.peer,clean(ps.n)))continue;
    // Only metadata derived from the rule-protected Firebase UID path can authorize an exclusive avatar.
    const verified=pr.founderVerified===true&&NET.status==="fb";
    const av=allowedAvatar(ps.av,verified),royal=n==="etcho"&&verified?safeRoyal(ps.royal):null;
    // partie verrouillée : seuls les joueurs déjà inscrits (même identité, ou même prénom hors ligne) peuvent revenir
    if((e.locked||([4,5].includes(e.quest?.m)&&e.players.size>=2)||(e.quest?.m>=4&&e.ph!=="lobby"))&&!e.players.has(pr.peer)&&![...e.players.values()].some(p=>!p.online&&p.n===n&&!p.royal&&!royal&&!p.founderBonus&&!verified))continue;
    present.add(pr.peer);
    const pl=e.addPlayer(pr.peer,n,av,false,royal,verified);
    if(e.ph==="q"&&ps.g===e.g&&ps.ans&&typeof ps.ans==="object"){const a=ps.ans[String(e.seq)];if(Array.isArray(a))e.submit(pr.peer,e.seq,a[0],a[1],a[2])}
    if(e.ph==="rev"&&ps.g===e.g&&ps.chest&&ps.chest.s===e.seq)e.chestPick(pr.peer,e.seq);
    if(ps.react&&typeof ps.react==="object"){const k=ps.react.k;if(pl.rk!==undefined&&k!==pl.rk&&REACTS.includes(ps.react.e))floatEmoji(ps.react.e);pl.rk=k}}
  for(const p of e.players.values())if(!p.bot&&p.online&&!present.has(p.id))e.setOffline(p.id)}
function emitState(){if(!H)return;const st=H.engine.state(H.engine.players.size);H.r.emit("st",st).catch(()=>{})}

function hostBar(){const e=H.engine;const on=[...e.players.values()].filter(p=>p.online).length;
  return topbar(`${Account.founder?`<span class="chip founderChip hostFounder">${Account.label()} · ${Account.title()}</span>`:""}<span class="chip">👥 <span id="hb-n">${on}</span></span><span class="chip code">CODE ${esc(H.code)}</span><button class="ibtn" id="lock" title="${e.locked?"Partie verrouillée : personne ne peut plus entrer":"Partie ouverte : cliquer pour verrouiller"}" aria-label="Verrouiller ou ouvrir la partie">${e.locked?"🔒":"🔓"}</button><button class="ibtn" id="fs" title="Plein écran" aria-label="Plein écran">⛶</button>`)}
function bindHostBar(){bindBar();const lk=$("#lock");if(lk)lk.onclick=()=>{const e=H.engine;e.locked=!e.locked;Snd.tap();lk.textContent=e.locked?"🔒":"🔓";
    lk.title=e.locked?"Partie verrouillée : personne ne peut plus entrer":"Partie ouverte : cliquer pour verrouiller";toast(e.locked?"🔒 Partie verrouillée : plus personne ne peut entrer":"🔓 Partie ouverte");emitState();saveHost()};const f=$("#fs");if(f)f.onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}}}
function renderHostPhase(){const ph=H.engine.ph;if(ph==="lobby")renderHostLobby();else if(ph==="q")renderHostQuestion();else if(ph==="rev")renderHostReveal();else renderHostEnd()}

function renderHostLobby(){VIEW="hlobby";
  app.innerHTML=hostBar()+`<div class="wrap"><div class="lobby">
   <div class="card" style="display:flex;flex-direction:column;gap:10px">
     <div class="muted" style="font-weight:800;text-align:center">CODE DE LA PARTIE</div>
     <div class="bigcode">${esc(H.code)}</div>
     <div class="qr" id="qr" aria-label="QR code pour rejoindre la partie"></div>
     <ol class="steps">
       <li><span class="n">1</span>Scannez le QR code avec l'appareil photo du téléphone</li>
       <li><span class="n">2</span>Ou entrez le code sur la page d’accueil</li>
       <li><span class="n">3</span>Choisissez votre prénom et votre grimpeur</li>
     </ol>
     <div style="flex:1"></div>
     <div class="muted" style="font-weight:700;font-size:14px">${H.sel.length} question${H.sel.length>1?"s":""} · ${H.sel.map(id=>TYPELABEL[QBY[id].type]).filter((v,i,a)=>a.indexOf(v)===i).join(" · ")}</div>
     <button class="btn big full" id="start" disabled>Lancer la course ▶</button>
   </div>
   <div style="display:flex;flex-direction:column;gap:16px">
     <div id="hm"></div>
     <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="font-size:24px">Au camp de base</h3><span class="muted" style="font-weight:800" id="lc"></span></div><div class="players" id="pls"></div></div>
   </div></div></div>`;bindHostBar();
  H.mtn=terrain($("#hm"),H.engine,true);drawLobbyPlayers();drawJoinQR();
  $("#pls").onclick=ev=>{const b=ev.target.closest("[data-kick]");if(b){Snd.tap();kickPlayer(b.dataset.kick)}};
  $("#start").onclick=()=>{Snd.start();if(H.engine.quest?.m>=4)for(const [id,p] of H.engine.players)if(!p.online)H.engine.players.delete(id);H.engine.start();FB.count("parties");FB.count("joueurs",H.engine.players.size)}}
function drawLobbyPlayers(){const e=H.engine;const list=[...e.players.values()];
  const box=$("#pls");if(!box)return;
  box.innerHTML=list.length?list.map(p=>`<span class="pchip ${p.online?"":"off"}" ${p.team>=0?`style="box-shadow:inset 0 0 0 3px ${TEAMS[p.team].c}" title="${TEAMS[p.team].n}"`:""}>${avHTML(p.av,36)}${displayNamePlate(p.n,p.royal)}${p.bot?"":`<button class="kick" data-kick="${esc(p.id)}" aria-label="Exclure ${esc(p.n)}" title="Exclure">✕</button>`}</span>`).join(""):`<span class="muted" style="font-weight:700"><span class="waitdots">En attente des grimpeurs</span></span>`;
  const online=list.filter(p=>p.online).length;
  $("#lc").textContent=online+" connecté"+(online>1?"s":"");$("#hb-n").textContent=online;
  $("#start").disabled=(e.quest?.m===7&&new Set(list.filter(p=>p.online).map(p=>p.team)).size<e.teams)||!online||([4,5,6,7].includes(e.quest?.m)&&list.filter(p=>p.online).length<Math.max(2,e.teams));
  if(e.quest)$("#start").textContent=worlds()[e.quest.m][0]+($("#start").disabled?" · "+dual("En attente","في الانتظار"):" ▶");
  H.mtn&&H.mtn.update(list.map(p=>({id:p.id,n:p.n,royal:p.royal,av:p.av,prog:0})))}

function hostPreview(q){
  {const ai=hostPreviewAI(q);if(ai!==null)return ai}
  {const v3=hostPreviewV3(q);if(v3!==null)return v3}
  {const v2=hostPreviewV2(q);if(v2!==null)return v2}
  if(q.type==="mcq")return `<div class="tiles">${q.opts.map((o,i)=>`<div class="tile k${i}"><span class="sh">${SH[i]}</span>${esc(o)}</div>`).join("")}</div>`;
  if(q.type==="order")return `<div class="preview-chips">${shuffle(q.items).map(it=>`<span class="pv">${esc(it.t)}</span>`).join("")}</div><p class="muted" style="font-weight:800">📱 Remettez les cartes dans l'ordre sur votre téléphone</p>`;
  if(q.type==="match")return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><div class="preview-chips" style="flex-direction:column">${q.pairs.map(p=>`<span class="pv">${esc(p[0])}</span>`).join("")}</div><div class="preview-chips" style="flex-direction:column">${shuffle(q.pairs).map(p=>`<span class="pv" style="background:#E7F6F8;border-color:#9fd3da">${esc(p[1])}</span>`).join("")}</div></div>`;
  if(q.type==="mix")return `<div style="display:flex;gap:24px;align-items:center"><div class="swatch" style="width:220px;background:${mixColor(q.target.split(""))}">Objectif : ${esc(q.tname)}</div><div class="inks" style="flex:1">${Object.keys(INK).map(k=>`<div class="ink" style="background:rgb(${INK[k]});color:${k==="J"?"#5b5200":"#fff"}"><b>${k}</b><small>${INKNAME[k]}</small></div>`).join("")}</div></div><p class="muted" style="font-weight:800">📱 Quelles encres faut-il mélanger ?</p>`;
  if(q.type==="slider")return `<div class="card" style="background:var(--cream)"><div class="yr">${q.min}${esc(q.unit||"")} — ? — ${q.max}${esc(q.unit||"")}</div></div><p class="muted" style="font-weight:800">📱 Visez ${BUILTIN_IDS.has(q.id)?"la bonne année":"la bonne valeur"} : plus vous êtes proches, plus vous grimpez</p>`;
  if(q.type==="tfset")return `<div class="stlist">${q.st.map((s,i)=>`<div class="st"><span class="b" style="background:var(--deep)">${i+1}</span>${esc(s[0])}</div>`).join("")}</div><p class="muted" style="font-weight:800">📱 Vrai ou faux ? Répondez sur votre téléphone</p>`;
  return ""}
function hostTick(){if(VIEW==="hq")hostAnswerCount();const n=$("#hb-n");if(n)n.textContent=[...H.engine.players.values()].filter(p=>p.online).length}

function hostAnswerDetail(q,st){
  const tot=st.total||1;
  if(q.type==="poll"){const n=st.n||0;return `<div class="pollbars">${q.opts.map((o,i)=>{const c=st.dist[JSON.stringify(i)]||0,p=n?Math.round(c/n*100):0;return `<div class="pb k${i}"><span class="sh">${SH[i]}</span><span class="pt">${esc(o)}</span><span class="pbar"><i style="width:${p}%"></i></span><b>${c} · ${p} %</b></div>`}).join("")}</div>`}
  if(q.type==="text"){const top=Object.entries(st.dist).map(([k,c])=>{let v="";try{v=JSON.parse(k)}catch(e){}return [String(v),c]}).sort((a,b)=>b[1]-a[1]).slice(0,8);
    return answerHTML(q)+(top.length?`<div class="preview-chips">${top.map(([v,c])=>`<span class="pv" style="border-color:${textOk(q,v)?"var(--good)":"var(--bad)"}">${esc(v)} ×${c}</span>`).join("")}</div>`:"")}
  if(q.type==="mcq")return `<div class="tiles">${q.opts.map((o,i)=>`<div class="tile k${i} ${i===q.a?"good":"dim"}"><span class="sh">${SH[i]}</span>${esc(o)}<span class="cnt">${st.dist[JSON.stringify(i)]||0}</span></div>`).join("")}</div>`;
  if(q.type==="slider"){const v=st.vals||[];const avg=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):"–";return answerHTML(q)+`<div class="muted" style="font-weight:800;font-size:18px">Moyenne de la classe : ${avg} · ${v.filter(x=>Math.abs(x-q.a)<=q.tol).length} pile dans le mille</div>`}
  if(q.type==="num"||q.type==="angle"){const v=st.vals||[];const cnt={};v.forEach(x=>cnt[x]=(cnt[x]||0)+1);const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,4);
    return answerHTML(q)+(top.length?`<div class="muted" style="font-weight:800;font-size:18px">Réponses de la classe : ${top.map(([k,n])=>`<b style="color:${Number(k)===q.a?"var(--good)":"var(--bad)"}">${esc(k)}${q.type==="angle"?"°":""}</b> ×${n}`).join(" · ")}</div>`:"")}
  return answerHTML(q)}
function hotBanner(list){if(!list||!list.length)return;const e=H.engine;let d=600;
  for(const [id,stk] of list){const p=e.players.get(id);if(!p)continue;setTimeout(()=>{const b=document.createElement("div");b.className="hotb"+(stk>=5?" max":"");
    b.innerHTML=`<div>${charSVG(p.av,"fire",5)}<span><small>${stk>=5?"STREAK MAX":"Série de "+stk}</small>${displayNamePlate(p.n,p.royal)} ${stk>=5?"est EN FEU !":"enchaîne "+stk+" bonnes réponses !"}</span></div>`;
    document.body.appendChild(b);stk>=5?Snd.win():Snd.good();setTimeout(()=>b.remove(),2600)},d);d+=2700}}
function heatStrip(e){const hot=e.ranking().filter(p=>p.streak>=1).sort((a,b)=>b.streak-a.streak);
  return hot.length?`<div class="heatstrip"><b>🔥 Séries en cours</b>${hot.map(p=>`<span class="hchip h${heatLvl(p.streak)}">${avHTML(p.av,26)}${displayNamePlate(p.n,p.royal)} ×${p.streak}</span>`).join("")}</div>`:""}
function renderHostQuestion(){VIEW="hq";const e=H.engine,q=e.q();
  countdown(Math.max(0,e.deadline-1500-now()-e.T()*1000));
  app.innerHTML=hostBar()+`<div class="wrap">
   ${landscape(e.quest,false,true)}<div class="qhead"><span class="qtag">Question ${e.qi+1} / ${e.sel.length}</span><span class="qtag p">${q.part?`Partie ${q.part} · ${["","Historique","Fabrication","Préparation"][q.part]}`:esc(H.title||"Quiz IA")}</span><span class="qtag" style="background:var(--orange)">${TYPELABEL[q.type]}</span>${q.dbl?'<span class="qtag x2">×2 points</span>':""}<div style="flex:1"></div>${canSpeak()?'<button class="btn ghost" id="say" title="Lire la question à voix haute">🔈 Lire</button>':""}<button class="btn ghost" id="pause">${e.paused?"▶ Reprendre":"⏸ Pause"}</button><button class="btn ghost" id="skip">Révéler ⏭</button></div>
   <div class="pause-banner ${e.paused?"":"hide"}" id="pz">⏸ Partie en pause · le chrono est arrêté</div>
   <div class="hq">
     <div class="card" style="display:flex;flex-direction:column;gap:18px">
       <div><div class="qtext">${esc(q.q)}</div>${q.hint?`<div class="qhint">${esc(q.hint)}</div>`:""}</div>
       ${hostPreview(q)}
     </div>
     <div class="card" style="display:flex;flex-direction:column;align-items:center;gap:16px">
       <div class="timer"><svg width="96" height="96"><circle cx="48" cy="48" r="42" stroke="#E3ECEF" stroke-width="10" fill="none"/><circle id="tr" cx="48" cy="48" r="42" stroke="#F26B1D" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="264" stroke-dashoffset="0"/></svg><b id="tn"></b></div>
       <div style="width:100%"><div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:6px"><span>Réponses</span><span id="ac"></span></div><div class="ansbar"><i id="ab" style="width:0"></i></div></div>
       <div class="answered" id="aw"></div>
       ${e.quest?'<div id="liveArena"></div>':'<div class="side-char" aria-hidden="true">'+charSVG(randChar(),"think")+'</div>'}
     </div>
   </div></div>`;bindHostBar();
  $("#skip").onclick=()=>{if(e.paused)e.resume();e.reveal()};hostAnswerCount();
  const say=$("#say");if(say)say.onclick=()=>speakQ(q);
  $("#pause").onclick=()=>{Snd.tap();e.paused?e.resume():e.pause()};
  Music.start(()=>{const T=e.T()*1000,left=Math.max(0,Math.min(T,e.deadline-1500-now()));return {f:1-left/T,left:left/1000}});
  const T=e.T()*1000;let warned=-1;
  (function f(){if(VIEW!=="hq")return;const left=Math.max(0,Math.min(T,e.deadline-1500-now()));const s=Math.ceil(left/1000);
    $("#tn").textContent=s;updateFuse(s);$("#tr").setAttribute("stroke-dashoffset",264*(1-left/T));
    if(s<=5&&s>0&&s!==warned){warned=s;Snd.tick()}requestAnimationFrame(f)})()}
function hostAnswerCount(){if(VIEW!=="hq")return;const e=H.engine;const a=e.answeredCount(),t=e.activeCount();
  const arena=$("#liveArena");
  if(arena){
    const key=e.qi+":"+a+":"+e.players.size+":"+t;
    if(key!==arena.dataset.key){
      arena.dataset.key=key;
      const scroll=arena.querySelector(".chambers")?.scrollTop||0;
      const expand=e.quest.m===2?`<button class="sbtn" id="expandRooms" aria-pressed="${arena.classList.contains("wide")}">⛶ ${dual("Vue des salles","عرض الغرف")} · ${a}/${t}</button>`:"";
      arena.innerHTML=expand+arenaHTML(e.state(e.players.size),null,true);
      if(expand){
        arena.querySelector(".chambers").scrollTop=scroll;
        $("#expandRooms").onclick=ev=>ev.currentTarget.setAttribute("aria-pressed",arena.classList.toggle("wide"))
      }
    }
  }
  $("#ac").textContent=a+" / "+t;$("#ab").style.width=(a/t*100)+"%";
  const aw=$("#aw");if(aw){const h=[...e.players.values()].filter(p=>p.ans[e.qi]).map(p=>`<span title="${esc(p.n)}">${avHTML(p.av,34,p.streak)}${p.royal?displayNamePlate(p.n,p.royal):""}</span>`).join("");if(aw.dataset.h!==h){aw.dataset.h=h;aw.innerHTML=h}}}

function feedHTML(e){const ev=e.ev.slice(-5).reverse();return ev.length?ev.map(x=>`<div class="ev"><span>${x[0]}</span>${esc(x[1])}</div>`).join(""):`<div class="muted" style="font-weight:700">Les bonnes réponses ouvrent des coffres… 🎁</div>`}
function heatRow(p,i,extra=""){const h=heatLvl(p.streak);return `<div class="row heat h${h}"><span class="rk">${i+1}</span>${avHTML(p.av,38,p.streak,h>=3?"fire":"idle")}<span class="nm">${displayNamePlate(p.n,p.royal)} <small>${(p.shield?"🛡️":"")+(p.jet?"🚀":"")}</small>${h?`<em class="stk">🔥 ${p.streak} · ${HEAT_NAME[h]}</em>`:""}</span>${extra}<span class="pts">${p.score}</span></div>`}
function top5HTML(e){return e.ranking().slice(0,5).map((p,i)=>heatRow(p,i,`<span class="d">${p.last?"+"+p.last:""}</span>`)).join("")||'<span class="muted">Aucun joueur</span>'}
function hostClimb(e,prev){const M=summit(e.sel.length,e.ranking()[0]?e.ranking()[0].score:0);return e.ranking().map(p=>({id:p.id,n:p.n,royal:p.royal,av:p.av,heat:p.streak,prog:Math.min(1,(prev?p.score-p.last:p.score)/M),bd:(p.streak>=3?"🔥":"")+(p.shield?"🛡️":"")+(p.jet?"🚀":"")}))}
function updHostReveal(){if(VIEW!=="hrev")return;const e=H.engine;
  const [a,b]=e.chestsOpen();const cc=$("#cc");if(cc)cc.textContent=b?`🎁 Coffres ouverts : ${a}/${b}`:"";
  $("#feed").innerHTML=feedHTML(e);$("#top5").innerHTML=top5HTML(e);
  if(H.mtn&&H.climbed)H.mtn.update(hostClimb(e));
  for(const x of e.ev)if(x[4]>H.evSeen){H.evSeen=x[4];if(x[2]&&H.mtn)H.mtn.effect(x[2],x[5]==="aval"?"snow":"zap");x[5]==="aval"||x[5]==="steal"?Snd.bad():Snd.good()}}
function renderHostReveal(){VIEW="hrev";const e=H.engine,q=e.q(),st=e.qstats[e.qi];
  const rate=st.n?Math.round(st.sum/st.total*100):0;
  Snd.good();H.climbed=false;
  app.innerHTML=hostBar()+`<div class="wrap">
   ${landscape(e.quest,false,true)}<div class="qhead"><span class="qtag">Question ${e.qi+1} / ${e.sel.length}</span><span class="qtag p">${q.type==="poll"?`🗳️ ${st.n} vote${st.n>1?"s":""}`:rate+" % de réussite"}</span><span class="qtag" style="background:var(--orange)" id="cc"></span><div style="flex:1"></div><button class="btn big" id="nx">${e.qi+1>=e.sel.length?"Podium final 🏁":"Question suivante ▶"}</button></div>
   <div class="hr">
     <div class="card" style="display:flex;flex-direction:column;gap:14px">
       <div class="qtext" style="font-size:clamp(22px,2.2vw,32px)">${esc(q.q)}</div>
       ${hostAnswerDetail(q,st)}
       ${explainHTML(q)}
     </div>
     <div style="display:flex;flex-direction:column;gap:14px">
       <div id="hm"></div>
       <div class="hgrid"><div class="card feed" id="feed"></div><div class="card top5" id="top5"></div></div>
       ${heatStrip(e)}${teamBoard(e)}
     </div></div></div>`;bindHostBar();hotBanner(e.hot);
  H.mtn=terrain($("#hm"),H.engine,true);H.mtn.update(hostClimb(e,true));
  setTimeout(()=>{H.climbed=true;if(VIEW==="hrev")H.mtn.update(hostClimb(e))},700);
  updHostReveal();
  $("#nx").onclick=()=>{Snd.start();advanceQuest(e)}}

function renderHostEnd(){VIEW="hend";const e=H.engine;const rk=e.ranking();
  // résultats détaillés gardés pour le formateur (écran 📊 Résultats, export Excel)
  if(!e.resultId){const r=buildResult(e,H.title);e.resultId=r.id;if(r.players.length&&H.ownerKey===hostKey())Results.add(r)}
  const pod=[rk[1],rk[0],rk[2]].map((p,i)=>p?`<div class="pod hid ${["p2","p1","p3"][i]}" data-r="${[2,1,3][i]}"><div class="e">${charSVG(p.av,"happy",i===1?5:0)}</div><div class="nm">${displayNamePlate(p.n,p.royal)}</div><div class="blk"><b>${[2,1,3][i]}</b><span>${p.score} pts</span></div></div>`:"").join("");
  const weak=e.qstats.map((s,i)=>({q:QBY[e.sel[i]],r:s&&s.total?s.sum/s.total:0})).filter(w=>w.q&&w.q.type!=="poll").sort((a,b)=>a.r-b.r).slice(0,3);
  app.innerHTML=hostBar()+`<div class="wrap">
   <div style="display:flex;align-items:center;gap:16px"><div class="end-char" aria-hidden="true">${charSVG(randChar(),"happy",5)}</div><h1 style="font-size:52px;color:var(--deep)" id="endt">${e.quest?"Podium":"Qui atteint le sommet ?"}</h1><div style="flex:1"></div><button class="btn ghost" id="res">📊 Résultats</button><button class="btn teal" id="again">Nouvelle partie 🔁</button></div>
   ${e.teams&&e.quest?.m!==7?`<div class="card">${teamBoard(e,true)}</div>`:""}
   ${e.quest?arenaHTML(e.state(e.players.size),null):""}<div class="endgrid">
     <div class="card"><div class="podium">${pod}</div>
       <div class="top5" style="margin-top:16px">${rk.slice(3).map((p,i)=>`<div class="row"><span class="rk">${i+4}</span>${avHTML(p.av,34)}<span class="nm">${displayNamePlate(p.n,p.royal)} <small>record 🔥${p.best}</small></span><span class="pts">${p.score}</span></div>`).join("")}</div></div>
     <div class="card"><h3 style="font-size:26px;margin-bottom:12px">📌 Points à revoir ensemble</h3><div class="review">${weak.map(w=>`<div class="rv"><span class="pc">${Math.round(w.r*100)} %</span><b>${esc(w.q.q)}</b>${esc(w.q.ex)}${w.q.sl?`<div class="slideref">Diapo ${esc(w.q.sl)}</div>`:""}</div>`).join("")}</div></div>
   </div></div>`;bindHostBar();
  const show=r=>{const el=document.querySelector(`.pod[data-r="${r}"]`);if(el)el.classList.remove("hid")};
  let t=0;const roll=setInterval(()=>{Snd.tick();if(++t>34)clearInterval(roll)},90);
  setTimeout(()=>{show(3);Snd.good()},1200);setTimeout(()=>{show(2);Snd.good()},2600);
  setTimeout(()=>{show(1);Snd.win();confetti(4500);const h=$("#endt");if(h&&!e.quest&&rk[0])h.textContent=`${rk[0].n} atteint le sommet ! 🏔️`},4200);
  $("#again").onclick=()=>{newEngine();emitState();renderHostLobby()};
  $("#res").onclick=()=>renderResults(Results.get(e.resultId)?e.resultId:undefined)}
// tableau des équipes (révélation et fin de partie)
function teamBoard(e,big){if(!e.teams||e.quest?.m===7)return "";const ts=teamStats([...e.players.values()].filter(p=>!p.bot),e.teams);
  return `<div class="teamboard${big?" big":""}"><b>🏁 Classement des équipes</b>${ts.map((t,i)=>`<div class="trow" style="--tc:${TEAMS[t.i].c}"><span class="rk">${i+1}</span><span class="tdot"></span><span class="tn">${esc(TEAMS[t.i].n)}</span><span class="as-meta">${t.k} joueur${t.k>1?"s":""}</span><span class="pts">${t.avg}</span></div>`).join("")}<div class="as-meta">Score moyen par joueur</div></div>`}

// Keep the existing quiz controls mounted while browsing the AR tab.
function bindHostTabs(initialAR=false){
  const panel=app.querySelector('.panel'),back=panel.querySelector('#bk');
  const quiz=document.createElement('div');quiz.id='quiz-pane';
  while(back.nextSibling)quiz.append(back.nextSibling);
  panel.append(quiz);
  if(!initialAR){
    const more=document.createElement("details");
    more.className="advanced";
    more.innerHTML=`<summary>${dual("Options de la partie","إعدادات اللعب")}</summary>`;
    const teams=quiz.querySelector("#s-teams")?.parentElement;
    if(teams){
      teams.before(more);
      more.append(teams,quiz.querySelector("#s-pace").parentElement,quiz.querySelector(".chk"));
      const actions=quiz.querySelector(".tools");
      const share=document.createElement("details");
      share.className="advanced";
      share.innerHTML=`<summary>${dual("Bibliothèque et partage","المكتبة والمشاركة")}</summary>`;
      actions.before(share);share.append(actions,quiz.querySelector("#directUrl"));
    }
    return
  }
  panel.insertAdjacentHTML('beforeend',`<div id="ar-pane" hidden>
    <h2>${dual("Mes cours AR","دروسي بالواقع المعزّز")}</h2>
    <p class="muted">${dual("Tes cours restent sur cet appareil. Les anciens cours sont disponibles en mode invité.","دروسك محفوظة على هذا الجهاز. تجد الدروس القديمة في وضع الضيف.")}</p>
    <div class="library-actions"><button class="btn" id="ar-new">${dual("Créer un cours AR","أنشئ درساً")}</button>
    <button class="btn ghost" id="ar-import">${dual("Importer un fichier .etcho","استورد ملف .etcho")}</button></div>
    <div id="ar-list" aria-live="polite"></div></div>`);

  const arPane=$('#ar-pane'),list=$('#ar-list');
  const open=(query='')=>location.assign('./assets/ar/index.html'+query);
  $('#ar-new').onclick=()=>open();
  $('#ar-import').onclick=()=>open('?import=1');
  const error=()=>LANG==='ar'?'تعذّر الوصول إلى الدروس المحفوظة في هذا المتصفح.':'Accès aux cours impossible dans ce navigateur.';
  let generation=0;
  async function refresh(){
    const n=++generation;
    try{
      const items=await ARLibrary.list();
      if(n!==generation||!list.isConnected)return;
      list.replaceChildren();
      if(!items.length){list.innerHTML=`<div class="empty-q"><img class="empty-art" src="./assets/activity-ar.svg" alt=""><p>${dual("Crée ton premier cours ou importe un fichier .etcho.","أنشئ أول درس أو استورد ملف .etcho.")}</p></div>`;return}
      for(const item of items){
        const row=document.createElement('article');row.className='ar-entry';
        const s=Math.round(item.duration),duration=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
        const date=new Date(item.updated).toLocaleDateString('fr-FR');
        row.innerHTML=`<strong dir="auto" data-noi18n></strong><small dir="ltr" data-noi18n></small>
          <div class="library-actions"><button class="btn teal" data-act="play">Voir</button>
          <button class="btn" data-act="share">Partager par QR</button>
          <button class="btn ghost" data-act="edit">Modifier</button>
          <button class="btn ghost" data-act="export">Exporter</button>
          <button class="btn ghost" data-act="delete">Supprimer</button></div>`;
        row.querySelector('strong').textContent=item.title;
        const lang={'arabe standard':'العربية','darija marocaine en écriture arabe':'الدارجة','français':'FR','anglais':'EN','espagnol':'ES'};
        row.querySelector('small').textContent=[duration,lang[item.language],date,(item.size/1048576).toFixed(1)+' MB'].filter(Boolean).map(v=>'\u2068'+v+'\u2069').join('  ·  ');
        row.onclick=async e=>{
          const btn=e.target.closest('[data-act]');if(!btn||btn.disabled)return;
          const action=btn.dataset.act;
          if(['play','edit','share'].includes(action)){
            open('?lesson='+encodeURIComponent(item.id)+'&action='+action);return
          }
          btn.disabled=true;
          try{
            if(action==='delete'){
              const question=LANG==='ar'?'حذف هذا الدرس وتسجيله من الجهاز؟':'Supprimer ce cours et son audio de cet appareil ?';
              if(confirm(question+'\n'+item.title)){await ARLibrary.remove(item.id);await refresh()}
            }else if(action==='export'){
              const question=LANG==='ar'?'الملف فيه نص الدرس والإعدادات والتسجيل. هل تريد تنزيله؟':'Le fichier inclut le cours source, les réglages et la voix. Télécharger ?';
              if(confirm(question))ARLibrary.download(await ARLibrary.get(item.id))
            }
          }catch{toast(error())}finally{btn.disabled=false}
        };
        list.append(row);
      }
    }catch{list.textContent=error()}
  }
  quiz.hidden=true;arPane.hidden=false;refresh();
  window.addEventListener('pageshow',e=>{if(e.persisted&&list.isConnected)refresh()},{once:true})
}
