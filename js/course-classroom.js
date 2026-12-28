/* Live Course Interactive, using the existing host-only Firebase room paths.
   No Firebase rule changes: rooms/<code>/host owns st + img; pupils write only
   anonymous presence under p/<their_uid>. A distinct marker prevents quiz mixing. */
const CourseClassroomModel=(()=>{
 const KIND="etcho-course",VERSION=1,TTL=12*3600e3,MAX=200000;
 const codeOk=x=>typeof x==="string"&&/^\d{4}$/.test(x);
 const sessionOk=x=>typeof x==="string"&&/^[a-f0-9]{24}$/.test(x);
 function parse(raw){if(typeof raw==="string"){try{return JSON.parse(raw)}catch{return null}}return raw}
 function state(raw,code,session,size=20){
  const x=parse(raw);
  if(!x||x.kind!==KIND||x.version!==VERSION||!codeOk(x.code)||x.code!==code||!sessionOk(x.session)||(session&&x.session!==session)||!["teacher","free"].includes(x.mode)||!Number.isInteger(x.index)||x.index<0||x.index>=size||!Number.isInteger(x.rev)||x.rev<0||typeof x.playing!=="boolean"||!Number.isFinite(x.position)||x.position<0||x.position>60||!Number.isFinite(x.at)||x.at<=0)return null;
  return {kind:KIND,version:VERSION,code:x.code,session:x.session,mode:x.mode,index:x.index,rev:x.rev,playing:x.playing,position:x.position,at:x.at}
 }
 function initial(code,session,index,now){return state({kind:KIND,version:VERSION,code,session,mode:"teacher",index,rev:0,playing:false,position:0,at:now},code,session)}
 function transition(old,action,now,size){
  let x={...old,rev:old.rev+1,at:now};
  if(action.type==="mode"&&["teacher","free"].includes(action.mode)){x.mode=action.mode;x.playing=false;x.position=0}
  else if(action.type==="index"&&Number.isInteger(action.index)&&action.index>=0&&action.index<size){x.index=action.index;x.playing=false;x.position=0}
  else if(action.type==="playback"&&old.mode==="teacher"&&typeof action.playing==="boolean"&&Number.isFinite(action.position)){x.playing=action.playing;x.position=Math.max(0,Math.min(60,action.position))}
  else return null;
  return state(x,old.code,old.session,size)
 }
 function position(x,now,duration=60){return Math.max(0,Math.min(duration,x.position+(x.playing?Math.max(0,now-x.at)/1000:0)))}
 function envelope(raw,session,model){
  if(typeof raw!=="string"||raw.length>MAX)throw Error("lesson");
  const x=parse(raw);if(!x||x.kind!==KIND||x.version!==VERSION||x.session!==session||!Array.isArray(x.lesson?.modules))throw Error("lesson");
  const approved=model.terms({version:1,keywords:x.lesson.modules.map(m=>m.keyword)});
  return model.lesson(x.lesson,approved)
 }
 // A network snapshot is a command, not a frame-by-frame clock. Repeated
 // seekTo()/playVideo() calls during buffering restart some embedded players.
 function playbackPlan(control,now,video,mem={},force=false){
  const target=position(control,now,video.duration),changed=mem.rev!==control.rev;
  const fresh=changed||force,next={...mem,rev:control.rev},out={next,seek:null,play:false,pause:false,finish:false};
  // Once a clip ends, only a NEW instructor playback command can replay it.
  // A paused/end snapshot never seeks to the last frame (some providers wrap).
  if(!control.playing){
   if(control.position>=video.duration-.12){
    // Natural end from the teacher: a trainee already watching can finish the
    // last buffered seconds, without receiving any extra play or seek command.
    if(!next.finished&&!video.ended&&(video.playing||video.buffering)&&video.time>0&&video.time<video.duration-.08){next.tail=true;return out}
    next.tail=false;next.finished=true;out.pause=true;out.finish=true;return out
   }
   next.tail=false;if(fresh||video.playing)out.pause=true;
   if(fresh&&!next.finished&&Math.abs(video.time-target)>.35)out.seek=target;
   return out
  }
  if(changed){next.finished=false;next.tail=false}
  if(!changed&&(next.finished||video.ended)){next.finished=true;if(video.playing)out.pause=true;return out}
  if(target>=video.duration-.08){
   if(fresh&&!video.playing){next.finished=true;out.finish=true;out.pause=true}
   return out
  }
  if(fresh){
   if(Math.abs(video.time-target)>.7||video.ended)out.seek=target;
   if(!video.playing||video.ended)out.play=true
  }
  // NO polling retries, correction seeks or play calls. Seeking/poking an
  // iframe that is playing, buffering, or showing its end screen causes loops.
  return out
 }
 // Detect providers that jump back to the start without firing an ended event.
 function unexpectedRewind(previous,current){return Number.isFinite(previous)&&Number.isFinite(current)&&previous>=2&&previous-current>1.5}
 return {KIND,VERSION,TTL,MAX,codeOk,state,initial,transition,position,envelope,playbackPlan,unexpectedRewind}
})();
if(typeof module!=="undefined"&&module.exports)module.exports=CourseClassroomModel;

const CourseClassroom=typeof window==="undefined"?null:(()=>{
 const M=CourseClassroomModel,LM=CourseInteractiveModel;
 const d=(fr,ar)=>dual(fr,ar),s=esc,q=id=>document.getElementById(id);
 let live=null,joining=0,media=null,ytPromise=null;
 const randSession=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,"0")).join("");
 const randCode=()=>String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);
 const button=(id,text,cls="sbtn")=>`<button type="button" id="${id}" class="${cls}">${text}</button>`;
 const timeout=(p,ms=12000)=>{let t;return Promise.race([p,new Promise((_,rej)=>t=setTimeout(()=>rej(Error("network")),ms))]).finally(()=>clearTimeout(t))};
 function dbReady(){return typeof FB!=="undefined"&&FB.ready&&FB.play&&FB.playUid}
 async function getDb(){for(let i=0;i<113&&!dbReady();i++){if(NET.status==="none"||NET.status==="peer"||NET.status==="ok")break;await new Promise(r=>setTimeout(r,400))}
  if(!dbReady())throw Error("network");return FB.play.database()}
 async function clock(db){const n=(await timeout(db.ref(".info/serverTimeOffset").get(),5000).catch(()=>({val:()=>0}))).val();return ()=>Date.now()+(Number.isFinite(n)?n:0)}
 function failMessage(e){return e?.message==="nogame"?d("Aucun cours interactif ouvert avec ce code.","لا يوجد درس تفاعلي مفتوح بهذا الرمز."):e?.message==="lesson"?d("Ce cours est invalide ou trop volumineux.","هذا الدرس غير صالح أو كبير جداً."):d("Connexion à la classe impossible. Vérifie Internet et réessaie.","تعذر الاتصال بالقسم، تحقق من الإنترنت وحاول مجدداً.")}
 async function inspect(code){
  if(!M.codeOk(code)||!dbReady())return false;
  try{const base=FB.play.database().ref("rooms/"+code),[h,st]=await timeout(Promise.all([base.child("host").get(),base.child("st").get()]),4000),host=h.val();return !!(host&&host.at>Date.now()-M.TTL&&M.state(st.val(),code))}catch{return false}
 }
 function status(text){const el=q("cl-status");if(el)el.textContent=text}
 function delay(ms){return new Promise(r=>setTimeout(r,ms))}
 function stopMedia(){if(media){media.destroy();media=null}}
 function isLocked(){return !!live&&!live.host&&live.control.mode==="teacher"}
 function isTeacher(){return !!live&&live.host&&live.control.mode==="teacher"}
 function currentIndex(){return live?.index||0}
 function active(session){return live===session&&!session.closed}
 // The existing server rule enforces ownership of host, st and img. The content
 // is a bounded JSON envelope; no raw course files, AI prompts, or private notes.
 async function hostRoom(lesson,index,onState,onCount,onLost){
  const db=await getDb(),now=await clock(db),uid=FB.playUid,session=randSession();
  const content=JSON.stringify({kind:M.KIND,version:1,session,lesson});
  if(content.length>M.MAX)throw Error("lesson");
  let code,base;
  for(let i=0;i<12;i++){
   code=randCode();base=db.ref("rooms/"+code);
   const tx=await timeout(base.child("host").transaction(old=>{
    if(old&&Number(old.at)>now()-M.TTL)return;
    return {uid,at:now()}
   }));
   if(tx.committed)break;base=null
  }
  if(!base)throw Error("network");
  let closed=false,control=M.initial(code,session,index,now()),dc=base.onDisconnect(),hb,onlineRef=db.ref(".info/connected"),stateRef=base.child("st"),peopleRef=base.child("p"),ownerRef=base.child("host");
  let writing=Promise.resolve(),everOnline=false;
  async function close(){
   if(closed)return;closed=true;clearInterval(hb);peopleRef.off("value",people);ownerRef.off("value",owner);onlineRef.off("value",online);
   // Remove while the server still recognizes this UID as room owner. Avoid
   // cancelling cleanup until explicit deletion succeeded (offline fallback).
   try{const h=(await timeout(ownerRef.get(),3000)).val();if(h?.uid===uid){await timeout(base.update({st:null,img:null,p:null,host:null}),5000);await dc.cancel()}}catch{}
  }
  const lost=()=>{if(!closed){close().catch(()=>{});onLost()}};
  const people=snap=>{let n=0;for(const raw of Object.values(snap.val()||{})){try{const x=JSON.parse(raw);if(x.r==="course"&&x.session===session)n++}catch{}}onCount(n)};
  const owner=snap=>{if(!closed&&snap.val()?.uid!==uid)lost()};
  const online=snap=>{if(snap.val())everOnline=true;else if(everOnline)lost()};
  try{
   // Atomic multipath change, permitted by the existing host-owned room rules.
   await timeout(dc.update({st:null,img:null,p:null,host:null}));
   await timeout(base.update({img:content,st:JSON.stringify(control),p:null}));
  }catch(e){await close();throw e}
  peopleRef.on("value",people);ownerRef.on("value",owner);onlineRef.on("value",online);
  hb=setInterval(()=>{if(!closed)ownerRef.child("at").set(now()).catch(lost)},60000);
  return {code,session,now,get control(){return control},close,send(action){
   writing=writing.catch(()=>{}).then(async()=>{if(closed)throw Error("network");const next=M.transition(control,action,now(),lesson.modules.length);if(!next)return;
    await timeout(stateRef.set(JSON.stringify(next)),7000);if(closed)return;control=next;onState(next)
   }).catch(e=>{if(!closed)lost();throw e});return writing
  }}
 }
 async function pupilRoom(code,onState,onLost,onNetwork){
  if(!M.codeOk(code))throw Error("nogame");
  const db=await getDb(),now=await clock(db),base=db.ref("rooms/"+code),uid=FB.playUid;
  const [h,st]=await timeout(Promise.all([base.child("host").get(),base.child("st").get()])),host=h.val(),initial=M.state(st.val(),code);
  if(!host||host.at<=now()-M.TTL||!initial)throw Error("nogame");
  const session=initial.session,lesson=M.envelope((await timeout(base.child("img").get())).val(),session,LM),owner=host.uid;
  if(!M.state(initial,code,session,lesson.modules.length))throw Error("lesson");
  let closed=false,everOnline=false,lastRev=-1,onlineRef=db.ref(".info/connected"),stateRef=base.child("st"),ownerRef=base.child("host"),me=base.child("p/"+uid),dc=me.onDisconnect();
  const close=async()=>{if(closed)return;closed=true;stateRef.off("value",change);ownerRef.off("value",ownerChange);onlineRef.off("value",connected);try{await timeout(me.remove(),3000);await dc.cancel()}catch{}};
  const lost=()=>{if(!closed){close().catch(()=>{});onLost()}};
  const change=snap=>{if(closed)return;const raw=snap.val();if(raw===null){lost();return}const any=M.state(raw,code);if(any&&any.session!==session){lost();return}const v=M.state(raw,code,session,lesson.modules.length);if(!v)return;if(v.rev>lastRev){lastRev=v.rev;onState(v)}};
  const ownerChange=snap=>{if(!closed&&snap.val()?.uid!==owner)lost()};
  const connected=snap=>{
   if(closed)return;
   if(snap.val()){
    everOnline=true;onNetwork(true);dc.remove().then(()=>{if(!closed)return me.set(JSON.stringify({r:"course",session}))}).catch(lost)
   }else if(everOnline)onNetwork(false)
  };
  try{await timeout(dc.remove());await timeout(me.set(JSON.stringify({r:"course",session})));}catch(e){await close();throw e}
  // Listeners are installed after the caller has the lesson and current state.
  return {code,session,now,lesson,initial,close,listen(){stateRef.on("value",change);ownerRef.on("value",ownerChange);onlineRef.on("value",connected)}}
 }
 function joinDialog(code="",auto=false){
  end(false);
  pagePlus(d("Rejoindre un cours interactif","انضم لدرس تفاعلي"),`<section class="card ci-card cl-entry"><span class="ci-kicker">COURSE INTERACTIVE · LIVE</span><h2>${d("Code donné par le formateur","الكود الذي يعطيه المكوّن")}</h2><p>${d("Entre les 4 chiffres. Aucun compte n’est nécessaire.","أدخل الرمز من 4 أرقام. لا تحتاج إلى حساب.")}</p><form id="cl-join-form"><label>${d("Code de la classe","رمز القسم")}<input id="cl-code-in" class="code-in" dir="ltr" inputmode="numeric" maxlength="4" autocomplete="off" value="${s(M.codeOk(code)?code:"")}" placeholder="1234" required></label><button type="submit" id="cl-join" class="btn">${d("Rejoindre le cours","انضم للدرس")}</button></form><p id="cl-status" class="ci-meta" role="status"></p></section>`,renderHome);
  VIEW="ci-join";
  q("cl-code-in").oninput=e=>e.target.value=e.target.value.replace(/\D/g,"").slice(0,4);
  q("cl-join-form").onsubmit=e=>{e.preventDefault();join(q("cl-code-in").value)};
  if(auto&&M.codeOk(code))join(code)
 }
 async function join(code){
  if(!M.codeOk(code))return status(d("Le code contient 4 chiffres.","الرمز يتكون من 4 أرقام."));
  const gen=++joining,root=q("cl-join-form");if(q("cl-join"))q("cl-join").disabled=true;status(d("Connexion à la classe…","جاري الاتصال بالقسم…"));
  let session;
  try{
   session={host:false,network:true,closed:false,answers:{},count:0,consent:false,back:renderHome};
   const api=await pupilRoom(code,x=>receive(session,x),()=>lost(session),x=>network(session,x));
   if(gen!==joining||root&&!root.isConnected){await api.close();return}
   Object.assign(session,{api,code,lesson:api.lesson,control:api.initial,index:api.initial.index});live=session;render();api.listen();
  }catch(e){if(gen===joining){if(q("cl-join"))q("cl-join").disabled=false;status(failMessage(e))}}
 }
 async function start(lesson,index=0,back=()=>openInteractiveCourse(false)){
  if(live)return;const btn=q("ci-host-live"),gen=++joining;if(btn)btn.disabled=true;
  toast(d("Ouverture de la classe…","جاري فتح القسم…"));
  let session={host:true,closed:false,network:true,answers:{},count:0,consent:true,back,lesson,index};
  try{
   // Validate a fresh copy and never send the uploaded source document.
   lesson=LM.lesson(lesson,LM.terms({version:1,keywords:lesson.modules.map(m=>m.keyword)}));session.lesson=lesson;
   const api=await hostRoom(lesson,index,x=>receive(session,x),n=>{session.count=n;if(active(session))drawHeader()},()=>lost(session));
   if(gen!==joining||btn&&!btn.isConnected||session.closed){await api.close();return}
   Object.assign(session,{api,code:api.code,control:api.control});live=session;render();
  }catch(e){if(gen===joining){if(btn)btn.disabled=false;toast(failMessage(e),4500)}}
 }
 function network(session,ok){if(!active(session))return;const was=session.network;session.network=ok;drawHeader();if(!ok)media?.pause();else if(!was)applyPlayback(true)}
 function lost(session){
  session.closed=true;
  if(live!==session)return;
  const back=session.back;stopMedia();if(session.focus&&document.fullscreenElement===app)document.exitFullscreen?.().catch(()=>{});live=null;toast(d("La classe est fermée ou déconnectée.","القسم مغلق أو انقطع الاتصال."),5000);back()
 }
 function end(returnBack=true){
  joining++;
  const x=live;if(!x)return;live=null;x.closed=true;stopMedia();if(x.focus&&document.fullscreenElement===app)document.exitFullscreen?.().catch(()=>{});x.api?.close().catch(()=>{});
  if(returnBack)x.back()
 }
 function receive(session,v){
  if(!active(session))return;
  const old=session.control;session.control=v;
  if(session.host||v.mode==="teacher")session.index=v.index;
  // Changing mode or imposed concept destroys the old player immediately.
  if(!old||old.mode!==v.mode||session.index!==session.renderedIndex){stopMedia();render();return}
  drawHeader();applyPlayback();
 }
 function inviteURL(x){const url=new URL(location.href);url.search="";url.hash="";url.searchParams.set("course",x.code);return url.href}
 async function drawQR(x){const box=q("cl-qr");if(!box)return;try{if(!window.qrcode)await loadScriptOnce(["./assets/ar/vendor/qrcode.js"]);if(!box.isConnected||!active(x))return;const qr=qrcode(0,"M");qr.addData(inviteURL(x));qr.make();box.innerHTML=qr.createSvgTag({cellSize:5,margin:4,scalable:true})}catch{if(box.isConnected)box.textContent=d("QR indisponible. Utilise le code.","تعذر عرض QR، استعمل رمز القسم.")}}
 function headerHTML(){const x=live,c=x.control;return `<section class="card cl-panel"><div class="cl-top"><span class="cl-live-dot"></span><div><span class="ci-kicker">COURSE INTERACTIVE · LIVE</span><h2 dir="auto">${s(x.lesson.title)}</h2></div></div><div class="cl-room"><div><small>${d("CODE DE LA CLASSE","رمز القسم")}</small><strong dir="ltr">${s(x.code)}</strong></div><div id="cl-count" class="cl-count"></div></div>${x.host?`<div class="cl-permission"><b>${d("Qui contrôle les vidéos ?","من يتحكم في الفيديوهات؟")}</b><div class="cl-mode-grid">${button("cl-teacher",d("🎓 Formateur","🎓 المكوّن"))}${button("cl-free",d("👥 Stagiaires libres","👥 حرية المتدربين"))}</div></div><div class="cl-qr-card"><div id="cl-qr" class="cl-qr" role="img" aria-label="QR Code"></div><small>${d("Scanne pour rejoindre","امسح الرمز للانضمام")}</small></div><div class="ci-actions">${button("cl-copy",d("Copier le lien d'invitation","نسخ رابط الانضمام"))}${button("cl-end",d("Fermer la classe","إنهاء القسم"),"sbtn cl-danger")}</div>`:`<div class="ci-actions">${button("cl-end",d("Quitter la classe","غادر القسم"))}</div>`}<p id="cl-mode-note" role="status"></p><p id="cl-status" class="ci-meta" role="status"></p></section>` }
 function stageHTML(){const x=live,m=x.lesson.modules[x.index],v=m.video;
  return `<div id="cl-root" class="cl-stage"><div class="cl-stage-top"><button id="cl-end" class="cl-stage-icon" title="${d("Quitter","خروج")}" aria-label="${d("Quitter la classe","غادر القسم")}">×</button><button id="cl-fullscreen" class="cl-stage-icon" title="${d("Plein écran","ملء الشاشة")}" aria-label="${d("Plein écran","ملء الشاشة")}">⛶</button></div><div id="cl-player" class="ci-player cl-stage-player"><div class="ci-player-placeholder"><span>▶</span>${v?button("cl-load",d("Activer la lecture synchronisée","تفعيل العرض المتزامن"),"btn"):`<p>${d("En attente d’une vidéo du formateur…","في انتظار فيديو المكوّن…")}</p>`}</div></div><bdi id="cl-duration" hidden></bdi><div id="cl-media-status" class="cl-stage-note" role="status"></div><p id="cl-status" class="cl-stage-note" role="status"></p></div>`
 }
 function contentHTML(){const x=live,l=x.lesson,i=x.index,m=l.modules[i],locked=isLocked(),ans=x.answers[i];
  return `<section class="card ci-card cl-content"><div class="ci-view-top"><span class="ci-kicker">${d("NOTIONS DU COURS","مفاهيم الدرس")}</span><div class="cl-view-tools"><b>${i+1}/${l.modules.length}</b>${x.host?button("cl-focus",d("⛶ Plein écran","⛶ ملء الشاشة")):""}</div></div><div class="ci-modules">${l.modules.map((a,k)=>`<button type="button" data-cl-index="${k}" aria-pressed="${k===i}" ${locked?"disabled":""} dir="auto">${s(a.keyword)}</button>`).join("")}</div>
   <article class="ci-concept"><h2 dir="auto">${s(m.keyword)}</h2><p dir="auto">${s(m.explanation)}</p><h3>${d("Comment ça fonctionne ?","كيفاش كيخدم؟")}</h3><p dir="auto">${s(m.howItWorks)}</p></article>
   <section class="ci-video"><div class="ci-video-title"><b>${d("Démonstration réelle","فيديو توضيحي حقيقي")}</b><span><bdi dir="ltr">≤ 60 s</bdi></span></div>${m.video?`<p dir="auto"><b>${s(m.video.title)}</b><br><small>${s(m.video.source)} · <bdi id="cl-duration">${m.video.duration} s · ${d("à vérifier","في انتظار التحقق")}</bdi></small></p><div id="cl-player" class="ci-player"><div class="ci-player-placeholder"><span>▶</span><p>${locked?d("Le formateur contrôle la lecture. Autorise le chargement de la vidéo sur cet appareil.","المكوّن هو الذي يتحكم في التشغيل. اسمح بتحميل الفيديو في جهازك."):d("Vérifie la durée avant de lire la vidéo.","تحقق من المدة قبل عرض الفيديو.")}</p>${button("cl-load",locked?d("Activer la lecture synchronisée","تفعيل العرض المتزامن"):d("Vérifier et charger","تحقق وحمّل الفيديو"),"btn")}</div></div><div id="cl-media-status" class="ci-meta" role="status"></div>`:`<p class="ci-no-video">${d("Aucune démonstration vérifiée de 60 s ou moins.","لا يوجد فيديو مؤكد مدته دقيقة أو أقل.")}</p>`}</section>
   <section class="ci-question"><h3>${d("À toi de répondre","دورك للإجابة")}</h3><b dir="auto">${s(m.question.text)}</b>${m.question.choices.map((v,k)=>`<button type="button" data-cl-answer="${k}" class="ci-choice ${ans!==undefined?(k===m.question.correct?"right":k===ans?"wrong":""):""}" ${ans!==undefined?"disabled":""} dir="auto"><span class="ci-letter">${String.fromCharCode(65+k)}</span>${s(v)}</button>`).join("")}<p id="cl-feedback" class="ci-feedback">${ans!==undefined?(ans===m.question.correct?d("✓ Bonne réponse !","✓ إجابة صحيحة!"):d("Réponse correcte : ","الإجابة الصحيحة: ")+s(m.question.choices[m.question.correct])):""}</p></section>
   ${!locked?`<div class="ci-actions">${i>0?button("cl-prev",d("← Précédent","السابق")):""}${i<l.modules.length-1?button("cl-next",d("Suivant →","التالي"),"btn"):""}</div>`:""}</section>`
 }
 function paintFocus(){const x=live,b=q("cl-focus"),root=q("cl-root");if(!x?.host||!root||!b)return;root.classList.toggle("cl-presentation",!!x.focus);b.setAttribute("aria-pressed",String(!!x.focus));b.textContent=x.focus?d("↙ Quitter le plein écran","↙ الخروج من ملء الشاشة"):d("⛶ Plein écran","⛶ ملء الشاشة")}
 function toggleFocus(){const x=live;if(!x?.host)return;x.focus=!x.focus;paintFocus();
  if(x.focus){if(app.requestFullscreen&&!document.fullscreenElement)app.requestFullscreen().catch(()=>{})}
  else if(document.fullscreenElement===app)document.exitFullscreen?.().catch(()=>{})
 }
 document.addEventListener("fullscreenchange",()=>{if(live?.host&&live.focus&&!document.fullscreenElement){live.focus=false;paintFocus()}});
 addEventListener("keydown",e=>{if(e.key==="Escape"&&live?.host&&live.focus&&!document.fullscreenElement){live.focus=false;paintFocus()}});
 function render(){
  if(!live)return;stopMedia();const x=live;x.renderedIndex=x.index;const scroll=VIEW==="ci-live"?scrollY:0;
  if(isLocked()){Music.stop();closeMenu();app.innerHTML=stageHTML()}
  else pagePlus("Course Interactive · Live",`<div id="cl-root" class="ci-root cl-root">${headerHTML()}${contentHTML()}</div>`,()=>{if(!x.host||confirm(d("Fermer la classe et revenir ?","إنهاء القسم والرجوع؟")))end(true)});
  VIEW="ci-live";scrollTo(0,isLocked()?0:scroll);
  const root=q("cl-root"),observer=new MutationObserver(()=>{if(!root.isConnected){observer.disconnect();if(!q("cl-root")&&live===x)end(false)}});
  observer.observe(app,{childList:true});drawHeader();
  q("cl-end").onclick=()=>{if(!x.host||confirm(d("Fermer la classe pour tous les stagiaires ?","إنهاء القسم لجميع المتدربين؟")))end(true)};
  if(x.host){
   q("cl-teacher").onclick=()=>changeMode("teacher");q("cl-free").onclick=()=>changeMode("free");q("cl-focus").onclick=toggleFocus;paintFocus();
   q("cl-copy").onclick=async()=>{const url=inviteURL(x);try{await navigator.clipboard.writeText(url);status(d("Lien copié !","تم نسخ الرابط!"))}catch{status(url)}};
   drawQR(x);
  }else if(q("cl-fullscreen")){
   const fs=q("cl-fullscreen"),stage=q("cl-root");if(!stage.requestFullscreen)fs.hidden=true;
   else fs.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen()}catch{}};
  }
  const select=i=>{if(isLocked()||!Number.isInteger(i)||i<0||i>=x.lesson.modules.length||i===x.index)return;if(x.host){send({type:"index",index:i})}else{x.index=i;render()}};
  document.querySelectorAll("[data-cl-index]").forEach(b=>b.onclick=()=>select(+b.dataset.clIndex));
  if(q("cl-prev"))q("cl-prev").onclick=()=>select(x.index-1);if(q("cl-next"))q("cl-next").onclick=()=>select(x.index+1);
  document.querySelectorAll("[data-cl-answer]").forEach(b=>b.onclick=()=>{
   if(Object.hasOwn(x.answers,x.index))return;const answer=+b.dataset.clAnswer,m=x.lesson.modules[x.index];x.answers[x.index]=answer;
   document.querySelectorAll("[data-cl-answer]").forEach(z=>{z.disabled=true;z.classList.toggle("right",+z.dataset.clAnswer===m.question.correct);z.classList.toggle("wrong",+z.dataset.clAnswer===answer&&answer!==m.question.correct)});
   q("cl-feedback").textContent=answer===m.question.correct?d("✓ Bonne réponse !","✓ إجابة صحيحة!"):d("Réponse correcte : ","الإجابة الصحيحة: ")+m.question.choices[m.question.correct]
  });
  if(q("cl-load"))q("cl-load").onclick=()=>{x.consent=true;loadMedia()};
  if(isLocked()&&x.consent&&x.lesson.modules[x.index].video)loadMedia()
 }
 function drawHeader(){
  if(!live)return;const x=live,c=x.control;if(isLocked()){status(x.network?"":d("Connexion interrompue. Lecture en pause.","انقطع الاتصال، الفيديو متوقف."));return}if(!q("cl-mode-note"))return;
  q("cl-count").textContent=x.host?x.count+" "+d("stagiaire(s) connecté(s)","متدرب متصل"):d("Classe en direct","قسم مباشر");
  if(x.host){q("cl-teacher")?.setAttribute("aria-pressed",String(c.mode==="teacher"));q("cl-free")?.setAttribute("aria-pressed",String(c.mode==="free"))}
  q("cl-mode-note").textContent=!x.network?d("Connexion interrompue. Lecture en pause.","انقطع الاتصال، الفيديو متوقف."):c.mode==="teacher"?(x.host?d("Tu contrôles la notion et la lecture sur tous les appareils.","أنت تتحكم في المفهوم والتشغيل لدى الجميع."):d("Le formateur contrôle les notions et la vidéo.","المكوّن يتحكم في المفاهيم والفيديو.")):d("Mode libre : chaque stagiaire choisit sa notion et sa vidéo.","الوضع الحر: كل متدرب يختار المفهوم والفيديو.");
 }
 async function send(action){
  const x=live;if(!x?.host||!x.network)return;
  try{await x.api.send(action)}catch(e){if(active(x))status(failMessage(e))}
 }
 function changeMode(mode){
  if(!live?.host||live.control.mode===mode)return;
  media?.pause();send({type:"mode",mode})
 }
 // Same duration enforcement as the independent course. No raw video is
 // transferred. Each recipient loads the original educational source after consent.
 function ytApi(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(ytPromise)return ytPromise;
  ytPromise=new Promise((resolve,reject)=>{let t;const old=window.onYouTubeIframeAPIReady;const fail=()=>{clearTimeout(t);ytPromise=null;reject(Error("youtube"))};
   window.onYouTubeIframeAPIReady=()=>{clearTimeout(t);try{old?.()}catch{}window.YT?.Player?resolve(window.YT):fail()};
   const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.onerror=fail;document.head.appendChild(script);t=setTimeout(fail,12000)
  });return ytPromise
 }
 function applyPlayback(force=false){
  const x=live,a=media;if(!a?.verified||!x||!isLocked())return;
  if(!x.network){if(a.playing()||a.buffering())a.pause();return}
  const duration=a.duration();if(!Number.isFinite(duration)||duration<=0||duration>60)return;
  const plan=M.playbackPlan(x.control,x.api.now(),{duration,time:a.time(),playing:a.playing(),buffering:a.buffering(),ended:a.ended()},a.sync,force);
  a.sync=plan.next;
  if(plan.finish){a.finish();return}
  if(plan.pause)a.pause();
  if(plan.seek!==null)a.seek(plan.seek);
  if(plan.play)a.play(true)
 }
 function loadMedia(){
  stopMedia();const x=live,m=x.lesson.modules[x.index],v=m.video,box=q("cl-player"),note=q("cl-media-status");if(!v||!box||!note)return;
  let destroyed=false,verified=false,player=null,el=null,probe=false,timer,probeTimer,deadline,blocked=false,lastAttempt=0,hostWantsPlay=false,hostStartPosition=null,mediaWaiting=false,wantsPlayback=false,finished=false,lastSample=null;
  const alive=()=>!destroyed&&active(x)&&box.isConnected;
  const duration=()=>el?el.duration:player?.getDuration?.()||0;
  const time=()=>el?el.currentTime:player?.getCurrentTime?.()||0;
  const playing=()=>el?!el.paused&&!el.ended:player?.getPlayerState?.()===1;
  const buffering=()=>el?mediaWaiting||el.seeking:player?.getPlayerState?.()===3;
  const atEnd=()=>finished||(el?el.ended:player?.getPlayerState?.()===0);
  const verify=n=>Number.isFinite(n)&&n>0&&n<=60;
  const pause=()=>{wantsPlayback=false;try{if(el){if(!el.paused)el.pause()}else if([1,3].includes(player?.getPlayerState?.()))player.pauseVideo()}catch{}};
  const seek=n=>{lastSample=null;try{if(verified&&n<duration()-.08){if(el)el.currentTime=Math.min(duration(),Math.max(0,n));else player?.seekTo(Math.min(duration(),Math.max(0,n)),true)}}catch{}};
  const say=t=>{if(alive())note.textContent=t};
  const unlock=()=>{if(!alive()||!isLocked()||q("cl-unlock"))return;box.insertAdjacentHTML("beforeend",`<button class="sbtn cl-unlock" id="cl-unlock">${d("Activer la lecture du formateur","تفعيل تشغيل المكوّن")}</button>`);q("cl-unlock").onclick=()=>{if(!active(x)||!isLocked()||!x.control.playing)return;blocked=false;lastAttempt=0;applyPlayback(true)}};
  const play=(explicit=false)=>{
   if(!alive()||!verified||!verify(duration()))return;
   if(isLocked()&&(!x.network||!x.control.playing))return;
   if(isLocked()&&blocked)return unlock();
   if(finished&&!explicit)return;
   if(explicit){finished=false;lastSample=null}
   wantsPlayback=true;lastAttempt=Date.now();
   try{
    if(el){el.play().then(()=>{blocked=false;q("cl-unlock")?.remove()}).catch(()=>{wantsPlayback=false;if(isTeacher()){hostWantsPlay=false;say(d("La lecture n’a pas démarré. Réessaie.","لم يبدأ الفيديو. حاول مرة أخرى."))}if(isLocked()){blocked=true;unlock();say(d("Ton navigateur demande un clic pour démarrer.","متصفحك يحتاج ضغطة لتشغيل الفيديو."))}})}
    else{player?.playVideo();if(isLocked())setTimeout(()=>{if(alive()&&!playing()&&!buffering()&&x.control.playing&&!finished){blocked=true;wantsPlayback=false;unlock()}},1800)}
   }catch{if(isLocked())unlock()}
  };
  const destroy=()=>{if(destroyed)return;destroyed=true;clearInterval(timer);clearTimeout(probeTimer);clearTimeout(deadline);pause();try{player?.destroy()}catch{}if(el){try{el.removeAttribute("src");el.load()}catch{}}};
  media={destroy,pause,seek,time,playing,buffering,ended:atEnd,duration,play,finish:()=>ended(false),sync:{},get verified(){return verified}};
  function fail(){if(!alive())return;destroy();box.innerHTML=`<div class="ci-player-placeholder"><p>${d("Vidéo bloquée : indisponible, durée inconnue ou supérieure à 60 s.","تم منع الفيديو: غير متاح، أو مدته غير مؤكدة، أو أطول من دقيقة.")}</p></div>`;note.textContent=d("Lecture impossible.","التشغيل غير متاح.");if(isTeacher()&&x.control.playing)send({type:"playback",playing:false,position:0})}
  function command(action){
   if(!alive()||!verified||isLocked())return;
   if(isTeacher()){
    const restart=action==="restart"||action==="play"&&atEnd();
    const pos=restart?0:Math.min(60,time());
    if(restart)seek(0);
    if(action==="pause"){hostWantsPlay=false;hostStartPosition=null;pause();send({type:"playback",playing:false,position:pos});return}
    // Start local playback in the host gesture, broadcast only when actually playing.
    hostWantsPlay=true;hostStartPosition=pos;play(true);if(playing())hostPlaying();
   }else if(action==="pause")pause();else{if(action==="restart"||atEnd())seek(0);play(true)}
  }
  function accept(n){
   if(!alive()||verified)return;if(!verify(n))return fail();verified=true;clearTimeout(deadline);clearTimeout(probeTimer);
   q("cl-duration").textContent=Number(n.toFixed(1))+" s ✓";say(isLocked()?"":d("Durée réelle vérifiée.","تم التحقق من المدة الحقيقية."));
   if(el)el.style.visibility="visible";box.querySelector(".ci-video-cover")?.remove();
   if(!isLocked()){
    box.insertAdjacentHTML("beforeend",`<div class="ci-video-controls">${button("cl-play",d("▶ Lire","▶ تشغيل"))}${button("cl-pause",d("Ⅱ Pause","Ⅱ إيقاف"))}${button("cl-replay",d("↺ Recommencer","↺ إعادة"))}</div>`);
    q("cl-play").onclick=()=>command("play");q("cl-pause").onclick=()=>command("pause");q("cl-replay").onclick=()=>command("restart");
   }else applyPlayback(true)
  }
  const hostPlaying=()=>{if(alive()&&verified&&isTeacher()&&hostWantsPlay&&hostStartPosition!==null){const p=hostStartPosition;hostStartPosition=null;send({type:"playback",playing:true,position:Math.min(60,p)})}};
  // Buffered/ended players never issue another transport command. Only a
  // new teacher command (or one consent click) may reopen playback.
  const hostBuffer=()=>{mediaWaiting=true};
  const onPlaying=()=>{mediaWaiting=false;
   if(finished||!wantsPlayback||isLocked()&&!x.control.playing&&!media?.sync?.tail){pause();return}
   if(isLocked()){blocked=false;q("cl-unlock")?.remove();say("")}else hostPlaying()
  };
  function ended(broadcast=true){
   if(finished)return;const wasRequested=hostWantsPlay||x.control.playing;finished=true;hostWantsPlay=false;hostStartPosition=null;wantsPlayback=false;
   if(media?.sync)media.sync.finished=true;pause();q("cl-unlock")?.remove();
   if(alive()&&verified&&broadcast&&isTeacher()&&wasRequested)send({type:"playback",playing:false,position:Math.min(60,duration())})
  }
  function watch(){
   if(!verified||!alive())return;
   if(finished){if(playing())pause();return}
   const t=time();if(wantsPlayback&&player&&verify(duration())&&t>=duration()-.10){ended();return}
   if(wantsPlayback&&M.unexpectedRewind(lastSample,t)){ended();return}
   if(isLocked()&&wantsPlayback&&x.control.playing&&!playing()&&!buffering()&&Date.now()-lastAttempt>2300){blocked=true;wantsPlayback=false;unlock()}
   if(wantsPlayback&&Number.isFinite(t)&&!buffering())lastSample=t
  }
  say(d("Vérification de la durée…","جاري التحقق من المدة…"));deadline=setTimeout(()=>{if(!verified)fail()},18000);
  if(v.kind==="file"){
   box.innerHTML='<video class="cl-media-video" playsinline preload="metadata" tabindex="-1" controlslist="nodownload noplaybackrate noremoteplayback" disablepictureinpicture></video><div class="ci-video-cover"><span class="ci-spinner"></span></div>';
   el=box.querySelector("video");el.style.visibility="hidden";el.src=v.url;el.addEventListener("loadedmetadata",()=>accept(el.duration));el.addEventListener("durationchange",()=>{if(verified&&!verify(el.duration))fail()});
   el.addEventListener("error",fail);el.addEventListener("ended",()=>ended());el.addEventListener("playing",onPlaying);el.addEventListener("waiting",hostBuffer);el.addEventListener("canplay",()=>{mediaWaiting=false});el.addEventListener("play",()=>{if(!verified||!verify(el.duration)||finished||!wantsPlayback||isLocked()&&!x.control.playing&&!media?.sync?.tail){pause();if(!verified)fail()}});
   timer=setInterval(()=>{if(!alive())return;if(verified&&(!verify(duration())||time()>60))return fail();watch();if(isLocked())applyPlayback()},700);
  }else{
   box.innerHTML='<div class="ci-yt-wrap" aria-hidden="true" inert><div id="cl-yt"></div></div><div class="ci-video-cover"><span class="ci-spinner"></span></div>';
   ytApi().then(YT=>{if(!alive())return;player=new YT.Player("cl-yt",{videoId:v.id,host:"https://www.youtube-nocookie.com",playerVars:{autoplay:0,loop:0,controls:0,disablekb:1,playsinline:1,rel:0,origin:location.origin},events:{
    onReady:e=>{if(!alive())return;try{e.target.cueVideoById(v.id);probeTimer=setTimeout(()=>{if(alive()&&!verified){probe=true;e.target.mute();e.target.playVideo()}},3000)}catch{fail()}},
    onError:fail,onStateChange:e=>{if(!alive())return;if(e.data===1&&!verified&&!probe){pause();fail()}if(e.data===1&&verified)onPlaying();if(e.data===3&&verified)hostBuffer();if(e.data===0&&verified)ended()}
   }});
   timer=setInterval(()=>{if(!alive())return;try{const n=duration(),data=player.getVideoData?.();
    if(n>60||!Number.isFinite(n)||data?.isLive||data?.video_id&&data.video_id!==v.id)return fail();
    if(!verified&&n>0){if(probe){pause();player.seekTo(0,true);player.unMute();probe=false}accept(n)}
    if(verified&&time()>60)return fail();watch();if(isLocked())applyPlayback()
   }catch{}},100)
   }).catch(fail)
  }
 }
 addEventListener("pagehide",()=>{if(live){end(false)}});
 return {start,joinDialog,join,inspect,end,get active(){return !!live},get host(){return !!live?.host}}
})();
