/* Etcho Quiz · personnages, chaleur, constantes d'affichage */
/* ================= CHARACTERS (original designs) ================= */
const CHARS={
  goutte:{n:"Goutte",c:"#00AEEF",d:"#0077A8",tag:"Une goutte d'encre cyan, rapide comme l'éclair",face:[60,84],arms:[[29,88],[91,88]],foot:115},
  pixel:{n:"Pixel",c:"#1FA2B3",d:"#0F6B78",tag:"Un petit robot qui adore les calculs",face:[60,66],arms:[[26,74],[94,74]],foot:103,screen:1},
  crayon:{n:"Crayon",c:"#F2B31D",d:"#B9840B",tag:"Un crayon créatif, toujours prêt à dessiner",face:[60,66],arms:[[38,76],[82,76]],foot:118},
  bulle:{n:"Bulle",c:"#EC008C",d:"#A3005F",tag:"Une bulle magenta pleine de bonne humeur",face:[60,70],arms:[[23,76],[97,76]],foot:111},
  rouleau:{n:"Rouleau",c:"#F26B1D",d:"#A9470B",tag:"Un rouleau encreur qui ne lâche jamais rien",face:[60,63],arms:[[18,64],[102,64]],foot:0},
  feuille:{n:"Feuille",c:"#FFFFFF",d:"#0E3B4A",tag:"Une feuille calme qui retient tout",face:[61,64],arms:[[31,76],[91,76]],foot:111},
  noir:{n:"Kéo",c:"#2B2B33",d:"#000000",tag:"K comme Key : le noir de la quadri, mystérieux",face:[60,72],arms:[[24,78],[96,78]],foot:112,ears:1},
  tampon:{n:"Tampon",c:"#6A4FB6",d:"#45308A",tag:"Un tampon qui laisse sa marque partout",face:[60,52],arms:[[30,58],[90,58]],foot:117},
};
const CHAR_IDS=Object.keys(CHARS);
const HEAT=["#FFF8EE","#FFF0C9","#FFDB94","#FFB063","#FF7A3D","#E3262B"];
const HEAT_DARK=["#0B0912","#2B2112","#3A2812","#4D2B12","#7A2A12","#9E0F14"]; // mêmes niveaux, en mode sombre
const heatBg=h=>(document.documentElement.dataset.theme==="dark"?HEAT_DARK:HEAT)[h];
const HEAT_INK=["#0B2A35","#0B2A35","#0B2A35","#0B2A35","#ffffff","#ffffff"];
const HEAT_NAME=["","Ça chauffe","Chaud","Brûlant","Incandescent","EN FEU"];
const heatLvl=s=>Math.max(0,Math.min(5,s|0));
function charBody(id){const k=CHARS[id],c=k.c,d=k.d;
  switch(id){
    case "goutte":return `<path d="M60 12 C60 12 25 55 25 81 a35 35 0 0 0 70 0 C95 55 60 12 60 12Z" fill="${c}" stroke="${d}" stroke-width="3"/><ellipse cx="44" cy="66" rx="6" ry="11" fill="#fff" opacity=".45"/>`;
    case "pixel":return `<line x1="60" y1="34" x2="60" y2="16" stroke="${d}" stroke-width="4"/><circle cx="60" cy="14" r="6" fill="#F26B1D"/><rect x="18" y="56" width="10" height="22" rx="4" fill="${d}"/><rect x="92" y="56" width="10" height="22" rx="4" fill="${d}"/><rect x="26" y="34" width="68" height="66" rx="16" fill="${c}" stroke="${d}" stroke-width="3"/><rect x="34" y="45" width="52" height="42" rx="10" fill="#0E3B4A"/>`;
    case "crayon":return `<polygon points="38,40 60,6 82,40" fill="#F6D9A8" stroke="${d}" stroke-width="2"/><polygon points="53,17 60,6 67,17" fill="#333"/><rect x="38" y="38" width="44" height="64" rx="4" fill="${c}" stroke="${d}" stroke-width="3"/><rect x="50" y="38" width="4" height="64" fill="${d}" opacity=".25"/><rect x="66" y="38" width="4" height="64" fill="${d}" opacity=".25"/><rect x="38" y="100" width="44" height="6" fill="#9aa"/><rect x="38" y="105" width="44" height="12" rx="4" fill="#F48FB1"/>`;
    case "bulle":return `<path d="M60 22 C90 22 100 46 100 70 C100 98 84 110 60 110 C36 110 20 98 20 70 C20 46 30 22 60 22Z" fill="${c}" stroke="${d}" stroke-width="3"/><ellipse cx="42" cy="44" rx="9" ry="6" fill="#fff" opacity=".45" transform="rotate(-30 42 44)"/>`;
    case "rouleau":return `<rect x="55" y="86" width="10" height="20" fill="#8A6A4A"/><rect x="50" y="104" width="20" height="16" rx="6" fill="#5B4632"/><rect x="16" y="40" width="88" height="48" rx="24" fill="${c}" stroke="${d}" stroke-width="3"/><ellipse cx="22" cy="64" rx="6" ry="22" fill="${d}" opacity=".35"/><rect x="28" y="46" width="64" height="6" rx="3" fill="#fff" opacity=".3"/>`;
    case "feuille":return `<path d="M30 20 H78 L94 36 V110 H30Z" fill="#fff" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><path d="M78 20 V36 H94" fill="#E3ECEF" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><g stroke="#C9D7DC" stroke-width="3" stroke-linecap="round"><line x1="40" y1="88" x2="84" y2="88"/><line x1="40" y1="97" x2="74" y2="97"/></g>`;
    case "noir":return `<path d="M30 40 L36 14 L52 32 Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><path d="M90 40 L84 14 L68 32 Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="60" cy="72" rx="38" ry="40" fill="${c}" stroke="${d}" stroke-width="3"/><text x="60" y="104" font-family="Baloo 2,Nunito,sans-serif" font-weight="800" font-size="16" fill="#F2B31D" text-anchor="middle">K</text>`;
    case "tampon":return `<ellipse cx="60" cy="20" rx="16" ry="12" fill="#8D6E63" stroke="#5D4037" stroke-width="3"/><rect x="53" y="28" width="14" height="10" fill="#6D4C41"/><rect x="24" y="36" width="72" height="36" rx="10" fill="${c}" stroke="${d}" stroke-width="3"/><rect x="18" y="74" width="84" height="18" rx="5" fill="#3B2A6B"/><rect x="18" y="90" width="84" height="22" rx="4" fill="#E8483B" opacity=".9"/><text x="60" y="107" font-family="Baloo 2,Nunito,sans-serif" font-weight="800" font-size="14" fill="#fff" text-anchor="middle" letter-spacing="2">BAT</text>`;
  }return ""}
function charFace(id,mood){const k=CHARS[id];const [x,y]=k.face;const ink=k.screen?"#7CF2FF":(id==="noir"?"#F2B31D":"#0B2A35");const cheek=k.screen?"":`<circle cx="${x-19}" cy="${y+6}" r="5" fill="#FF7A9A" opacity=".45"/><circle cx="${x+19}" cy="${y+6}" r="5" fill="#FF7A9A" opacity=".45"/>`;
  const eyes=(dy=0,ry=6)=>`<g class="blink"><ellipse cx="${x-11}" cy="${y-4+dy}" rx="4.5" ry="${ry}" fill="${ink}"/><ellipse cx="${x+11}" cy="${y-4+dy}" rx="4.5" ry="${ry}" fill="${ink}"/><circle cx="${x-9.5}" cy="${y-6+dy}" r="1.6" fill="#fff"/><circle cx="${x+12.5}" cy="${y-6+dy}" r="1.6" fill="#fff"/></g>`;
  switch(mood){
    case "happy":return `<path d="M${x-16} ${y-3} Q${x-11} ${y-12} ${x-6} ${y-3}" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M${x+6} ${y-3} Q${x+11} ${y-12} ${x+16} ${y-3}" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M${x-11} ${y+4} Q${x} ${y+22} ${x+11} ${y+4} Z" fill="${ink}"/><ellipse cx="${x}" cy="${y+12}" rx="5" ry="3" fill="#FF7A9A"/>${cheek}`;
    case "sad":return `${eyes(2,5)}<path d="M${x-17} ${y-9} L${x-7} ${y-14}" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><path d="M${x+17} ${y-9} L${x+7} ${y-14}" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><path d="M${x-8} ${y+14} Q${x} ${y+6} ${x+8} ${y+14}" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M${x-14} ${y+3} q-4 7 0 9 q4 -2 0 -9Z" fill="#7CD3F7"/>`;
    case "fire":return `${eyes(0,5.5)}<path d="M${x-18} ${y-14} L${x-7} ${y-9}" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/><path d="M${x+18} ${y-14} L${x+7} ${y-9}" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/><path d="M${x-12} ${y+5} Q${x} ${y+19} ${x+12} ${y+5} Z" fill="${ink}"/><rect x="${x-8}" y="${y+5}" width="16" height="4" fill="#fff"/>${cheek}`;
    case "think":return `<g class="blink"><ellipse cx="${x-11}" cy="${y-4}" rx="4.5" ry="6" fill="${ink}"/><ellipse cx="${x+11}" cy="${y-4}" rx="4.5" ry="6" fill="${ink}"/><circle cx="${x-9}" cy="${y-8}" r="1.8" fill="#fff"/><circle cx="${x+13}" cy="${y-8}" r="1.8" fill="#fff"/></g><circle cx="${x+3}" cy="${y+10}" r="3.5" fill="${ink}"/>${cheek}`;
    default:return `${eyes()}<path d="M${x-8} ${y+7} Q${x} ${y+15} ${x+8} ${y+7}" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>${cheek}`;
  }}
function charArms(id,mood){const k=CHARS[id];const [[lx,ly],[rx,ry]]=k.arms;const col=k.d;
  const arm=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1} Q${(x1+x2)/2+(x2<x1?-4:4)} ${(y1+y2)/2} ${x2} ${y2}" stroke="${col}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="6" fill="${k.c==="#FFFFFF"?"#fff":k.c}" stroke="${col}" stroke-width="3"/>`;
  if(mood==="happy"||mood==="fire")return `<g class="${mood==="happy"?"wave":""}">${arm(lx,ly,lx-14,ly-26)}${arm(rx,ry,rx+14,ry-26)}</g>`;
  if(mood==="sad")return arm(lx,ly,lx-4,ly+22)+arm(rx,ry,rx+4,ry+22);
  if(mood==="think")return arm(lx,ly,lx-10,ly+18)+arm(rx,ry,k.face[0]+12,k.face[1]+18);
  return arm(lx,ly,lx-12,ly+18)+arm(rx,ry,rx+12,ry+18)}
function charFlames(){return `<g class="flame"><g transform="translate(60 128) scale(1.45 1.5) translate(-60 -128)"><path d="M60 128 C24 128 12 96 26 70 C30 86 38 88 40 82 C36 60 48 36 62 24 C60 44 74 50 76 40 C90 58 104 88 92 110 C88 122 76 128 60 128Z" fill="#FF7A3D" opacity=".85"/><path d="M60 128 C36 128 30 104 40 88 C44 98 50 98 50 92 C50 78 58 66 64 58 C66 72 76 76 78 68 C88 86 88 112 78 122 C74 126 68 128 60 128Z" fill="#FFD23F"/></g></g>`}
function charInner(id,mood="idle",heat=0){if(!CHARS[id])id="pixel";const k=CHARS[id];
  const feet=k.foot?`<ellipse cx="47" cy="${k.foot+4}" rx="9" ry="5" fill="${k.d}"/><ellipse cx="73" cy="${k.foot+4}" rx="9" ry="5" fill="${k.d}"/>`:"";
  return `${heat>=3||mood==="fire"?charFlames():""}<g class="cb">${feet}${charArms(id,mood)}${charBody(id)}${charFace(id,mood)}</g>`}
function charSVG(id,mood="idle",heat=0,cls=""){return `<svg class="char ${cls} m-${mood}" viewBox="-6 -6 132 140" xmlns="http://www.w3.org/2000/svg">${charInner(id,mood,heat)}</svg>`}
function avHTML(id,size=34,heat=0,mood="idle"){return `<span class="avc h${heatLvl(heat)}" style="width:${size}px;height:${size}px">${charSVG(id,mood,0)}</span>`}

const AV = CHAR_IDS;
const SH = ["▲","◆","●","■"];
const INK = {C:[0,174,239],M:[236,0,140],J:[255,242,0],N:[35,31,32]};
const INKNAME = {C:"Cyan",M:"Magenta",J:"Jaune",N:"Noir"};
