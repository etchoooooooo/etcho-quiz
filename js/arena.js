// Scenes consume only the engine snapshot. Replaying a scene never changes a score.
const actor=p=>p[21]||{};
const actorName=p=>displayNamePlate(p[1],actor(p).royal);
const arenaAvatarId=p=>allowedAvatar(p[2],(actor(p).avatarVerified===true||(actor(p).avatarVerified==null&&actor(p).founderBonus===true))&&!p[7]);
const arenaAv=p=>CHARS[arenaAvatarId(p)];
// Render fewer SVG nodes for large classrooms and lightweight/mobile clients.
const avatarInScene=(p,mood="idle",lite=false)=>lite&&!isRoyalAvatar(arenaAvatarId(p))
 ? `<span class="arenaAvatar" aria-hidden="true" style="--av-color:${arenaAv(p).c};--av-edge:${arenaAv(p).d}">${mood==="sad"?"−":mood==="fire"?"✦":"• •"}</span>`
 : charSVG(arenaAvatarId(p),mood);
function arenaPreferences(){
 const matches=s=>typeof matchMedia==="function"&&matchMedia(s).matches;
 const nav=typeof navigator==="undefined"?{}:navigator;
 return {reduced:matches("(prefers-reduced-motion: reduce)"),narrow:matches("(max-width: 600px)"),weak:!!(nav.connection?.saveData||(nav.deviceMemory&&nav.deviceMemory<=2)||(nav.hardwareConcurrency&&nav.hardwareConcurrency<=2))};
}
function arenaPresentation(st,me,small,prefs=arenaPreferences()){
 const compact=!!(small&&me!=null),crowded=st.pl.length>=16;
 return {compact,crowded,lite:small||crowded||prefs.reduced||prefs.weak,reduced:prefs.reduced||prefs.weak,narrow:prefs.narrow};
}
function arenaStatus(st){
 const a=st.quest,rows=st.pl,alive=rows.filter(p=>!actor(p).out).length,done=Number(a.done||0);
 const status=(label,value)=>`<span><small>${label}</small><b>${value}</b></span>`;
 const stage=status(dual("Manches","الجولات"),done+" / "+Number(a.n||0));
 const info={
  1:()=>status(dual("Dégâts cumulés","الضرر المتراكم"),Number(a.value||0)+" / "+Number(a.target||0)),
  2:()=>status(dual("Joueurs sortis","خرجوا"),rows.filter(p=>actor(p).place).length+" / "+rows.length),
  3:()=>status(dual("Fusibles restants","الفرص المتبقية"),Number(a.value||0)+" / 3"),
  4:()=>status(dual("Duel","المواجهة"),rows.length+" / 2"),
  5:()=>status(dual("Survivants","الناجون"),alive+" / "+rows.length),
  6:()=>status(dual("En jeu","في الساحة"),alive+" / "+rows.length),
  7:()=>status(dual("Tour","المرحلة"),a.cup?.champion!=null?"🏆":a.cup?.round===1?dual("Finale","النهائي"):dual("Qualification","التأهل")),
  8:()=>status(dual("Multiplicateur","مضاعف النقاط"),"×"+Number(a.factor||1))
 };
 return `<div class="arenaStatus">${stage}${info[a.m]?.()||""}</div>`;
}
const pctArena=n=>Math.min(100,Math.max(0,n));
const lineup=st=>st.pl.slice().sort((p,q)=>actor(p).join-actor(q).join);
function volcanicGuardian(){
 const half=`<g stroke-linejoin="round" stroke="#130f20" stroke-width="4">
 <path fill="#2b2841" d="M0 72 54 43 97 52 128 16 125 68 157 55 146 109 110 147 69 116 53 166 0 176Z"/>
 <path fill="#655269" d="M53 54 96 52 126 20 112 72 82 91 53 84Z"/>
 <path fill="#423956" d="M78 96 111 77 149 60 126 105 103 114Z"/>
 <path fill="#17152a" d="M4 84 69 97 56 138 39 163 0 178Z"/>
 <g class="gFist"><path fill="#433750" d="M95 102 132 90 158 112 170 160 145 181 90 176 81 146Z"/>
 <path fill="#776076" d="M91 124 131 98 153 115 109 143Z"/>
 <path fill="#211c35" d="M88 143 166 130 171 161 146 185 93 175Z"/>
 <path stroke="#ff7841" stroke-width="5" fill="none" d="M100 142 116 154 110 176M146 134 135 149 144 167"/>
 <path fill="#ffcc85" d="M91 151 113 169 94 201 81 183ZM119 161 136 177 118 205 110 183ZM146 154 164 164 149 190 138 181Z"/></g></g>`;
 const head=`<path fill="#302842" stroke="#100d1e" stroke-width="4" d="M0 16 47 17 71 41 51 82 0 114Z"/>
 <path fill="#856077" d="M3 18 45 19 62 41 34 33 6 53Z"/>
 <path fill="#312036" stroke="#160f21" stroke-width="5" d="M37 30Q98 23 90-48Q129 22 58 62Z"/>
 <path fill="#ef764d" d="M55 32Q94 14 94-30Q111 18 60 45Z"/>
 <path fill="#ff5522" d="M6 64 59 41 49 64 19 77Z"/><path fill="#fff196" d="M13 65 50 50 38 65 22 70Z"/>
 <path fill="#160f21" d="M0 82 47 74 24 104 0 108Z"/><path fill="#ffd28f" d="M11 81 28 78 22 94ZM32 78 44 76 34 87Z"/>`;
 const mirror=s=>s+`<g transform="scale(-1 1)">${s}</g>`;
 return `<g transform="translate(400 93)"><g class="monster"><g class="breath">${mirror(half)}
 <g class="gHead">${mirror(head)}<path fill="#ffab51" d="M0 1 15 26 0 49-15 26Z"/><path fill="#fffabc" d="M0 12 6 25 0 36-6 25Z"/></g>
 <path class="coreGem" fill="#ff4c15" stroke="#ffbc40" stroke-width="5" d="M0 111 34 128 0 166-34 128Z"/><path fill="white" d="M0 121 16 131 0 151-16 131Z"/>
 </g></g></g>`
}
function bossScene(st,me,opts){
 const a=st.quest,team=lineup(st).filter(p=>!p[7]),dead=won(a);
 const columns=Math.max(1,Math.min(team.length,Math.max(8,Math.ceil(Math.sqrt(team.length*5)))));
 const rows=Math.ceil(team.length/columns),size=Math.min(92,705/columns,175/rows);
 const shooting=st.ph==="rev"&&!a.poll;
 let rays="",squad="";
 team.forEach((p,i)=>{
  const j=i%columns,qty=Math.min(columns,team.length-Math.floor(i/columns)*columns);
  const x=400+(j-(qty-1)/2)*Math.min(110,740/columns),y=439-(rows-1-Math.floor(i/columns))*size-size*.52;
  const hit=actor(p).hit||0,color=["#64faff","#ffce59","#b69aff","#7bff94"][i%4];
  if(hit&&shooting){
   rays+=`<g class="ray" style="--lag:${.35+i/Math.max(1,team.length)*.9}s;--bolt:${color}"><path d="M${x} ${y} L400 225" stroke="${color}" stroke-width="7"/><path d="M${x} ${y} L400 225" stroke="white" stroke-width="2"/><circle cx="${x}" cy="${y}" r="8" fill="white"/></g>`
  }
  const royal=safeRoyal(actor(p).royal);
  const halo=royal?["#ffdd76","#74ffe0","#efafff"][royal[0]]:color;
  squad+=`<g transform="translate(${x} ${y})">${royal?`<circle fill="#170e3670" stroke="${halo}" stroke-dasharray="12 4" stroke-width="4" r="${size*.53}"/><path transform="translate(0 ${-size*.51}) scale(${size/130})" fill="${halo}" stroke="#3b1532" stroke-width="2" d="M-20 2-25-20-10-12 0-28 10-12 25-20 20 2Z"/>`:""}<ellipse cy="${size*.43}" rx="${size*.43}" ry="${size*.1}" fill="#100d24bb" stroke="${halo}" stroke-width="2"/>
   <g transform="translate(${-size/2} ${-size/2}) scale(${size/130})">${opts.lite&&!royal&&!isRoyalAvatar(arenaAvatarId(p))?`<rect x="21" y="26" width="78" height="84" rx="25" fill="${arenaAv(p).c}" stroke="${arenaAv(p).d}" stroke-width="6"/><path d="M42 57v12m36-12v12 M43 87q17 12 34 0" fill="none" stroke="#111a32" stroke-linecap="round" stroke-width="7"/>`:charInner(arenaAvatarId(p),hit?"fire":"idle")}</g></g>`
 });
 const life=bossLife(a),prior=Math.max(1,a.target-a.value+(a.strike||0));
 return `<div class="volcano ${shooting&&a.strike?"impacted":""} ${dead?"slain":""}">
 <svg viewBox="0 0 800 450" class="battleSVG" role="img" aria-label="${dual("Gardien du volcan","حارس البركان")}">
 <ellipse cx="400" cy="283" rx="170" ry="20" fill="#110a15bb"/>${volcanicGuardian()}${squad}${rays}
 ${a.strike&&shooting?`<circle class="impactWave" cx="400" cy="225" r="93" fill="none" stroke="#ffdf8e" stroke-width="9"/>`:""}
 </svg>
 <div class="bossMeter"><span>IGNAR　·　${life} / ${Number(a.target)} PV</span><div><i style="--before:${pctArena(prior/a.target*100)}%;width:${pctArena(life/a.target*100)}%"></i></div></div>
 <div class="bossDamage">${a.final?(dead?dual("Gardien vaincu !","هُزم الحارس!"):dual("Le gardien résiste","صمد الحارس")):a.value>=a.target?dual("Bouclier actif jusqu’à la fin","الدرع صامد حتى النهاية"):"−"+Number(a.strike||0)}　·　${dual("Dégâts","الضرر")} ${Number(a.value)}</div>
 </div><div class="dmgList">${team.map(p=>`<span class="${p[0]===me?"mine":""}">${actorName(p)} <b>+${Number(actor(p).hit||0)}</b>　∑ ${Number(actor(p).damage||0)}</span>`).join("")}</div>`
}
function escapeScene(st,me,opts){
 const team=lineup(st),mine=team.find(p=>p[0]===me);
 const watch=mine&&actor(mine).place,view=mine&&!watch?[mine]:team;
 const cols=Math.max(1,Math.ceil(Math.sqrt(view.length)));
 const focus=view.indexOf(mine);
 const origin=watch?((focus%cols+.5)*100/cols)+"% "+((Math.floor(focus/cols)+.5)*100/Math.ceil(view.length/cols))+"%":"center";
 const tools=["🗝️","🧭","🧩","🔎","📜","💎","⚙️","🔦"];
 return `${watch?`<b class="escapedNote">#${Number(actor(mine).place)} · ${dual("Sortie réussie · Spectateur","خرجت بنجاح · وضع المشاهدة")}</b>`:""}
 <div class="chambers ${watch&&actor(mine).loot&&st.ph==="rev"?"pullback":""}" style="--columns:${cols};transform-origin:${origin};--zoom:${Math.min(6,cols)}">
 ${view.map(p=>{
  const r=actor(p),status=r.place?"#"+Number(r.place)+" ✓":!r.online?"○":st.ph==="q"?(p[6]?"✓":"…"):r.loot?"＋":"—";
  return `<article class="chamber ${r.place?"freed":""} ${r.place&&(!r.loot||st.ph!=="rev")?"alreadyOut":""} ${p[0]===me?"mine":""}"><header>${actorName(p)}<b>${status}</b></header>
  <div class="portal"><i></i></div><div class="prisoner" style="--walk:${(r.keys||0)/st.quest.target*27}%">${avatarInScene(p,r.loot?"happy":"think",opts.lite&&p[0]!==me)}</div>
  ${st.ph==="rev"&&r.loot?`<span class="treasure">${tools[(r.keys-1)%tools.length]}</span>`:""}
  <footer>${Array.from({length:Math.min(5,r.keys||0)},(_,j)=>tools[(r.keys-Math.min(5,r.keys)+j)%tools.length]).join("")} <b>${Number(r.keys||0)}/${Number(st.quest.target)}</b></footer></article>`
 }).join("")}</div>`
}
function watchRooms(st){
 VIEW=st.ph==="q"?"pq":"prev";stopSpeak();
 app.innerHTML=playerHeader()+`<main class="wrap">${landscape(st.quest)}<h2>${esc(qOf(st)?.q)}</h2>${arenaHTML(st,P.me)}${st.ph==="rev"&&qOf(st)?.type!=="poll"?answerHTML(qOf(st)):""}${P.mode==="solo"&&st.ph==="rev"?'<button class="btn" id="nx">▶</button>':""}</main>`;
 bindBar();if($("#nx"))$("#nx").onclick=()=>P.engine.next()
}
function updateFuse(s){
 for(const d of document.querySelectorAll("[data-fuse]")){
  if(d.dataset.fuse===String(s))continue;
  d.dataset.fuse=s;d.textContent="00:"+String(s).padStart(2,"0");d.closest(".reactor")?.classList.toggle("urgent",s<=5)
 }
}
function bombScene(st){
 const a=st.quest,detonate=st.ph==="rev"&&a.lost;
 return `<div class="reactor ${detonate?"blast":""}"><div class="device">
 <i></i><i></i><i></i><b ${st.ph==="q"?"data-fuse":""}>${st.ph==="q"?"00:"+st.T:a.value===0?"BOOM":a.lost?"−1":st.ph==="lobby"?"00:30":"SAFE"}</b>
 <div>${[0,1,2].map(i=>`<span class="${i<a.value?"charged":""}"></span>`).join("")}</div></div>
 <strong>${a.value===0?dual("Explosion","انفجار"):a.final?dual("Désamorcée","تم التفكيك"):dual("Fusibles","المصاهر")+" "+a.value+"/3"}</strong></div>`
}
function faceoff(st,me,opts){
 const duel=st.quest.m===4;
 const people=lineup(st).slice(0,2);
 return `<div class="faceoff">${[0,1].map(i=>{
  const p=people[i];if(!p)return '<div>…</div>';
  const r=actor(p);
  return `<div class="${r.out?"out":""}">${actorName(p)}${avatarInScene(p,p[5]===2?"happy":st.ph==="rev"?"sad":"idle",opts.lite)}<strong>${duel?(r.rounds||0)+"　·　"+p[3]+" pts":"♥".repeat(r.lives)+"♡".repeat(3-r.lives)}</strong></div>`
 }).join(`<b>${duel?"VS":"+"}</b>`)}</div>${duel&&st.quest.final&&st.pl.length?"🏆 "+actorName(st.pl[0]):""}${st.quest.final&&!duel?`<b>${st.quest.value===2?dual("Duo sauvé !","نجوتما معاً!"):dual("Le duo est tombé","لم ينجُ الثنائي")}</b>`:""}`
}
function royaleScene(st,me,opts){
 const remaining=st.pl.filter(p=>!actor(p).out);
 const result=st.ph==="lobby"?"":remaining.length===1?"🏆 "+actorName(remaining[0]):remaining.length?dual("En jeu","في الساحة")+" · "+remaining.length:dual("Aucun survivant","لم ينجُ أحد");
 return `<strong>${result}</strong><div class="invasion">${lineup(st).map(p=>{
  const out=actor(p).out,beam=out===st.quest.done&&out&&!st.quest.poll&&st.ph==="rev";
  return `<div class="${beam?"abduct":out?"out":""}">${beam?'<i class="saucer"></i>':""}${avatarInScene(p,out?"sad":"happy",opts.lite&&p[0]!==me)}${actorName(p)}</div>`
 }).join("")}</div>`
}
function cupScene(st){
 const c=st.quest.cup;if(!c)return '<b>'+dual("Tirage au lancement","القرعة عند البداية")+"</b>";
 const stages=c.stages.slice();
 if(stages[0].length===2&&stages.length===1)stages.push([[null,null]]);
 const side=(t,i)=>{
  const win=c.wins[i]?.winners.includes(t);
  if(t==null)return `<div class="bye">${i===0?dual("Exempt","إعفاء"):dual("À décider","في الانتظار")}</div>`;
  const team=st.pl.filter(p=>p[20]===t);
  return `<div class="${win?"winner":""}"><i style="background:${TEAMS[t].c}"></i>${TEAMS[t].n}<b>${Number((c.wins[i]?.scores||c.points)[t])}</b></div><small>${team.map(actorName).join(" · ")}</small>`
 };
 return `<div class="cup">${stages.map((stage,i)=>`<div><h4>${stage.length>1?dual("Demi-finales","نصف النهائي"):dual("Finale","النهائي")}</h4>${stage.map(pair=>`<section>${pair.map(t=>side(t,i)).join("")}</section>`).join("")}</div>`).join("")}
 <strong>${c.champion!=null?"🏆 "+TEAMS[c.champion].n:"🏆"}</strong></div>`
}
function wheelScene(st){
 const factor=Number(st.quest.factor)||1;
 return `<div class="spinner"><div class="dialSpin" style="--turn:${1440-(factor-1)*120}deg"><b>×1</b><b>×2</b><b>×3</b></div></div><b>×${factor} pts</b>`
}
function arenaHTML(st,me,small=false){
 const a=st.quest;if(!Number.isInteger(a?.m)||!Array.isArray(st.pl))return "";
 const scene=[null,bossScene,escapeScene,bombScene,faceoff,faceoff,royaleScene,cupScene,wheelScene][a.m];
 if(!scene)return "";
 const phase=["lobby","q","rev","end"].includes(st.ph)?st.ph:"lobby";
 const opts=arenaPresentation(st,me,small);
 // During questions keep the answer UI primary on the phone.
 if(opts.compact&&st.ph==="q"&&a.m!==2&&a.m!==3)return `<section class="arena mode${a.m} miniArena arenaCompact" data-phase="q">${arenaStatus(st)}</section>`;
 return `<section class="arena mode${a.m} ${small?"miniArena":""} ${opts.lite?"arenaLite":""} ${opts.crowded?"arenaCrowded":""} ${opts.reduced?"arenaQuiet":""}" data-phase="${phase}">${arenaStatus(st)}${scene(st,me,opts)}</section>`
}
let activeCinemaClose=null;
function showCinema(el,st,me){
 const prefs=arenaPreferences();
 // Keep the correction immediately available when motion is reduced or hardware/network are weak.
 // Every user may still replay the full scene explicitly.
 const show=()=>{
  if(!el.isConnected)return;
  activeCinemaClose?.();
  const previous=document.activeElement;
  const box=document.createElement("div");box.className=`cinema${prefs.reduced||prefs.weak?" cinemaQuiet":""}`;box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label",dual("Scène de correction","مشهد التصحيح"));
  box.innerHTML=`<div><header><b>${worlds()[st.quest.m][0]} · ${st.qi+1}/${st.n}</b><button>${dual("Correction","التصحيح")}　✕</button></header>${arenaHTML(st,me)}</div>`;
  let dismiss,sound;
  const close=()=>{clearTimeout(dismiss);clearTimeout(sound);box.remove();if(activeCinemaClose===close)activeCinemaClose=null;if(previous?.isConnected)previous.focus?.()};
  activeCinemaClose=close;
  box.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();close()}else if(e.key==="Tab"){e.preventDefault();box.querySelector("button")?.focus()}});
  $(".cd")?.remove();app.append(box);box.querySelector("button").onclick=close;box.querySelector("button").focus();
  dismiss=setTimeout(close,st.quest.final?6000:4400);
  if(!prefs.reduced&&!prefs.weak&&st.quest.m===1&&st.quest.strike)sound=setTimeout(()=>{if(box.isConnected)Snd.good()},1050)
 };
 const replay=document.createElement("button");replay.className="sbtn replay";replay.textContent=dual("↻ Revoir la scène","↻ إعادة المشهد");replay.onclick=show;el.append(replay);
 if(!prefs.reduced&&!prefs.weak&&!(prefs.narrow&&me!=null))show()
}
