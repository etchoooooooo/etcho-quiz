/* Etcho Quiz · devoirs (quiz à faire chez soi, chacun à son rythme, avant une date limite)
   Firebase :
     hw/{id}            {o: uid du formateur, t: titre, q: "…quiz json…", sh: 0|1, at, end}   lisible par tous les joueurs
     hwr/{id}/{uid}     "…json…" résultat d'un élève (écrit une fois, avant la date limite)  lisible par le formateur seulement
     users/{uid}/hw/{id} "…json…" {t, at, end, n}  liste des devoirs du formateur
   Le formateur doit être connecté avec Google (pour retrouver les résultats sur tous ses appareils). */
const HW_DAYS=[1,3,7,14];
const hwURL=id=>location.origin+location.pathname+"?hw="+id;
const hwId=()=>privateLinkId();
const hwDate=t=>new Date(t).toLocaleString(LANG==="ar"?"ar-MA":"fr-FR",{dateStyle:"medium",timeStyle:"short"});
async function hwReady(){for(let i=0;i<150&&NET.status==="pending";i++)await new Promise(r=>setTimeout(r,100));return typeof FB!=="undefined"&&FB.ready}

/* ---------- formateur : créer un devoir ---------- */
function renderHwCreate(z,shuf){VIEW="hwnew";
  const head=`<button class="back" id="bk">← Retour</button><h2 style="font-size:32px">📝 Donner en devoir</h2>
    <p class="muted" style="font-weight:700">Les stagiaires ouvrent le lien et font le quiz chacun à son rythme (sans robots, 1 minute par question), avant la date limite. Tu retrouves leurs résultats dans 📊 Résultats.</p>`;
  const done=()=>{bindBar();$("#bk").onclick=()=>renderHostSetup(z.id)};
  if(typeof FB==="undefined"||!FB.ready){app.innerHTML=topbar()+`<div class="wrap"><div class="panel card">${head}<div class="err">Les devoirs ont besoin de la connexion en ligne. Vérifie Internet puis réessaie.</div></div></div>`;done();return}
  if(!Cloud.user){app.innerHTML=topbar()+`<div class="wrap"><div class="panel card">${head}
    <div class="empty-q"><div style="font-size:40px">🔐</div><b>Connecte-toi avec Google</b><p>Pour recevoir les résultats de tes stagiaires et les retrouver sur tous tes appareils.</p><button class="btn" id="hw-in">Se connecter avec Google</button></div><div class="err" id="f-err"></div></div></div>`;done();
    $("#hw-in").onclick=async()=>{try{await Cloud.signIn();for(let i=0;i<40&&!Cloud.user;i++)await new Promise(r=>setTimeout(r,100));renderHwCreate(z,shuf)}catch(e){$("#f-err").textContent="Connexion impossible : "+(e.message||e)}};return}
  app.innerHTML=topbar()+`<div class="wrap"><div class="panel card">${head}
    <label class="field">Quiz<input value="${esc(z.title)} (${z.questions.length} q.)" disabled></label>
    <div class="field">À rendre dans<div class="seg" id="hw-d">${HW_DAYS.map(d=>`<button data-v="${d}" class="${d===7?"on":""}">${d===1?"24 h":d+" jours"}</button>`).join("")}</div></div>
    <div class="as-meta" id="hw-end"></div>
    <label class="chk"><input type="checkbox" id="hw-sh" ${shuf?"checked":""}> 🔀 Questions dans un ordre différent pour chaque stagiaire</label>
    <div class="err" id="f-err"></div>
    <button class="btn big full" id="hw-go">Créer le lien du devoir 🔗</button>
    <div id="hw-out"></div></div></div>`;done();
  const days=()=>+$("#hw-d .on").dataset.v,endOf=()=>Date.now()+days()*864e5;
  const meta=()=>{$("#hw-end").textContent="Date limite : "+hwDate(endOf())};meta();
  $("#hw-d").onclick=e=>{const b=e.target.closest("button");if(!b)return;Snd.tap();$("#hw-d .on").classList.remove("on");b.classList.add("on");meta()};
  $("#hw-go").onclick=async()=>{const go=$("#hw-go");go.disabled=true;go.textContent="Création…";
    const id=hwId(),end=endOf(),uid=Cloud.user.uid;
    const quiz={title:z.title,questions:z.questions.map(q=>{const c=JSON.parse(JSON.stringify(q));delete c.id;return c})};
    try{const db=FB.main.database();
      await db.ref("hw/"+id).set({o:uid,t:z.title.slice(0,80),q:JSON.stringify(quiz),sh:$("#hw-sh").checked?1:0,at:Date.now(),end});
      await db.ref("users/"+uid+"/hw/"+id).set(JSON.stringify({t:z.title,at:Date.now(),end,n:z.questions.length}));
      FB.count("hw_new");Snd.good();go.remove();
      $("#hw-out").innerHTML=`<div class="hw-ok"><b>✔ Devoir créé</b> · à rendre avant le ${esc(hwDate(end))}<p class="muted" style="font-weight:700;margin:6px 0">Envoie ce lien à tes stagiaires (WhatsApp, Classroom…) :</p>${shareBoxHTML(hwURL(id),z.title)}<div id="qr" class="hw-qr"></div><button class="btn ghost full" id="hw-res">📊 Voir les résultats</button></div>`;
      hwBindShare($("#hw-out"),hwURL(id),z.title);hwQR(hwURL(id));$("#hw-res").onclick=()=>renderResults()}
    catch(e){go.disabled=false;go.textContent="Créer le lien du devoir 🔗";$("#f-err").textContent="Création impossible : "+(e.message||e)}}}
function hwBindShare(box,url,title){const c=box.querySelector("[data-copy]");if(c)c.onclick=async()=>{try{await navigator.clipboard.writeText(url)}catch(e){const i=box.querySelector(".share-box input");i.select();document.execCommand("copy")}toast("Lien copié ✔")};
  const n=box.querySelector("[data-native]");if(n)n.onclick=()=>navigator.share({title:"Etcho Quiz",text:`Devoir « ${title} »`,url}).catch(()=>{})}
async function hwQR(url){const box=$("#qr");if(!box)return;try{if(!window.qrcode)await loadScriptOnce(["./assets/ar/vendor/qrcode.js","https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js","https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"]);
  const q=qrcode(0,"M");q.addData(url);q.make();box.innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch(e){box.remove()}}

/* ---------- élève : ouvrir le lien ?hw=… ---------- */
async function openHw(id){if(!/^[a-z0-9]{6,20}$/.test(id))return;
  app.innerHTML=topbar()+`<div class="wrap"><div class="panel card center"><div class="bigemo">📝</div><h2>Chargement du devoir…</h2></div></div>`;bindBar();
  let h=null;try{if(!(await hwReady()))throw 0;h=(await FB.play.database().ref("hw/"+id).get()).val()}catch(e){h=null}
  const fail=(emo,t,p)=>{app.innerHTML=topbar()+`<div class="wrap"><div class="panel card center"><div class="bigemo">${emo}</div><h2>${t}</h2><p class="muted" style="font-weight:700">${p}</p><button class="btn" id="hm">Accueil</button></div></div>`;bindBar();$("#hm").onclick=renderHome};
  if(!h)return fail("🤔","Devoir introuvable","Le lien est peut-être incomplet, ou le formateur a supprimé ce devoir. Vérifie aussi ta connexion Internet.");
  if(h.end<Date.now())return fail("⏰","Le devoir est terminé","La date limite ("+esc(hwDate(h.end))+") est passée. Demande à ton formateur s'il peut en ouvrir un nouveau.");
  let quiz;try{quiz=buildQuiz(JSON.parse(h.q),"Devoir",{shuffle:false}).quiz}catch(e){return fail("🤔","Devoir illisible","Demande à ton formateur de recréer le lien.")}
  const z={id:"hw-"+id,title:h.t||quiz.title||"Devoir",questions:quiz.questions};
  if(!z.questions.length)return fail("🤔","Devoir vide","Ce devoir ne contient aucune question.");
  let done=null;try{done=JSON.parse(localStorage.getItem(Account.key("etcho_hw_"+id))||"null")}catch(e){}
  VIEW="profile";
  app.innerHTML=topbar()+`<div class="wrap"><div class="panel card">
    <h2 style="font-size:32px">📝 Devoir : ${esc(z.title)}</h2>
    <div class="hw-info"><span>❓ ${z.questions.length} questions</span><span>⏱ 1 min par question</span><span>📅 avant le ${esc(hwDate(h.end))}</span></div>
    ${done?`<div class="hw-ok">✔ Tu as déjà rendu ce devoir (${esc(done.score)} points). Tu peux le refaire : le formateur verra ta nouvelle tentative.</div>`:""}
    ${profileFields(false)}
    <div class="err" id="f-err"></div>
    <button class="btn big full" id="go">Commencer le devoir ▶</button>
  </div></div>`;bindBar();bindProfile();
  $("#go").onclick=()=>{const p=readProfile(false);if(!p)return;Snd.start();let sel=registerQuiz(z);if(h.sh)sel=shuffle(sel);
    startSolo(p,sel,{hw:{id,t:z.title}})}}

// fin du devoir : envoi du résultat au formateur (une fois)
async function hwSubmit(st){const hw=P&&P.hw;if(!hw||hw.sent)return;hw.sent=1;
  const me=P.engine.players.get("me"),qs=st.sel.map(id=>QBY[id]);
  const res={n:P.prof.n,av:allowedAvatar(P.prof.av),score:me.score,best:me.best||0,at:Date.now(),
    q:qs.map(q=>q.q.slice(0,120)),r:qs.map((q,k)=>q.type==="poll"?null:(me.ans[k]?Math.round(grade(q,me.ans[k].v)*100)/100:0)),
    ty:qs.map(q=>q.type)};
  const box=()=>$("#hw-sent");
  for(let t=0;t<3;t++){try{await FB.play.database().ref("hwr/"+hw.id+"/"+FB.playUid).set(JSON.stringify(res));
      try{localStorage.setItem(Account.key("etcho_hw_"+hw.id),JSON.stringify({score:res.score,at:res.at}))}catch(e){}
      if(box()){box().className="hw-sent ok";box().textContent="✔ Devoir rendu : ton formateur a reçu ton résultat."}return}
    catch(e){console.warn("envoi du devoir",e);if(String(e&&e.code||e).includes("PERMISSION")){if(box()){box().className="hw-sent ko";box().textContent="Le devoir n'est plus ouvert (date limite passée) : ton résultat n'a pas pu être envoyé."}return}
      await new Promise(r=>setTimeout(r,2500))}}
  hw.sent=0;if(box()){box().className="hw-sent ko";box().innerHTML='Envoi impossible (pas de connexion). <button class="sbtn" id="hw-retry">Réessayer</button>';$("#hw-retry").onclick=()=>hwSubmit(st)}}

/* ---------- formateur : liste des devoirs et résultats (dans 📊 Résultats) ---------- */
async function hwDrawList(box){if(!box)return;
  if(!(typeof FB!=="undefined"&&FB.ready&&Cloud.user)){box.innerHTML=`<h3>📝 Devoirs</h3><p class="muted" style="font-weight:700;margin:0">Connecte-toi avec Google (Atelier IA → Mes quiz) pour donner des quiz en devoir et voir les résultats ici.</p>`;return}
  box.innerHTML=`<h3>📝 Devoirs</h3><p class="muted waitdots" style="font-weight:700">Chargement</p>`;
  const owner=Cloud.user;let list=[];try{const v=(await FB.main.database().ref("users/"+Cloud.user.uid+"/hw").get()).val()||{};
    list=Object.entries(v).map(([id,s])=>{try{return /^[a-z0-9]{6,20}$/.test(id)?{...JSON.parse(s),id}:null}catch(e){return null}}).filter(Boolean).sort((a,b)=>b.at-a.at)}catch(e){}
  if(Cloud.user!==owner||!Cloud.enabled())return;
  if(!list.length){box.innerHTML=`<h3>📝 Devoirs</h3><p class="muted" style="font-weight:700;margin:0">Aucun devoir pour l'instant. Dans « Créer une partie », choisis « 📝 Donner en devoir ».</p>`;return}
  box.innerHTML=`<h3>📝 Devoirs</h3><div class="myq">${list.map(x=>`<div class="it"><b>${esc(x.t)}<br><span class="as-meta">${x.end<Date.now()?"Terminé":"Ouvert"} · à rendre avant le ${esc(hwDate(x.end))}</span></b>
    <button class="sbtn" data-hwopen="${esc(x.id)}">Résultats</button><button class="sbtn" data-hwlink="${esc(x.id)}">🔗 Lien</button><button class="sbtn" data-hwdel="${esc(x.id)}">🗑</button></div>`).join("")}</div>`;
  box.querySelectorAll("[data-hwopen]").forEach(b=>b.onclick=async()=>{Snd.tap();b.disabled=true;b.textContent="…";
    try{const x=list.find(y=>y.id===b.dataset.hwopen);const r=await hwResult(x);if(Cloud.user!==owner||!Cloud.enabled())return;if(!r.players.length){toast("Aucun stagiaire n'a encore rendu ce devoir.",3500);b.disabled=false;b.textContent="Résultats";return}
      Results.add(r);renderResults(r.id)}catch(e){toast("Lecture impossible : "+(e.message||e),4000);b.disabled=false;b.textContent="Résultats"}});
  box.querySelectorAll("[data-hwlink]").forEach(b=>b.onclick=async()=>{const url=hwURL(b.dataset.hwlink);try{await navigator.clipboard.writeText(url);toast("Lien du devoir copié ✔")}catch(e){prompt("Lien du devoir :",url)}});
  box.querySelectorAll("[data-hwdel]").forEach(b=>b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Supprimer ?";b.classList.add("danger");return}
    const id=b.dataset.hwdel,db=FB.main.database();try{await db.ref("hwr/"+id).remove().catch(()=>{});await db.ref("hw/"+id).remove();await db.ref("users/"+Cloud.user.uid+"/hw/"+id).remove();toast("Devoir supprimé")}catch(e){toast("Suppression impossible : "+(e.message||e),4000)}hwDrawList(box)})}
// résultats d'un devoir au format de l'écran 📊 (tableau + export Excel) ; les sondages sont laissés de côté
function validHomeworkRow(r){
  return !!r&&typeof r.n==="string"&&r.n.length<=40&&Number.isFinite(r.score)&&r.score>=0&&
    Number.isFinite(r.at)&&Number.isFinite(r.best??0)&&Array.isArray(r.r)&&r.r.length>0&&r.r.length<=500&&
    r.r.every(x=>x===null||Number.isFinite(x)&&x>=0&&x<=1)&&
    Array.isArray(r.ty)&&r.ty.length===r.r.length&&r.ty.every(t=>AI_TYPES.includes(t))&&
    Array.isArray(r.q)&&r.q.length===r.r.length&&r.q.every(t=>typeof t==="string"&&t.length<=120)
}
async function hwResult(x){const v=(await FB.main.database().ref("hwr/"+x.id).get()).val()||{};
  const rows=Object.values(v).map(s=>{try{return JSON.parse(s)}catch(e){return null}}).filter(validHomeworkRow);
  const ref=rows[0]||{q:[],ty:[]};const keep=(ref.ty||[]).map((t,i)=>t!=="poll"?i:-1).filter(i=>i>=0);
  // ordre mélangé : on remet les réponses dans l'ordre des questions du premier élève (par texte)
  const players=rows.map(r=>({n:r.n,score:r.score,best:r.best||0,team:-1,at:r.at,r:keep.map(i=>{const k=(r.q||[]).indexOf(ref.q[i]);return k>=0?r.r[k]:null})}))
    .sort((a,b)=>b.score-a.score).map((p,i)=>Object.assign(p,{rank:i+1}));
  return {id:"hw-"+x.id,quiz:"📝 "+x.t,date:x.at,teams:0,hw:1,questions:keep.map(i=>({q:ref.q[i],type:ref.ty[i]})),players}}
