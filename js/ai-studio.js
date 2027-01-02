/* Etcho Quiz · Atelier IA : transformer n'importe quel cours en quiz jouable,
   sans clé API : on copie une consigne dans ChatGPT / Gemini / Claude, puis on colle sa réponse. */

/* ================= SAUVEGARDE (localStorage "m102_quizzes") ================= */
const QZ_KEY="m102_quizzes";
const Quizzes={
  list(){try{const a=JSON.parse(ls.get(Account.key(QZ_KEY))||"[]");return Array.isArray(a)?a.filter(z=>z&&typeof z.id==="string"&&Array.isArray(z.questions)):[]}catch(e){return []}},
  saveAll(a){try{localStorage.setItem(Account.key(QZ_KEY),JSON.stringify(a));return true}catch(e){return false}},
  get(id){return this.list().find(z=>z.id===id)||null},
  // chaque enregistrement est daté ("updated") et envoyé au cloud si le formateur est connecté (js/firebase.js)
  upsert(z){const a=this.list();const i=a.findIndex(x=>x.id===z.id);const c=JSON.parse(JSON.stringify(z));c.updated=Date.now();
    if(i>=0)a[i]=c;else a.unshift(c);const ok=this.saveAll(a);if(ok&&typeof Cloud!=="undefined")Cloud.put(c);return ok},
  remove(id){const z=this.get(id);if(!z)return false;
    const keep=[z,...readPlus("bin",[]).filter(x=>x.id!==id)].slice(0,20);
    if(!storePlus("bin",keep))return false;
    const ok=this.saveAll(this.list().filter(z=>z.id!==id));if(ok&&typeof Cloud!=="undefined")Cloud.del(id);return ok},
  // compteur + 3 caractères au hasard : pas de collision entre deux appareils synchronisés (ex. "qz4k7f")
  newId(){let n=+(ls.get("m102_qzseq")||0)||0;const used=new Set(this.list().map(z=>z.id));let id;
    do{n++;id="qz"+n+Math.random().toString(36).slice(2,5)}while(used.has(id));ls.set("m102_qzseq",String(n));return id}
};
// ids uniques en chaîne, préfixés par le quiz : "qz3-1", "qz3-2"…
function reId(z){z.questions.forEach((q,i)=>{q.id=z.id+"-"+(i+1)});return z}
// rend les questions d'un quiz jouables par le moteur (QBY) et renvoie la sélection d'ids
function registerQuiz(z){reId(z);z.questions.forEach(q=>{QBY[q.id]=q});return z.questions.map(q=>q.id)}
const cloneQuiz=z=>JSON.parse(JSON.stringify(z));

/* ================= TYPES GÉNÉRABLES ================= */
const AI_TYPES=["mcq","tfset","order","match","sort","word","num","slider","errtext","text","poll"];
const AI_DEFAULT=AI_TYPES.filter(t=>t!=="poll"); // le sondage est proposé mais pas coché par défaut
const AI_T={mcq:60,tfset:60,order:60,match:60,sort:60,word:60,num:60,slider:60,errtext:60,text:60,poll:60}; // 1 minute par question
const AI_HINT={mcq:"Touche la bonne réponse",tfset:"Vrai ou faux ? Réponds vite à chaque affirmation",order:"Touche les cartes dans le bon ordre",
  match:"Touche un élément, puis ce qui lui correspond",sort:"Une carte à la fois : touche la bonne catégorie",word:"Touche les lettres dans l'ordre",
  num:"Tape ta réponse sur le clavier",slider:"Fais glisser le curseur sur la bonne valeur",errtext:"Touche les 3 mots faux dans le texte",text:"Écris la réponse au clavier",poll:"Donne ton avis : pas de bonne réponse"};

/* ================= VALIDATION / NORMALISATION ================= */
const aiStr=(v,max=400)=>typeof v==="string"||typeof v==="number"?String(v).replace(/[\u0000-\u001f]+/g," ").replace(/\s+/g," ").trim().slice(0,max):"";
const deaccent=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"");
const aiNum=v=>{if(typeof v==="number")return v;const n=Number(String(v??"").replace(/\s/g,"").replace(",","."));return String(v??"").trim()===""?NaN:n};
const aiBool=v=>v===true||v===1||/^(true|vrai|v|oui|yes|1)$/i.test(String(v).trim());
function normQ(r,opt={}){
  if(!r||typeof r!=="object"||Array.isArray(r))throw "ce n'est pas un objet question";
  const type=String(r.type||"").trim().toLowerCase();
  if(!AI_TYPES.includes(type))throw `type « ${type||"?"} » non pris en charge`;
  const q={id:"",type,q:aiStr(r.q,300)};
  if(!q.q)throw "texte de la question (q) manquant";
  const t=Math.round(aiNum(r.t));q.t=isFinite(t)&&t>=10&&t<=180?t:AI_T[type];
  q.hint=aiStr(r.hint,160)||AI_HINT[type];
  q.ex=aiStr(r.ex,700);
  const sl=Math.round(aiNum(r.sl));if(isFinite(sl)&&sl>0)q.sl=sl;
  if(type!=="poll"&&aiBool(r.dbl))q.dbl=1; // points doubles
  const L=type+" : ";
  switch(type){
    case "mcq":{const opts=(Array.isArray(r.opts)?r.opts:[]).map(o=>aiStr(o,160)).filter(Boolean);
      if(opts.length!==4)throw L+`il faut exactement 4 choix (${opts.length} reçus)`;
      if(new Set(opts.map(o=>o.toLowerCase())).size<4)throw L+"deux choix identiques";
      let a=typeof r.a==="string"&&!/^\s*\d+\s*$/.test(r.a)?opts.indexOf(aiStr(r.a,160)):Math.round(aiNum(r.a));
      if(!(a>=0&&a<=3))throw L+"bonne réponse (a) invalide";
      if(opt.shuffle===false){q.opts=opts;q.a=a}
      else{const ord=shuffle([0,1,2,3]);q.opts=ord.map(i=>opts[i]);q.a=ord.indexOf(a)}
      break}
    case "tfset":{const st=(Array.isArray(r.st)?r.st:[]).map(s=>Array.isArray(s)?[aiStr(s[0],220),aiBool(s[1]),aiStr(s[2],300)]:s&&typeof s==="object"?[aiStr(s.t||s.texte||s.text,220),aiBool(s.v??s.vrai??s.ok),aiStr(s.why||s.ex,300)]:null)
        .filter(s=>s&&s[0]);
      if(st.length<3||st.length>6)throw L+`il faut 4 affirmations (${st.length} valides)`;
      q.st=st;break}
    case "order":{const it=(Array.isArray(r.items)?r.items:[]).map(x=>typeof x==="string"?{t:aiStr(x,90),s:""}:x&&typeof x==="object"?{t:aiStr(x.t,90),s:aiStr(x.s,120)}:null).filter(x=>x&&x.t);
      if(it.length<3||it.length>6)throw L+`il faut 3 à 6 cartes (${it.length} reçues)`;
      if(new Set(it.map(x=>x.t.toLowerCase())).size<it.length)throw L+"deux cartes identiques";
      q.items=it;break}
    case "match":{const p=(Array.isArray(r.pairs)?r.pairs:[]).map(x=>Array.isArray(x)?[aiStr(x[0],120),aiStr(x[1],120)]:x&&typeof x==="object"?[aiStr(x.l??x.a??x.left,120),aiStr(x.r??x.b??x.right,120)]:null).filter(x=>x&&x[0]&&x[1]);
      if(p.length<3||p.length>5)throw L+`il faut 4 paires (${p.length} valides)`;
      if(new Set(p.map(x=>x[1].toLowerCase())).size<p.length||new Set(p.map(x=>x[0].toLowerCase())).size<p.length)throw L+"deux paires identiques";
      q.pairs=p;break}
    case "sort":{const bins=(Array.isArray(r.bins)?r.bins:[]).map(b=>aiStr(b,40)).filter(Boolean);
      if(bins.length<2||bins.length>4)throw L+`il faut 2 à 4 catégories (${bins.length} reçues)`;
      const items=(Array.isArray(r.items)?r.items:[]).map(x=>{if(!Array.isArray(x))return null;let b=x[1];
        if(typeof b==="string"&&!/^\s*\d+\s*$/.test(b))b=bins.findIndex(n=>n.toLowerCase()===b.trim().toLowerCase());else b=Math.round(aiNum(b));
        return [aiStr(x[0],90),b]}).filter(x=>x&&x[0]);
      if(items.some(x=>!(x[1]>=0&&x[1]<bins.length)))throw L+"une carte a un numéro de catégorie invalide";
      if(items.length<4||items.length>10)throw L+`il faut 6 à 8 cartes (${items.length} reçues)`;
      q.bins=bins;q.items=items;break}
    case "word":{const w=deaccent(r.word).toUpperCase().replace(/[^A-Z]/g,"");
      if(w.length<4||w.length>11)throw L+`le mot doit avoir 4 à 11 lettres (« ${aiStr(r.word,30)} »)`;
      let d=deaccent(r.decoys).toUpperCase().replace(/[^A-Z]/g,"").slice(0,4);
      if(d.length<2){const pool="ABCDEFGHIJKLMNOPRSTUV".split("").filter(c=>!w.includes(c));d=shuffle(pool.length?pool:"AEIOU".split("")).slice(0,3).join("")}
      q.word=w;q.decoys=d;break}
    case "num":{const a=aiNum(r.a);
      if(!isFinite(a)||a<0||a>9999999||Math.round(a)!==a)throw L+"la réponse (a) doit être un nombre entier positif";
      q.a=a;q.unit=aiStr(r.unit,20);q.help=aiStr(r.help,160)||"Relis bien la règle du cours !";break}
    case "slider":{let mn=Math.round(aiNum(r.min)),mx=Math.round(aiNum(r.max)),a=aiNum(r.a);let st=Math.round(aiNum(r.step)),tol=aiNum(r.tol);
      if(![mn,mx,a].every(isFinite))throw L+"min, max et a doivent être des nombres";
      if(mn>mx)[mn,mx]=[mx,mn];
      if(mx-mn<4)throw L+"l'intervalle min–max est trop petit";
      if(!(st>=1))st=Math.max(1,Math.round((mx-mn)/100));
      if((mx-mn)/st>2000)st=Math.ceil((mx-mn)/2000);
      if(a<mn||a>mx)throw L+`la réponse ${a} est hors des bornes ${mn}–${mx}`;
      a=Math.min(mx,mn+Math.round((a-mn)/st)*st);
      if(!(tol>=0))tol=st;tol=Math.min(Math.round(tol),Math.round((mx-mn)/2));
      let u=aiStr(r.unit,14);if(u&&!/^\s/.test(u))u=" "+u;
      Object.assign(q,{min:mn,max:mx,step:st,a,tol});if(u)q.unit=u;break}
    case "text":{let a=Array.isArray(r.a)?r.a:String(r.a??"").split(/[|;\n]/);a=[...new Set(a.map(x=>aiStr(x,40)).filter(Boolean))].slice(0,6);
      if(!a.length)throw L+"il faut au moins une réponse acceptée (a)";
      if(a.some(x=>x.split(" ").length>4))throw L+"chaque réponse doit être courte (4 mots au plus)";
      q.a=a;break}
    case "poll":{const opts=(Array.isArray(r.opts)?r.opts:[]).map(o=>aiStr(o,160)).filter(Boolean).slice(0,4);
      if(opts.length<2)throw L+`il faut 2 à 4 choix (${opts.length} reçus)`;
      if(new Set(opts.map(o=>o.toLowerCase())).size<opts.length)throw L+"deux choix identiques";
      q.opts=opts;break}
    case "errtext":{const text=aiStr(r.text,700);if(!text)throw L+"texte (text) manquant";
      const errs=(Array.isArray(r.errors)?r.errors:[]).map(e=>e&&typeof e==="object"?{w:aiStr(e.w,40).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,""),fix:aiStr(e.fix,60),why:aiStr(e.why,240)}:null).filter(e=>e&&e.w);
      if(errs.length!==3)throw L+`il faut exactement 3 erreurs (${errs.length} reçues)`;
      if(errs.some(e=>/\s/.test(e.w)))throw L+"chaque erreur doit être un seul mot";
      if(errs.some(e=>!e.fix))throw L+"une erreur n'a pas de correction (fix)";
      q.text=text;q.errors=errs;
      const idx=errIdx(q);const miss=idx.findIndex(i=>i<0);
      if(miss>=0)throw L+`le mot « ${errs[miss].w} » est introuvable dans le texte`;
      break}
  }
  return q}

/* ================= IMPORT ROBUSTE ================= */
// Répare les erreurs fréquentes des chatbots : guillemets " non échappés dans les textes,
// guillemets typographiques “ ” utilisés comme délimiteurs, commentaires //, retours à la ligne
// dans les textes, virgules en trop. Une chaîne se ferme seulement si le " est suivi de , : } ] ou de la fin.
// Aussi : clés sans guillemets {title: …} et textes entre apostrophes {'title': '…'}.
function jsonRepair(s){let out="",inStr=false,q='"';const n=s.length;
  const nextSig=k=>{while(k<n&&/\s/.test(s[k]))k++;return k<n?s[k]:""};
  const isQ=c=>c==='"'||c==="\u201C"||c==="\u201D"||c==="\u201E";
  const closes=c=>q==="'"?c==="'":isQ(c);
  for(let k=0;k<n;k++){const c=s[k];
    if(inStr){
      if(c==="\\"){const d=s[k+1];if(d==="'"){out+="'";k++}else{out+=c+(k+1<n?d:"");k++}continue}
      if(closes(c)){const nx=nextSig(k+1);
        if(nx===""||/[,:}\]]/.test(nx)){out+='"';inStr=false}else out+=c==='"'?'\\"':c;continue}
      if(c==='"'){out+='\\"';continue}
      if(c==="\n"){out+="\\n";continue}if(c==="\r"||c==="\t"){out+=" ";continue}
      out+=c;continue}
    if(isQ(c)){out+='"';inStr=true;q='"';continue}
    if(c==="'"){out+='"';inStr=true;q="'";continue}
    if(c==="/"&&s[k+1]==="/"){while(k<n&&s[k]!=="\n")k++;continue}
    if(c==="/"&&s[k+1]==="*"){k+=2;while(k<n&&!(s[k]==="*"&&s[k+1]==="/"))k++;k++;continue}
    // clé sans guillemets après { ou ,
    const bare=/^[A-Za-z_$][\w$]*(?=\s*:)/.exec(s.slice(k,k+40));
    if(bare&&/[{,]\s*$/.test(out)){out+='"'+bare[0]+'"';k+=bare[0].length-1;continue}
    out+=c}
  if(inStr)out+='"';
  return out.replace(/,\s*([}\]])/g,"$1")}
// Réponse coupée (l'IA s'est arrêtée en route) : on garde les questions complètes du tableau "questions".
function jsonSalvage(s){const m=/"questions"\s*:\s*\[/.exec(s);if(!m)return null;
  const items=[];let k=m.index+m[0].length,depth=0,start=-1,inStr=false;
  for(;k<s.length;k++){const c=s[k];
    if(inStr){if(c==="\\")k++;else if(c==='"')inStr=false;continue}
    if(c==='"'){inStr=true;continue}
    if(c==="{"){if(depth===0)start=k;depth++}
    else if(c==="}"){depth--;if(depth===0&&start>=0){try{items.push(JSON.parse(s.slice(start,k+1)))}catch(e){}start=-1}}
    else if(c==="]"&&depth===0)break}
  if(!items.length)return null;
  const t=/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(s);
  return {title:t?t[1]:"",questions:items,_cut:k>=s.length}}
function aiParse(txt){if(typeof txt!=="string"||txt.length>5000000)throw "JSON trop volumineux ou invalide.";let s=String(txt||"").replace(/^\uFEFF/,"");
  const fix=x=>x.replace(/,\s*([}\]])/g,"$1");
  const tryParse=x=>{try{return [JSON.parse(fix(x)),null]}catch(e){
      try{return [JSON.parse(jsonRepair(x)),null]}catch(e2){return [null,e]}}};
  const i=s.indexOf("{"),j=s.lastIndexOf("}"),ai=s.indexOf("["),aj=s.lastIndexOf("]");
  let res=null,err=null;
  if(i>=0&&j>i){[res,err]=tryParse(s.slice(i,j+1))}
  if((!res||!Array.isArray(res.questions))&&ai>=0&&aj>ai&&(i<0||ai<i)){const [r2]=tryParse(s.slice(ai,aj+1));if(Array.isArray(r2))res=r2}
  if(res===null&&i>=0){res=jsonSalvage(jsonRepair(s.slice(i)))}
  if(res===null){if(i<0)throw "Aucun JSON trouvé : vérifie que tu as bien copié toute la réponse de l'IA (bouton « Copier » sous le code).";
    throw "Le JSON est illisible ("+String(err&&err.message||err).slice(0,100)+"). Demande à l'IA : « Renvoie uniquement le JSON complet et valide, dans un bloc de code ».";}
  return res}
function buildQuiz(obj,fallbackTitle,opts){
  const raws=Array.isArray(obj)?obj:obj&&Array.isArray(obj.questions)?obj.questions:null;
  if(raws&&raws.length>500)throw "500 questions maximum par quiz.";
  if(!raws)throw "Le JSON ne contient pas de liste « questions ».";
  const ok=[],bad=[];
  raws.forEach((r,i)=>{try{ok.push(normQ(r,opts))}catch(e){bad.push({n:i+1,why:typeof e==="string"?e:String(e&&e.message||e)})}});
  const z={id:Quizzes.newId(),title:aiStr(obj&&obj.title,80)||fallbackTitle||"Quiz IA",created:Date.now(),questions:ok};
  return {quiz:reId(z),bad}}
function reportText(nOk,bad){const pl=(n,w)=>`${n} ${w}${n>1?"s":""}`;
  return `${pl(nOk,"question")} importée${nOk>1?"s":""}`+(bad.length?`, ${bad.length} ignorée${bad.length>1?"s":""} (${bad.map(b=>`n°${b.n} : ${b.why}`).join(" ; ")})`:"")}

/* ================= CONSIGNE (PROMPT) ================= */
const AI_WEIGHT={mcq:4,tfset:2,order:2,match:2,sort:2,word:1,numslider:1,errtext:1,text:2,poll:1};
function aiDistribution(n,types){
  const g=Object.keys(AI_WEIGHT).filter(k=>k==="numslider"?(types.has("num")||types.has("slider")):types.has(k));
  if(!g.length)return [];
  const W=g.reduce((a,k)=>a+AI_WEIGHT[k],0);
  const rows=g.map(k=>{const raw=n*AI_WEIGHT[k]/W;return {k,c:Math.floor(raw),r:raw-Math.floor(raw)}});
  if(n>=rows.length)rows.forEach(x=>{if(!x.c){x.c=1;x.r=-1}});
  let sum=rows.reduce((a,x)=>a+x.c,0);
  [...rows].sort((a,b)=>b.r-a.r).forEach(x=>{if(sum<n){x.c++;sum++}});
  while(sum>n){const big=rows.reduce((a,x)=>x.c>a.c?x:a);big.c--;sum--}
  return rows.filter(x=>x.c>0).map(x=>({k:x.k,c:x.c,label:x.k==="numslider"?(types.has("num")&&types.has("slider")?"num ou slider":types.has("num")?"num":"slider"):x.k}))}
const AI_EX={
  mcq:`{"type":"mcq","q":"Quel phénomène transforme l'eau liquide en vapeur ?","opts":["La condensation","L'évaporation","La solidification","La fusion"],"a":1,"ex":"L'évaporation fait passer l'eau de l'état liquide à l'état gazeux.","sl":2,"t":60}`,
  tfset:`{"type":"tfset","q":"Rafale ! Vrai ou faux sur le cycle de l'eau","st":[["Les nuages sont faits de vapeur invisible.",false,"Non : ils sont faits de fines gouttelettes d'eau."],["La neige est une précipitation.",true,"Oui, comme la pluie et la grêle."],["Le soleil est le moteur du cycle de l'eau.",true,"Oui : sa chaleur provoque l'évaporation."],["L'eau des océans est douce.",false,"Non : elle est salée."]],"ex":"Le cycle de l'eau : évaporation, condensation, précipitations, ruissellement.","sl":3,"t":60}`,
  order:`{"type":"order","q":"Remets les étapes du cycle de l'eau dans l'ordre","items":[{"t":"Évaporation","s":"L'eau des océans chauffe"},{"t":"Condensation","s":"Les nuages se forment"},{"t":"Précipitations","s":"Pluie ou neige"},{"t":"Ruissellement","s":"Retour vers la mer"}],"ex":"Le cycle recommence sans fin grâce au soleil.","sl":4,"t":60}`,
  match:`{"type":"match","q":"Relie chaque changement d'état à sa définition","pairs":[["Évaporation","Liquide vers gaz"],["Condensation","Gaz vers liquide"],["Fusion","Solide vers liquide"],["Solidification","Liquide vers solide"]],"ex":"Chaque changement d'état a un nom précis.","sl":5,"t":60}`,
  sort:`{"type":"sort","q":"Trie ces formes d'eau selon leur état","bins":["Liquide","Solide","Gaz"],"items":[["Pluie",0],["Rosée",0],["Grêle",1],["Neige",1],["Givre",1],["Vapeur d'eau",2]],"ex":"L'eau existe sous trois états : liquide, solide et gazeux.","sl":5,"t":60}`,
  word:`{"type":"word","q":"Mot mystère : passage de l'eau liquide à la vapeur","word":"EVAPORATION","decoys":"SUT","ex":"L'évaporation est la première étape du cycle.","sl":2,"t":60}`,
  num:`{"type":"num","q":"À combien de degrés Celsius l'eau pure bout-elle au niveau de la mer ?","a":100,"unit":"°C","help":"Pense à la casserole qui bout","ex":"Au niveau de la mer, l'eau pure bout à 100 °C.","sl":6,"t":60}`,
  slider:`{"type":"slider","q":"Quel pourcentage de la surface de la Terre est couvert d'eau ?","min":0,"max":100,"step":1,"a":71,"tol":3,"unit":"%","ex":"Environ 71 % de la surface terrestre est couverte d'eau.","sl":1,"t":60}`,
  text:`{"type":"text","q":"Comment appelle-t-on le passage de la vapeur d'eau à l'état liquide ?","a":["condensation","la condensation"],"ex":"La vapeur refroidit et se condense en gouttelettes : ce sont les nuages.","sl":3,"t":60}`,
  poll:`{"type":"poll","q":"Quelle étape du cycle de l'eau te semble la plus difficile à retenir ?","opts":["L'évaporation","La condensation","Les précipitations","Le ruissellement"],"ex":"Merci ! On reverra ensemble l'étape la plus citée.","t":60}`,
  errtext:`{"type":"errtext","q":"Chasse aux erreurs : trouve les 3 mots faux","text":"Le soleil chauffe les océans et l'eau se condense. La vapeur monte, refroidit et forme les rivières. Ensuite la pluie tombe : c'est la fusion.","errors":[{"w":"condense","fix":"évapore","why":"La chaleur provoque l'évaporation, pas la condensation."},{"w":"rivières","fix":"nuages","why":"La vapeur refroidie forme les nuages."},{"w":"fusion","fix":"précipitation","why":"La pluie qui tombe est une précipitation."}],"ex":"Évaporation, condensation en nuages, puis précipitations.","sl":4,"t":60}`};
const AI_RULE={
  mcq:"4 choix dans « opts » ; « a » = index (0 à 3) de la bonne réponse. Varie la position de la bonne réponse d'une question à l'autre. Mauvaises réponses plausibles.",
  tfset:"exactement 4 affirmations dans « st », chacune [texte, true ou false, explication courte]. Mélange vrai et faux.",
  order:"3 à 6 cartes dans « items », chacune {t: titre court, s: détail}, écrites dans le BON ordre (le jeu les mélange).",
  match:"exactement 4 paires correctes [gauche, droite] dans « pairs » (le jeu mélange la colonne de droite).",
  sort:"2 à 4 catégories dans « bins », et 6 à 8 cartes dans « items », chacune [texte, index de la catégorie (0 = première)].",
  word:"« word » en MAJUSCULES, sans accents, sans espace ni tiret, de 4 à 11 lettres ; « decoys » = 3 lettres pièges.",
  num:"« a » = un nombre ENTIER positif (le joueur le tape sur un clavier sans virgule) ; « unit » = unité ; « help » = un indice pour le joker.",
  slider:"« min », « max », « step », « a », « tol » sont des nombres ENTIERS ; min < a < max ; « tol » = marge acceptée ; « unit » = unité.",
  text:"réponse à écrire au clavier : « a » = liste de 1 à 4 réponses acceptées, chacune de 1 à 3 mots (variantes d'écriture, synonymes). Question à réponse unique et courte (un terme du cours, un nom, une définition en un mot).",
  poll:"sondage d'opinion SANS bonne réponse (pas de champ « a ») : 2 à 4 choix dans « opts ». Sert à recueillir l'avis ou le ressenti des stagiaires sur le cours. Aucun point n'est donné.",
  errtext:"« text » = un paragraphe court (2 à 4 phrases) contenant EXACTEMENT 3 mots faux ; « errors » = 3 objets {w: le mot faux tel qu'il est écrit dans le texte, fix: le mot correct, why: explication}. Chaque « w » est un seul mot."};
const AI_LEVEL={facile:"questions directes sur les notions principales et les définitions",
  moyen:"mélange de définitions, de compréhension et d'application simple",
  difficile:"compréhension fine, détails, applications et pièges plausibles"};
function buildPrompt(o){
  const dist=aiDistribution(o.n,o.types);
  const used=new Set(dist.flatMap(d=>d.k==="numslider"?["num","slider"].filter(t=>o.types.has(t)):[d.k]));
  const title=aiStr(o.title,80).replace(/"/g,"'")||"Quiz";
  return `Tu es concepteur de quiz pédagogiques pour un jeu en classe (formation professionnelle).
À partir du COURS ci-dessous, crée un quiz de ${o.n} questions ${o.lang==="ar"?"EN ARABE (arabe standard, الفصحى)":"en français"}, niveau ${o.level}.${o.lang==="ar"?"\nLANGUE : tous les textes (questions, choix, affirmations, cartes, catégories, paires, explications, paragraphe et mots de « errtext ») sont en arabe standard, même si le cours est en français. Seuls les noms des clés JSON et les valeurs de « type » restent tels quels.":""}

FORMAT DE SORTIE (TRÈS IMPORTANT)
- Réponds UNIQUEMENT avec un JSON valide, placé dans UN SEUL bloc de code \`\`\`json … \`\`\`, sans aucun texte avant ou après.
- Structure exacte : {"title":"${title}","questions":[ ... ]}
- Toutes les clés et tous les textes sont entre guillemets droits " (jamais “ ” ni ' comme délimiteurs).
- N'utilise JAMAIS le caractère " à l'intérieur des textes : utilise « » à la place.
- Pas de commentaire, pas de virgule après le dernier élément d'une liste.
- Écris le JSON en entier, jusqu'au dernier }. S'il est trop long, raccourcis les textes plutôt que de t'arrêter.

CHAMPS COMMUNS À CHAQUE QUESTION
- "type" : un des types ci-dessous
- "q" : la question, courte et claire
- "ex" : une explication courte (1 à 2 phrases), affichée après la réponse
- "sl" : numéro de la diapo ou de la page du cours d'où vient la question (le cours indique « Diapo N : » ou « Page N : »). Si tu ne le connais pas, n'écris pas ce champ.
- "t" : durée en secondes, toujours 60
- "dbl" : 1 pour 2 ou 3 questions importantes du quiz (points doubles), sinon n'écris pas ce champ

RÉPARTITION OBLIGATOIRE (${o.n} questions au total)
${dist.map(d=>`- ${d.c} × ${d.label}`).join("\n")}
Alterne les types dans la liste (ne mets pas toutes les questions d'un même type à la suite).

TYPES ET EXEMPLES EXACTS (le contenu des exemples est fictif : copie seulement la forme)
${AI_TYPES.filter(t=>used.has(t)).map(t=>`• ${t} : ${AI_RULE[t]}\n${AI_EX[t]}`).join("\n\n")}

RÈGLES DE CONTENU
- Uniquement des questions fidèles au cours : n'invente aucun fait, aucun chiffre.
- Niveau ${o.level} : ${AI_LEVEL[o.level]}.
- Couvre l'ensemble du cours, sans poser deux fois la même question.
- Textes courts : ils s'affichent sur un téléphone.

COURS
<<<
${o.course}
>>>`}

/* ================= EXTRACTION DU TEXTE DES FICHIERS ================= */
const AI_MAXC=40000;
function loadScriptOnce(urls){return new Promise((res,rej)=>{let i=0;const next=()=>{if(i>=urls.length)return rej(new Error("chargement impossible"));
  const s=document.createElement("script");s.src=urls[i++];s.onload=()=>res();s.onerror=()=>{s.remove();next()};document.head.appendChild(s)};next()})}
async function getJSZip(){if(!window.JSZip)await loadScriptOnce(["https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js","https://unpkg.com/jszip@3.10.1/dist/jszip.min.js"]);return window.JSZip}
const PDFJS_V="4.10.38";let _pdfjs=null;
async function getPdfjs(){if(_pdfjs)return _pdfjs;const base=`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_V}/build/`;
  const m=await import(base+"pdf.min.mjs");m.GlobalWorkerOptions.workerSrc=base+"pdf.worker.min.mjs";return _pdfjs=m}
const xmlDecode=s=>s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'")
  .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&amp;/g,"&");
// texte des balises <ns:t>, un saut de ligne à chaque fin de paragraphe </ns:p>
function xmlText(xml,ns){const re=new RegExp(`<${ns}:t(?:\\s[^>]*)?>([\\s\\S]*?)</${ns}:t>|</${ns}:p>|<${ns}:br\\s*/>`,"g");let out="",m;
  while((m=re.exec(xml)))out+=m[1]!==undefined?xmlDecode(m[1]):"\n";
  return out.replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim()}
async function extractPptx(buf){const zip=await (await getJSZip()).loadAsync(buf);
  const slides=zip.file(/^ppt\/slides\/slide\d+\.xml$/).map(f=>({f,n:+f.name.match(/slide(\d+)\.xml$/)[1]})).sort((a,b)=>a.n-b.n);
  if(!slides.length)throw new Error("aucune diapo trouvée");
  const out=[];for(const s of slides){const t=xmlText(await s.f.async("string"),"a");out.push(`Diapo ${s.n} :\n${t}`)}
  return out.join("\n\n")}
async function extractDocx(buf){const zip=await (await getJSZip()).loadAsync(buf);const f=zip.file("word/document.xml");
  if(!f)throw new Error("document Word illisible");return xmlText(await f.async("string"),"w")}
async function extractPdf(buf){const pdfjs=await getPdfjs();const doc=await pdfjs.getDocument({data:new Uint8Array(buf)}).promise;const out=[];
  for(let p=1;p<=doc.numPages;p++){const tc=await (await doc.getPage(p)).getTextContent();
    out.push(`Page ${p} :\n`+tc.items.map(it=>(it.str||"")+(it.hasEOL?"\n":" ")).join("").replace(/[ \t]+/g," ").trim())}
  return out.join("\n\n")}
async function extractFile(file){if(!file.size||file.size>50*1024*1024)throw Error("Fichier vide ou supérieur à 50 Mo.");const ext=(file.name.split(".").pop()||"").toLowerCase();
  if(ext==="txt"||ext==="md")return await file.text();
  const buf=await file.arrayBuffer();
  if(ext==="pptx")return extractPptx(buf);
  if(ext==="docx")return extractDocx(buf);
  if(ext==="pdf")return extractPdf(buf);
  throw new Error(ext==="ppt"||ext==="doc"?"ancien format : enregistre-le en ."+ext+"x":"format non pris en charge");}

/* ================= ÉCRAN DE L'ATELIER ================= */
const freshStudio=()=>({course:"",full:"",pf:"",pt:"",cut:false,fname:"",title:"",n:15,level:"moyen",qlang:"fr",types:new Set(AI_DEFAULT),prompt:"",copied:false,resp:"",
  draft:null,report:null,saved:false,editing:-1,confirmDel:null,say:null});
const AS=freshStudio();
let quizPage=1;
function asFocus(n){
 if(!$("#as-stepper"))return;
 const previous=quizPage;
 quizPage=Number(n);
 for(let i=1;i<=6;i++){
  const box=$(i===6?"#as-mine":"#as-s"+i);
  box.hidden=i!==quizPage
 }
 $("#as-stepper").hidden=quizPage===6;
 $("#studio-switch").textContent=quizPage===6?dual("Créer un quiz","أنشئ اختباراً"):dual("Mes quiz","اختباراتي");
 asDrawStepper();window.scrollTo(0,0);
 if(previous!==quizPage&&$("#as-stepper").dataset.ready&&typeof EtchoMotion!=="undefined")
  EtchoMotion.slide($(quizPage===6?"#as-mine":"#as-s"+quizPage),quizPage<previous);
 $("#as-stepper").dataset.ready="1"
}
const AS_STEPS=["Le cours","Réglages","Consigne","Réponse","Aperçu"];
function asAv(){return currentProfileAvatar()}
function asSay(text,mood="happy"){AS.say=[text,mood];const b=$("#as-buddy");if(!b)return;
  b.innerHTML=`<div class="bsvg">${charSVG(asAv(),mood)}</div><div class="bubble pop">${esc(text)}</div>`}
function asStepState(){return [AS.course.trim().length>=40,AS.types.size>0&&AS.course.trim().length>=40,AS.copied,!!AS.draft,AS.saved]}
function asDrawStepper(){const s=$("#as-stepper");if(!s)return;const st=asStepState();const cur=st.indexOf(false);
  s.innerHTML=AS_STEPS.map((t,i)=>`<a href="#as-s${i+1}" data-go="${i+1}" class="${st[i]?"done":""} ${i+1===quizPage?"cur":""}"><span class="n">${st[i]?"✓":i+1}</span><span class="lb">${t}</span></a>`).join("")}
// brouillon de l'atelier gardé dans ce navigateur (cours, réglages, réponse de l'IA, quiz non enregistré)
const AS_KEY="etcho_studio";
function asSaveDraft2(){const key=Account.key(AS_KEY);clearTimeout(AS._t);AS._t=setTimeout(()=>{if(key!==Account.key(AS_KEY))return;try{localStorage.setItem(key,JSON.stringify({course:AS.course,cut:AS.cut,fname:AS.fname,title:AS.title,n:AS.n,level:AS.level,qlang:AS.qlang,
  pf:AS.pf,pt:AS.pt,types:[...AS.types],resp:AS.resp,draft:AS.draft,saved:AS.saved,copied:AS.copied}))}catch(e){}},400)}
function resetStudioAccount(){Object.assign(AS,freshStudio());try{const o=JSON.parse(localStorage.getItem(Account.key(AS_KEY))||"null");if(!o)return;Object.assign(AS,o,{types:new Set(Array.isArray(o.types)&&o.types.length?o.types:AI_DEFAULT)})}catch(e){}}
resetStudioAccount();
function renderStudio(){VIEW="studio";applyHeat0();
  const ty=AI_TYPES.map(t=>`<button class="tchip ${AS.types.has(t)?"on":""}" data-t="${t}">${esc(TYPELABEL[t])}</button>`).join("");
  app.innerHTML=topbar()+`<div class="wrap studio">
   <div class="as-head"><button class="back" id="bk">← Retour</button><h2>${dual("Quiz","اختبار")}</h2><button class="sbtn" id="studio-switch"></button>
     <div class="buddy s" id="as-buddy"></div></div>
   <nav class="stepper" id="as-stepper"></nav>

   <section class="card as-sec" id="as-s1"><h3><span class="n">1</span>Le cours</h3>
     <label class="drop" id="as-drop"><input type="file" id="as-file" accept=".pptx,.pdf,.docx,.txt" hidden>
       <span class="upload-mark" aria-hidden="true">↑</span><span>Glisse ton fichier ici ou <u>choisis un fichier</u></span><small>PowerPoint (.pptx), PDF, Word (.docx) ou texte (.txt)</small></label>
     <textarea class="as-ta" id="as-course" placeholder="… ou colle ici le texte du cours">${esc(AS.course)}</textarea>
     <div class="as-pages" id="as-pages"></div>
     <div class="as-meta" id="as-cmeta"></div></section>

   <section class="card as-sec" id="as-s2"><h3><span class="n">2</span>Réglages</h3>
     <div class="as-grid">
       <label class="field">Titre du quiz<input id="as-title" maxlength="80" placeholder="ex : Les supports d'impression" value="${esc(AS.title)}"></label>
       <div class="field">Nombre de questions<div class="seg" id="as-n">${[10,15,20].map(n=>`<button data-v="${n}" class="${AS.n===n?"on":""}">${n}</button>`).join("")}</div></div>
       <div class="field">Niveau<div class="seg" id="as-lvl">${["facile","moyen","difficile"].map(l=>`<button data-v="${l}" class="${AS.level===l?"on":""}">${l[0].toUpperCase()+l.slice(1)}</button>`).join("")}</div></div>
       <div class="field">Langue du quiz<div class="seg" id="as-qlang">${[["fr","Français"],["ar","العربية"]].map(([v,l])=>`<button data-v="${v}" class="${AS.qlang===v?"on":""}">${l}</button>`).join("")}</div></div>
     </div>
     <div class="field" style="margin-top:12px"><details class="advanced"><summary>${dual("Types de questions","أنواع الأسئلة")}</summary><div class="tchips" id="as-types">${ty}</div></details></div>
     <div class="as-meta" id="as-dist"></div></section>

   <section class="card as-sec" id="as-s3"><h3><span class="n">3</span>Consigne pour l'IA</h3>
     <p class="muted" style="font-weight:700;margin:0 0 10px">Copie la consigne, colle-la dans un chatbot gratuit, attends la réponse complète, puis copie toute sa réponse.</p>
     <div class="as-actions"><button class="btn" id="as-copy">📋 Copier la consigne</button>
       <div class="ailinks"><a href="https://chatgpt.com" target="_blank" rel="noopener">ChatGPT ↗</a><a href="https://gemini.google.com" target="_blank" rel="noopener">Gemini ↗</a><a href="https://claude.ai" target="_blank" rel="noopener">Claude ↗</a></div></div>
     <div class="err" id="as-cerr"></div>
     <div id="as-pfall"></div></section>

   <section class="card as-sec" id="as-s4"><h3><span class="n">4</span>Réponse de l'IA</h3>
     <textarea class="as-ta" id="as-resp" placeholder="Colle ici la réponse de l'IA">${esc(AS.resp)}</textarea>
     <div class="as-actions" style="margin-top:10px"><button class="btn teal" id="as-imp">Importer</button></div>
     <div id="as-report"></div></section>

   <section class="card as-sec" id="as-s5"><h3><span class="n">5</span>Aperçu et édition</h3><div id="as-prev"></div></section>

   <section class="card as-sec" id="as-mine"><h3>${dual("Mes quiz","اختباراتي")}</h3><div id="as-myq"></div></section>
  </div>`;
  bindBar();asDrawStepper();
  if(AS.say)asSay(AS.say[0],AS.say[1]);else asSay("Salam ! Colle ton cours ou dépose un fichier, ana m3ak 💪");
  asDrawPages();asCourseMeta();asDistMeta();asDrawReport();asDrawPreview();asDrawMine();
  $("#bk").onclick=quizHub;
  $("#studio-switch").onclick=()=>asFocus(quizPage===6?1:6);
  $("#as-stepper").onclick=e=>{const a=e.target.closest("a");if(a){e.preventDefault();asFocus(a.dataset.go)}};
  for(let i=1;i<=5;i++){
   const row=document.createElement("div");row.className="flow-actions";
   if(i>1){
    const prev=document.createElement("button");prev.className="back";prev.textContent=dual("Précédent","السابق");prev.onclick=()=>asFocus(i-1);row.append(prev)
   }
   if(i<4){
    const next=document.createElement("button");next.className="btn";
    next.textContent=dual("Continuer","متابعة");
    next.onclick=()=>{
     if(i===1&&AS.course.trim().length<40){toast(dual("Ajoute au moins 40 caractères.","أدخل 40 حرفاً على الأقل."));$("#as-course").focus();return}
     asFocus(i+1)
    };row.append(next)
   }
   if(i===1){
     const imp=document.createElement("button");imp.className="back";imp.textContent=dual("J’ai déjà le JSON","لدي ملف JSON");imp.onclick=()=>asFocus(4);row.prepend(imp)
   }
   $("#as-s"+i).append(row)
  }
  asFocus(1);
  // 1. cours
  const ta=$("#as-course");ta.oninput=()=>{asSaveDraft2();AS.course=ta.value;AS.full="";AS.pf=AS.pt="";asDrawPages();AS.cut=false;AS.fname="";if(AS.course.length>AI_MAXC)asSetCourse(AS.course);asCourseMeta();asDrawStepper()};
  const fi=$("#as-file"),drop=$("#as-drop");fi.onchange=()=>{if(fi.files[0])asLoadFile(fi.files[0]);fi.value=""};
  ["dragenter","dragover"].forEach(k=>drop.addEventListener(k,e=>{e.preventDefault();drop.classList.add("over")}));
  ["dragleave","drop"].forEach(k=>drop.addEventListener(k,e=>{e.preventDefault();drop.classList.remove("over")}));
  drop.addEventListener("drop",e=>{const f=e.dataTransfer&&e.dataTransfer.files[0];if(f)asLoadFile(f)});
  // 2. réglages
  $("#as-title").oninput=e=>{AS.title=e.target.value};
  $("#as-n").onclick=e=>{const b=e.target.closest("button");if(!b)return;Snd.tap();AS.n=+b.dataset.v;asSeg("#as-n",b);asDistMeta()};
  $("#as-lvl").onclick=e=>{const b=e.target.closest("button");if(!b)return;Snd.tap();AS.level=b.dataset.v;asSeg("#as-lvl",b)};
  $("#as-qlang").onclick=e=>{const b=e.target.closest("button");if(!b)return;Snd.tap();AS.qlang=b.dataset.v;asSeg("#as-qlang",b);asDistMeta();
    if(AS.qlang==="ar")asSay("Mzyan ! L'IA écrira tout le quiz en arabe 👌","happy")};
  $("#as-types").onclick=e=>{const b=e.target.closest(".tchip");if(!b)return;Snd.tap();const t=b.dataset.t;
    if(AS.types.has(t)){if(AS.types.size===1){asSay("Garde au moins un type de question, sinon pas de quiz 😅","think");return}AS.types.delete(t)}else AS.types.add(t);
    b.classList.toggle("on",AS.types.has(t));asDistMeta();asDrawStepper()};
  // 3. consigne
  $("#as-copy").onclick=asCopyPrompt;
  // 4. réponse
  const rs=$("#as-resp");rs.oninput=()=>{AS.resp=rs.value;asSaveDraft2()};
  // tout changement de réglage est gardé dans le brouillon
  app.querySelector(".studio").addEventListener("click",()=>setTimeout(asSaveDraft2,50));app.querySelector(".studio").addEventListener("input",()=>setTimeout(asSaveDraft2,50));
  $("#as-imp").onclick=asImport;
}
// remet le fond au blanc (sans toucher à la session P du joueur)
function applyHeat0(){document.body.dataset.heat=0;document.documentElement.style.removeProperty("--heat");document.documentElement.style.removeProperty("--heat-ink");document.body.classList.remove("embers")}
function asSeg(sel,b){$(sel+" .on")?.classList.remove("on");b.classList.add("on")}
function asSetCourse(t){t=String(t||"").replace(/\r\n?/g,"\n").replace(/\n{3,}/g,"\n\n").trim();AS.cut=t.length>AI_MAXC;if(AS.cut)t=t.slice(0,AI_MAXC);AS.course=t;
  const ta=$("#as-course");if(ta&&ta.value!==t)ta.value=t;asCourseMeta();asDrawStepper()}
/* Choix des pages / diapos : le texte extrait porte des repères « Page N : » ou « Diapo N : » */
function pageBlocks(t){const re=/^(Page|Diapo) (\d+) :/gm,out=[];let m,prev=null;
  while((m=re.exec(t))){if(prev)prev.end=m.index;prev={n:+m[2],kind:m[1],start:m.index};out.push(prev)}
  if(prev)prev.end=t.length;return out}
function asDrawPages(){const box=$("#as-pages");if(!box)return;const src=AS.full||AS.course;const bl=pageBlocks(src);
  if(bl.length<2){box.innerHTML="";return}
  const max=Math.max(...bl.map(b=>b.n)),w=bl[0].kind==="Diapo"?"Diapos":"Pages";
  box.innerHTML=`<span>📑 ${w} du cours : de</span><input type="number" id="as-pf" min="1" max="${max}" placeholder="1" value="${esc(AS.pf)}"><span>à</span><input type="number" id="as-pt" min="1" max="${max}" placeholder="${max}" value="${esc(AS.pt)}"><span class="muted">(sur ${max})</span>${AS.pf||AS.pt?'<button class="btn ghost sm" id="as-pall">Tout</button>':""}`;
  const go=()=>{AS.pf=$("#as-pf").value;AS.pt=$("#as-pt").value;asApplyPages()};
  $("#as-pf").onchange=go;$("#as-pt").onchange=go;
  const all=$("#as-pall");if(all)all.onclick=()=>{AS.pf=AS.pt="";asApplyPages();asDrawPages()}}
function asApplyPages(){if(!AS.full)AS.full=AS.course;const bl=pageBlocks(AS.full);if(!bl.length)return;
  let a=parseInt(AS.pf)||1,b=parseInt(AS.pt)||Infinity;if(a>b)[a,b]=[b,a];
  const keep=bl.filter(x=>x.n>=a&&x.n<=b);
  if(!keep.length){asSay("Aucune page dans cet intervalle, vérifie les numéros 🤔","think");return}
  asSetCourse(keep.map(x=>AS.full.slice(x.start,x.end).trim()).join("\n\n"));
  const k=keep[0].kind==="Diapo"?"diapos":"pages";
  asSay(AS.pf||AS.pt?`Mzyan ! Le quiz portera sur les ${k} ${keep[0].n} à ${keep[keep.length-1].n} 👌`:"Mzyan ! Tout le cours est repris 👌","happy");
  if(!$("#as-pall")&&(AS.pf||AS.pt))asDrawPages()}
function asCourseMeta(){const m=$("#as-cmeta");if(!m)return;const n=AS.course.length;
  m.className="as-meta"+(AS.cut?" warn":"");
  m.innerHTML=(AS.fname?`📄 ${esc(AS.fname)} · `:"")+`${n.toLocaleString("fr-FR")} caractères`+(AS.cut?` · ⚠️ Cours trop long : seuls les ${AI_MAXC.toLocaleString("fr-FR")} premiers caractères sont gardés.`:"")+(n&&n<40?" · un peu court pour faire un quiz…":"")}
// types réellement demandés à l'IA : « Mot mystère » impossible en arabe (lettres latines A-Z)
function asTypes(){const t=new Set(AS.types);if(AS.qlang==="ar")t.delete("word");return t}
function asDistMeta(){const m=$("#as-dist");if(!m)return;const d=aiDistribution(AS.n,asTypes());
  document.querySelectorAll("#as-types .tchip").forEach(c=>c.classList.toggle("off",AS.qlang==="ar"&&c.dataset.t==="word"));
  m.textContent=(d.length?"Répartition demandée : "+d.map(x=>`${x.c} ${x.label}`).join(" · "):"Choisis au moins un type de question")+(AS.qlang==="ar"&&AS.types.has("word")?" · « Mot mystère » n'est pas proposé en arabe (lettres latines)":"")}
async function asLoadFile(file){Snd.tap();AS.fname=file.name;const m=$("#as-cmeta");if(m){m.className="as-meta";m.textContent="⏳ Lecture de « "+file.name+" »…"}
  asSay("Je lis ton fichier… chwiya sbar ⏳","think");
  try{const t=await extractFile(file);if(!t||!t.trim())throw new Error("aucun texte trouvé (fichier scanné ?)");
    AS.full=t;AS.pf=AS.pt="";asSetCourse(t);AS.fname=file.name;asDrawPages();asCourseMeta();
    if(!AS.title)AS.title=file.name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").slice(0,80),$("#as-title")&&($("#as-title").value=AS.title);
    asSay(AS.cut?"Ton cours est très long : je garde les 40 000 premiers caractères. Mzyan quand même !":`Mzyan ! J'ai lu ${AS.course.length.toLocaleString("fr-FR")} caractères. Passe aux réglages 👇`,"happy")}
  catch(e){AS.fname="";asCourseMeta();const msg=String(e&&e.message||e);
    if(m){m.className="as-meta warn";m.textContent=`⚠️ Impossible de lire « ${file.name} » : ${msg}. Tu peux copier-coller le texte à la place.`}
    asSay("Ma3lich, je n'arrive pas à lire ce fichier. Copie-colle le texte du cours ici.","sad")}}
async function asCopyPrompt(){const err=$("#as-cerr");err.textContent="";
  if(AS.course.trim().length<40){err.textContent="Ajoute d'abord le cours (étape 1).";asSay("Il me faut le cours d'abord 😉","think");asFocus(1);toast(dual("Ajoute d’abord ton cours.","أضف درسك أولاً."));return}
  if(!asTypes().size){err.textContent="Choisis au moins un type de question utilisable dans cette langue.";return}
  AS.prompt=buildPrompt({course:AS.course,title:AS.title||"Quiz",n:AS.n,level:AS.level,types:asTypes(),lang:AS.qlang});
  let ok=false;try{await navigator.clipboard.writeText(AS.prompt);ok=true}catch(e){ok=false}
  const fb=$("#as-pfall");
  if(ok){Snd.good();AS.copied=true;fb.innerHTML=`<div class="as-ok">✔ Consigne copiée (${AS.prompt.length.toLocaleString("fr-FR")} caractères). Colle-la dans le chatbot avec Ctrl+V.</div>`;
    asSay("Copié ! Colle-la dans ChatGPT, Gemini ou Claude, puis reviens avec la réponse. Yallah !","happy")}
  else{fb.innerHTML=`<p class="as-meta warn">La copie automatique n'a pas marché : le texte est sélectionné ci-dessous, copie-le avec Ctrl+C (ou appui long → Copier).</p><textarea class="as-ta" id="as-ptxt" readonly>${esc(AS.prompt)}</textarea>`;
    const t=$("#as-ptxt");t.focus();t.select();try{ok=document.execCommand("copy")}catch(e){}AS.copied=true;
    asSay("Sélectionne la consigne et copie-la, puis colle-la dans le chatbot.","think")}
  asDrawStepper()}
function asImport(){AS.resp=$("#as-resp").value;
  if(!AS.resp.trim()){AS.report={err:"Colle d'abord la réponse de l'IA dans la zone ci-dessus."};asDrawReport();return}
  try{const obj=aiParse(AS.resp);const {quiz,bad}=buildQuiz(obj,AS.title||"Quiz IA");
    if(!quiz.questions.length)throw "Aucune question valide : "+reportText(0,bad);
    if(!AS.title)AS.title=quiz.title;
    const cut=obj&&obj._cut?" — ⚠️ La réponse de l'IA était coupée : seules les questions complètes ont été gardées. Pour en avoir plus, demande 10 questions ou écris à l'IA « Continue le JSON ».":"";
    FB.count("quiz_crees");AS.draft=quiz;AS.saved=false;AS.editing=-1;AS.report={ok:reportText(quiz.questions.length,bad)+cut,bad:bad.length+(cut?1:0)};
    Snd.good();asSay(bad.length?`${quiz.questions.length} questions importées, ${bad.length} ignorées. Ma3lich, vérifie l'aperçu 👀`:`Bsahtek ! ${quiz.questions.length} questions prêtes. Vérifie-les avant de jouer 👀`,"happy");
    asDrawReport();asDrawPreview();asDrawStepper();asSaveDraft2();asFocus(5);if(AS.report.bad)toast(AS.report.ok,6500)}
  catch(e){Snd.bad();AS.report={err:typeof e==="string"?e:String(e&&e.message||e)};asDrawReport();
    asSay("Hmm, je n'arrive pas à lire cette réponse. Copie bien TOUTE la réponse de l'IA.","sad")}}
function asDrawReport(){const r=$("#as-report");if(!r)return;const x=AS.report;
  r.innerHTML=!x?"":x.err?`<div class="as-bad">⚠️ ${esc(x.err)}</div>`:`<div class="${x.bad?"as-warn":"as-ok"}">${x.bad?"⚠️":"✔"} ${esc(x.ok)}</div>`}

/* ---------- aperçu et édition ---------- */
function qSummary(q){const S=s=>esc(s);
  switch(q.type){
    case "mcq":return `✔ <b>${S(q.opts[q.a])}</b> · <span>${q.opts.filter((_,i)=>i!==q.a).map(S).join(" · ")}</span>`;
    case "tfset":return q.st.map(s=>`<b style="color:${s[1]?"var(--good)":"var(--bad)"}">${s[1]?"V":"F"}</b> ${S(s[0])}`).join("<br>");
    case "order":return q.items.map((it,i)=>`${i+1}. ${S(it.t)}`).join(" → ");
    case "match":return q.pairs.map(p=>`${S(p[0])} ↔ ${S(p[1])}`).join(" · ");
    case "sort":return q.bins.map((b,bi)=>`<b>${S(b)}</b> : ${q.items.filter(it=>it[1]===bi).map(it=>S(it[0])).join(", ")||"—"}`).join("<br>");
    case "word":return `✔ <b>${S(q.word)}</b> · lettres pièges : ${S(q.decoys)}`;
    case "num":return `✔ <b>${S(q.a)} ${S(q.unit||"")}</b>${q.help?` · indice : ${S(q.help)}`:""}`;
    case "slider":return `✔ <b>${S(q.a)}${S(q.unit||"")}</b> (entre ${S(q.min)} et ${S(q.max)}, ±${S(q.tol)})`;
    case "text":return `✔ <b>${q.a.map(S).join(" · ")}</b>`;
    case "poll":return `🗳️ ${q.opts.map(S).join(" · ")}`;
    case "errtext":return `${S(q.text)}<br>${q.errors.map(e=>`<s>${S(e.w)}</s> → <b>${S(e.fix)}</b>`).join(" · ")}`;
  }return ""}
const sp=(s)=>String(s??"");
// modèles pour « ➕ Ajouter une question » (à compléter ensuite dans l'éditeur)
const Q_TPL={mcq:()=>({type:"mcq",q:"Nouvelle question ?",opts:["Bonne réponse","Choix 2","Choix 3","Choix 4"],a:0,ex:"",t:60}),
  tfset:()=>({type:"tfset",q:"Vrai ou faux ?",st:[["Affirmation 1",true,""],["Affirmation 2",false,""],["Affirmation 3",true,""],["Affirmation 4",false,""]],ex:"",t:60}),
  text:()=>({type:"text",q:"Nouvelle question à réponse écrite ?",a:["réponse"],ex:"",t:60}),
  poll:()=>({type:"poll",q:"Votre avis ?",opts:["Oui","Non","Je ne sais pas"],ex:"",t:60})};
const EDIT={
  mcq:{lines:["Choix (4 lignes) : mets * devant la bonne réponse",q=>q.opts.map((o,i)=>(i===q.a?"* ":"")+o).join("\n"),(L,r)=>{r.opts=L.map(x=>x.replace(/^\*\s*/,""));r.a=L.findIndex(x=>/^\*/.test(x))}]},
  tfset:{lines:["Affirmations : V ou F | affirmation | explication",q=>q.st.map(s=>`${s[1]?"V":"F"} | ${s[0]} | ${s[2]||""}`).join("\n"),(L,r)=>{r.st=L.map(l=>{const p=l.split("|").map(x=>x.trim());return [p[1]||"",/^(v|vrai|true)$/i.test(p[0]),p.slice(2).join(" | ")]})}]},
  order:{lines:["Cartes dans le BON ordre : titre | détail",q=>q.items.map(it=>it.t+(it.s?" | "+it.s:"")).join("\n"),(L,r)=>{r.items=L.map(l=>{const p=l.split("|");return {t:p[0].trim(),s:p.slice(1).join("|").trim()}})}]},
  match:{lines:["Paires : gauche | droite",q=>q.pairs.map(p=>p[0]+" | "+p[1]).join("\n"),(L,r)=>{r.pairs=L.map(l=>{const p=l.split("|");return [p[0].trim(),p.slice(1).join("|").trim()]})}]},
  sort:{fields:[["bins","Catégories (séparées par |)",q=>q.bins.join(" | "),(v,r)=>{r.bins=v.split("|").map(s=>s.trim()).filter(Boolean)}]],
    lines:["Cartes : texte | numéro de la catégorie (1, 2, 3…)",q=>q.items.map(it=>it[0]+" | "+(it[1]+1)).join("\n"),(L,r)=>{r.items=L.map(l=>{const p=l.split("|");return [p[0].trim(),Math.round(aiNum(p[1]))-1]})}]},
  word:{fields:[["word","Mot (majuscules, sans accents)"],["decoys","Lettres pièges"]]},
  num:{fields:[["a","Réponse (nombre entier)"],["unit","Unité"],["help","Indice du joker"]]},
  slider:{fields:[["min","Min"],["max","Max"],["step","Pas"],["a","Réponse"],["tol","Tolérance ±"],["unit","Unité",q=>sp(q.unit).trim()]]},
  text:{lines:["Réponses acceptées (une par ligne)",q=>q.a.join("\n"),(L,r)=>{r.a=L}]},
  poll:{lines:["Choix du sondage (2 à 4 lignes)",q=>q.opts.join("\n"),(L,r)=>{r.opts=L}]},
  errtext:{fields:[["text","Texte (avec les 3 mots faux)",null,null,"area"]],
    lines:["Erreurs : mot faux | mot correct | pourquoi",q=>q.errors.map(e=>`${e.w} | ${e.fix} | ${e.why||""}`).join("\n"),(L,r)=>{r.errors=L.map(l=>{const p=l.split("|").map(x=>x.trim());return {w:p[0]||"",fix:p[1]||"",why:p.slice(2).join(" | ")}})}]}};
function editHTML(q){const d=EDIT[q.type];
  const f=(d.fields||[]).map(([k,lab,get,_s,kind])=>{const v=get?get(q):sp(q[k]);
    return kind==="area"?`<label>${esc(lab)}<textarea data-f="${k}" rows="3">${esc(v)}</textarea></label>`:`<label>${esc(lab)}<input data-f="${k}" value="${esc(v)}"></label>`}).join("");
  return `<div class="qc-edit">
    <label>Question<textarea data-f="q" rows="2">${esc(q.q)}</textarea></label>
    ${f?`<div class="qc-row">${f}</div>`:""}
    ${d.lines?`<label>${esc(d.lines[0])}<textarea data-f="_lines" rows="${Math.max(3,d.lines[1](q).split("\n").length+1)}">${esc(d.lines[1](q))}</textarea></label>`:""}
    <label>Explication<textarea data-f="ex" rows="2">${esc(q.ex||"")}</textarea></label>
    <div class="qc-row"><label>Durée (s)<input data-f="t" type="number" min="10" max="180" value="${esc(q.t)}"></label><label>Diapo / page<input data-f="sl" type="number" min="1" value="${esc(q.sl||"")}"></label></div>
    ${q.type==="poll"?"":`<label class="chk"><input type="checkbox" data-f="dbl" ${q.dbl?"checked":""}> ×2 Points doubles pour cette question</label>`}
    <div class="err" data-f="_err"></div>
    <div class="as-actions"><button class="btn teal" data-act="esave">✔ Enregistrer la question</button><button class="btn ghost" data-act="ecancel">Annuler</button></div></div>`}
function readEdit(card,q){const d=EDIT[q.type];const g=k=>{const e=card.querySelector(`[data-f="${k}"]`);return e?e.value:""};
  const db=card.querySelector('[data-f="dbl"]');const r={type:q.type,q:g("q"),ex:g("ex"),t:g("t"),sl:g("sl"),hint:q.hint,dbl:db&&db.checked?1:0};
  for(const [k,,,set] of (d.fields||[])){if(set)set(g(k),r);else r[k]=g(k)}
  if(d.lines)d.lines[2](g("_lines").split("\n").map(x=>x.trim()).filter(Boolean),r);
  return normQ(r,{shuffle:false})}
function asDrawPreview(){const box=$("#as-prev");if(!box)return;const z=AS.draft;
  if(!z){box.innerHTML=`<p class="muted" style="font-weight:700;margin:0">Importe la réponse de l'IA (étape 4) ou ouvre un quiz de « Mes quiz » : les questions apparaîtront ici.</p>`;return}
  const multi=NET.status==="ok"||NET.status==="peer"||NET.status==="fb";
  box.innerHTML=`<label class="field" style="margin-bottom:12px">Titre<input id="as-dtitle" maxlength="80" value="${esc(z.title)}"></label>
   <div class="as-meta" style="margin-bottom:8px">${z.questions.length} questions · environ ${Math.round(z.questions.reduce((a,q)=>a+q.t+20,0)/60)} min${AS.saved?" · ✔ enregistré":" · pas encore enregistré"}</div>
   <div class="qcards">${z.questions.map((q,i)=>`<div class="qcard" data-i="${i}" ${AS.editing===i?"":"draggable=\"true\""}>
     <div class="qc-top"><span class="qc-n">${i+1}</span><span class="tybadge">${esc(TYPELABEL[q.type])}</span>${q.dbl?'<span class="tybadge x2">×2</span>':""}<span class="as-meta">${q.t} s${q.sl?` · diapo ${q.sl}`:""}</span>
       <span class="qc-btns"><button data-act="edit" title="Modifier">✏️</button><button data-act="up" title="Monter" ${i?"":"disabled"}>⬆</button><button data-act="down" title="Descendre" ${i<z.questions.length-1?"":"disabled"}>⬇</button><button data-act="del" title="Supprimer">🗑</button></span></div>
     ${AS.editing===i?editHTML(q):`<div class="qc-q">${esc(q.q)}</div><div class="qc-a">${qSummary(q)}</div>${q.ex?`<div class="qc-a">💡 ${esc(q.ex)}</div>`:""}`}
   </div>`).join("")}</div>
   <div class="as-add"><span>➕ Ajouter une question</span>${Object.keys(Q_TPL).map(t=>`<button class="sbtn" data-add="${t}">${esc(TYPELABEL[t])}</button>`).join("")}</div>
   <div class="as-actions as-bottom"><button class="btn ghost" id="as-solo" ${z.questions.length?"":"disabled"}>▶ Tester en solo</button><button class="btn teal" id="as-save">💾 Enregistrer</button><button class="sbtn" id="as-pub" ${z.questions.length?"":"disabled"}>${dual("Proposer à la bibliothèque","اقترح النشر في المكتبة")}</button><button class="btn" id="as-host" ${multi&&z.questions.length?"":"disabled"}>🏔️ Lancer une partie</button></div>
   ${multi?"":`<div class="as-meta">Le mode multijoueur n'est pas disponible ici (pas de connexion) : le test en solo marche partout.</div>`}`;
  $("#as-dtitle").oninput=e=>{z.title=e.target.value.slice(0,80)||"Quiz IA";AS.saved=false};
  // glisser-déposer pour réordonner (ordinateur) ; les flèches ⬆ ⬇ restent pour le téléphone
  const qc=box.querySelector(".qcards");let dragI=-1;
  qc.ondragstart=e=>{const c=e.target.closest(".qcard");if(!c)return;dragI=+c.dataset.i;c.classList.add("dragging");e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",String(dragI))}catch(_){}};
  qc.ondragover=e=>{if(dragI<0)return;e.preventDefault();const c=e.target.closest(".qcard");qc.querySelectorAll(".drop-here").forEach(x=>x.classList.remove("drop-here"));if(c&&+c.dataset.i!==dragI)c.classList.add("drop-here")};
  qc.ondragend=()=>{dragI=-1;qc.querySelectorAll(".dragging,.drop-here").forEach(x=>x.classList.remove("dragging","drop-here"))};
  qc.ondrop=e=>{e.preventDefault();const c=e.target.closest(".qcard");if(!c||dragI<0)return;const j=+c.dataset.i;if(j===dragI)return;
    const [m]=z.questions.splice(dragI,1);z.questions.splice(j,0,m);dragI=-1;reId(z);AS.editing=-1;AS.saved=false;Snd.tap();asDrawPreview();asDrawStepper();asSaveDraft2()};
  box.querySelector(".qcards").onclick=e=>{const b=e.target.closest("[data-act]");if(!b)return;const card=b.closest(".qcard");const i=+card.dataset.i;const qs=z.questions;Snd.tap();
    const act=b.dataset.act;
    if(act==="edit"){AS.editing=AS.editing===i?-1:i}
    else if(act==="ecancel"){AS.editing=-1}
    else if(act==="esave"){try{const nq=readEdit(card,qs[i]);qs[i]=nq;reId(z);AS.editing=-1;AS.saved=false;asSay("Question modifiée, top !","happy")}
      catch(err){card.querySelector('[data-f="_err"]').textContent="⚠️ "+(typeof err==="string"?err:err.message);return}}
    else if(act==="up"&&i>0){[qs[i-1],qs[i]]=[qs[i],qs[i-1]];AS.editing=-1;AS.saved=false}
    else if(act==="down"&&i<qs.length-1){[qs[i+1],qs[i]]=[qs[i],qs[i+1]];AS.editing=-1;AS.saved=false}
    else if(act==="del"){const [gone]=qs.splice(i,1);AS.editing=-1;AS.saved=false;undoBar(()=>{qs.splice(Math.min(i,qs.length),0,gone);reId(z);AS.saved=false;asDrawPreview();asDrawStepper();asSaveDraft2()})}
    reId(z);asDrawPreview();asDrawStepper()};
  box.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{Snd.tap();const nq=normQ(Q_TPL[b.dataset.add](),{shuffle:false});z.questions.push(nq);reId(z);AS.editing=z.questions.length-1;AS.saved=false;asDrawPreview();asDrawStepper();asSaveDraft2();
    const c=box.querySelector(`.qcard[data-i="${AS.editing}"]`);if(c){c.scrollIntoView({behavior:"smooth",block:"center"});const t=c.querySelector('[data-f="q"]');if(t){t.focus();t.select()}}});
  $("#as-save").onclick=()=>{asSaveDraft();Snd.good();toast("Quiz enregistré ✔");asSay("C'est enregistré ! Tu le retrouves dans « Mes quiz ».","happy")};
  $("#as-solo").onclick=()=>{Snd.start();renderProfile("solo",cloneQuiz(z))};
  $("#as-pub").onclick=()=>{if(typeof publicLibraryPublish==="function")publicLibraryPublish(cloneQuiz(z));else homeLibrary()};
  $("#as-host").onclick=()=>{asSaveDraft();Snd.start();renderHostSetup(z.id)};
}
function asSaveDraft(){const z=AS.draft;if(!z)return;reId(z);
  if(!Quizzes.upsert(z)){toast("Impossible d'enregistrer : la mémoire du navigateur est pleine ou bloquée.",4000);return}
  AS.saved=true;asDrawPreview();asDrawMine();asDrawStepper()}


/* ---------- partage d'un quiz par lien (Firebase : shared/{id}) ---------- */
const qhash=z=>{let h=5381;const s=JSON.stringify([z.title,z.questions]);for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36)};
const shareURL=id=>location.origin+location.pathname+"?quiz="+id;
async function shareQuiz(z){if(typeof FB==="undefined"||!FB.ready)throw "Le partage par lien a besoin de la connexion en ligne.";
  const h=qhash(z);if(!(z.share&&z.share.h===h)){const id=privateLinkId();
    await FB.play.database().ref("shared/"+id).set({q:JSON.stringify({title:z.title,questions:z.questions}),at:Date.now()});z.share={id,h};Quizzes.upsert(z)}
  return shareURL(z.share.id)}
function shareBoxHTML(url,title){const msg=encodeURIComponent(`Quiz « ${title} » sur Etcho Quiz : ${url}`);
  return `<div class="share-box"><input readonly value="${esc(url)}" aria-label="Lien de partage"><button class="sbtn" data-copy>📋 Copier</button><a class="sbtn" href="https://wa.me/?text=${msg}" target="_blank" rel="noopener">WhatsApp</a>${navigator.share?'<button class="sbtn" data-native>Partager…</button>':""}</div>`}
// lien ?quiz=… ouvert : proposer d'ajouter le quiz partagé
async function importShared(id){if(!/^[a-z0-9]{6,20}$/.test(id))return;
  for(let i=0;i<120&&NET.status==="pending";i++)await new Promise(r=>setTimeout(r,250));
  if(NET.status!=="fb"){toast("Impossible d'ouvrir le quiz partagé : pas de connexion.",4500);return}
  let data;try{const v=(await FB.play.database().ref("shared/"+id).get()).val();data=v&&JSON.parse(v.q)}catch(e){data=null}
  if(!data||!Array.isArray(data.questions)||data.questions.length>500){toast("Ce lien de quiz n'existe pas ou plus.",4500);return}
  const host=$(".wrap");if(!host)return;const d=document.createElement("div");d.className="card share-in";
  d.innerHTML=`<b>📥 Quiz partagé avec toi</b><div>« ${esc(data.title||"Quiz")} » · ${data.questions.length} questions</div><div class="as-actions"><button class="btn" data-yes>Ajouter à mes quiz</button><button class="btn ghost" data-no>Ignorer</button></div>`;
  host.prepend(d);
  d.querySelector("[data-no]").onclick=()=>d.remove();
  d.querySelector("[data-yes]").onclick=()=>{const {quiz,bad}=buildQuiz(data,"Quiz partagé",{shuffle:false});if(!quiz.questions.length){toast("Ce quiz ne contient pas de question valide.");return}
    Quizzes.upsert(quiz);Snd.good();toast("Quiz ajouté à « Mes quiz » ✔");AS.draft=Quizzes.get(quiz.id);AS.saved=true;renderStudio();setTimeout(()=>$("#as-s5")&&asFocus(5),300)}}

// bandeau « Question supprimée · Annuler » (6 s)
function undoBar(undo){document.querySelectorAll(".undo-bar").forEach(x=>x.remove());const d=document.createElement("div");d.className="undo-bar";d.setAttribute("role","status");
  d.innerHTML='<span>Question supprimée</span><button class="sbtn">↩ Annuler</button>';document.body.appendChild(d);
  const t=setTimeout(()=>d.remove(),6000);d.querySelector("button").onclick=()=>{clearTimeout(t);d.remove();Snd.tap();undo()}}

/* ---------- mes quiz ---------- */
const slug=s=>deaccent(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,50)||"quiz";
function downloadFile(name,text){const b=new Blob([text],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
// bandeau cloud : connexion Google pour retrouver ses quiz sur tous ses appareils (si Firebase est configuré)
function cloudBarHTML(){
  if(typeof FB==="undefined"||!FB.ready)return `<div class="cloudbar"><span>💾 Tes quiz sont enregistrés dans ce navigateur. Pense à les télécharger en .json pour les garder.</span></div>`;
  if(!Cloud.user)return `<div class="cloudbar"><span>☁️ Connecte-toi pour retrouver tes quiz sur tous tes appareils.</span><button class="sbtn" data-cloud="in">Se connecter avec Google</button></div>`;
  return `<div class="cloudbar on"><span>☁️ Connecté : <b>${Account.label()}</b> · ${Cloud.busy?"synchronisation…":"quiz synchronisés"}</span><button class="sbtn" data-cloud="sync">↻ Synchroniser</button><button class="sbtn" data-cloud="out">Se déconnecter</button></div>`}
function bindCloudBar(box){box.querySelectorAll("[data-cloud]").forEach(b=>b.onclick=async()=>{Snd.tap();const a=b.dataset.cloud;
  try{if(a==="in"){await Cloud.signIn();asSay("Mzyan ! Tes quiz sont maintenant sauvegardés en ligne ☁️","happy")}
    else if(a==="out"){await Cloud.signOut();toast("Déconnecté (les quiz restent dans ce navigateur)")}
    else{b.disabled=true;await Cloud.sync();toast("Quiz synchronisés ✔")}}
  catch(e){toast("Connexion impossible : "+(e.message||e.code||e),4500)}
  asDrawMine()})}
function asDrawMine(){const box=$("#as-myq");if(!box)return;const list=Quizzes.list();
  box.innerHTML=cloudBarHTML()+`<div class="myq">${list.length?list.map(z=>`<div class="it" data-id="${esc(z.id)}">
      <b>${esc(z.title)}<br><span class="as-meta">${z.questions.length} questions · ${new Date(z.created||Date.now()).toLocaleDateString("fr-FR")}${AS.draft&&AS.draft.id===z.id?" · ouvert":""}</span></b>
      ${AS.confirmDel===z.id?`<span class="as-meta warn">Supprimer définitivement ?</span><button class="sbtn danger" data-act="delok">Oui, supprimer</button><button class="sbtn" data-act="delno">Annuler</button>`
       :`<button class="sbtn" data-act="open">Ouvrir</button><button class="sbtn" data-act="dup">Dupliquer</button><button class="sbtn" data-act="share">🔗 Partager</button><button class="sbtn" data-act="dl">⬇ Télécharger .json</button><button class="sbtn" data-act="del">🗑 Supprimer</button>`}
    </div>`).join(""):`<p class="muted" style="font-weight:700;margin:0">Aucun quiz enregistré pour l'instant.</p>`}</div>
    <div class="as-actions" style="margin-top:12px"><label class="sbtn" style="cursor:pointer">⬆ Importer .json<input type="file" id="as-jin" accept=".json,application/json" hidden></label></div>`;
  bindCloudBar(box);
  box.querySelector(".myq").onclick=e=>{const b=e.target.closest("[data-act]");if(!b)return;const id=b.closest(".it").dataset.id;const z=Quizzes.get(id);if(!z)return;Snd.tap();
    switch(b.dataset.act){
      case "open":AS.draft=z;AS.saved=true;AS.editing=-1;AS.report=null;AS.title=z.title;asDrawReport();asDrawPreview();asDrawStepper();asDrawMine();asFocus(5);
        asSay(`« ${z.title} » est ouvert. Tu peux le modifier ou le jouer !`,"happy");break;
      case "dup":{const c=cloneQuiz(z);c.id=Quizzes.newId();c.title=(z.title+" (copie)").slice(0,80);c.created=Date.now();reId(c);Quizzes.upsert(c);toast("Quiz dupliqué ✔");asDrawMine();break}
      case "share":{const it=b.closest(".it");b.disabled=true;b.textContent="⏳";
        shareQuiz(z).then(url=>{it.querySelector(".share-box")?.remove();it.insertAdjacentHTML("beforeend",shareBoxHTML(url,z.title));const sb=it.querySelector(".share-box");
          sb.querySelector("[data-copy]").onclick=async()=>{try{await navigator.clipboard.writeText(url);toast("Lien copié ✔")}catch(e){sb.querySelector("input").select()}};
          const nb=sb.querySelector("[data-native]");if(nb)nb.onclick=()=>navigator.share({title:z.title,text:"Quiz Etcho Quiz",url}).catch(()=>{});
          b.disabled=false;b.textContent="🔗 Partager"}).catch(err=>{b.disabled=false;b.textContent="🔗 Partager";toast(typeof err==="string"?err:"Partage impossible : "+(err.message||err),4500)});break}
      case "dl":downloadFile(slug(z.title)+".json",JSON.stringify({title:z.title,created:z.created,questions:z.questions},null,2));break;
      case "del":AS.confirmDel=id;asDrawMine();break;
      case "delno":AS.confirmDel=null;asDrawMine();break;
      case "delok":if(!Quizzes.remove(id))return;AS.confirmDel=null;if(AS.draft&&AS.draft.id===id)AS.saved=false;toast("Quiz supprimé");asDrawMine();asDrawPreview();asDrawStepper();break}};
  $("#as-jin").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
    try{if(f.size>5000000)throw "5 Mo maximum.";const data=aiParse(await f.text());const arr=Array.isArray(data)&&data.length&&data[0]&&Array.isArray(data[0].questions)?data:data&&Array.isArray(data.quizzes)?data.quizzes:[data];
      if(arr.length>100)throw "100 quiz maximum par fichier.";const msgs=[];let n=0,nb=0;for(const one of arr){const {quiz,bad}=buildQuiz(one,f.name.replace(/\.json$/i,""),{shuffle:false});nb+=bad.length;
        if(quiz.questions.length){Quizzes.upsert(quiz);n++}msgs.push(`« ${quiz.title} » : ${reportText(quiz.questions.length,bad)}`)}
      asDrawMine();AS.report={ok:msgs.join(" — "),bad:nb||(n?0:1)};asDrawReport();toast(n?`${n} quiz importé${n>1?"s":""} ✔`:"Aucune question valide dans ce fichier",3500);
      asSay(n?"Quiz importé ! Ouvre-le dans « Mes quiz ».":"Ce fichier ne contient pas de question valide.",n?"happy":"sad")}
    catch(err){toast("Fichier .json illisible : "+(typeof err==="string"?err:err.message),4500);asSay("Ce fichier .json est illisible, ma3lich.","sad")}};
}
