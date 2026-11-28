/* Etcho Quiz · résultats des parties (formateur)
   À la fin de chaque partie en classe, on garde qui a répondu quoi : dans ce navigateur (localStorage
   "etcho_results", 50 dernières parties) et en ligne si le formateur est connecté avec Google.
   Écran « 📊 Résultats » : tableau stagiaires × questions, réussite par question, export Excel (CSV). */
const RES_KEY="etcho_results";
const Results={
  list(){try{const a=JSON.parse(ls.get(RES_KEY)||"[]");return Array.isArray(a)?a:[]}catch(e){return []}},
  saveAll(a){try{localStorage.setItem(RES_KEY,JSON.stringify(a.slice(0,50)));return true}catch(e){return false}},
  add(r){const a=this.list().filter(x=>x.id!==r.id);a.unshift(r);this.saveAll(a);if(typeof Cloud!=="undefined"&&Cloud.enabled())Cloud.putResult(r)},
  remove(id){this.saveAll(this.list().filter(x=>x.id!==id));if(typeof Cloud!=="undefined"&&Cloud.enabled())Cloud.delResult(id)},
  get(id){return this.list().find(x=>x.id===id)||null}};

// résumé d'une partie terminée (moteur côté formateur)
function buildResult(e,title){const qs=e.sel.map(id=>QBY[id]).filter(Boolean);
  const players=e.ranking().filter(p=>!p.bot).map((p,i)=>({rank:i+1,n:p.n,score:p.score,best:p.best||0,team:p.team!=null?p.team:-1,
    r:qs.map((q,k)=>{const a=p.ans[k];return a?Math.round(grade(q,a.v)*100)/100:null})}));
  return {id:"r"+Date.now().toString(36),quiz:title||"Quiz",date:Date.now(),teams:e.teams||0,
    questions:qs.map(q=>({q:q.q,type:q.type})),players}}
const pct=x=>x==null?"–":Math.round(x*100)+" %";
function qRates(r){return r.questions.map((_,k)=>{const v=r.players.map(p=>p.r[k]).filter(x=>x!=null);return r.players.length?v.reduce((a,b)=>a+b,0)/r.players.length:0})}
function playerRate(p){return p.r.length?p.r.reduce((a,b)=>a+(b||0),0)/p.r.length:0}

// export Excel : CSV séparé par « ; » avec BOM UTF-8 (s'ouvre directement dans Excel en français)
function resultCSV(r){const c=v=>{v=String(v==null?"":v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const head=["Rang","Prénom",...(r.teams?["Équipe"]:[]),"Score","Meilleure série",...r.questions.map((q,i)=>"Q"+(i+1)),"Réussite (%)"];
  const rows=r.players.map(p=>[p.rank,p.n,...(r.teams?[p.team>=0?TEAMS[p.team].n:""]:[]),p.score,p.best,...p.r.map(x=>x==null?"":Math.round(x*100)),Math.round(playerRate(p)*100)]);
  const rates=qRates(r);
  const lines=[["Quiz",r.quiz],["Date",new Date(r.date).toLocaleString("fr-FR")],[],head,...rows,[],["","Réussite par question",...(r.teams?[""]:[]),"","",...rates.map(x=>Math.round(x*100))],[],
    ["N°","Question"],...r.questions.map((q,i)=>["Q"+(i+1),q.q])];
  return "﻿"+lines.map(l=>l.map(c).join(";")).join("\r\n")}

function renderResults(openId){VIEW="results";const list=Results.list();const r=openId?Results.get(openId):null;
  const back=`<button class="back" id="bk">← ${r?"Tous les résultats":"Accueil"}</button>`;
  if(!r){app.innerHTML=topbar()+`<div class="wrap studio"><div class="as-head">${back}<h2>📊 Résultats des parties</h2></div>
    <section class="card as-sec">${list.length?`<div class="myq">${list.map(x=>`<div class="it"><b>${esc(x.quiz)}<br><span class="as-meta">${new Date(x.date).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"})} · ${x.players.length} stagiaire${x.players.length>1?"s":""} · réussite ${pct(x.players.length?x.players.reduce((a,p)=>a+playerRate(p),0)/x.players.length:0)}</span></b>
      <button class="sbtn" data-open="${esc(x.id)}">Voir</button><button class="sbtn" data-csv="${esc(x.id)}">⬇ Excel</button><button class="sbtn" data-del="${esc(x.id)}">🗑</button></div>`).join("")}</div>`
      :`<div class="empty-q"><div style="font-size:44px">📊</div><b>Pas encore de résultats</b><p>Les résultats apparaissent ici à la fin de chaque partie en classe.</p></div>`}</section></div>`;
    bindBar();$("#bk").onclick=renderHome;
    app.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{Snd.tap();renderResults(b.dataset.open)});
    app.querySelectorAll("[data-csv]").forEach(b=>b.onclick=()=>resDownload(Results.get(b.dataset.csv)));
    app.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{if(b.dataset.sure){Results.remove(b.dataset.del);renderResults()}else{b.dataset.sure=1;b.textContent="Supprimer ?";b.classList.add("danger")}});
    return}
  const rates=qRates(r);const cell=x=>x==null?`<td class="rz na" title="pas de réponse">–</td>`:`<td class="rz ${x>=.999?"ok":x>0?"mid":"ko"}">${x>=.999?"✔":x>0?Math.round(x*100)+"%":"✗"}</td>`;
  app.innerHTML=topbar()+`<div class="wrap studio"><div class="as-head">${back}<h2>📊 ${esc(r.quiz)}</h2></div>
   <div class="as-meta">${new Date(r.date).toLocaleString("fr-FR",{dateStyle:"full",timeStyle:"short"})} · ${r.players.length} stagiaires · ${r.questions.length} questions</div>
   <div class="as-actions"><button class="btn" id="csv">⬇ Télécharger pour Excel</button></div>
   <section class="card as-sec"><h3>Points à revoir</h3><div class="review">${r.questions.map((q,i)=>({q,i,x:rates[i]})).sort((a,b)=>a.x-b.x).slice(0,3).map(o=>`<div class="rv"><span class="pc">${pct(o.x)}</span><b>Q${o.i+1} · ${esc(o.q.q)}</b></div>`).join("")}</div></section>
   <section class="card as-sec"><h3>Stagiaires × questions</h3><div class="rtab-wrap"><table class="rtab"><thead><tr><th>#</th><th>Prénom</th>${r.teams?"<th>Équipe</th>":""}<th>Score</th>${r.questions.map((q,i)=>`<th title="${esc(q.q)}">Q${i+1}</th>`).join("")}<th>Réussite</th></tr></thead>
     <tbody>${r.players.map(p=>`<tr><td>${p.rank}</td><td class="nm">${esc(p.n)}</td>${r.teams?`<td>${p.team>=0?`<span class="tdot" style="background:${TEAMS[p.team].c}"></span>${esc(TEAMS[p.team].n)}`:""}</td>`:""}<td><b>${p.score}</b></td>${p.r.map(cell).join("")}<td><b>${pct(playerRate(p))}</b></td></tr>`).join("")}</tbody>
     <tfoot><tr><td></td><td>Réussite</td>${r.teams?"<td></td>":""}<td></td>${rates.map(x=>`<td>${pct(x)}</td>`).join("")}<td></td></tr></tfoot></table></div></section>
   <section class="card as-sec"><h3>Questions</h3><ol class="rq">${r.questions.map(q=>`<li>${esc(q.q)} <span class="as-meta">· ${esc(TYPELABEL[q.type]||q.type)}</span></li>`).join("")}</ol></section></div>`;
  bindBar();$("#bk").onclick=()=>renderResults();$("#csv").onclick=()=>resDownload(r)}
function resDownload(r){if(!r)return;const d=new Date(r.date).toISOString().slice(0,10);
  const b=new Blob([resultCSV(r)],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(b);
  a.download=`resultats-${slug(r.quiz)}-${d}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast("Fichier Excel téléchargé ✔")}
