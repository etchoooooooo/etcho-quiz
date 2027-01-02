/* Etcho Quiz · helpers, sons, confetti, correction, coffres, moteur */
/* ================= HELPERS ================= */
const $ = (s,el=document)=>el.querySelector(s);
const app = $("#app");
const esc = s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const privateLinkId=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>"abcdefghijklmnopqrstuvwxyz234567"[b&31]).join("");
const shuffle = a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clean = s=>String(s||"").replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿]/g,"").trim().slice(0,14);
// prénoms grossiers (français, darija, arabe) : refusés côté élève, remplacés côté formateur
const BAD_WORDS=["putain","pute","salope","connard","connasse","encul","merde","batard","bâtard","nique","niquer","bite","couille","zebi","zeb","zbi","qahba","kahba","9a7ba","zamel","zaml","t9awed","tabon","nik","fdp","pd","con","conne","hmar","7mar","زب","قحبة","زامل","نيك","طبون","حمار"];
function isBadName(n){const s=String(n||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");const w=s.replace(/[^\p{L}\p{N}]+/gu," ").trim();const words=w.split(" ");const flat=w.replace(/ /g,"");
  return BAD_WORDS.some(b=>b.length<=3?words.includes(b)||flat===b:flat.includes(b.normalize("NFD").replace(/[\u0300-\u036f]/g,"")))}
const safeName=n=>isBadName(n)?"Grimpeur "+(10+Math.floor(Math.random()*90)):n;
const now = ()=>Date.now();
function toast(msg,ms=2600){const t=document.createElement("div");t.className="toast";t.setAttribute("role","status");t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),ms)}
function banner(txt){const b=document.createElement("div");b.className="banner";b.innerHTML=`<div>${esc(txt)}</div>`;document.body.appendChild(b);setTimeout(()=>b.remove(),1150)}
function mixColor(set){let c=[255,255,255];for(const k of set){const i=INK[k];c=c.map((v,j)=>Math.round(v*i[j]/255))}return `rgb(${c.join(",")})`}
let VIEW="home";
const ls = {get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

/* ================= SOUND ================= */
// on = son général (bouton 🔊) ; fx = effets ; music = musique de fond ; vol = volume 0..1 (réglages du menu ☰)
const SND_PREF=(()=>{try{return JSON.parse(localStorage.getItem("etcho_sound")||"{}")}catch(e){return {}}})();
const Snd = {ctx:null,on:SND_PREF.on!==false,fx:SND_PREF.fx!==false,music:SND_PREF.music!==false,vol:typeof SND_PREF.vol==="number"?SND_PREF.vol:.8,
  save(){try{localStorage.setItem("etcho_sound",JSON.stringify({on:this.on,fx:this.fx,music:this.music,vol:this.vol}))}catch(e){}},
  init(){if(!this.ctx){try{this.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(this.ctx&&this.ctx.state==="suspended")this.ctx.resume().catch(()=>{})},
  tone(f,d=.12,type="sine",v=.12,delay=0){if(!this.on||!this.fx||!this.vol||!this.ctx)return;try{const t=this.ctx.currentTime+delay;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(Math.max(.0001,v*this.vol),t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+d+.02)}catch(e){}},
  tap(){this.tone(660,.06,"triangle",.08)},
  tick(){this.tone(1000,.04,"square",.04)},
  good(){[523,659,784,1046].forEach((f,i)=>this.tone(f,.16,"triangle",.11,i*.08))},
  bad(){this.tone(220,.25,"sawtooth",.07);this.tone(170,.3,"sawtooth",.06,.12)},
  start(){[392,523,659].forEach((f,i)=>this.tone(f,.14,"triangle",.1,i*.1))},
  win(){[523,659,784,659,784,1046].forEach((f,i)=>this.tone(f,.2,"triangle",.12,i*.13))}
};
document.addEventListener("pointerdown",()=>Snd.init(),{capture:true});

/* ================= MUSIQUE DE FOND (générée, sans fichier) =================
   Boucle en la mineur (la – fa – do – sol) : basse, grosse caisse, charleston, arpège.
   Le tempo monte de 96 à 166 BPM au fil du chrono ; dans les 10 dernières secondes l'arpège monte d'une octave.
   progress() renvoie {f: part du temps écoulée (0→1), left: secondes restantes}. Coupée par le bouton 🔊. */
const Music={timer:null,next:0,step:0,prog:null,out:null,noise:null,
  start(progress){this.stop(true);Snd.init();const ctx=Snd.ctx;if(!ctx)return;this.prog=progress;
    const g=ctx.createGain();g.gain.setValueAtTime(.0001,ctx.currentTime);g.gain.exponentialRampToValueAtTime(Math.max(.0001,.9*Snd.vol),ctx.currentTime+.8);g.connect(ctx.destination);this.out=g;
    if(!this.noise){const b=ctx.createBuffer(1,ctx.sampleRate*.05,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noise=b}
    this.next=ctx.currentTime+.08;this.step=0;this.timer=setInterval(()=>this.tick(),25)},
  stop(fast){if(this.timer){clearInterval(this.timer);this.timer=null}const g=this.out;this.out=null;
    if(g&&Snd.ctx){const t=Snd.ctx.currentTime;try{g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(Math.max(.0001,g.gain.value),t);g.gain.exponentialRampToValueAtTime(.0001,t+(fast?.06:.6))}catch(e){}setTimeout(()=>{try{g.disconnect()}catch(e){}},900)}},
  tick(){const ctx=Snd.ctx;if(!ctx||!this.out)return;let p={f:0,left:60};try{p=this.prog()||p}catch(e){}
    const f=Math.min(1,Math.max(0,p.f)),bpm=96+70*f,dt=60/bpm/2; // croches
    while(this.next<ctx.currentTime+.12){if(Snd.on&&Snd.music&&Snd.vol)this.play(this.step,this.next,p.left);this.next+=dt;this.step++}},
  play(s,t,left){const ctx=Snd.ctx,o=this.out;const hz=m=>440*Math.pow(2,(m-69)/12);
    const CH=[[45,48,52],[41,45,48],[48,52,55],[43,47,50]];const ch=CH[Math.floor(s/8)%4];
    const tone=(m,dur,type,vol,at=t)=>{const os=ctx.createOscillator(),g=ctx.createGain();os.type=type;os.frequency.setValueAtTime(hz(m),at);
      g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+dur);os.connect(g).connect(o);os.start(at);os.stop(at+dur+.02)};
    if(s%4===0){const os=ctx.createOscillator(),g=ctx.createGain();os.frequency.setValueAtTime(130,t);os.frequency.exponentialRampToValueAtTime(42,t+.12); // grosse caisse
      g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.0001,t+.18);os.connect(g).connect(o);os.start(t);os.stop(t+.2);
      tone(ch[0]-12,.28,"triangle",.10)}                                   // basse
    if(s%2===1){const n=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=this.noise;hp.type="highpass";hp.frequency.value=7000; // charleston
      g.gain.setValueAtTime(left<=10?.05:.03,t);g.gain.exponentialRampToValueAtTime(.0001,t+.04);n.connect(hp).connect(g).connect(o);n.start(t)}
    const arp=[0,1,2,1][s%4];const hi=left<=10?12:0;                       // arpège (+1 octave à la fin)
    tone(ch[arp]+12+hi,.16,left<=10?"square":"triangle",left<=10?.028:.04)}};

/* ================= LECTURE À VOIX HAUTE (synthèse vocale du navigateur) ================= */
const canSpeak=()=>"speechSynthesis" in window&&typeof SpeechSynthesisUtterance!=="undefined";
function speakQ(q){if(!canSpeak()||!q)return;const ss=window.speechSynthesis;
  if(ss.speaking){ss.cancel();return} // deuxième appui : arrêter
  let t=q.q;if((q.type==="mcq"||q.type==="poll")&&q.opts)t+=". "+q.opts.map((o,i)=>(i+1)+" : "+o).join(". ");
  const ar=/[\u0600-\u06ff]/.test(t),u=new SpeechSynthesisUtterance(t);u.lang=ar?"ar-SA":"fr-FR";u.rate=.95;u.volume=Math.max(.2,Snd.vol);
  const v=ss.getVoices().find(x=>x.lang&&x.lang.toLowerCase().startsWith(ar?"ar":"fr"));if(v)u.voice=v;ss.speak(u)}
function stopSpeak(){try{if(canSpeak())window.speechSynthesis.cancel()}catch(e){}}

/* ================= CONFETTI ================= */
function confetti(ms=2600){const cv=$("#confetti"),ctx=cv.getContext("2d");cv.width=innerWidth;cv.height=innerHeight;
  const cols=["#F26B1D","#1FA2B3","#F2B31D","#E8483B","#6A4FB6","#1DB46A"];
  const P=Array.from({length:160},()=>({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.5,vx:(Math.random()-.5)*3,vy:2+Math.random()*4,r:Math.random()*6.28,vr:(Math.random()-.5)*.3,c:cols[Math.random()*6|0],w:6+Math.random()*6}));
  const t0=now();(function f(){ctx.clearRect(0,0,cv.width,cv.height);for(const p of P){p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-3,p.w,6);ctx.restore()}
  if(now()-t0<ms)requestAnimationFrame(f);else ctx.clearRect(0,0,cv.width,cv.height)})()}

/* ================= GRADING ================= */
// "Chasse aux erreurs" (errtext) : le paragraphe est découpé en mots ; on retrouve les mots fautifs
// sans tenir compte de la ponctuation ni de la casse.
const errNorm=s=>String(s||"").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu,"");
function errWords(q){return String(q.text||"").split(/\s+/).filter(Boolean)}
function errIdx(q){const ws=errWords(q),used=new Set(),out=[];
  for(const e of (q.errors||[])){const w=errNorm(e.w);if(!w){out.push(-1);continue}
    let k=ws.findIndex((x,i)=>!used.has(i)&&errNorm(x)===w);
    if(k<0)k=ws.findIndex((x,i)=>!used.has(i)&&String(x).split(/['’]/).some(part=>errNorm(part)===w));
    if(k>=0)used.add(k);out.push(k)}
  return out}
// "Réponse libre" (text) : comparaison sans accents, majuscules, ponctuation ni signes diacritiques arabes ;
// une petite faute de frappe est acceptée sur les mots longs.
const txtNorm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g,"").replace(/[\u0623\u0625\u0622]/g,"\u0627").replace(/\u0649/g,"\u064a").replace(/\u0629/g,"\u0647")
  .replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/^(le|la|les|l|un|une|des|du|de|d|the|a|an) /,"").replace(/(^| )\u0627\u0644(?=\p{L}{2})/gu,"$1");
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;let p=Array.from({length:b.length+1},(_,j)=>j);
  for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
function textOk(q,v){const m=txtNorm(v);if(!m)return false;return (q.a||[]).some(x=>{const g=txtNorm(x);if(!g)return false;if(g===m)return true;const d=lev(g,m);return g.length>=10?d<=2:g.length>=5?d<=1:false})}
function validAnswerValue(v){
  return Number.isFinite(v)||typeof v==="boolean"||typeof v==="string"&&v.length<=500||
    Array.isArray(v)&&v.length<=128&&v.every(n=>Number.isInteger(n)&&n>=-1&&n<=10000)
}
function grade(q,v){
  if(v===undefined||v===null)return 0;
  switch(q.type){
    case "mcq": case "tf": return v===q.a?1:0;
    case "order": case "match": {if(!Array.isArray(v))return 0;const n=q.type==="order"?q.items.length:q.pairs.length;let k=0;for(let i=0;i<n;i++)if(v[i]===i)k++;return k/n}
    case "mix": return String(v).split("").sort().join("")===q.target.split("").sort().join("")?1:0;
    case "slider": {const d=Math.abs(Number(v)-q.a);if(!isFinite(d))return 0;if(d<=q.tol)return 1;return Math.max(0,1-(d-q.tol)/120)}
    case "tfset": {if(!Array.isArray(v))return 0;let k=0;q.st.forEach((s,i)=>{if(v[i]===(s[1]?1:0))k++});return k/q.st.length}
    case "sort": {if(!Array.isArray(v))return 0;let k=0;q.items.forEach((it,i)=>{if(v[i]===it[1])k++});return k/q.items.length}
    case "spot": {if(!Array.isArray(v))return 0;const errs=q.zones.filter(z=>z.err).length;const sel=[...new Set(v)].slice(0,errs);return sel.filter(i=>q.zones[i]&&q.zones[i].err).length/errs}
    case "zoom": return v===1?1:0;
    case "text": return textOk(q,v)?1:0;
    case "poll": return 0;
    case "num": return Number(v)===q.a?1:0;
    case "angle": {let d=Math.abs(((Number(v)-q.a)%180+180)%180);if(!isFinite(d))return 0;d=Math.min(d,180-d);if(d<=q.tol)return 1;return Math.max(0,1-(d-q.tol)/30)}
    case "word": {const w=String(v);let k=0;for(let i=0;i<q.word.length;i++)if(w[i]===q.word[i])k++;return k===q.word.length?1:k/q.word.length*.6}
    case "errtext": {if(!Array.isArray(v))return 0;const bad=new Set(errIdx(q).filter(i=>i>=0));const n=(q.errors||[]).length||3;
      const sel=[...new Set(v.map(Number))].slice(0,n);return sel.filter(i=>bad.has(i)).length/n}
  }return 0}
function points(q,quality,t,T){if(quality<=0)return 0;const sp=Math.max(0,1-t/(T*1000));return Math.round(quality*(600+400*sp))}
function okLevel(quality){return quality>=.999?2:quality>0?1:0}
function randomAnswer(q,good){
  switch(q.type){
    case "mcq": return good?q.a:[0,1,2,3].filter(i=>i!==q.a)[Math.random()*3|0];
    case "order": return good?q.items.map((_,i)=>i):shuffle(q.items.map((_,i)=>i));
    case "match": return good?q.pairs.map((_,i)=>i):shuffle(q.pairs.map((_,i)=>i));
    case "mix": return good?q.target:["CM","MJ","CMJ","C","J"][Math.random()*5|0];
    case "slider": return good?q.a+(Math.random()<.5?0:10):q.a+Math.round((Math.random()-.5)*400/10)*10;
    case "tfset": return q.st.map(s=>good||Math.random()<.6?(s[1]?1:0):(s[1]?0:1));
    case "sort": return q.items.map(it=>good||Math.random()<.55?it[1]:Math.random()*4|0);
    case "spot": return good?q.zones.map((z,i)=>z.err?i:-1).filter(i=>i>=0):shuffle(q.zones.map((_,i)=>i)).slice(0,3);
    case "word": return good?q.word:shuffle(q.word.split("")).join("");
    case "zoom": return good?1:0;
    case "text": return good?q.a[0]:["?","je ne sais pas",q.a[0].slice(0,2)][Math.random()*3|0];
    case "poll": return Math.random()*q.opts.length|0;
    case "num": return good?q.a:q.a+[-44,12,100,-128][Math.random()*4|0];
    case "angle": return good?q.a+[-3,0,2][Math.random()*3|0]:[105,75,90,0,15][Math.random()*5|0];
    case "errtext": {const bad=errIdx(q).filter(i=>i>=0);return good?bad:shuffle(errWords(q).map((_,i)=>i)).slice(0,bad.length||3)}
  }}

/* ================= CHESTS & POWER-UPS ================= */
// chest tier grows with the streak heat: wood → silver → gold → legendary
const TIERS=[
  {n:"Coffre en bois",cls:"t0",m:1,  tab:[["gold",28],["jet",14],["shield",13],["aval",15],["steal",13],["joker",7],["rien",10]]},
  {n:"Coffre d'argent",cls:"t1",m:1.5,tab:[["gold",30],["jet",18],["shield",14],["aval",15],["steal",14],["joker",9]]},
  {n:"Coffre d'or",cls:"t2",m:2,  tab:[["gold",26],["jet3",14],["shield",12],["aval",14],["steal",14],["tele",12],["joker",8]]},
  {n:"Coffre légendaire",cls:"t3",m:2.5,tab:[["gold",18],["tele",24],["storm",20],["jet3",18],["steal",20]]}];
const tierOf=streak=>{const h=heatLvl(streak);return h>=5?3:h>=4?2:h>=2?1:0};
const CHEST_INFO={gold:["💰","Pépite d'or"],jet:["🚀","Jetpack ×2"],jet3:["🚀","Super jetpack ×3"],shield:["🛡️","Bouclier"],aval:["🌨️","Avalanche"],steal:["🪝","Grappin"],rien:["🪨","Caillou"],tele:["🚡","Téléphérique"],storm:["⛈️","Tempête"],joker:["💡","Joker"]};
function drawChest(tier){const tab=TIERS[tier].tab;let r=Math.random()*tab.reduce((a,c)=>a+c[1],0);for(const [c,w] of tab){if((r-=w)<0)return c}return "gold"}
function chestText(code,v,t,blocked,who){const me=who==="tu";
  switch(code){
    case "gold": return me?`+${v} points !`:`${who} trouve une pépite : +${v}`;
    case "jet": return me?"Ta prochaine bonne réponse comptera double !":`${who} s'équipe d'un jetpack (×2 au prochain coup)`;
    case "jet3": return me?"Ta prochaine bonne réponse comptera TRIPLE !":`${who} s'équipe d'un super jetpack (×3 !)`;
    case "shield": return me?"Tu es protégé contre la prochaine attaque.":`${who} se protège avec un bouclier`;
    case "aval": return blocked?(me?`Avalanche sur ${t}… mais son bouclier l'a protégé !`:`${who} déclenche une avalanche… bloquée par le bouclier de ${t} !`):(me?`${t} glisse de ${v} points !`:`${who} déclenche une avalanche sur ${t} : −${v}`);
    case "steal": return blocked?(me?`Grappin sur ${t}… bloqué par son bouclier !`:`Le grappin de ${who} rebondit sur le bouclier de ${t} !`):(me?`Tu prends ${v} points à ${t} !`:`${who} lance un grappin sur ${t} et lui prend ${v}`);
    case "tele": return me?`Le téléphérique te monte de ${v} points !`:`${who} prend le téléphérique : +${v} !`;
    case "storm": return me?`Tempête sur ${t} grimpeur${t>1?"s":""} devant toi (−${v} chacun) !`:`⚡ ${who} déclenche une TEMPÊTE sur ${t} grimpeur${t>1?"s":""} : −${v} chacun !`;
    case "joker": return me?"+1 joker : ton personnage pourra t'aider sur une question !":`${who} gagne un joker`;
    case "rien": return me?"Pas de chance : juste un caillou.":`${who} ouvre un coffre… un caillou !`;
  }return ""}

/* ================= ENGINE (runs on the host, or locally in solo) ================= */
const PRE_MS=3000;
const QUESTION_TIME=60; // durée par défaut d'une question : 1 minute
class Engine{
  constructor(sel,mult=1,code=""){this.sel=sel;this.mult=mult;this.code=code;this.teams=0;this.g=Math.random().toString(36).slice(2,8);
    this.players=new Map();this.qi=-1;this.ph="lobby";this.seq=0;this.deadline=0;this.qstats=[];this.ev=[];this.evSeq=0;this.onChange=()=>{}}
  // fixT : durée identique pour toutes les questions (ex. 60 s) ; sinon durée propre à la question × rythme
  T(){if(this.quest?.m===3)return [30,22,15][zone(this.quest)];return this.fixT?this.fixT:Math.round(QBY[this.sel[this.qi]].t*this.mult)}
  q(){return QBY[this.sel[this.qi]]}
  // question courante envoyée aux élèves quand elle ne fait pas partie du cours intégré (quiz IA)
  cq(){const id=this.sel[this.qi];return this.qi>=0&&this.qi<this.sel.length&&!BUILTIN_IDS.has(id)?QBY[id]:undefined}
  fresh(){return {out:0,place:0,escapeAt:null,loot:false,keys:0,lives:3,hit:0,damage:0,rounds:0,score:0,last:0,ok:0,ans:{},streak:0,best:0,bonus:0,shield:false,jet:0,jetUsed:0,jokers:1,canChest:0,chestTier:0,chestRes:null}}
  addPlayer(id,n,av,bot=false,royal=null,founderBonus=false,avatarVerified=founderBonus){let p=this.players.get(id);founderBonus=founderBonus===true&&!bot;avatarVerified=avatarVerified===true&&!bot;av=allowedAvatar(av,avatarVerified);
    if(!p){for(const [oid,op] of this.players){if(!op.online&&op.n===n&&!op.bot&&!op.royal&&!royal&&!op.founderBonus&&!founderBonus&&!op.avatarVerified&&!avatarVerified){this.players.delete(oid);op.id=id;this.players.set(id,op);p=op;break}}}
    if(!p){p=Object.assign({id,n,av,bot,royal,founderBonus,avatarVerified,online:true,join:now()},this.fresh());p.team=this.teams&&!bot?this.pickTeam():-1;this.players.set(id,p);this.onChange("players")}
    else{const ch=p.n!==n||p.av!==av||!p.online||JSON.stringify(p.royal)!==JSON.stringify(royal)||!!p.founderBonus!==founderBonus||!!p.avatarVerified!==avatarVerified;p.royal=royal;p.founderBonus=founderBonus;p.avatarVerified=avatarVerified;p.n=n;p.av=av;p.online=true;if(ch)this.onChange("players")}
    return p}
  // équipe la moins nombreuse
  pickTeam(){const c=Array(this.teams).fill(0);for(const q of this.players.values())if(q.team>=0&&q.team<this.teams)c[q.team]++;return c.indexOf(Math.min(...c))}
  setOffline(id){const p=this.players.get(id);if(p&&p.online){p.online=false;this.onChange("players")}}
  start(){this.qi=-1;this.ev=[];for(const p of this.players.values())Object.assign(p,this.fresh());startContest(this);this.next()}
  next(){if(this.quest?.m===2&&this.qi>=0){
      const online=[...this.players.values()].filter(p=>p.online);
      if(online.length&&online.every(p=>p.place))return this.end()
    }
    if(this.qi+1>=this.sel.length)return this.end();this.qi++;this.seq++;this.ph="q";
    if(this.quest?.m===8)this.quest.factor=1+Math.floor(Math.random()*3);
    for(const p of this.players.values()){p.canChest=0;p.chestRes=null;p.loot=false;p.hit=0}
    this.deadline=now()+PRE_MS+this.T()*1000+1500;this.qstats[this.qi]={n:0,sum:0,dist:{}};this.onChange("phase")}
  submit(id,seq,v,t,j){if(this.ph!=="q"||seq!==this.seq)return;const p=this.players.get(id);if(!p||p.place||p.ans[this.qi])return;
    // Only accept the simple answer values produced by the classroom widgets.
    if(!validAnswerValue(v)||!Number.isFinite(t))return;
    t=Math.max(0,Math.min(t,this.T()*1000));const used=!!j&&p.jokers>0;if(used)p.jokers--;
    p.ans[this.qi]={v,t,j:used};this.onChange("answer");
    if(this.answeredCount()>=this.activeCount())setTimeout(()=>{if(this.ph==="q"&&this.seq===seq&&!this.paused&&this.answeredCount()>=this.activeCount())this.reveal()},700)}
  answeredCount(){let k=0;for(const p of this.players.values())if(p.ans[this.qi]&&(p.online||p.bot))k++;return k}
  activeCount(){let k=0;for(const p of this.players.values())if(!p.place&&(p.online||p.bot))k++;return Math.max(1,k)}
  reveal(){if(this.ph!=="q")return;this.ph="rev";const q=this.q(),T=this.T(),st=this.qstats[this.qi];this.hot=[];const eligible=this.activeCount();
    for(const p of this.players.values()){if(p.place){p.last=0;p.ok=0;p.lastQual=0;continue}const a=p.ans[this.qi];let qual=0,pts=0;p.jetUsed=0;
      // sondage : pas de bonne réponse, pas de points, la série n'est pas touchée
      if(q.type==="poll"){if(a){st.n++;const key=JSON.stringify(a.v);st.dist[key]=(st.dist[key]||0)+1}
        p.jetUsed=0;p.bonus=0;p.last=0;p.ok=a?3:0;p.lastQual=0;p.lostStreak=0;p.canChest=0;p.chestTier=0;p.chestRes=null;continue}
      if(a){qual=grade(q,a.v);pts=points(q,qual,a.t,T)*(q.dbl?2:1);if(a.j)pts=Math.round(pts*.75);st.n++;st.sum+=qual;const key=JSON.stringify(a.v);
        if(q.type==="slider"||q.type==="num"||q.type==="angle"){st.vals=(st.vals||[]);st.vals.push(Number(a.v))}else st.dist[key]=(st.dist[key]||0)+1;
        if(p.jet&&pts>0){p.jetUsed=p.jet;pts*=p.jet}p.jet=0}
      const ok=okLevel(qual);const before=p.streak;p.streak=ok===2?p.streak+1:0;p.best=Math.max(p.best,p.streak);
      const h=heatLvl(p.streak);const bonus=ok===2?[0,0,100,150,200,300][h]:0;
      const earned=(pts+bonus)*(this.quest?.factor||1),founderExtra=p.founderBonus?earned*.25:0;
      p.bonus=bonus;p.last=p.out?0:Math.round(earned+founderExtra);p.ok=ok;p.score+=p.last;p.lastQual=qual;p.lostStreak=before>=2&&ok!==2?before:0;
      p.canChest=ok>=1&&!(this.quest?.m>=4&&this.quest.m<=7)?this.seq:0;p.chestTier=ok>=1?tierOf(p.streak):0;p.chestRes=null;
      if(ok===2&&(p.streak===3||p.streak===5||p.streak===8))this.hot.push([p.id,p.streak])}
    if(this.quest)progressMission(this);st.total=eligible;if(q.type==="poll")st.sum=st.n;this.onChange("phase")}
  chestPick(id,seq){if(this.ph!=="rev"||seq!==this.seq)return;const p=this.players.get(id);if(!p||p.canChest!==seq||p.chestRes)return;
    const tier=p.chestTier||0,m=TIERS[tier].m;const c=drawChest(tier);const rk=this.ranking();const idx=rk.indexOf(p);const res={c,v:0,t:"",b:0,vid:"",tier};
    const hit=(vic,amount)=>{if(vic.shield){vic.shield=false;return -1}const l=Math.min(amount,vic.score);vic.score-=l;return l};
    if(c==="gold"){res.v=Math.round([100,150,200,250][Math.random()*4|0]*m/10)*10;p.score+=res.v}
    else if(c==="tele"){res.v=Math.round((tier>=3?500:400)/10)*10;p.score+=res.v}
    else if(c==="jet")p.jet=Math.max(p.jet,2);
    else if(c==="jet3")p.jet=3;
    else if(c==="shield")p.shield=true;
    else if(c==="joker")p.jokers=Math.min(3,p.jokers+1);
    else if(c==="storm"){const vics=rk.slice(0,idx);if(!vics.length){res.c="tele";res.v=500;p.score+=500}
      else{res.v=120;let n=0;const ids=[];for(const vc of vics){const r=hit(vc,120);if(r>=0){n++;ids.push(vc.id)}}res.t=String(vics.length);res.vid=vics.map(x=>x.id).join(",")}}
    else if(c==="aval"||c==="steal"){const vic=c==="aval"?rk[idx-1]:rk[0];
      if(!vic||vic===p){res.c="gold";res.v=Math.round(150*m/10)*10;p.score+=res.v}
      else{res.t=vic.n;res.vid=vic.id;
        if(c==="aval"){const r=hit(vic,Math.round(150*m/10)*10);if(r<0)res.b=1;else res.v=r}
        else{const want=Math.min(Math.round(250*m/10)*10,Math.max(50,Math.round(vic.score*.08*m/10)*10));const r=hit(vic,want);if(r<0)res.b=1;else{p.score+=r;res.v=r}}}}
    p.chestRes=res;
    this.ev.push([CHEST_INFO[res.c][0],chestText(res.c,res.v,res.t,res.b,p.n),res.vid,p.id,++this.evSeq,res.c]);if(this.ev.length>8)this.ev.shift();
    this.onChange("chest")}
  chestsOpen(){let a=0,b=0;for(const p of this.players.values())if(p.canChest===this.seq){b++;if(p.chestRes)a++}return [a,b]}
  end(){this.ph="end";this.onChange("phase")}
  tick(){if(this.paused){this.deadline=now()+this.pauseLeft;return}if(this.ph==="q"&&now()>this.deadline)this.reveal()}
  // pause : le chrono est figé (deadline repoussée à chaque tick)
  pause(){if(this.ph!=="q"||this.paused)return;this.paused=1;this.pauseLeft=Math.max(0,this.deadline-now());this.onChange("pause")}
  resume(){if(!this.paused)return;this.paused=0;this.deadline=now()+this.pauseLeft;this.onChange("pause")}
  // exclusion d'un joueur (prénom déplacé…) : il ne peut plus revenir avec la même identité ni le même prénom
  kick(id){const p=this.players.get(id);if(!p)return;this.banned=this.banned||new Set();this.banned.add(id);this.bannedN=this.bannedN||new Set();this.bannedN.add(p.n.toLowerCase());
    this.kicked=(this.kicked||[]).concat([id]).slice(-20);this.players.delete(id);this.onChange("players")}
  isBanned(id,n){return !!((this.banned&&this.banned.has(id))||(this.bannedN&&this.bannedN.has(String(n).toLowerCase())))}
  // sauvegarde / reprise (rechargement de la page du formateur)
  toJSON(){return {quest:this.quest||null,sel:this.sel,mult:this.mult,code:this.code,teams:this.teams,fixT:this.fixT||0,g:this.g,qi:this.qi,ph:this.ph,seq:this.seq,deadline:this.deadline,
    qstats:this.qstats,ev:this.ev,evSeq:this.evSeq,hot:this.hot||[],paused:this.paused||0,pauseLeft:this.pauseLeft||0,locked:!!this.locked,
    banned:[...(this.banned||[])],bannedN:[...(this.bannedN||[])],kicked:this.kicked||[],resultId:this.resultId||null,players:[...this.players.values()]}}
  static fromJSON(o){const e=new Engine(o.sel,o.mult,o.code);
    Object.assign(e,{quest:o.quest||null,teams:o.teams||0,fixT:o.fixT||0,g:o.g,qi:o.qi,ph:o.ph,seq:o.seq,deadline:o.deadline,qstats:o.qstats||[],ev:o.ev||[],evSeq:o.evSeq||0,hot:o.hot||[],
      paused:o.paused||0,pauseLeft:o.pauseLeft||0,locked:!!o.locked,banned:new Set(o.banned||[]),bannedN:new Set(o.bannedN||[]),kicked:o.kicked||[],resultId:o.resultId||null});
    for(const p of o.players||[]){p.online=!!p.bot;p.founderBonus=p.founderBonus===true&&!p.bot;p.avatarVerified=(p.avatarVerified===true||(p.avatarVerified==null&&p.founderBonus))&&!p.bot;p.av=allowedAvatar(p.av,p.avatarVerified);e.players.set(p.id,p)}return e}
  ranking(){return [...this.players.values()].sort((a,b)=>(a.place||Infinity)-(b.place||Infinity)||(b.out||Infinity)-(a.out||Infinity)||(b.rounds||0)-(a.rounds||0)||b.score-a.score||a.join-b.join)}
  state(lim=60){const pl=this.ranking().slice(0,lim).map(p=>{const r=p.chestRes;
      const flags=(p.shield?1:0)|(p.jet?2:0)|(p.canChest===this.seq&&!r?4:0)|(p.jetUsed?8:0);
      return [p.id,p.n,allowedAvatar(p.av,p.avatarVerified===true&&!p.bot),p.score,p.last,p.ok,p.ans[this.qi]?1:0,p.bot?1:0,p.streak,flags,r?r.c:"",r?r.v:0,r?r.t:"",p.bonus,r?r.b:0,p.jet||p.jetUsed,p.jokers,p.chestTier,p.lostStreak||0,p.best,p.team!=null?p.team:-1,
        {lives:p.lives,place:p.place,keys:p.keys,hit:p.hit,damage:p.damage,out:p.out,loot:p.loot,rounds:p.rounds,join:p.join,online:p.online,royal:p.royal||null,founderBonus:!!p.founderBonus,avatarVerified:!!p.avatarVerified}]});
    return {v:3,quest:this.quest||null,c:this.code,g:this.g,tm:this.teams,pz:this.paused?1:0,lk:this.locked?1:0,kk:this.kicked||[],ph:this.ph,qi:this.qi,n:this.sel.length,sel:this.sel,seq:this.seq,T:this.qi>=0?this.T():0,
      left:this.ph==="q"?Math.max(0,this.deadline-now()-1500):0,pl,hot:this.ph==="rev"?(this.hot||[]):[],ev:this.ev.slice(-5).map(e=>[e[0],e[1],e[2],e[4],e[3],e[5]]),cq:this.cq()}}
}
const MAXPTS = n=>n*1500;
/* ================= ÉQUIPES ================= */
const TEAMS=[{n:"Violets",c:"#7C3AED"},{n:"Roses",c:"#DB2777"},{n:"Bleus",c:"#2563EB"},{n:"Oranges",c:"#EA580C"}];
// classement des équipes : moyenne des scores des membres (juste même si les équipes n'ont pas la même taille)
function teamStats(players,n){const t=Array.from({length:n},(_,i)=>({i,sum:0,k:0}));
  for(const p of players)if(p.team>=0&&p.team<n){t[p.team].sum+=p.score;t[p.team].k++}
  return t.map(x=>Object.assign(x,{avg:x.k?Math.round(x.sum/x.k):0})).sort((a,b)=>b.avg-a.avg)}
const summit=(n,top)=>Math.max(MAXPTS(n),top*1.03);
