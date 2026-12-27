/* Etcho Quiz · montagne animée */
/* ================= MOUNTAIN ================= */
function Mountain(el,{big=false}={}){
  el.classList.add("mtn");
  el.innerHTML=`<svg viewBox="0 0 1000 560" aria-label="Montagne de la course">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky1)"/><stop offset="1" style="stop-color:var(--sky2)"/></linearGradient>
    <linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--mt1)"/><stop offset="1" style="stop-color:var(--mt2)"/></linearGradient>
    <linearGradient id="mt2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--mtf1)"/><stop offset="1" style="stop-color:var(--mtf2)"/></linearGradient>
  </defs>
  <rect width="1000" height="560" fill="url(#sky)"/>
  <circle cx="860" cy="92" r="46" fill="#FFD27A"/><circle cx="860" cy="92" r="66" fill="#FFD27A" opacity=".25"/>
  <g class="cloud"><ellipse cx="80" cy="120" rx="60" ry="18" fill="#fff" opacity=".9"/><ellipse cx="110" cy="108" rx="34" ry="18" fill="#fff" opacity=".9"/></g>
  <g class="cloud c2"><ellipse cx="60" cy="200" rx="70" ry="16" fill="#fff" opacity=".75"/><ellipse cx="96" cy="190" rx="34" ry="16" fill="#fff" opacity=".75"/></g>
  <polygon points="0,560 0,410 130,330 250,385 330,320 400,360 470,300 700,250 800,300 900,260 1000,320 1000,560" fill="url(#mt2)"/>
  <polygon points="0,560 120,470 260,380 380,300 470,190 520,92 560,150 640,230 760,330 880,420 1000,560" fill="url(#mt)"/>
  <polygon points="520,92 560,150 640,230 760,330 880,420 1000,560 640,560 600,420 560,300 545,180" fill="#1E0A45" opacity=".35"/>
  <polygon points="470,190 492,148 520,92 548,132 560,150 584,176 562,172 544,188 524,168 504,192 486,182" fill="#fff"/>
  <path class="trail" d="M140,540 C320,535 470,515 380,470 C300,430 560,430 640,400 C720,370 470,350 420,320 C370,290 600,280 620,250 C640,220 500,215 500,190 C500,165 560,150 522,100" fill="none" stroke="#FFF8EE" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13" opacity=".9"/>
  <g class="marks"></g>
  <line x1="522" y1="98" x2="522" y2="40" stroke="#3a2a1a" stroke-width="4" stroke-linecap="round"/>
  <path class="flag" d="M524,42 L578,54 L524,68 Z" fill="#F26B1D"/>
  <g transform="translate(110,522)"><path d="M0,26 L22,-4 L44,26 Z" fill="#F26B1D"/><path d="M22,-4 L22,26" stroke="#b84c0f" stroke-width="2"/></g>
  <g class="climbers"></g>
  </svg>`;
  const path=el.querySelector(".trail"),L=path.getTotalLength(),layer=el.querySelector(".climbers");
  const marks=el.querySelector(".marks");
  [[.33,"Camp 1"],[.66,"Camp 2"]].forEach(([p,t])=>{const pt=path.getPointAtLength(p*L);
    marks.insertAdjacentHTML("beforeend",`<g transform="translate(${pt.x+18},${pt.y-6})"><line x1="0" y1="0" x2="0" y2="-26" stroke="#fff" stroke-width="3"/><path d="M0,-26 L18,-20 L0,-14Z" fill="#F2B31D"/><text x="22" y="-14" font-family="Nunito" font-weight="800" font-size="14" fill="#fff" style="paint-order:stroke;stroke:#0B3644;stroke-width:3px">${t}</text></g>`)});
  const cl=new Map();let raf=0;
  function frame(){let moving=false;const ts=now()/300;
    for(const c of cl.values()){const d=c.target-c.p;if(Math.abs(d)>.0005){c.p+=d*.05;moving=true}else c.p=c.target;
      c.ox+=(c.tox-c.ox)*.15;c.oy+=(c.toy-c.oy)*.15;
      const pt=path.getPointAtLength(Math.max(0,Math.min(1,c.p))*L);const bob=Math.abs(d)>.002?Math.sin(ts*3+c.seed)*3:0;
      c.g.setAttribute("transform",`translate(${(pt.x+c.ox).toFixed(1)},${(pt.y-24+c.oy+bob).toFixed(1)})`);
      if(Math.abs(c.tox-c.ox)>.5)moving=true}
    raf=moving?requestAnimationFrame(frame):0}
  function update(list,meId){ // list: [{id,n,av,prog}]
    const seen=new Set();const sorted=[...list].sort((a,b)=>a.prog-b.prog);
    let base=-1,k=0;const R=big?24:22;
    sorted.forEach(it=>{seen.add(it.id);if(it.prog-base>.03){base=it.prog;k=0}else k++;
      let c=cl.get(it.id);
      if(!c){const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.setAttribute("class","climber");
        g.innerHTML=`<circle r="${R}" fill="#fff" stroke="#0B3644" stroke-width="3"/><g class="cav"></g><text class="nm" y="${R+16}"></text><text class="bd" x="${R*.9}" y="${-R*.8}"></text>`;
        layer.appendChild(g);c={g,p:0,target:0,ox:0,oy:0,tox:0,toy:0,seed:Math.random()*6};cl.set(it.id,c);
        const pt=path.getPointAtLength(0);g.setAttribute("transform",`translate(${pt.x},${pt.y-24})`)}
      c.target=Math.max(0,Math.min(1,it.prog));
      c.tox=(k%2?1:-1)*Math.ceil(k/2)*(R*1.6);c.toy=-Math.ceil(k/2)*6;
      if(c.av!==it.av){c.av=it.av;c.g.querySelector(".cav").innerHTML=`<svg x="${-R*.9}" y="${-R*1.0}" width="${R*1.8}" height="${R*1.95}" viewBox="-6 -6 132 140">${charInner(it.av,"idle")}</svg>`}
      const hl=heatLvl(it.heat||0);if(c.hl!==hl){c.hl=hl;const ci=c.g.querySelector("circle");ci.setAttribute("fill",HEAT[hl]);ci.setAttribute("stroke",hl>=4?"#B3141B":"#0B3644");c.g.classList.toggle("onfire",hl>=5)}
      c.g.querySelector(".bd").textContent=it.bd||"";
      const royal=safeRoyal(it.royal);
      if(royal){c.g.querySelector("circle").setAttribute("stroke",["#ffce51","#59ffd0","#ff8aff"][royal[0]]);c.g.querySelector(".bd").textContent="♛ "+(it.bd||"")}
      const showName=royal||big||it.id===meId;c.g.querySelector(".nm").textContent=royal?"etcho ✔":showName?(it.id===meId&&!big?"Toi":it.n):"";
      c.g.classList.toggle("me",it.id===meId);if(it.id===meId)layer.appendChild(c.g)});
    for(const [id,c] of cl)if(!seen.has(id)){c.g.remove();cl.delete(id)}
    if(!raf)raf=requestAnimationFrame(frame)}
  function effect(id,kind){const c=cl.get(id);if(!c)return;const m=/translate\(([-\d.]+),([-\d.]+)\)/.exec(c.g.getAttribute("transform")||"");if(!m)return;
    const x=+m[1],y=+m[2];const g=document.createElementNS("http://www.w3.org/2000/svg","g");layer.appendChild(g);
    const P=Array.from({length:kind==="snow"?22:12},()=>({x:x+(Math.random()-.5)*90,y:y-60-Math.random()*60,vy:1.5+Math.random()*2.5,vx:(Math.random()-.5)*1.2,r:3+Math.random()*5}));
    g.innerHTML=P.map(()=>`<circle fill="${kind==="snow"?"#fff":"#F2B31D"}" stroke="${kind==="snow"?"#9fd3da":"#b8860b"}" stroke-width="1"/>`).join("")+(kind==="snow"?`<text x="${x}" y="${y-50}" font-size="34" text-anchor="middle">🌨️</text>`:`<text x="${x}" y="${y-50}" font-size="34" text-anchor="middle">🪝</text>`);
    const cs=[...g.querySelectorAll("circle")];const t0=now();
    (function f(){const t=now()-t0;P.forEach((p,i)=>{p.x+=p.vx;p.y+=p.vy;cs[i].setAttribute("cx",p.x);cs[i].setAttribute("cy",p.y);cs[i].setAttribute("r",p.r)});g.setAttribute("opacity",Math.max(0,1-t/1600));
      if(t<1600)requestAnimationFrame(f);else g.remove()})()}
  return {update,effect}}
function badge(p){const f=p[9]||0;return (p[8]>=3?"🔥":"")+(f&1?"🛡️":"")+(f&2?"🚀":"")}
function climbList(pl,n){const max=summit(n,pl.reduce((a,p)=>Math.max(a,p[3]),0));return pl.map(p=>({id:p[0],n:p[1],royal:p[21]?.royal,av:p[2],prog:Math.min(1,p[3]/max),bd:badge(p),heat:p[8]}))}
