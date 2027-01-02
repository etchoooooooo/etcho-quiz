/* Etcho Quiz · résultats des parties (formateur)
   À la fin de chaque partie en classe, on garde qui a répondu quoi : dans ce navigateur (localStorage
   "etcho_results", 50 dernières parties) et en ligne si le formateur est connecté avec Google.
   Écran « 📊 Résultats » : tableau stagiaires × questions, réussite par question, export Excel (CSV). */
const RES_KEY="etcho_results";
const Results={
  list(){try{const a=JSON.parse(ls.get(Account.key(RES_KEY))||"[]");return Array.isArray(a)?a:[]}catch(e){return []}},
  saveAll(a){try{localStorage.setItem(Account.key(RES_KEY),JSON.stringify(a.slice(0,50)));return true}catch(e){return false}},
  add(r){const a=this.list().filter(x=>x.id!==r.id);a.unshift(r);this.saveAll(a);if(typeof Cloud!=="undefined"&&Cloud.enabled())Cloud.putResult(r)},
  remove(id){this.saveAll(this.list().filter(x=>x.id!==id));if(typeof Cloud!=="undefined"&&Cloud.enabled())Cloud.delResult(id)},
  get(id){return this.list().find(x=>x.id===id)||null}};

// résumé d'une partie terminée (moteur côté formateur)
function buildResult(e,title){const all=e.sel.slice(0,e.qstats.length).map(id=>QBY[id]);const ks=all.map((q,k)=>q&&q.type!=="poll"?k:-1).filter(k=>k>=0);const qs=ks.map(k=>all[k]);
  const players=e.ranking().filter(p=>!p.bot).map((p,i)=>({rank:i+1,n:p.n,royal:p.royal||null,score:p.score,best:p.best||0,team:p.team!=null?p.team:-1,
    eligible:p.escapeAt==null?ks.length:ks.filter(k=>k<=p.escapeAt).length,
    r:ks.map(k=>{const q=all[k],a=p.ans[k];return a?Math.round(grade(q,a.v)*100)/100:null})}));
  return {id:"r"+Date.now().toString(36),quiz:title||"Quiz",date:Date.now(),teams:e.teams||0,
    review:JSON.stringify(qs),questions:qs.map(q=>({q:q.q,type:q.type})),players}}
const pct=x=>x==null?"–":Math.round(x*100)+" %";
function qRates(r){return r.questions.map((_,k)=>{const v=r.players.filter(p=>p.eligible==null||k<p.eligible);return v.length?v.reduce((a,p)=>a+(p.r[k]||0),0)/v.length:0})}
function playerRate(p){const n=p.eligible??p.r.length;return n?p.r.reduce((a,b)=>a+(b||0),0)/n:0}

// export Excel : CSV séparé par « ; » avec BOM UTF-8 (s'ouvre directement dans Excel en français)
function resultCSV(r){const c=v=>{v=String(v==null?"":v);if(/^\s*[=+@-]/.test(v))v="'"+v;return /[;"\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const head=["Rang","Prénom",...(r.teams?["Équipe"]:[]),"Score","Meilleure série",...r.questions.map((q,i)=>"Q"+(i+1)),"Réussite (%)"];
  const rows=r.players.map(p=>[p.rank,p.n,...(r.teams?[p.team>=0?TEAMS[p.team].n:""]:[]),p.score,p.best,...p.r.map(x=>x==null?"":Math.round(x*100)),Math.round(playerRate(p)*100)]);
  const rates=qRates(r);
  const lines=[["Quiz",r.quiz],["Date",new Date(r.date).toLocaleString("fr-FR")],[],head,...rows,[],["","Réussite par question",...(r.teams?[""]:[]),"","",...rates.map(x=>Math.round(x*100))],[],
    ["N°","Question"],...r.questions.map((q,i)=>["Q"+(i+1),q.q])];
  return "﻿"+lines.map(l=>l.map(c).join(";")).join("\r\n")}

function renderResults(openId){VIEW="results";const list=Results.list();const r=openId?Results.get(openId):null;
  const back=`<button class="back" id="bk">← ${r?"Tous les résultats":"Accueil"}</button>`;
  if(!r){app.innerHTML=topbar()+`<div class="wrap studio"><div class="as-head">${back}<h2>📊 Résultats des parties</h2></div>
    ${weeklyPlus(list)}<section class="card as-sec">${list.length?`<div class="myq">${list.map(x=>`<div class="it"><b>${esc(x.quiz)}<br><span class="as-meta">${new Date(x.date).toLocaleString(LANG==="ar"?"ar-MA":"fr-FR",{dateStyle:"medium",timeStyle:"short"})} · ${x.players.length} stagiaire${x.players.length>1?"s":""} · réussite ${pct(x.players.length?x.players.reduce((a,p)=>a+playerRate(p),0)/x.players.length:0)}</span></b>
      <button class="sbtn" data-open="${esc(x.id)}">Voir</button><button class="sbtn" data-csv="${esc(x.id)}">⬇ Excel</button><button class="sbtn" data-del="${esc(x.id)}">🗑</button></div>`).join("")}</div>`
      :`<div class="empty-q"><div style="font-size:44px">📊</div><b>Pas encore de résultats</b><p>Les résultats apparaissent ici à la fin de chaque partie en classe.</p></div>`}</section>
    <section class="card as-sec" id="hw-list"></section></div>`;
    bindBar();$("#bk").onclick=renderHome;if(typeof hwDrawList==="function")hwDrawList($("#hw-list"));
    app.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{Snd.tap();renderResults(b.dataset.open)});
    app.querySelectorAll("[data-csv]").forEach(b=>b.onclick=()=>resDownload(Results.get(b.dataset.csv)));
    app.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{if(b.dataset.sure){Results.remove(b.dataset.del);renderResults()}else{b.dataset.sure=1;b.textContent="Supprimer ?";b.classList.add("danger")}});
    return}
  const rates=qRates(r);const cell=x=>x==null?`<td class="rz na" title="pas de réponse">–</td>`:`<td class="rz ${x>=.999?"ok":x>0?"mid":"ko"}">${x>=.999?"✔":x>0?Math.round(x*100)+"%":"✗"}</td>`;
  app.innerHTML=topbar()+`<div class="wrap studio"><div class="as-head">${back}<h2>📊 ${esc(r.quiz)}</h2></div>
   <div class="as-meta">${new Date(r.date).toLocaleString(LANG==="ar"?"ar-MA":"fr-FR",{dateStyle:"full",timeStyle:"short"})} · ${r.players.length} stagiaires · ${r.questions.length} questions</div>
   <div class="as-actions"><button class="btn" id="csv">⬇ Télécharger pour Excel</button></div>
   ${insights(r,rates)}<section class="card as-sec"><h3>Points à revoir</h3><div class="review">${r.questions.map((q,i)=>({q,i,x:rates[i]})).sort((a,b)=>a.x-b.x).slice(0,3).map(o=>`<div class="rv"><span class="pc">${pct(o.x)}</span><b>Q${o.i+1} · ${esc(o.q.q)}</b></div>`).join("")}</div></section>
   <section class="card as-sec"><h3>Stagiaires × questions</h3><div class="rtab-wrap"><table class="rtab"><thead><tr><th>#</th><th>Prénom</th>${r.teams?"<th>Équipe</th>":""}<th>Score</th>${r.questions.map((q,i)=>`<th title="${esc(q.q)}">Q${i+1}</th>`).join("")}<th>Réussite</th></tr></thead>
     <tbody>${r.players.map(p=>`<tr><td>${p.rank}</td><td class="nm">${displayNamePlate(p.n,p.royal)} ${playerRate(p)>=.5?`<button data-proof="${r.players.indexOf(p)}" aria-label="Attestation">🎓</button>`:""}</td>${r.teams?`<td>${p.team>=0?`<span class="tdot" style="background:${TEAMS[p.team].c}"></span>${esc(TEAMS[p.team].n)}`:""}</td>`:""}<td><b>${p.score}</b></td>${p.r.map(cell).join("")}<td><b>${pct(playerRate(p))}</b></td></tr>`).join("")}</tbody>
     <tfoot><tr><td></td><td>Réussite</td>${r.teams?"<td></td>":""}<td></td>${rates.map(x=>`<td>${pct(x)}</td>`).join("")}<td></td></tr></tfoot></table></div></section>
   <section class="card as-sec"><h3>Questions</h3><ol class="rq">${r.questions.map(q=>`<li>${esc(q.q)} <span class="as-meta">· ${esc(TYPELABEL[q.type]||q.type)}</span></li>`).join("")}</ol></section></div>`;
  bindBar();$("#bk").onclick=()=>renderResults();$("#csv").onclick=()=>resDownload(r);
  app.querySelectorAll("[data-proof]").forEach(b=>b.onclick=()=>certificatePlus(r,+b.dataset.proof));
  if($("#remediate"))$("#remediate").onclick=()=>{
    const questions=JSON.parse(r.review).filter((_,i)=>rates[i]<.6).map(q=>normQ(q,{shuffle:false})).filter(Boolean);
    if(!questions.length)return toast("Quiz indisponible");
    const z=reId({id:Quizzes.newId(),title:"Révision · "+r.quiz,questions});
    if(Quizzes.upsert(z))renderHostSetup(z.id);else toast("Stockage plein")
  }}
function saveBlob(b,name){const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)}
// vrai fichier Excel mis en forme ; repli sur CSV si la bibliothèque ne peut pas se charger (hors ligne)
async function resDownload(r){if(!r)return;const d=new Date(r.date).toISOString().slice(0,10),base=`resultats-${slug(r.quiz)}-${d}`;
  try{const buf=await resultXLSX(r);saveBlob(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),base+".xlsx")}
  catch(e){console.warn("xlsx indisponible, CSV",e);saveBlob(new Blob([resultCSV(r)],{type:"text/csv;charset=utf-8"}),base+".csv")}
  toast("Fichier Excel téléchargé ✔")}

/* ---------- fichier Excel (.xlsx) mis en forme : feuilles Résultats, Questions, Équipes ---------- */
async function resultXLSX(r){
  if(!window.ExcelJS)await loadScriptOnce(["https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js","https://unpkg.com/exceljs@4.4.0/dist/exceljs.min.js"]);
  const wb=new ExcelJS.Workbook();wb.creator="Etcho Quiz";wb.created=new Date(r.date);
  const VIOLET="FF2E1065",VIOLET2="FF7C3AED",LAV="FFF3EEFF",WHITE="FFFFFFFF";
  const fill=c=>({type:"pattern",pattern:"solid",fgColor:{argb:c}});
  const thin={style:"thin",color:{argb:"FFDDD6F3"}};const box={top:thin,left:thin,bottom:thin,right:thin};
  const rateStyle=x=>x==null?{fill:fill("FFF1F1F4"),font:{color:{argb:"FF9A94AE"}}}:x>=.999?{fill:fill("FFDCFCE7"),font:{color:{argb:"FF166534"},bold:true}}:x>0?{fill:fill("FFFEF3C7"),font:{color:{argb:"FF92400E"},bold:true}}:{fill:fill("FFFEE2E2"),font:{color:{argb:"FF991B1B"},bold:true}};
  const title=(ws,text,sub,ncol)=>{ws.mergeCells(1,1,1,ncol);const t=ws.getCell(1,1);t.value=text;t.font={size:16,bold:true,color:{argb:WHITE}};t.fill=fill(VIOLET);t.alignment={vertical:"middle",horizontal:"left",indent:1};ws.getRow(1).height=30;
    ws.mergeCells(2,1,2,ncol);const s=ws.getCell(2,1);s.value=sub;s.font={italic:true,color:{argb:"FF5B5470"}};s.alignment={indent:1};ws.getRow(2).height=18};
  const header=(ws,row,labels)=>{const h=ws.getRow(row);labels.forEach((l,i)=>{const c=h.getCell(i+1);c.value=l;c.font={bold:true,color:{argb:WHITE}};c.fill=fill(VIOLET2);c.border=box;c.alignment={horizontal:"center",vertical:"middle",wrapText:true}});h.height=24};
  const when=new Date(r.date).toLocaleString("fr-FR",{dateStyle:"full",timeStyle:"short"}),rates=qRates(r),nq=r.questions.length,T=!!r.teams;

  /* --- feuille 1 : élèves × questions --- */
  const ws=wb.addWorksheet("Résultats",{views:[{state:"frozen",xSplit:T?3:2,ySplit:4}],properties:{tabColor:{argb:VIOLET2}}});
  const cols=["Rang","Prénom",...(T?["Équipe"]:[]),"Score","Meilleure série",...r.questions.map((_,i)=>"Q"+(i+1)),"Réussite"];
  title(ws,`Etcho Quiz · ${r.quiz}`,`${when} · ${r.players.length} stagiaire${r.players.length>1?"s":""} · ${nq} questions · ✔ juste  ◐ en partie  ✗ faux  – sans réponse`,cols.length);
  header(ws,4,cols);
  const q0=(T?6:5);// première colonne de question
  r.players.forEach((p,k)=>{const row=ws.getRow(5+k);const v=[p.rank,p.n,...(T?[p.team>=0?TEAMS[p.team].n:""]:[]),p.score,p.best,...p.r.map(x=>x==null?"–":x),playerRate(p)];
    v.forEach((x,i)=>{const c=row.getCell(i+1);c.value=x;c.border=box;c.alignment={horizontal:i===1?"left":"center",vertical:"middle"};if(k%2)c.fill=fill(LAV)});
    row.getCell(2).font={bold:true,color:{argb:"FF2E1065"}};row.getCell(T?4:3).font={bold:true};
    if(T&&p.team>=0)row.getCell(3).font={bold:true,color:{argb:"FF"+TEAMS[p.team].c.slice(1)}};
    p.r.forEach((x,i)=>{const c=row.getCell(q0+i);Object.assign(c,rateStyle(x));if(x!=null)c.numFmt="0%"});
    const tc=row.getCell(cols.length);tc.numFmt="0%";Object.assign(tc,rateStyle(playerRate(p)));
    if(k<3){const rk=row.getCell(1);rk.value=["🥇 1","🥈 2","🥉 3"][k];rk.font={bold:true}}row.height=20});
  const fr=ws.getRow(5+r.players.length);fr.getCell(2).value="Réussite par question";fr.getCell(2).font={bold:true,color:{argb:WHITE}};
  for(let i=1;i<=cols.length;i++){const c=fr.getCell(i);c.fill=fill(VIOLET);c.border=box;c.font=Object.assign({bold:true,color:{argb:WHITE}},c.font||{});c.alignment={horizontal:i===2?"left":"center"}}
  rates.forEach((x,i)=>{const c=fr.getCell(q0+i);c.value=x;c.numFmt="0%";Object.assign(c,rateStyle(x))});fr.height=22;
  ws.autoFilter={from:{row:4,column:1},to:{row:4+r.players.length,column:cols.length}};
  ws.columns.forEach((c,i)=>{c.width=i===0?8:i===1?20:(T&&i===2)?12:i<q0-1?11:i===cols.length-1?11:7});

  /* --- feuille 2 : questions, de la plus difficile à la plus facile --- */
  const wq=wb.addWorksheet("Questions",{views:[{state:"frozen",ySplit:4}],properties:{tabColor:{argb:"FFA21CAF"}}});
  title(wq,"Questions · de la plus difficile à la plus facile",`${r.quiz} · ${when}`,4);header(wq,4,["N°","Question","Type","Réussite"]);
  r.questions.map((q,i)=>({q,i,x:rates[i]})).sort((a,b)=>a.x-b.x).forEach((o,k)=>{const row=wq.getRow(5+k);
    [ "Q"+(o.i+1),o.q.q,TYPELABEL[o.q.type]||o.q.type,o.x].forEach((v,j)=>{const c=row.getCell(j+1);c.value=v;c.border=box;c.alignment={vertical:"middle",wrapText:j===1,horizontal:j===1?"left":"center"};if(k%2)c.fill=fill(LAV)});
    const c=row.getCell(4);c.numFmt="0%";Object.assign(c,rateStyle(o.x));if(k<3)row.getCell(2).font={bold:true,color:{argb:"FF991B1B"}}});
  wq.columns=[{width:7},{width:70},{width:20},{width:11}];

  /* --- feuille 3 : équipes --- */
  if(T){const wt=wb.addWorksheet("Équipes",{properties:{tabColor:{argb:"FFDB2777"}}});title(wt,"Classement des équipes","Score moyen par joueur",4);header(wt,4,["Rang","Équipe","Joueurs","Score moyen"]);
    teamStats(r.players.map(p=>({team:p.team,score:p.score})),r.teams).forEach((t,k)=>{const row=wt.getRow(5+k);[k+1,TEAMS[t.i].n,t.k,t.avg].forEach((v,j)=>{const c=row.getCell(j+1);c.value=v;c.border=box;c.alignment={horizontal:"center"}});
      row.getCell(2).font={bold:true,color:{argb:"FF"+TEAMS[t.i].c.slice(1)}};row.getCell(4).font={bold:true}});
    wt.columns=[{width:8},{width:16},{width:10},{width:14}]}
  return wb.xlsx.writeBuffer()}
