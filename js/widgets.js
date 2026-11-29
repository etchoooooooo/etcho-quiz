/* Etcho Quiz · widgets des questions */
/* ---------- widgets ---------- */
/* ---------- V3 widgets: zoom, num, angle, slider (+ joker helpers) ---------- */
function halftoneSVG(pct,size=200,cells=10){const c=size/cells,r=c*Math.sqrt(Math.min(pct,78)/100/Math.PI);let d="";
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)d+=`<circle cx="${(i+.5)*c}" cy="${(j+.5)*c}" r="${r.toFixed(2)}"/>`;
  return `<svg class="htone" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="#fff"/><g fill="#111">${d}</g></svg>`}
function zoomVec(){return `<svg viewBox="0 0 100 100" class="zv"><circle cx="50" cy="50" r="40" fill="#F26B1D"/><circle cx="50" cy="50" r="40" fill="none" stroke="#1FA2B3" stroke-width="6"/><text x="50" y="67" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="48" fill="#fff" text-anchor="middle">a</text></svg>`}
function zoomBmp(el){const S=90;const cv=document.createElement("canvas");cv.width=cv.height=S;const x=cv.getContext("2d");const k=S/100;
  x.fillStyle="#fff";x.fillRect(0,0,S,S);x.beginPath();x.arc(50*k,50*k,40*k,0,Math.PI*2);x.fillStyle="#F26B1D";x.fill();x.lineWidth=6*k;x.strokeStyle="#1FA2B3";x.stroke();
  x.fillStyle="#fff";x.font=`900 ${48*k}px Arial Black, Arial, sans-serif`;x.textAlign="center";x.fillText("a",50*k,67*k);
  // simulate a low-resolution capture: hard threshold of the anti-aliasing
  const im=x.getImageData(0,0,S,S);for(let i=0;i<im.data.length;i+=4){const r=im.data[i],g=im.data[i+1],b=im.data[i+2];
    const cols=[[255,255,255],[242,107,29],[31,162,179]];let best=cols[0],bd=1e9;for(const c of cols){const d=(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2;if(d<bd){bd=d;best=c}}im.data[i]=best[0];im.data[i+1]=best[1];im.data[i+2]=best[2]}
  x.putImageData(im,0,0);cv.className="zb";el.appendChild(cv)}
function dialSVG(theta,opts={}){const cx=130,cy=130,R=112;let ticks="";
  for(let a=0;a<360;a+=15){const t=a*Math.PI/180,l=a%45===0?16:8;ticks+=`<line x1="${cx+Math.cos(t)*(R-l)}" y1="${cy-Math.sin(t)*(R-l)}" x2="${cx+Math.cos(t)*R}" y2="${cy-Math.sin(t)*R}" stroke="#0E3B4A" stroke-width="${a%45===0?3:1.5}"/>`}
  const labels=[0,45,90,135,180].map(a=>{const t=a*Math.PI/180;return `<text x="${cx+Math.cos(t)*(R+16)}" y="${cy-Math.sin(t)*(R+16)+5}" font-size="14" font-weight="800" font-family="Nunito,sans-serif" text-anchor="middle" fill="#5F7A84">${a}°</text>`}).join("");
  let dots="";for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++)dots+=`<circle cx="${cx+i*11}" cy="${cy+j*11}" r="3.2"/>`;
  const needle=(th,col,dash="")=>{const t=th*Math.PI/180,dx=Math.cos(t)*(R-6),dy=Math.sin(t)*(R-6);return `<line x1="${cx-dx}" y1="${cy+dy}" x2="${cx+dx}" y2="${cy-dy}" stroke="${col}" stroke-width="6" stroke-linecap="round" ${dash?`stroke-dasharray="${dash}"`:""}/><circle cx="${cx+dx}" cy="${cy-dy}" r="10" fill="${col}"/>`};
  return `<svg class="dial" viewBox="-20 -14 300 290"><defs><clipPath id="dclip"><circle cx="${cx}" cy="${cy}" r="${R-22}"/></clipPath></defs>
   <circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff" stroke="#0E3B4A" stroke-width="3"/>
   <g clip-path="url(#dclip)"><g class="dots" fill="${opts.ink||"#2B2B33"}" opacity=".85" transform="rotate(${-theta} ${cx} ${cy})">${dots}</g></g>
   ${ticks}${labels}${opts.correct!=null?needle(opts.correct,"#1DB46A"):""}${opts.mine!=null?needle(opts.mine,"#E8483B","10 8"):""}${opts.live!==false&&opts.correct==null?`<g class="needle">${needle(theta,"#F26B1D")}</g>`:""}
   <circle cx="${cx}" cy="${cy}" r="9" fill="#0E3B4A"/></svg>`}
function buildWidgetV3(q,el,submit){
  if(q.type==="zoom"){const bmpLeft=Math.random()<.5;let z=1;const isBmp=i=>bmpLeft?i===0:i===1;
    el.innerHTML=`<div class="zoomgrid">${[0,1].map(i=>`<div class="zcell"><div class="zbox"><div class="zin" id="zi${i}"></div><span class="zl">${i?"B":"A"}</span></div><button class="btn ${i?"teal":""} full zpick" data-i="${i}">${i?"B":"A"} = bitmap</button></div>`).join("")}</div>
      <div class="zctrl"><span>🔍</span><input type="range" id="zr" min="1" max="10" step="0.1" value="1"><b id="zv">×1</b></div>`;
    [0,1].forEach(i=>{const box=$("#zi"+i,el);if(isBmp(i))zoomBmp(box);else box.innerHTML=zoomVec()});
    const setZ=v=>{z=v;$("#zr",el).value=v;$("#zv",el).textContent="×"+(+v).toFixed(1).replace(".0","");el.querySelectorAll(".zin").forEach(b=>b.style.transform=`scale(${v})`)};
    $("#zr",el).oninput=e=>setZ(+e.target.value);
    el.querySelectorAll(".zpick").forEach(b=>b.onclick=()=>submit(isBmp(+b.dataset.i)?1:0));
    return ()=>{setZ(10);return "Je zoome au maximum : regarde bien les bords !"}}
  if(q.type==="num"){let v="";
    const draw=()=>{el.innerHTML=`<div class="numdisp"><b>${v?esc(v):"<i>?</i>"}</b><span>${esc(q.unit||"")}</span></div>
      <div class="keypad">${["1","2","3","4","5","6","7","8","9","⌫","0","✔"].map(k=>`<button class="${k==="✔"?"ok":k==="⌫"?"del":""}" data-k="${k}" ${k==="✔"&&!v?"disabled":""}>${k}</button>`).join("")}</div>`;
      el.querySelectorAll(".keypad button").forEach(b=>b.onclick=()=>{const k=b.dataset.k;Snd.tap();if(k==="⌫")v=v.slice(0,-1);else if(k==="✔"){if(v)submit(Number(v));return}else if(v.length<7)v=(v==="0"?"":v)+k;draw()})};
    draw();return ()=>q.help||"Réfléchis bien à la règle du cours !"}
  if(q.type==="angle"){let th=0;
    el.innerHTML=`<div class="dialwrap" id="dw">${dialSVG(th)}</div><div class="angval"><b id="av">0°</b></div>
      <div class="nudge"><button data-d="-15">−15°</button><button data-d="-1">−1°</button><button data-d="1">+1°</button><button data-d="15">+15°</button></div>
      <button class="btn big full" id="ok" style="margin-top:12px">Valider ✔</button>`;
    const set=a=>{th=((Math.round(a)%180)+180)%180;$("#dw",el).innerHTML=dialSVG(th);$("#av",el).textContent=th+"°"};
    const dw=$("#dw",el);let drag=false;
    const fromEv=e=>{const svg=dw.querySelector("svg");const r=svg.getBoundingClientRect();const sx=300/r.width;const x=(e.clientX-r.left)*sx-20,y=(e.clientY-r.top)*sx-14;set(Math.atan2(130-y,x-130)*180/Math.PI)};
    dw.onpointerdown=e=>{drag=true;dw.setPointerCapture(e.pointerId);fromEv(e)};dw.onpointermove=e=>{if(drag)fromEv(e)};dw.onpointerup=()=>{drag=false};
    el.querySelectorAll(".nudge button").forEach(b=>b.onclick=()=>{Snd.tap();set(th+(+b.dataset.d))});
    $("#ok",el).onclick=()=>submit(th);
    return ()=>"Indice : l'angle du noir est le plus « diagonal », entre 30° et 60° !"}
  if(q.type==="slider"){const U=q.unit||"";let v=Math.round((q.min+q.max)/2/q.step)*q.step;const big=q.max-q.min>200;
    el.innerHTML=`${q.visual==="halftone"?`<div class="htwrap">${halftoneSVG(q.a)}</div>`:""}<div class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="yr" id="yv">${v}${esc(U)}</div>
      <input type="range" id="rg" min="${q.min}" max="${q.max}" step="${q.step}" value="${v}">
      <div class="ticks">${[0,1,2,3,4].map(i=>`<span>${Math.round(q.min+i*(q.max-q.min)/4)}${esc(U)}</span>`).join("")}</div>
      <div class="nudge">${(big?[-50,-10,10,50]:[-10,-5,5,10]).map(d=>`<button data-d="${d}">${d>0?"+":"−"}${Math.abs(d)}</button>`).join("")}</div></div>
      <button class="btn big full" id="ok" style="margin-top:14px">Valider ✔</button>`;
    const rg=$("#rg",el),yv=$("#yv",el);const set=x=>{v=Math.max(q.min,Math.min(q.max,x));rg.value=v;yv.textContent=v+U};
    rg.oninput=()=>set(+rg.value);el.querySelectorAll(".nudge button").forEach(b=>b.onclick=()=>{Snd.tap();set(v+(+b.dataset.d))});
    $("#ok",el).onclick=()=>submit(v);
    return ()=>{const w=big?200:30;const lo=Math.max(q.min,Math.round((q.a-Math.random()*w*.8)/q.step)*q.step);return `Indice : c'est entre ${lo}${U} et ${lo+w}${U} !`}}
  return false}
function answerHTMLV3(q,mine){
  if(q.type==="zoom")return `<div class="zoomgrid"><div class="zcell"><div class="zbox"><div class="zin" style="transform:scale(4)">${zoomVec()}</div></div><b>Vectoriel : reste net</b></div><div class="zcell"><div class="zbox"><div class="zin zbmp" style="transform:scale(4)"></div></div><b>Bitmap : on voit les pixels</b></div></div>`;
  if(q.type==="num")return `<div class="answer-box">✔ ${q.a} ${esc(q.unit||"")}${mine!==undefined&&mine!==null?` <span class="muted" style="font-size:16px">· ta réponse : ${esc(mine)}</span>`:""}</div>`;
  if(q.type==="angle")return `<div class="dialwrap small">${dialSVG(q.a,{correct:q.a,mine:mine!=null&&mine!==q.a?mine:null})}</div><div class="answer-box">✔ Noir à ${q.a}° · C 105° · M 75° · J 90°${mine!=null?` <span class="muted" style="font-size:16px">· toi : ${esc(mine)}°</span>`:""}</div>`;
  if(q.type==="slider")return `${q.visual==="halftone"?`<div class="htwrap small">${halftoneSVG(q.a,200)}</div>`:""}<div class="answer-box">✔ ${q.a}${esc(q.unit||"")}${mine!==undefined&&mine!==null?` <span class="muted" style="font-size:16px">· ta réponse : ${esc(mine)}${esc(q.unit||"")}</span>`:""}</div>`;
  return null}
function hostPreviewV3(q){
  if(q.type==="zoom")return `<div class="center" style="flex:0;padding:20px"><div style="font-size:90px">🔍</div><p class="muted" style="font-weight:800;font-size:22px">📱 Deux images identiques… en apparence. Zoomez sur votre téléphone pour trouver le bitmap !</p></div>`;
  if(q.type==="num")return `<div class="numdisp big"><b><i>?</i></b><span>${esc(q.unit||"")}</span></div><p class="muted" style="font-weight:800">📱 Tapez votre réponse sur le clavier du téléphone</p>`;
  if(q.type==="angle")return `<div style="display:flex;gap:24px;align-items:center"><div class="dialwrap" style="width:300px;flex:none">${dialSVG(0,{live:false})}</div><p class="muted" style="font-weight:800;font-size:20px">📱 Tournez le cadran sur votre téléphone.<br><br>Rappel : chaque couleur a son angle de trame pour éviter le moirage.</p></div>`;
  if(q.type==="slider"&&q.visual==="halftone")return `<div style="display:flex;gap:24px;align-items:center"><div class="htwrap" style="width:300px;flex:none">${halftoneSVG(q.a)}</div><p class="muted" style="font-weight:800;font-size:20px">📱 Estimez le pourcentage de surface encrée sur votre téléphone</p></div>`;
  return null}

/* ---------- flyer for the "spot the errors" BAT ---------- */
function flyerSVG(q,sel=[],reveal=false){
  const px=[];const cols=["#2c3e50","#34495e","#7f8c8d","#95a5a6","#bdc3c7","#1FA2B3","#137886","#F26B1D","#d35400","#ecf0f1"];
  for(let j=0;j<8;j++)for(let i=0;i<16;i++){const sky=j<3,machine=(i>3&&i<13&&j>2);const k=sky?(9-((i+j)%3)):machine?((i*7+j*3)%5):(5+((i+j*2)%3));px.push(`<rect x="${30+i*15}" y="${104+j*15}" width="15" height="15" fill="${cols[Math.min(9,Math.max(0,k))]}"/>`)}
  const zones=q.zones.map((z,i)=>`<rect class="zone" data-z="${i}" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="8" fill="transparent"/>`).join("");
  const marks=sel.map((i,n)=>{const z=q.zones[i];if(!z)return "";const cx=z.x+z.w/2,cy=z.y+z.h/2;const bad=reveal&&!z.err;
    return `<g pointer-events="none"><ellipse cx="${cx}" cy="${cy}" rx="${z.w/2+6}" ry="${z.h/2+6}" fill="none" stroke="${bad?"#999":"#E8483B"}" stroke-width="4" stroke-dasharray="${bad?"6 5":"0"}"/><circle cx="${z.x+z.w}" cy="${z.y}" r="11" fill="#E8483B"/><text x="${z.x+z.w}" y="${z.y+4}" font-size="13" font-weight="800" fill="#fff" text-anchor="middle">${n+1}</text></g>`}).join("");
  const good=reveal?q.zones.map(z=>z.err?`<rect x="${z.x-3}" y="${z.y-3}" width="${z.w+6}" height="${z.h+6}" rx="10" fill="rgba(29,180,106,.14)" stroke="#1DB46A" stroke-width="4" pointer-events="none"/>`:"").join(""):"";
  return `<svg class="flyer" viewBox="0 0 300 432" xmlns="http://www.w3.org/2000/svg">
   <rect width="300" height="432" fill="#E9E4DA"/>
   <rect x="10" y="10" width="280" height="410" fill="#fff"/>
   <g stroke="#555" stroke-width="1"><line x1="10" y1="0" x2="10" y2="6"/><line x1="0" y1="10" x2="6" y2="10"/><line x1="290" y1="0" x2="290" y2="6"/><line x1="294" y1="10" x2="300" y2="10"/><line x1="10" y1="426" x2="10" y2="432"/><line x1="0" y1="420" x2="6" y2="420"/><line x1="290" y1="426" x2="290" y2="432"/><line x1="294" y1="420" x2="300" y2="420"/></g>
   <rect x="24" y="24" width="252" height="382" fill="none" stroke="#E57AA0" stroke-width="1" stroke-dasharray="4 4" opacity=".7"/>
   <rect x="10" y="10" width="280" height="72" fill="#137886"/>
   <text x="150" y="48" font-family="Baloo 2,Nunito,sans-serif" font-weight="800" font-size="20" fill="#fff" text-anchor="middle">SALON DE L'IMPRIMRIE</text>
   <text x="150" y="68" font-family="Nunito,sans-serif" font-weight="700" font-size="12" fill="#cfeff3" text-anchor="middle">Édition 2026</text>
   ${px.join("")}
   <text x="150" y="259" font-family="Nunito,sans-serif" font-weight="800" font-size="16" fill="#0E3B4A" text-anchor="middle">Du 12 au 14 mars · Hall B</text>
   <text x="150" y="291" font-family="Nunito,sans-serif" font-weight="700" font-size="12" fill="#5F7A84" text-anchor="middle">Ateliers · Démonstrations · Concours</text>
   <circle cx="71" cy="336" r="30" fill="#F26B1D"/><text x="71" y="342" font-family="Baloo 2,Nunito,sans-serif" font-weight="800" font-size="18" fill="#fff" text-anchor="middle">SI</text>
   <rect x="148" y="318" width="126" height="40" rx="20" fill="#1FA2B3"/><text x="211" y="343" font-family="Nunito,sans-serif" font-weight="800" font-size="13" fill="#fff" text-anchor="middle">Inscription en ligne</text>
   <text x="150" y="428" font-family="Baloo 2,Nunito,sans-serif" font-weight="800" font-size="22" fill="#F26B1D" text-anchor="middle">ENTRÉE GRATUITE</text>
   <rect x="0" y="420" width="300" height="12" fill="#E9E4DA" opacity=".55" pointer-events="none"/>
   ${good}${zones}${marks}</svg>`}

function buildWidgetV2(q,el,submit){
  if(q.type==="sort"){
    const n=q.items.length,order=shuffle(q.items.map((_,i)=>i)),res=Array(n).fill(null),cnt=q.bins.map(()=>0);let k=0;
    const BC=["var(--c3)","var(--c1)","var(--c0)","var(--c2)"];
    const draw=()=>{if(k>=n){submit(res.slice());return}
      el.innerHTML=`<div class="tfdots">${order.map((_,i)=>`<i class="${i<k?"done":""}"></i>`).join("")}</div>
        <div class="tfcard sortcard" id="sc" style="margin:14px 0">${esc(q.items[order[k]][0])}</div>
        <div class="bins">${q.bins.map((b,i)=>`<button class="bin" data-b="${i}" style="background:${BC[i]}"><b>${esc(b)}</b><span>${cnt[i]}</span></button>`).join("")}</div>`;
      el.querySelectorAll(".bin").forEach(btn=>btn.onclick=()=>{Snd.tap();const b=+btn.dataset.b;res[order[k]]=b;cnt[b]++;
        const c=$("#sc",el),r1=c.getBoundingClientRect(),r2=btn.getBoundingClientRect();
        c.style.transform=`translate(${r2.left+r2.width/2-(r1.left+r1.width/2)}px,${r2.top+r2.height/2-(r1.top+r1.height/2)}px) scale(.3)`;c.style.opacity=0;k++;setTimeout(draw,230)})};
    draw();return ()=>{const b=k<n&&el.querySelector(`.bin[data-b="${q.items[order[k]][1]}"]`);if(b)b.click();return "Je range cette carte pour toi !"}}
  if(q.type==="spot"){
    const need=q.zones.filter(z=>z.err).length;let sel=[];
    const draw=()=>{el.innerHTML=`<div class="flywrap">${flyerSVG(q,sel)}</div>
      <div class="muted" style="text-align:center;font-weight:800;margin:8px 0">${sel.length} / ${need} erreurs marquées · touche une zone marquée pour l'enlever</div>
      <button class="btn big full" id="ok" ${sel.length?"":"disabled"}>Valider ✔</button>`;
      el.querySelectorAll(".zone").forEach(z=>z.addEventListener("click",()=>{const i=+z.dataset.z;Snd.tap();
        if(sel.includes(i))sel=sel.filter(x=>x!==i);else if(sel.length<need)sel.push(i);else{sel.shift();sel.push(i)}draw()}));
      $("#ok",el).onclick=()=>submit(sel.slice())};
    draw();return ()=>{const z=q.zones.findIndex((z,i)=>z.err&&!sel.includes(i));if(z>=0){sel=sel.filter(i=>q.zones[i].err);if(sel.length>=need)sel.shift();sel.push(z);draw()}return "Je t'entoure une erreur !"}}
  if(q.type==="word"){
    const tiles=shuffle((q.word+q.decoys).split("").map((c,i)=>({c,i})));const slots=[];const L=q.word.length;
    const draw=()=>{el.innerHTML=`<div class="wslots">${Array.from({length:L},(_,i)=>`<button class="wslot ${slots[i]!==undefined?"f":""}" data-s="${i}">${slots[i]!==undefined?esc(tiles[slots[i]].c):""}</button>`).join("")}</div>
      <div class="wtiles">${tiles.map((t,i)=>slots.includes(i)?`<button class="used" disabled>${esc(t.c)}</button>`:`<button data-t="${i}">${esc(t.c)}</button>`).join("")}</div>
      <button class="btn big full" id="ok" style="margin-top:14px" ${slots.length<L?"disabled":""}>Valider ✔</button>`;
      el.querySelectorAll(".wtiles button[data-t]").forEach(b=>b.onclick=()=>{if(slots.length>=L)return;Snd.tap();slots.push(+b.dataset.t);draw()});
      el.querySelectorAll(".wslot.f").forEach(b=>b.onclick=()=>{Snd.tap();slots.splice(+b.dataset.s,1);draw()});
      $("#ok",el).onclick=()=>submit(slots.map(i=>tiles[i].c).join(""))};
    draw();return ()=>{slots.length=0;for(let i=0;i<2;i++){const t=tiles.findIndex((x,j)=>x.c===q.word[i]&&!slots.includes(j));if(t>=0)slots.push(t)}draw();return "Je te donne les 2 premières lettres !"}}
  return false}
function answerHTMLV2(q,mine){
  if(q.type==="sort")return `<div class="sortans">${q.bins.map((b,bi)=>`<div><b>${esc(b)}</b>${q.items.map((it,i)=>it[1]===bi?`<span class="${mine&&mine[i]!==bi?"bad":""}">${esc(it[0])}${mine&&mine[i]!==bi&&mine[i]!=null?` <i>(toi : ${esc(q.bins[mine[i]])})</i>`:""}</span>`:"").join("")}</div>`).join("")}</div>`;
  if(q.type==="spot")return `<div class="flywrap" style="max-width:300px">${flyerSVG(q,mine||[],true)}</div><div class="stlist">${q.zones.map(z=>z.err?`<div class="st"><span class="b" style="background:var(--bad)">ERREUR</span>${esc(z.l)}</div>`:"").join("")}</div>`;
  if(q.type==="word")return `<div class="wslots">${q.word.split("").map(c=>`<span class="wslot f ok">${c}</span>`).join("")}</div>${mine?`<div class="wslots" style="margin-top:6px">${String(mine).split("").map((c,i)=>`<span class="wslot ${c===q.word[i]?"ok":"ko"}">${esc(c)}</span>`).join("")}</div><div class="muted" style="text-align:center;font-weight:700;font-size:13px">ta réponse</div>`:""}`;
  return null}
function hostPreviewV2(q){
  if(q.type==="sort")return `<div class="preview-chips">${q.bins.map((b,i)=>`<span class="pv" style="background:${["var(--c3)","var(--c1)","var(--c0)","var(--c2)"][i]};color:#fff;border:0">${esc(b)}</span>`).join("")}</div><p class="muted" style="font-weight:800">📱 ${q.items.length} cartes à trier sur votre téléphone, le plus vite possible !</p>`;
  if(q.type==="spot")return `<div style="display:flex;gap:20px;align-items:center"><div class="flywrap" style="width:300px;flex:none">${flyerSVG(q)}</div><p class="muted" style="font-weight:800;font-size:20px">📱 Touchez les 3 erreurs sur votre téléphone.<br><br>Le trait rose = marge de sécurité.<br>Les traits aux coins = traits de coupe.</p></div>`;
  if(q.type==="word")return `<div class="wslots" style="justify-content:flex-start">${q.word.split("").map(()=>`<span class="wslot" style="max-width:64px;height:76px"></span>`).join("")}</div><p class="muted" style="font-weight:800">📱 ${q.word.length} lettres à remettre dans l'ordre (attention aux lettres pièges !)</p>`;
  return null}

/* ---------- Atelier IA : "Chasse aux erreurs" dans un texte (errtext) ---------- */
function buildWidgetAI(q,el,submit){
  if(q.type==="text"){
    el.innerHTML=`<div class="card txtans"><input id="ta" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Écris ta réponse…" dir="auto"></div>
      <button class="btn big full" id="ok" style="margin-top:14px" disabled>Valider ✔</button>`;
    const ta=$("#ta",el),ok=$("#ok",el);ta.oninput=()=>{ok.disabled=!ta.value.trim()};
    ta.onkeydown=e=>{if(e.key==="Enter"&&ta.value.trim())submit(ta.value.trim().slice(0,40))};
    ok.onclick=()=>submit(ta.value.trim().slice(0,40));setTimeout(()=>ta.focus(),50);
    return ()=>{const a=String(q.a[0]);return `Indice : ça commence par « ${a.slice(0,1).toUpperCase()} » et ça fait ${[...a].length} caractères.`}}
  if(q.type==="poll"){
    el.innerHTML=`<div class="ptiles">${q.opts.map((o,i)=>`<button class="tile k${i}" data-i="${i}"><span class="sh">${SH[i]}</span>${esc(o)}</button>`).join("")}</div>
      <p class="muted" style="text-align:center;font-weight:800">🗳️ Sondage : pas de bonne ou de mauvaise réponse</p>`;
    el.onclick=e=>{const b=e.target.closest(".tile");if(b)submit(+b.dataset.i)};return}
  if(q.type==="errtext"){
    const ws=errWords(q),need=(q.errors||[]).length||3;let sel=[];
    const draw=()=>{el.innerHTML=`<div class="etext">${ws.map((w,i)=>`<button class="ew ${sel.includes(i)?"on":""}" data-w="${i}">${esc(w)}</button>`).join(" ")}</div>
      <div class="muted" style="text-align:center;font-weight:800;margin:8px 0">${sel.length} / ${need} mots marqués · touche un mot marqué pour l'enlever</div>
      <button class="btn big full" id="ok" ${sel.length?"":"disabled"}>Valider ✔</button>`;
      el.querySelectorAll(".ew").forEach(b=>b.onclick=()=>{const i=+b.dataset.w;Snd.tap();
        if(sel.includes(i))sel=sel.filter(x=>x!==i);else if(sel.length<need)sel.push(i);else{sel.shift();sel.push(i)}draw()});
      $("#ok",el).onclick=()=>submit(sel.slice())};
    draw();return ()=>{const bad=errIdx(q).filter(i=>i>=0);const z=bad.find(i=>!sel.includes(i));
      if(z!==undefined){sel=sel.filter(i=>bad.includes(i));if(sel.length>=need)sel.shift();sel.push(z);draw()}return "Je t'entoure une erreur !"}}
  return false}
function answerHTMLAI(q,mine){
  if(q.type==="text"){const m=mine!==undefined&&mine!==null&&mine!=="";
    return `<div class="answer-box">✔ ${esc(q.a[0])}${q.a.length>1?` <span class="muted" style="font-size:16px">· accepté aussi : ${q.a.slice(1).map(esc).join(", ")}</span>`:""}${m?`<div class="muted" style="font-size:16px">Ta réponse : ${esc(mine)}</div>`:""}</div>`}
  if(q.type==="poll")return `<div class="answer-box">🗳️ Sondage : toutes les réponses comptent${mine!==undefined&&q.opts[mine]!==undefined?` · ton vote : ${esc(q.opts[mine])}`:""}</div>`;
  if(q.type==="errtext"){const ws=errWords(q),idx=errIdx(q),m=new Set(Array.isArray(mine)?mine.map(Number):[]);
    const fixOf=i=>{const k=idx.indexOf(i);return k>=0?q.errors[k]:null};
    return `<div class="etext ans">${ws.map((w,i)=>{const e=fixOf(i);
        if(e)return `<span class="ew good ${m.size&&!m.has(i)?"miss":""}"><s>${esc(w)}</s> → <b>${esc(e.fix)}</b></span>`;
        return m.has(i)?`<span class="ew wrong">${esc(w)}</span>`:esc(w)}).join(" ")}</div>
      <div class="stlist">${q.errors.map(e=>`<div class="st"><span class="b" style="background:var(--good)">${esc(e.fix)}</span><div><s>${esc(e.w)}</s>${e.why?`<div class="muted" style="font-size:14px">${esc(e.why)}</div>`:""}</div></div>`).join("")}</div>`}
  return null}
function hostPreviewAI(q){
  if(q.type==="text")return `<div class="card txtans big"><span>✍️ ______________</span></div><p class="muted" style="font-weight:800">📱 Écrivez votre réponse sur votre téléphone</p>`;
  if(q.type==="poll")return `<div class="tiles">${q.opts.map((o,i)=>`<div class="tile k${i}"><span class="sh">${SH[i]}</span>${esc(o)}</div>`).join("")}</div><p class="muted" style="font-weight:800">🗳️ Sondage : votez sur votre téléphone</p>`;
  if(q.type==="errtext")return `<div class="etext big">${errWords(q).map(w=>esc(w)).join(" ")}</div><p class="muted" style="font-weight:800">📱 Trouvez les ${(q.errors||[]).length||3} mots faux sur votre téléphone</p>`;
  return null}

function buildWidget(q,el,submit){
  {const h=buildWidgetAI(q,el,submit);if(h!==false)return h}
  {const h=buildWidgetV3(q,el,submit);if(h!==false)return h}
  {const h=buildWidgetV2(q,el,submit);if(h!==false)return h}
  if(q.type==="mcq"){
    el.innerHTML=`<div class="ptiles">${q.opts.map((o,i)=>`<button class="tile k${i}" data-i="${i}"><span class="sh">${SH[i]}</span>${esc(o)}</button>`).join("")}</div>`;
    el.onclick=e=>{const b=e.target.closest(".tile");if(b&&!b.disabled)submit(+b.dataset.i)};
    return ()=>{shuffle([0,1,2,3].filter(i=>i!==q.a)).slice(0,2).forEach(i=>{const b=el.querySelector(`.tile[data-i="${i}"]`);b.disabled=true;b.classList.add("gone")});return "J'ai retiré 2 mauvaises réponses !"}}
  if(q.type==="order"){
    const n=q.items.length,pool=shuffle(q.items.map((_,i)=>i));const placed=[];
    const draw=()=>{el.innerHTML=`<div class="slots">${Array.from({length:n},(_,k)=>{const it=placed[k];return `<button class="slot ${it!==undefined?"filled":""}" data-k="${k}"><span class="n">${k+1}</span>${it!==undefined?esc(q.items[it].t):'<span class="muted">…</span>'}</button>`}).join("")}</div>
      <div class="pool" style="margin-top:14px">${pool.filter(i=>!placed.includes(i)).map(i=>`<button data-i="${i}">${esc(q.items[i].t)}</button>`).join("")}</div>
      <button class="btn big full" id="ok" style="margin-top:16px" ${placed.length<n?"disabled":""}>Valider ✔</button>`;
      el.querySelectorAll(".pool button").forEach(b=>b.onclick=()=>{Snd.tap();placed.push(+b.dataset.i);draw()});
      el.querySelectorAll(".slot.filled").forEach(b=>b.onclick=()=>{Snd.tap();placed.splice(+b.dataset.k,1);draw()});
      $("#ok",el).onclick=()=>submit(placed.slice())};draw();return}
  if(q.type==="match"){
    const n=q.pairs.length,right=shuffle(q.pairs.map((_,i)=>i));const asg=Array(n).fill(null);let sel=0;
    const draw=()=>{const used=new Set(asg.filter(x=>x!==null));
      el.innerHTML=`<div class="slots">${q.pairs.map((p,i)=>`<button class="mrow ${i===sel?"sel":""} ${asg[i]!==null?"done":""}" data-i="${i}"><span class="l">${esc(p[0])}</span><span class="r">${asg[i]!==null?"→ "+esc(q.pairs[asg[i]][1]):"touche un acteur ci-dessous"}</span></button>`).join("")}</div>
      <div class="pool" style="margin-top:14px">${right.filter(r=>!used.has(r)).map(r=>`<button data-r="${r}" style="background:var(--teal);box-shadow:0 4px 0 var(--teal-d)">${esc(q.pairs[r][1])}</button>`).join("")}</div>
      <button class="btn big full" id="ok" style="margin-top:16px" ${asg.includes(null)?"disabled":""}>Valider ✔</button>`;
      el.querySelectorAll(".mrow").forEach(b=>b.onclick=()=>{Snd.tap();const i=+b.dataset.i;if(asg[i]!==null&&sel===i)asg[i]=null;sel=i;draw()});
      el.querySelectorAll(".pool button").forEach(b=>b.onclick=()=>{Snd.tap();asg[sel]=+b.dataset.r;const nx=asg.findIndex(x=>x===null);sel=nx<0?sel:nx;draw()});
      $("#ok",el).onclick=()=>submit(asg.slice())};draw();return}
  if(q.type==="mix"){
    const on=new Set();const target=mixColor(q.target.split(""));
    const pos={C:"left:8%;top:8%",M:"right:8%;top:8%",J:"left:20%;bottom:6%",N:"right:20%;bottom:6%"};
    const draw=()=>{const cur=on.size?mixColor([...on]):"#ffffff";
      el.innerHTML=`<div class="mix"><div><div class="swatch" style="background:${target}">Objectif : ${esc(q.tname)}</div></div>
        <div><div class="swatch" style="background:${cur};color:${on.size?"#fff":"#9aa"};text-shadow:${on.size?"":"none"}">Ton mélange</div></div></div>
        <div class="venn" style="max-width:200px">${Object.keys(INK).map(k=>`<i class="${on.has(k)?"on":""}" style="${pos[k]};background:rgb(${INK[k]})"></i>`).join("")}</div>
        <div class="inks">${Object.keys(INK).map(k=>`<button class="ink ${on.has(k)?"on":""}" data-k="${k}" style="background:rgb(${INK[k]});color:${k==="J"?"#5b5200":"#fff"}"><b>${k}</b><small>${INKNAME[k]}</small></button>`).join("")}</div>
        <button class="btn big full" id="ok" style="margin-top:6px" ${on.size?"":"disabled"}>Valider ✔</button>`;
      el.querySelectorAll(".ink").forEach(b=>b.onclick=()=>{Snd.tap();const k=b.dataset.k;on.has(k)?on.delete(k):on.add(k);draw()});
      $("#ok",el).onclick=()=>submit([...on].join(""))};draw();return}
  if(q.type==="slider"){
    let v=Math.round((q.min+q.max)/2/q.step)*q.step;
    el.innerHTML=`<div class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="yr" id="yv">${v}</div>
      <input type="range" id="rg" min="${q.min}" max="${q.max}" step="${q.step}" value="${v}">
      <div class="ticks"><span>${q.min}</span><span>${Math.round(q.min+(q.max-q.min)/4)}</span><span>${(q.min+q.max)/2}</span><span>${Math.round(q.min+3*(q.max-q.min)/4)}</span><span>${q.max}</span></div>
      <div class="nudge"><button data-d="-50">−50</button><button data-d="-10">−10</button><button data-d="10">+10</button><button data-d="50">+50</button></div></div>
      <button class="btn big full" id="ok" style="margin-top:14px">Valider ✔</button>`;
    const rg=$("#rg",el),yv=$("#yv",el);const set=x=>{v=Math.max(q.min,Math.min(q.max,x));rg.value=v;yv.textContent=v};
    rg.oninput=()=>set(+rg.value);el.querySelectorAll(".nudge button").forEach(b=>b.onclick=()=>{Snd.tap();set(v+(+b.dataset.d))});
    $("#ok",el).onclick=()=>submit(v);return}
  if(q.type==="tfset"){
    const res=[];let i=0;
    const draw=()=>{if(i>=q.st.length){submit(res.slice());return}
      el.innerHTML=`<div class="tfdots">${q.st.map((_,k)=>`<i class="${k<i?"done":""}"></i>`).join("")}</div>
       <div class="tfcard" id="tc" style="margin:14px 0">${esc(q.st[i][0])}</div>
       <div class="tfbtns"><button class="tfb-f" data-v="0">✗ FAUX</button><button class="tfb-v" data-v="1">✓ VRAI</button></div>
       <p class="muted" style="text-align:center;font-weight:700;font-size:13px">Astuce : glisse la carte ← faux · vrai →</p>`;
      const pick=val=>{Snd.tap();const c=$("#tc",el);c.style.transform=`translateX(${val?140:-140}px) rotate(${val?12:-12}deg)`;c.style.opacity=0;res.push(val);i++;setTimeout(draw,220)};
      el.querySelectorAll(".tfbtns button").forEach(b=>b.onclick=()=>pick(+b.dataset.v));
      const c=$("#tc",el);let x0=null;c.onpointerdown=e=>{x0=e.clientX;c.setPointerCapture(e.pointerId)};
      c.onpointermove=e=>{if(x0===null)return;const dx=e.clientX-x0;c.style.transition="none";c.style.transform=`translateX(${dx}px) rotate(${dx/14}deg)`};
      c.onpointerup=e=>{if(x0===null)return;const dx=e.clientX-x0;x0=null;c.style.transition="";if(Math.abs(dx)>70)pick(dx>0?1:0);else c.style.transform=""}};
    draw();return}
}

/* ---------- answer display (shared by host & player) ---------- */
function answerHTML(q,mine){ // mine: player's own answer (optional) to mark mistakes
  {const ai=answerHTMLAI(q,mine);if(ai!==null)return ai}
  {const v3=answerHTMLV3(q,mine);if(v3!==null)return v3}
  {const v2=answerHTMLV2(q,mine);if(v2!==null)return v2}
  if(q.type==="mcq")return `<div class="answer-box">✔ ${esc(q.opts[q.a])}</div>`;
  if(q.type==="order")return `<div class="seq">${q.items.map((it,i)=>{const wrong=mine&&mine[i]!==i;return `<div class="it" ${wrong?'style="border-color:var(--bad)"':""}><span class="n">${i+1}</span><div>${esc(it.t)}<small>${esc(it.s)}</small></div></div>`}).join("")}</div>`;
  if(q.type==="match")return `<div class="seq">${q.pairs.map((p,i)=>{const wrong=mine&&mine[i]!==i;return `<div class="it" ${wrong?'style="border-color:var(--bad)"':""}><span class="n">${i+1}</span><div>${esc(p[0])}<small>→ ${esc(p[1])}</small></div></div>`}).join("")}</div>`;
  if(q.type==="mix")return `<div class="answer-box" style="display:flex;align-items:center;gap:12px"><span style="width:44px;height:44px;border-radius:12px;background:${mixColor(q.target.split(""))};flex:none"></span>${q.target.split("").map(k=>INKNAME[k]).join(" + ")} = ${esc(q.tname)}</div>`;
  if(q.type==="slider")return `<div class="answer-box">✔ ${q.a}${mine!==undefined&&mine!==null?` <span class="muted" style="font-size:16px">· ta réponse : ${esc(mine)}</span>`:""}</div>`;
  if(q.type==="tfset")return `<div class="stlist">${q.st.map((s,i)=>{const wrong=mine&&mine[i]!==(s[1]?1:0);return `<div class="st" ${wrong?'style="border-color:var(--bad)"':""}><span class="b" style="background:${s[1]?"var(--good)":"var(--bad)"}">${s[1]?"VRAI":"FAUX"}</span><div>${esc(s[0])}<div class="muted" style="font-size:14px">${esc(s[2])}</div></div></div>`}).join("")}</div>`;
  return ""}
function explainHTML(q){return `<div class="explain"><span class="bulb">💡</span><div>${esc(q.ex)}${q.sl?`<div class="slideref">Diapo ${esc(q.sl)} du cours</div>`:""}</div></div>`}
