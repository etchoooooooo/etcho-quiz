// Shared objectives are scored once on the host, independently of individual points.
const dual=(fr,ar)=>LANG==="ar"?ar:fr;
function worlds(){return [
 ["Montagne",dual("Course aux points","سباق النقاط")],
 ["Boss Battle",dual("Visez 70 % ensemble. Le bouclier du gardien ne tombe qu’à la dernière réponse.","اهزموا الحارس بمعدل 70٪. يسقط درعه بعد آخر سؤال.")],
 ["Escape Room",dual("Une bonne réponse, un objet. Trouve deux tiers des objets pour sortir et observer les autres.","كل جواب صحيح يمنحك أداة. اجمع الثلثين واخرج لمشاهدة البقية.")],
 ["Bomb Mode",dual("Trois fusibles. Sous 50 % de réussite, un fusible saute. Le temps se réduit à chaque zone.","ثلاث فرص. تفقدون فرصة تحت 50٪. يقل الوقت في كل منطقة.")],
 ["Duel",dual("Deux adversaires. Le meilleur score de chaque manche gagne un point.","لاعبان. نقطة للفائز بكل جولة.")],
 ["Survival",dual("Deux joueurs, trois vies chacun. À zéro, les réponses restent possibles pour réviser, sans points.","لاعبان، ثلاثة قلوب لكل لاعب. بعد نفادها يمكنك المراجعة دون نقاط.")],
 ["Battle Royale",dual("Une erreur et la soucoupe t’emporte. Le dernier en piste gagne.","من يخطئ تأخذه المركبة. آخر لاعب يفوز.")],
 ["Tournoi",dual("2 à 4 équipes. Demi-finales puis finale à la moyenne des points. Égalité départagée par la tête de série.","من فريقين إلى أربعة. نصف نهائي ثم نهائي بمعدل النقاط. التعادل يحسمه ترتيب القرعة.")],
 ["Lucky Wheel",dual("Questions mélangées. La roue multiplie les points de chaque manche.","أسئلة عشوائية وعجلة تضاعف نقاط كل جولة.")]]}
function modePicker(solo=false){return '<fieldset class="quests"><legend>'+dual("Choisir un univers","اختر عالم اللعبة")+'</legend>'+worlds().map(([name,hint],i)=>solo&&i===7?"":(i===4?'<details class="moreWorlds"><summary>'+dual("Autres modes","أوضاع أخرى")+'</summary><div class="quests">':'')+`<label class="world w${i}"><input type="radio" name="world" value="${i}" ${i?'':'checked'}><b>${name}</b><small>${hint}</small></label>`).join("")+'</div></details></fieldset>'}
function selectedWorld(){return Number(document.querySelector('[name=world]:checked')?.value)||0}

// All progression is decided by the quiz engine, then sent in the same snapshot as the correction.
function mission(e,m){
 const n=e.sel.filter(id=>QBY[id].type!=="poll").length;
 if(!m||!n)return null;
 return {m,n,done:0,value:m===3?3:0,target:m===1?70*n:m===2?Math.ceil(2*n/3):m===3?3:n,factor:1,final:false}
}
function zone(a){return Math.min(2,Math.floor(a.done*3/a.n))}
function startContest(e){
 const a=e.quest;if(!a)return;
 if(a.m===7){
  // Seed four teams as 1v4 and 2v3. Three teams get one bye.
  const entrants=[...new Set([...e.players.values()].filter(p=>p.online).map(p=>p.team))].sort();
  const semis=entrants.length>2&&a.n>1;
  a.cut=semis?Math.floor(a.n/2):a.n;
  a.cup={round:semis?0:1,stages:[semis?[[entrants[0],entrants[3]??null],[entrants[1],entrants[2]]]:[entrants]],points:[0,0,0,0],wins:[]}
 }
}
function cupRound(e,a,all){
 const c=a.cup;if(!c)return;
 const groups=TEAMS.map((_,i)=>all.filter(p=>p.team===i));
 groups.forEach((g,i)=>{if(g.length)c.points[i]+=Math.round(g.reduce((s,p)=>s+p.last,0)/g.length)});
 if(a.done!==(c.round===0?a.cut:a.n))return;
 const stage=c.stages.at(-1);
 const winners=stage.map(pair=>pair.filter(i=>i!==null).sort((x,y)=>c.points[y]-c.points[x]||x-y)[0]);
 c.wins.push({scores:[...c.points],winners});
 if(c.round===0){
  c.stages.push([winners]);c.points.fill(0);c.round=1;
  for(const p of all)if(!winners.includes(p.team))p.out=a.done
 }else{
  c.champion=winners[0];
  for(const p of all)if(p.team===c.champion)p.rounds=1
 }
}
function progressMission(e){
 const a=e.quest,all=[...e.players.values()];
 a.final=e.qi===e.sel.length-1;a.poll=e.q().type==="poll";
 for(const p of all){p.hit=0;p.loot=false}
 a.strike=0;a.lost=false;
 if(a.poll)return;
 a.done++;
 const humans=all.filter(p=>!p.bot&&(p.online||p.ans[e.qi]));
 const rate=humans.reduce((v,p)=>v+p.lastQual,0)/Math.max(1,humans.length);
 switch(a.m){
  case 1:{
   // 100 damage per perfect class round. Rounding the running sum keeps the individual hits exact.
   let sum=0;
   for(const p of humans){
    sum+=100*p.lastQual/humans.length;
    p.hit=Math.round(sum)-a.strike;p.damage=(p.damage||0)+p.hit;a.strike+=p.hit
   }
   a.value+=a.strike;break
  }
  case 2:{
   const open=all.filter(p=>!p.place&&p.ok===2).sort((x,y)=>x.ans[e.qi].t-y.ans[e.qi].t||x.join-y.join);
   for(const p of open){
    p.keys=(p.keys||0)+1;p.loot=true;
    if(p.keys>=a.target){p.place=++a.value;p.escapeAt=e.qi}
   }
   break
  }
  case 3:
   if(rate<.5&&a.value>0){a.value--;a.lost=true}
   break;
  case 4:{
   const top=Math.max(...all.map(p=>p.last));
   for(const p of all)if(top&&p.last===top)p.rounds=(p.rounds||0)+1;
   break
  }
  case 5:
   for(const p of all){
    if(!p.out&&p.ok!==2)p.lives--;
    if(!p.lives&&!p.out)p.out=a.done
   }
   a.value=all.filter(p=>!p.out).length;break;
  case 6:{
   const active=all.filter(p=>!p.out);
   if(active.length>1)for(const p of active)if(p.ok!==2)p.out=a.done;
   a.value=all.filter(p=>!p.out).length;break
  }
  case 7:cupRound(e,a,all);break;
 }
}
function won(a){return a.m===1?a.final&&a.value>=a.target:a.m===3?a.value>0:false}
function advanceQuest(e){e.next()}
function bossLife(a){return Math.max(a.final?0:1,a.target-a.value)}
function landscape(a,end=false){
 if(!a||!worlds()[a.m])return "";
 const stat=a.m===1?bossLife(a)+" PV":a.m===2?dual("Sorties","خرجوا")+" "+Number(a.value):a.m===3?"⚡ "+Number(a.value)+"/3":a.m===8?"×"+Number(a.factor):"";
 return `<section class="arenaRibbon"><b>${worlds()[a.m][0]}</b><span>${Number(a.done)} / ${Number(a.n)}</span><strong>${stat}</strong></section>`
}
function terrain(el,st,big=false){
 if(!st.quest)return Mountain(el,{big});
 const snapshot=()=>big?st.state(st.players.size):st;
 let rendered="";
 const paint=()=>{const html=arenaHTML(snapshot(),big?null:P.me);if(html!==rendered){el.innerHTML=html;rendered=html}};
 paint();
 if(st.ph==="rev")showCinema(el,snapshot(),big?null:P.me);
 return {update(){if(st.ph==="lobby")paint()},effect(){}}
}
