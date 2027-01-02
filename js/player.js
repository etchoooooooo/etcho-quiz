/* Etcho Quiz · écrans élève + solo */
/* ================= PLAYER (student) ================= */
let P=null; // player session
// question courante : envoyée par l'hôte (cq) pour un quiz IA, sinon lue dans le cours intégré
const qOf=st=>st.cq||QBY[st.sel[st.qi]];
// message clair selon la cause de l'échec
function joinError(why){if(!navigator.onLine)return "Ce téléphone n'est pas connecté à Internet. Active le Wi-Fi ou les données mobiles.";
  if(why==="nogame")return "Aucune partie ouverte avec ce code. Vérifie le code affiché au tableau : la partie est peut-être terminée.";
  if(why==="timeout")return "Le réseau ne répond pas. Sur le Wi-Fi de l'école, essaie avec les données mobiles (4G).";
  return "Connexion impossible. Vérifie Internet et réessaie."}
// élève : se souvenir de la partie en cours (onglet) pour la rejoindre après un rechargement
const playerKey=()=>Account.key("etcho_player");
function savedPlayer(){try{const o=JSON.parse(sessionStorage.getItem(playerKey())||"null");return o&&Date.now()-o.at<3*3600e3?o:null}catch(e){return null}}
function clearPlayer(){try{sessionStorage.removeItem(playerKey())}catch(e){}}
async function startPlayer(prof){
  const profileUid=Account.user?.uid||null;
  const go=$("#go");if(go){go.disabled=true;go.textContent="Connexion…"}
  if(typeof CourseClassroom!=="undefined"&&await CourseClassroom.inspect(prof.code)){if(!go||go.isConnected)CourseClassroom.joinDialog(prof.code);return}
  let conn,why="";try{conn=await openGameRoom(prof.code)}catch(e){conn=null;why=e&&e.type}
  if(!conn||!conn.r){const fe=$("#f-err");if(fe){fe.textContent=joinError(why);go.disabled=false;go.textContent="C'est parti !"}else{clearPlayer();toast(joinError(why),5000);renderHome()}return}
  // The account may have changed during the asynchronous connection.
  prof={...prof,av:allowedAvatar(prof.av,Account.avatarFounder===true&&Account.user?.uid===profileUid)};
  try{sessionStorage.setItem(playerKey(),JSON.stringify({code:prof.code,n:prof.n,av:prof.av,at:Date.now()}))}catch(e){}
  P={mode:"net",profileUid,prof,code:prof.code,r:conn.r,filter:conn.filter,me:conn.r.peers().find(x=>x.isMe)?.peer||null,st:null,g:null,ans:{},lastKey:"",widget:null,heard:0,mtn:null};
  P.r.on("st",msg=>{const d=msg.data;if(!d||d.v!==3||d.c!==P.code)return;onPlayerState(d)});
  P.r.onPeers(ch=>{const m=ch.peers.find(p=>p.isMe&&p.sameTab);if(m)P.me=m.peer});
  pushPresence();
  renderPlayerWait();
  setTimeout(()=>{if(P&&!P.heard&&VIEW==="pwait")$("#pw-note").innerHTML="Aucune partie trouvée pour l'instant avec le code <b>"+esc(P.code)+"</b>. Vérifie le code ou attends que le formateur lance la partie."},7000);
}
function pushPresence(){if(!P||P.mode!=="net")return;
  P.prof.av=allowedAvatar(P.prof.av,Account.avatarFounder===true&&Account.user?.uid===P.profileUid);
  P.r.presence({royal:royalSettings(),r:"p",c:P.code,n:P.prof.n,av:P.prof.av,g:P.g||"",ans:P.ans}).catch(()=>{})}
function sendAnswer(v,t,j){
  if(P.mode==="solo"){P.engine.submit("me",P.st.seq,v,t,j);return}
  P.ans[String(P.st.seq)]=[v,Math.round(t),j?1:0];(P.mine=P.mine||{})[P.st.qi]=v;
  const keys=Object.keys(P.ans);if(keys.length>8)delete P.ans[keys[0]];
  pushPresence()}
function myRow(st){const id=P.mode==="solo"?"me":P.me;const i=st.pl.findIndex(p=>p[0]===id);return i<0?null:{i,p:st.pl[i]}}


const REACTS=["👏","🔥","😂","😱","💪"];
const pick=a=>a[Math.random()*a.length|0];
const LINES={
  hello:n=>[`Salut ${n} ! On grimpe ensemble ?`,`Prêt·e ${n} ? Moi je suis chaud !`,`Yallah ${n}, on va tout donner !`],
  q:["Concentre-toi, tu gères !","Lis bien la question 👀","Allez, on y va !","Yallah, tu peux le faire !","Respire… et réponds !","Je crois en toi 💪"],
  qhot:["Tu es chaud 🔥 garde le rythme !","Encore une et on monte d'un cran !","Ne lâche rien, la série continue !"],
  qmax:["On est EN FEU 🔥🔥 ne t'arrête pas !","Niveau max ! Montre-leur !"],
  fast:["Vite, vite ! ⏰","Dernières secondes !"],
  sent:["Croisons les doigts 🤞","Réponse envoyée ! On attend les autres…","J'ai un bon pressentiment…"],
  good:["Bravo ! 🎉","Zwin bzaf ! Trop fort !","Excellent, on grimpe !","Parfait, continue comme ça !"],
  part:["Presque ! Regarde la correction 👇","Pas loin du tout !","Bien essayé, il manque un détail."],
  bad:["Ma3lich, la prochaine est pour toi !","Pas grave, on apprend ! 💪","On se relève et on continue !"],
  lost:n=>[`Notre série de ${n} s'arrête… on la relance ?`,`Oh non, la série de ${n} est tombée ! On repart !`],
  none:["Le temps a filé… on se rattrape !"],
};
function buddy(mood,text,size="m",heat=0){return `<div class="buddy ${size}" id="buddy"><div class="bsvg">${charSVG(P.prof.av,mood,heat)}</div><div class="bubble" id="bubble">${esc(text)}</div></div>`}
function buddySay(text,mood){const b=$("#buddy");if(!b)return;const t=$("#bubble",b);t.textContent=text;t.classList.remove("pop");void t.offsetWidth;t.classList.add("pop");
  if(mood){$(".bsvg",b).innerHTML=charSVG(P.prof.av,mood,P.heat||0)}}
function vib(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function applyHeat(h){h=heatLvl(h);P.heat=h;document.body.dataset.heat=h;const ds=document.documentElement.style;if(h){ds.setProperty("--heat",heatBg(h));ds.setProperty("--heat-ink",document.documentElement.dataset.theme==="dark"?"#ffffff":HEAT_INK[h])}else{ds.removeProperty("--heat");ds.removeProperty("--heat-ink")}
  document.body.classList.toggle("embers",h>=5)}
function heatMeter(h){return `<div class="heatm"><div class="hm-bar">${[1,2,3,4,5].map(i=>`<i class="${i<=h?"on":""}" style="background:${i<=h?(h>=5?"#FFD23F":HEAT[i]):""}"></i>`).join("")}</div><span>${h?`🔥 ${HEAT_NAME[h]}`:"Série : 0"}</span></div>`}
function countdown(ms){if(ms<500)return;document.querySelectorAll(".cd").forEach(x=>x.remove());const o=document.createElement("div");o.className="cd";document.body.appendChild(o);
  const end=now()+ms;let last=-1;
  (function f(){const left=end-now();const n=Math.ceil(left/1000);if(left<=0){o.remove();Snd.start();return}
    if(n!==last){last=n;o.innerHTML=`<div><small>Prêts ?</small><b>${n}</b></div>`;Snd.tick()}requestAnimationFrame(f)})()}
function floatEmoji(e){const d=document.createElement("div");d.className="fl";d.textContent=e;d.style.left=(5+Math.random()*88)+"vw";document.body.appendChild(d);setTimeout(()=>d.remove(),3000)}
function reactBar(){return P.mode==="net"?`<div class="reacts">${REACTS.map(e=>`<button data-e="${e}" aria-label="Réaction ${e}">${e}</button>`).join("")}</div>`:""}
function bindReacts(){document.querySelectorAll(".reacts button").forEach(b=>b.onclick=()=>{if(now()-(P.lastReact||0)<600)return;P.lastReact=now();
  P.rk=(P.rk||0)+1;P.r.presence({react:{e:b.dataset.e,k:P.rk}}).catch(()=>{});floatEmoji(b.dataset.e)})}
function handleEvents(st){const id=P.mode==="solo"?"me":P.me;const ev=st.ev||[];const mx=ev.reduce((a,e)=>Math.max(a,e[3]),0);
  if(P.evSeen===undefined){P.evSeen=mx;return}
  for(const e of ev)if(e[3]>P.evSeen&&String(e[2]).split(",").includes(id)&&e[4]!==id){toast(e[0]+" "+e[1],3600);if(!/bouclier/.test(e[1])){Snd.bad();vib([60,40,60])}}
  P.evSeen=Math.max(P.evSeen,mx)}
function onPlayerState(st){
  P.heard++;P.lastSt=now();
  // exclu par le formateur
  if(P.me&&(st.kk||[]).includes(P.me)){if(!P.kicked){P.kicked=1;clearPlayer();pauseOverlay(0);app.innerHTML=playerHeader()+`<div class="pwrap"><div class="center"><div class="bigemo">🚫</div><h2>Le formateur t'a retiré de la partie</h2><p class="muted" style="font-weight:700">Choisis un prénom correct si tu veux rejouer.</p><button class="btn" id="kh">Accueil</button></div></div>`;VIEW="kicked";bindBar();$("#kh").onclick=()=>{leaveGame();renderHome()}}return}
  pauseOverlay(st.ph==="q"&&st.pz);
  if(st.g!==P.g){P.g=st.g;P.ans={};P.mine={};P.qs=[];P.chestPick=null;P.evSeen=undefined;pushPresence()}
  P.st=st;handleEvents(st);
  if([4,5,6,7].includes(st.quest?.m)&&P.me&&!myRow(st)&&st.ph!=="lobby"){
    if(VIEW!=="blocked"){
      VIEW="blocked";clearPlayer();app.innerHTML=playerHeader()+`<main class="wrap"><h2>${dual("Partie complète ou déjà commencée","اكتمل العدد أو بدأت المباراة")}</h2><button class="btn" id="quitGame">${dual("Accueil","الرئيسية")}</button></main>`;
      bindBar();$("#quitGame").onclick=()=>{leaveGame();renderHome()}
    }
    return
  }
  if(st.quest?.m===2&&myRow(st)?.p[21]?.place&&st.ph==="q"){
      const key="watch"+st.g+st.seq+st.pl.map(p=>p[6]+":"+actor(p).online).join(",");
      if(P.lastKey!==key){P.lastKey=key;watchRooms(st)}
      return
    }
  const key=st.g+"|"+st.ph+"|"+st.seq;
  if(key!==P.lastKey){P.lastKey=key;
    if(st.ph==="lobby"){applyHeat(0);renderPlayerWait()}
    else if(st.ph==="q"){P.deadline=now()+st.left-200;renderPlayerQuestion(st)}
    else if(st.ph==="rev")renderPlayerReveal(st);
    else if(st.ph==="end")renderPlayerEnd(st);
  } else {
    if(st.ph==="lobby"&&VIEW==="pwait")updWaitCount(st);
    if(st.ph==="q"&&P.deadline&&Math.abs((now()+st.left-200)-P.deadline)>1500)P.deadline=now()+st.left-200;
    if(st.ph==="q"&&VIEW==="psent")updSent(st);
    if(st.ph==="rev"&&VIEW==="prev")updPlayerReveal(st);
  }}
// équipe du joueur (mode équipes)
function myTeam(){const r=P&&P.st&&myRow(P.st);const t=r?r.p[20]:-1;return t>=0&&TEAMS[t]?t:-1}
function playerHeader(){const t=myTeam();return topbar(`${t>=0?`<span class="chip" style="background:${TEAMS[t].c}">Équipe ${esc(TEAMS[t].n)}</span>`:""}<span class="chip ${Account.founder&&P.prof.n===Account.name()?"founderChip":""}">${avHTML(P.prof.av,24)} ${Account.founder&&P.prof.n===Account.name()?Account.label():esc(P.prof.n)}</span>${P.mode==="net"?`<span class="chip code">${esc(P.code)}</span>`:""}`)}
// pause demandée par le formateur : voile sur l'écran de l'élève
function pauseOverlay(on){let o=document.getElementById("pz-ov");if(on&&!o){o=document.createElement("div");o.id="pz-ov";o.className="pause-ov";o.setAttribute("role","status");
    o.innerHTML="<div><b>⏸</b><span>Pause</span><small>Le formateur a mis la partie en pause</small></div>";document.body.appendChild(o)}else if(!on&&o)o.remove()}
function renderPlayerWait(){VIEW="pwait";
  app.innerHTML=playerHeader()+`<div class="pwrap"><div class="center">
   ${buddy("happy",pick(LINES.hello(P.prof.n)),"l")}
   <h2 style="font-size:30px">Tu es dans la partie !</h2>
   <p class="muted" style="font-weight:800" id="pw-note"><span class="waitdots">Le formateur va lancer la course</span></p>
   <p class="muted" id="pw-count"></p><div id="roster" class="dmgList"></div>
   <div class="tips card" style="text-align:left;font-weight:700;font-size:15px;line-height:1.55">
     🔥 Enchaîne les bonnes réponses : ton écran chauffe du blanc au <b style="color:#E3262B">rouge</b>, et toute la classe le voit sur le grand écran !<br>
     🎁 Plus ta série est chaude, plus tes <b>coffres</b> sont puissants : bois → argent → or → légendaire<br>
     💡 Ton personnage a <b>1 joker</b> pour t'aider sur une question (−25 % des points)<br>
     🌨️ Avalanches, ⛈️ tempêtes, 🪝 grappins, 🛡️ boucliers… attention !</div>
   ${reactBar()}
  </div></div>`;bindBar();bindReacts();if(P.st)updWaitCount(P.st)}
function updWaitCount(st){const e=$("#pw-count"),roster=$("#roster");
  if(roster){
    const names=st.pl.map(p=>`<span>${actorName(p)}</span>`).join("");
    if(roster.dataset.names!==names){roster.dataset.names=names;roster.innerHTML=names}
  }
  if((st.lk||([4,5].includes(st.quest?.m)&&st.pl.length>=2))&&!myRow(st)){const n=$("#pw-note");if(n)n.innerHTML="🔒 La partie est verrouillée par le formateur : impossible d'entrer.";return}if(e)e.textContent=st.pl.length+" grimpeur"+(st.pl.length>1?"s":"")+" au camp de base";
  const n=$("#pw-note");if(n&&P.heard)n.innerHTML='<span class="waitdots">Le formateur va lancer la course</span>'}

function timerLoop(sel,onEnd){const T=P.st.T*1000;let warned=-1,said=false;
  (function f(){const bar=$(sel);if(!bar||VIEW!=="pq")return;const left=Math.max(0,Math.min(T,P.deadline-now()));bar.style.width=(left/T*100)+"%";
    const s=Math.ceil(left/1000);updateFuse(s);const tl=$("#p-left");if(tl)tl.textContent=s+" s";
    if(s<=5&&s>0&&s!==warned){warned=s;Snd.tick();if(!said){said=true;buddySay(pick(LINES.fast),"think")}}
    if(P.deadline-now()<=0){onEnd();return}requestAnimationFrame(f)})()}

function renderPlayerQuestion(st){VIEW="pq";const q=qOf(st);(P.qs=P.qs||[])[st.qi]=q;
  const pre=Math.max(0,st.left-st.T*1000);if(pre>=500)countdown(pre);else banner(`Question ${st.qi+1}`);
  let answered=false,usedJoker=false;const shown=now()+Math.max(pre,300);
  const r=myRow(st);const f=r?r.p[9]:0,stk=r?r.p[8]:0,jet=r?r.p[15]:0,jokers=r?r.p[16]:(P.mode==="solo"?1:0);const h=heatLvl(stk);applyHeat(h);
  const submit=v=>{if(answered)return;answered=true;Snd.tap();vib(30);const t=Math.max(0,now()-shown);sendAnswer(v,t,usedJoker);renderSent(q)};
  const line=h>=5?pick(LINES.qmax):h>=3?pick(LINES.qhot):pick(LINES.q);
  app.innerHTML=playerHeader()+`<div class="pwrap">
   ${landscape(st.quest,false,true)}${st.quest&&[2,3,4,5,8].includes(st.quest.m)?arenaHTML(st,P.me,true):""}<div class="pmeta"><span>Question ${st.qi+1}/${st.n} · ${TYPELABEL[q.type]}${q.dbl?' <b class="x2">×2</b>':""}</span>${canSpeak()?'<button class="say" id="say" aria-label="Lire la question à voix haute" title="Lire à voix haute">🔈</button>':""}<span id="p-left"></span></div>
   <div class="ptimer"><i id="p-bar"></i></div>
   <div class="qtop">${buddy(h>=3?"fire":"idle",line,"s",h)}<div class="qside">${heatMeter(h)}${f&2?`<span class="pw">🚀 ×${jet||2} si tu réponds juste</span>`:""}${f&1?'<span class="pw">🛡️ Protégé</span>':""}<button class="joker hide" id="jk">💡 Joker <small>×${jokers}</small></button></div></div>
   <div class="pq">${esc(q.q)}</div>${q.hint?`<div class="hintline">${esc(q.hint)}</div>`:""}
   <div id="widget"></div></div>`;bindBar();
  // musique seulement en solo (en classe, elle passe sur le vidéoprojecteur, pas sur 25 téléphones)
  if(P.mode==="solo")Music.start(()=>{const T=P.st.T*1000,left=Math.max(0,Math.min(T,P.deadline-now()));return {f:1-left/T,left:left/1000}});
  const helper=buildWidget(q,$("#widget"),submit);const say=$("#say");if(say)say.onclick=()=>speakQ(q);
  const jk=$("#jk");if(helper&&jokers>0){jk.classList.remove("hide");jk.onclick=()=>{if(usedJoker)return;usedJoker=true;Snd.good();vib(20);jk.disabled=true;jk.innerHTML="💡 Joker utilisé";
    const said=helper();buddySay(said||`Je t'aide ! (−25 % des points)`,"happy")}}
  timerLoop("#p-bar",()=>{if(!answered){answered=true;VIEW="psent";
    app.innerHTML=playerHeader()+`<div class="pwrap"><div class="center">${buddy("sad",pick(LINES.none),"l",P.heat)}<h2 style="font-size:32px">Temps écoulé ⏰</h2><p class="muted" style="font-weight:800">Regarde l'écran du formateur…</p></div></div>`;bindBar()}});
}
function renderSent(q){VIEW="psent";stopSpeak();
  app.innerHTML=playerHeader()+`<div class="pwrap"><div class="center">
   ${buddy("think",pick(LINES.sent),"l",P.heat)}
   <h2 style="font-size:28px">Réponse envoyée ✔</h2>
   <p class="muted" style="font-weight:800" id="ps-n"><span class="waitdots">On attend les autres grimpeurs</span></p>
  </div></div>`;bindBar();if(P.mode==="net"&&P.st)updSent(P.st)}
function updSent(st){const e=$("#ps-n");if(!e)return;const a=st.pl.filter(p=>p[6]).length;e.innerHTML=`<span class="waitdots">${a}/${st.pl.filter(p=>!actor(p).place).length} ont répondu</span>`}

function chestZone(st){const r=myRow(st);if(!r)return "";const p=r.p;const f=p[9],code=p[10],tier=p[17]||0,T=TIERS[tier];
  if(code){const info=CHEST_INFO[code];return `<div class="chest-res ${code}"><div class="ce">${info[0]}</div><div><small>${T.n}</small><b>${info[1]}</b><div>${esc(chestText(code,p[11],p[12],p[14],"tu"))}</div></div></div>`}
  if(f&4){if(P.chestPick===st.seq)return `<div class="chests ${T.cls}"><div class="ct">Ouverture du ${T.n.toLowerCase()}…</div><div class="crow"><button class="chest ${T.cls} shake" disabled>🎁</button></div></div>`;
    return `<div class="chests ${T.cls}"><div class="ct">${tier===3?"👑 ":"🎁 "}${T.n} ! Choisis-en un</div>${tier?`<div class="cst">Ta série de ${p[8]} rend tes coffres plus puissants</div>`:""}<div class="crow">${[0,1,2].map(i=>`<button class="chest ${T.cls}" data-i="${i}" style="animation-delay:${i*.15}s" aria-label="Ouvrir le coffre ${i+1}">🎁</button>`).join("")}</div></div>`}
  if(p[5]===0)return `<div class="muted" style="font-weight:800;text-align:center">Pas de coffre cette fois : réponds juste pour en gagner un !</div>`;
  return ""}
function bindChests(st){document.querySelectorAll(".chest[data-i]").forEach(b=>b.onclick=()=>{Snd.tap();vib(40);P.chestPick=st.seq;
  if(P.mode==="solo")P.engine.chestPick("me",st.seq);else P.r.presence({chest:{s:st.seq,i:+b.dataset.i}}).catch(()=>{});
  updPlayerReveal(P.st,true)})}
function rankLine(st){const r=myRow(st);return r?`${r.i+1}${r.i===0?"er":"e"} sur ${st.pl.length} · ${r.p[3]} pts`:""}
function updPlayerReveal(st,force){if(VIEW!=="prev")return;
  const z=$("#chest");if(z){const h=chestZone(st);if(force||z.dataset.h!==h){const had=z.dataset.h||"";z.dataset.h=h;z.innerHTML=h;bindChests(st);
    const r=myRow(st);if(r&&r.p[10]&&!/chest-res/.test(had)){const c=r.p[10];const bad=c==="rien"||((c==="aval"||c==="steal")&&r.p[14]);
      bad?(Snd.bad(),buddySay("Bof… la prochaine sera meilleure !","sad")):(Snd.good(),vib([40,30,80]),buddySay(c==="storm"?"Quelle tempête ! ⚡":c==="tele"?"Direction le sommet ! 🚡":c==="joker"?"Je garde ce joker pour toi 💡":"Super cadeau ! 🎁","happy"),["gold","steal","tele","storm"].includes(c)?confetti(900):0)}}}
  const rl=$("#rkline");if(rl)rl.textContent=rankLine(st);
  if(P.mtn)P.mtn.update(climbList(st.pl,st.n),P.mode==="solo"?"me":P.me)}
function renderPlayerReveal(st){VIEW="prev";stopSpeak();const q=qOf(st);const r=myRow(st);
  if(st.quest?.m===2&&r?.p[21]?.place&&!r.p[21].loot){watchRooms(st);return}
  if(q.type==="poll")return renderPollReveal(st,q);
  const mineRaw=P.mode==="solo"?P.engine.players.get("me").ans[st.qi]?.v:(P.ans[String(st.seq)]||[])[0];
  const answered=mineRaw!==undefined;
  const ok=r?r.p[5]:0,pts=r?r.p[4]:0,bonus=r?r.p[13]:0,stk=r?r.p[8]:0,jet=r?(r.p[9]&8?r.p[15]:0):0,lost=r?r.p[18]:0;
  const h=heatLvl(stk);const prevHeat=P.heat||0;applyHeat(h);
  const cls=ok===2?"good":ok===1?"part":"bad";
  const title=!answered?"Pas de réponse…":ok===2?(h>=5?"STREAK MAX ! 🔥":"Bravo ! 🎉"):ok===1?"Presque ! 👍":"Raté… 😬";
  if(answered){ok===2?(Snd.good(),vib([40,30,40]),confetti(h>=5?2200:1400)):ok===1?Snd.good():(Snd.bad(),vib(200))}else Snd.bad();
  const line=!answered?pick(LINES.none):ok===2?(h>=5?"On est EN FEU !! Le coffre légendaire t'attend 👑":h>prevHeat&&h>=2?`Niveau ${HEAT_NAME[h]} débloqué ! 🔥`:pick(LINES.good)):lost?pick(LINES.lost(lost)):ok===1?pick(LINES.part):pick(LINES.bad);
  const mood=!answered||ok===0?"sad":h>=3?"fire":"happy";
  app.innerHTML=playerHeader()+`<div class="pwrap">
    <div class="fb ${cls}"><h2>${title}</h2><div class="pts">+${pts} pts${pts>0&&r?.p[21]?.founderBonus?` 👑 Bonus +0.25`:""}${jet?` 🚀×${jet}`:""}</div>${bonus?`<div class="streak">🔥 Série de ${stk} : +${bonus} bonus</div>`:""}<div style="font-weight:800;margin-top:4px" id="rkline">${rankLine(st)}</div></div>
    ${buddy(mood,line,"m",h)}
    ${heatMeter(h)}
    <div id="chest"></div>
    <div id="pm"></div>
    ${reactBar()}
    <details class="corr" ${ok===2?"":"open"}><summary>Voir la correction</summary>${answerHTML(q,answered?mineRaw:undefined)}${explainHTML(q)}</details>
    ${P.mode==="solo"?`<button class="btn big full" id="nx">${st.qi+1>=st.n?"Voir le classement 🏁":"Question suivante ▶"}</button>`:`<p class="muted center" style="font-weight:800;flex:0">Regarde l’écran du formateur !</p>`}
  </div>`;bindBar();bindReacts();
  if(lost&&prevHeat>=2){document.body.classList.add("cooling");setTimeout(()=>document.body.classList.remove("cooling"),1600)}
  P.mtn=terrain($("#pm"),st);updPlayerReveal(st,true);
  if(P.mode==="solo")$("#nx").onclick=()=>advanceQuest(P.engine)}

function renderPlayerEnd(st){VIEW="pend";if(P.mode==="net")clearPlayer();const r=myRow(st);const rank=r?r.i+1:"–";applyHeat(0);
  Snd.win();if(r&&r.i<3)confetti(3500);
  const reward=earn(st,r,P.profileUid);const recap=recapHTML(st);if(P.hw)hwSubmit(st);
  const best=r?r.p[19]:0;
  app.innerHTML=playerHeader()+`<div class="pwrap">${reward}
   <div class="center" style="flex:0">
     ${buddy(r&&r.i<3?"happy":"idle",st.quest?dual("Fin de la partie !","انتهت اللعبة!"):rank===1?"ON A ATTEINT LE SOMMET !! 🏔️":r&&r.i<3?"Sur le podium, bravo à nous !":"Belle course ! On fera encore mieux la prochaine fois 💪","l",r&&r.i===0?5:0)}
     <h2 style="font-size:36px">${st.quest?"Podium":rank===1?"Tu as atteint le sommet ! 🏔️":"Course terminée !"}</h2>
     ${Account.founder&&P.prof.n===Account.name()?`<h3>${Account.label()} · ${Account.title()}</h3>`:""}
     <div class="fb ${r&&r.i<3?"good":"part"}" style="width:100%"><h2>${rank}${rank===1?"er":"e"} / ${st.pl.length}</h2><div class="pts">${r?r.p[3]:0} points</div><div class="streak">🔥 Meilleure série : ${best}</div></div>
   </div>
   <div id="pm"></div>${reactBar()}
   ${P.hw?`<div class="hw-sent" id="hw-sent"><span class="waitdots">Envoi de ton devoir au formateur</span></div>`:""}
   ${P.mode==="solo"?"":`<p class="muted" style="text-align:center;font-weight:800">Bravo à tous ! Le formateur affiche le podium.</p>`}
   ${recap?`<h3 style="font-size:24px">Ton récap</h3><div class="review">${recap}</div>`:""}
   ${P.mode==="solo"?`${P.hw?"":'<button class="btn big full" id="again">Rejouer 🔁</button>'}<button class="btn ghost full" id="home">Accueil</button>`:`<button class="btn ghost full" id="home">Accueil</button>`}
  </div>`;bindBar();bindReacts();
  const m=terrain($("#pm"),st);m.update(climbList(st.pl,st.n),P.mode==="solo"?"me":P.me);
  const ag=$("#again");if(ag)ag.onclick=()=>startSolo(P.prof,P.engine.sel,{world:st.quest?.m});
  $("#home").onclick=()=>{if(P.mode==="solo")clearInterval(P.iv);else leaveGame();applyHeat(0);renderHome()}}
// récap des questions (solo, devoir et partie en classe) : ✔ ½ ✗ et l'explication des erreurs
function recapHTML(st){let rows=[];
  if(P.mode==="solo"){const me=P.engine.players.get("me");rows=st.sel.slice(0,me.escapeAt==null?st.sel.length:me.escapeAt+1).map((id,i)=>({q:QBY[id],a:me.ans[i]?me.ans[i].v:undefined}))}
  else rows=(P.qs||[]).map((q,i)=>({q,a:(P.mine||{})[i]})).filter(x=>x.q);
  return rows.map(({q,a})=>{if(q.type==="poll")return `<div class="rv"><span class="pc">🗳️</span><b>${esc(q.q)}</b><span class="muted">${a!==undefined&&q.opts[a]!==undefined?"Ton vote : "+esc(q.opts[a]):"Pas de vote"}</span></div>`;
    const ql=a!==undefined?grade(q,a):0;return `<div class="rv"><span class="pc" style="color:${ql>=.999?"var(--good)":ql>0?"var(--gold)":"var(--bad)"}">${ql>=.999?"✔":ql>0?"½":"✗"}</span><b>${esc(q.q)}</b>${ql<.999?`<span class="muted">${esc(q.ex)}</span>`:""}</div>`}).join("")}
// sondage : merci pour le vote (pas de points, pas de coffre)
function renderPollReveal(st,q){VIEW="prev";const mine=P.mode==="solo"?P.engine.players.get("me").ans[st.qi]?.v:(P.mine||{})[st.qi];Snd.good();
  app.innerHTML=playerHeader()+`<div class="pwrap">
    <div class="fb part"><h2>${mine!==undefined?"Merci pour ton vote ! 🗳️":"Pas de vote…"}</h2><div style="font-weight:800;margin-top:4px">${mine!==undefined&&q.opts[mine]!==undefined?"Ton choix : "+esc(q.opts[mine]):"Sondage : pas de points"}</div></div>
    ${buddy("happy","Ton avis compte !","m",P.heat||0)}
    <div id="pm"></div>${reactBar()}
    ${P.mode==="solo"?`<button class="btn big full" id="nx">${st.qi+1>=st.n?"Voir le classement 🏁":"Question suivante ▶"}</button>`:`<p class="muted center" style="font-weight:800;flex:0">Regarde l'écran : les résultats du sondage s'affichent !</p>`}
  </div>`;bindBar();bindReacts();P.mtn=terrain($("#pm"),st);P.mtn.update(climbList(st.pl,st.n),P.mode==="solo"?"me":P.me);
  if(P.mode==="solo")$("#nx").onclick=()=>advanceQuest(P.engine)}

/* ================= SOLO ================= */
function startSolo(prof,sel,opt={}){
  if(P&&P.iv)clearInterval(P.iv);
  if(!Array.isArray(sel)||!sel.length){renderProfile("solo");return}
  sel=sel.slice();
  const e=new Engine(sel,1,"solo");e.fixT=QUESTION_TIME;e.quest=mission(e,opt.world);
  const avatarVerified=Account.avatarFounder===true;
  prof={...prof,av:allowedAvatar(prof.av,avatarVerified)};
  P={mode:"solo",profileUid:Account.user?.uid||null,prof,engine:e,lastKey:"",st:null,me:"me",g:null,ans:{},heard:1,hw:opt.hw||null};
  e.addPlayer("me",prof.n,prof.av,false,royalSettings(),!!Account.founder&&!opt.hw,avatarVerified);
  if(opt.world===8)sel=shuffle(sel),e.sel=sel;
  const bots=opt.hw?[]:[["Robot Pixel","pixel",.75],["Robot Trame","tampon",.6],["Robot CMJN","goutte",.5]];
  if([4,5].includes(opt.world))bots.splice(1);if([1,3].includes(opt.world))bots.length=0;
  bots.forEach((b,i)=>e.addPlayer("bot"+i,b[0],b[1],true));
  const push=()=>onPlayerState(e.state());
  e.onChange=k=>{if(k==="phase"||k==="chest")push();
    if(k==="phase"&&e.ph==="q"){const seq=e.seq,q=e.q(),T=e.T();
        bots.forEach((b,i)=>{const delay=e.players.get("me").place?500+Math.random()*1100:PRE_MS+2500+Math.random()*T*600;setTimeout(()=>{if(e.seq===seq)e.submit("bot"+i,seq,randomAnswer(q,Math.random()<b[2]),delay-PRE_MS)},delay)})}
    if(k==="phase"&&e.ph==="rev"){const seq=e.seq;bots.forEach((b,i)=>setTimeout(()=>e.chestPick("bot"+i,seq),1500+Math.random()*3000))}
    if(k==="answer"&&e.ph==="q"){const me=e.players.get("me");if(me.place)push();if(me.ans[e.qi]){
        const q=e.q();bots.forEach((b,i)=>{const p=e.players.get("bot"+i);if(!p.ans[e.qi])e.submit("bot"+i,e.seq,randomAnswer(q,Math.random()<b[2]),2000+Math.random()*e.T()*700)})}}};
  P.iv=setInterval(()=>e.tick(),250);
  e.start();FB.count(opt.hw?"hw_play":"solo");
}
