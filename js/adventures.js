// Shared objectives are scored once on the host, independently of individual points.
const dual=(fr,ar)=>LANG==="ar"?ar:fr;
function worlds(){return [
 ["Montagne",dual("Course aux points","سباق النقاط")],
 ["Boss Battle",dual("Ensemble, retirez tous les PV du gardien. Objectif : 70 % de réussite.","اهزموا الحارس معاً بمعدل نجاح 70٪.")],
 ["Escape Room",dual("Gagnez une clé par question réussie à 50 %. Collectez les deux tiers des clés et déchiffrez la porte finale.","كل سؤال بنسبة نجاح 50٪ يمنح مفتاحاً. اجمعوا ثلثي المفاتيح وفكوا رمز الباب.")],
 ["Bomb Mode",dual("Trois fusibles. Sous 50 % de réussite, un fusible saute. Le temps se réduit à chaque zone.","ثلاث فرص. تفقدون فرصة تحت 50٪. يقل الوقت في كل منطقة.")],
 ["Duel",dual("Deux adversaires. Le meilleur score de chaque manche gagne un point.","لاعبان. نقطة للفائز بكل جولة.")],
 ["Survival",dual("Trois vies chacun. À zéro, les réponses restent possibles pour réviser, sans points.","ثلاثة قلوب لكل لاعب. بعد نفادها يمكنك المراجعة دون نقاط.")],
 ["Battle Royale",dual("À chaque étape, les derniers sortent de la course et continuent en entraînement.","في كل مرحلة يخرج المتأخرون ويواصلون للتدريب.")],
 ["Tournoi",dual("Deux à quatre équipes. La meilleure moyenne gagne chaque manche.","من فريقين إلى أربعة، يفوز صاحب أعلى معدل في كل جولة.")],
 ["Lucky Wheel",dual("Questions mélangées. La roue multiplie les points de chaque manche.","أسئلة عشوائية وعجلة تضاعف نقاط كل جولة.")]]}
function modePicker(solo=false){return '<fieldset class="quests"><legend>'+dual("Choisir un univers","اختر عالم اللعبة")+'</legend>'+worlds().map(([name,hint],i)=>solo&&i===7?"":(i===4?'<details class="moreWorlds"><summary>'+dual("Autres modes","أوضاع أخرى")+'</summary><div class="quests">':'')+`<label class="world w${i}"><input type="radio" name="world" value="${i}" ${i?'':'checked'}><b>${name}</b><small>${hint}</small></label>`).join("")+'</div></details></fieldset>'}
function selectedWorld(){return Number(document.querySelector('[name=world]:checked')?.value)||0}
function mission(e,m){
 const n=e.sel.filter(id=>QBY[id].type!=="poll").length;
 if(!m||!n)return null;
 if(m>=4)return {m,n,done:0,value:0,target:n,factor:1,board:[]};
 return {m,n,done:0,value:m===3?3:0,target:m===1?Math.ceil(n*70):m===2?Math.ceil(n*2/3):3,code:Math.floor(100+Math.random()*800)}
}
function zone(a){return Math.min(2,Math.floor(a.done*3/a.n))}
function progressMission(e){
 const a=e.quest;if(!a||e.q().type==="poll")return;
 if(a.m>=4)return competitiveRound(e,a);
 const humans=e.ranking().filter(p=>!p.bot&&(p.online||p.ans[e.qi]));
 const rate=humans.reduce((v,p)=>v+p.lastQual,0)/Math.max(1,humans.length);
 a.done++;
 a.value=Math.min(a.target,Math.max(0,a.value+(a.m===1?Math.round(rate*100):a.m===2?Number(rate>=.5):-Number(rate<.5))));
}
function won(a){if(a.m>=4)return false;return a.m===3?a.value>0:a.value>=a.target}
function landscape(a,end=false,compact=false){
 if(!a||![1,2,3,4,5,6,7,8].includes(a.m)||![a.done,a.value,a.n,a.target].every(Number.isFinite)||a.n<=0)return "";
 if(a.m>=4)return competitiveView(a,compact,end);
 const {m,n,done,value,target}=a;
 const z=zone(a),loc=[[],["Cendres","Caldeira","Citadelle"],["Jungle","Crypte","Sanctuaire"],["Quais","Centrale","Réacteur"]][m][z];
 const label=[null,"♥ "+(target-value)+" PV","⚿ "+value+" / "+target,"⚡ "+value+" / 3"][m];
 const count=Math.min(n,7),step=Math.floor(done*count/n);
 const track=Array.from({length:count},(_,i)=>`<circle cx="${30+i*440/Math.max(1,count-1)}" cy="${52+22*Math.sin(i*2)}" r="15" fill="${i<step?'#5ffbd1':i===step?'#ffbf41':'#25253c'}" stroke="white" stroke-width="3"/>`).join("");
 return `<section class="world w${m} journey ${compact?'mini':''}" aria-live="polite"><b>${worlds()[m][0]} · ${loc} ${done}/${n}</b><strong>${label}</strong>
 ${compact?'':`<svg viewBox="0 0 500 100" aria-hidden="true"><polyline fill="none" stroke="white" stroke-dasharray="6 6" stroke-width="4" points="${Array.from({length:count},(_,i)=>[30+i*440/Math.max(1,count-1),52+22*Math.sin(i*2)].join(',')).join(' ')}"/>${track}</svg>
 <meter min="0" max="${target}" value="${m===1?target-value:value}"></meter>
 <small>${end?(won(a)?dual("Mission réussie !","نجحتم في المهمة!"):dual("Mission échouée","فشلت المهمة")):worlds()[m][1]}</small>`}</section>`
}
function terrain(el,st,big=false){
 if(!st.quest)return Mountain(el,{big});
 el.innerHTML=landscape(st.quest,st.ph==="end");
 return {update(){},effect(){}}
}
function advanceQuest(e){
 const a=e.quest;
 if(a?.m!==2||e.qi+1<e.sel.length||!won(a))return e.next();
 const d=document.createElement("dialog");d.className="vault";
 const digits=String(a.code).split("").map(Number);
 d.innerHTML=`<form><h2>${dual("La dernière porte","الباب الأخير")}</h2><p dir="ltr">◆ = ${digits[0]+3} − 3　 ● = ${digits[1]+2} − 2　 ▲ = ${digits[2]+1} − 1</p><label dir="ltr">● ▲ ◆ <input required pattern="[0-9]{3}" maxlength="3" inputmode="numeric" placeholder="000"></label><button class="btn">${dual("Ouvrir","افتح")}</button><p role="alert"></p></form>`;
 document.body.append(d);d.onclose=()=>d.remove();d.showModal();
 d.querySelector("form").onsubmit=ev=>{ev.preventDefault();if(d.querySelector("input").value!==[digits[1],digits[2],digits[0]].join("")){d.querySelector("[role=alert]").textContent=dual("Réessaie","حاول مجدداً");return}d.close();e.next()}
}
// Eliminated players retain access to every question and correction.
function competitiveRound(e,a){
 a.done++;
 const players=e.ranking();
 if(a.m===4||a.m===7){
  const groups=a.m===4?players.map(p=>[p]):TEAMS.slice(0,e.teams).map((_,i)=>players.filter(p=>p.team===i));
  const scores=groups.map(g=>g.reduce((s,p)=>s+p.last,0)/Math.max(1,g.length));
  const top=Math.max(...scores);
  groups.forEach((g,i)=>g.forEach(p=>p.rounds=(p.rounds||0)+Number(scores[i]===top&&top>0)));
  if(a.m===7){
   a.board=groups.map((g,i)=>[TEAMS[i].n,g[0]?.rounds||0]).sort((x,y)=>y[1]-x[1]);
   return
  }
 }
 if(a.m===5)for(const p of players){
  p.lives=Math.max(0,(p.lives??3)-Number(p.ok!==2));
  if(!p.lives&&!p.out)p.out=a.done
 }
 if(a.m===6){
  const keep=Math.max(1,Math.ceil(players.length*(1-a.done/a.n)));
  players.filter(p=>!p.out).slice(keep).forEach(p=>p.out=a.done)
 }
 a.board=e.ranking().slice(0,5).map(p=>[p.n,a.m===5?"♥ "+p.lives:a.m===6?(p.out?"×":"✓"):a.m===4?p.rounds:p.score]);
 a.value=players.filter(p=>!p.out).length
}
function competitiveView(a,compact,end){
 const [name,hint]=worlds()[a.m];
 const wheel=a.m===8?`<strong><i class="spinPlus"></i> ×${Number(a.factor)||1}</strong>`:"";
 const rows=Array.isArray(a.board)?a.board.slice(0,5).map(row=>`<span>${esc(row?.[0])} · ${esc(row?.[1])}</span>`).join(""):"";
 return `<section class="world journey league ${compact?'mini':''}"><b>${name} · ${a.done}/${a.n}</b>${wheel}${compact?'':`<div class="tools">${rows}</div><small>${end?dual("Classement final","الترتيب النهائي"):hint}</small>`}</section>`
}
