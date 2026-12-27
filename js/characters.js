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
// Five original collection designs, deliberately excluded from all guest/random/bot choices.
const ROYAL_AVATAR="sovereign";
const ROYAL_AVATARS=Object.freeze([ROYAL_AVATAR,"onyx","astral","emerald","phoenix"]);
const isRoyalAvatar=id=>ROYAL_AVATARS.includes(id);
Object.assign(CHARS,{
 sovereign:{n:"Souverain Etcho",c:"#b183ff",d:"#221338",tag:"Couronne améthyste, armure d’or · collection du fondateur"},
 onyx:{n:"Sentinelle d’Onyx",c:"#77ddd3",d:"#172934",tag:"Chrome noir et lumière turquoise · collection du fondateur"},
 astral:{n:"Voyageur Astral",c:"#96cfff",d:"#27365c",tag:"Explorateur aux anneaux d’argent · collection du fondateur"},
 emerald:{n:"Scribe d’Émeraude",c:"#73e7ae",d:"#123b35",tag:"Manteau brodé et livre de savoir · collection du fondateur"},
 phoenix:{n:"Phénix Royal",c:"#ffb15d",d:"#a93451",tag:"Ailes rubis et plumes dorées · collection du fondateur"}
});
const CHAR_IDS=Object.keys(CHARS).filter(id=>!isRoyalAvatar(id));
const allowedAvatar=(id,founder=false)=>CHAR_IDS.includes(id)||(isRoyalAvatar(id)&&founder===true)?id:"pixel";
const profileAvatarIds=(founder=false)=>founder===true?[...ROYAL_AVATARS,...CHAR_IDS]:[...CHAR_IDS];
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
// Original royal silhouette: layered ceremonial cape, plated armor, crystal crown and mask.
function sovereignInner(mood="idle",heat=0){
 const raised=mood==="happy"||mood==="fire",think=mood==="think",sad=mood==="sad";
 const left=raised?"M40 69 24 58 17 39":"M40 69 22 85 20 105";
 const right=raised?"M80 69 96 58 103 39":think?"M80 69 91 80 73 48":"M80 69 98 85 100 105";
 const l=raised?[17,39]:[20,105],r=raised?[103,39]:think?[73,48]:[100,105];
 const eyes=sad?"M47 43 55 46M65 46 73 43":mood==="fire"?"M47 41 55 45M65 45 73 41":raised?"M47 45q4-6 8 0M65 45q4-6 8 0":"M47 44h8M65 44h8";
 const mouth=sad?"M54 56q6-4 12 0":think?"M57 56h6":"M53 54q7 6 14 0";
 return `<g class="sovereignAura" aria-hidden="true"><circle cx="60" cy="75" r="52" fill="#8b5cf6" opacity=".10"/><path fill="none" stroke="#b897f7" stroke-width="1" opacity=".5" stroke-dasharray="3 7" d="M5 73a55 55 0 1 0 110 0a55 55 0 1 0-110 0"/><g fill="#ffdf8b"><path d="M13 21l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM106 19l1 4 5 1-5 2-1 4-2-4-4-2 4-1z"/><circle cx="111" cy="75" r="2"/><circle cx="9" cy="66" r="1.5"/></g></g>
 ${heat>=3||mood==="fire"?`<g class="flame" fill="#f5c96e" opacity=".8"><path d="M2 108l8-18 3 12 8-8-2 17z M100 110l5-16 5 8 6-16 3 22z"/><path fill="#b99afb" d="M35 130l10-13 6 10zM70 130l9-14 6 12z"/></g>`:""}
 <g class="cb sovereignCharacter" stroke-linejoin="round" stroke-linecap="round">
 <ellipse cx="60" cy="127" rx="42" ry="6" fill="#090815" opacity=".45"/>
 <!-- Gold-trimmed velvet cloak behind the body -->
 <path d="M34 62Q17 61 15 79L6 119l20-3 2 11 19-8h28l17 8 4-11 18 3-9-40Q103 61 86 62Z" fill="#150c2a" stroke="#120d1d" stroke-width="3"/>
 <path d="M34 65Q22 65 21 81l-8 31 19-7 1 15 15-9h25l14 9 2-15 18 7-8-31Q98 65 86 65Z" fill="#54278a" stroke="#d4a647" stroke-width="2"/>
 <path d="M34 69 27 107l9-5M86 69l7 38-9-5" fill="none" stroke="#a77bec" opacity=".75" stroke-width="2"/>
 <!-- Articulated gauntlets: distinct gestures, not weapons -->
 <path d="${left}M${right.slice(1)}" stroke="#11101b" stroke-width="12" fill="none"/>
 <path d="${left}M${right.slice(1)}" stroke="#483265" stroke-width="8" fill="none"/>
 <path d="${left}M${right.slice(1)}" stroke="#d1aa61" stroke-width="2" fill="none"/>
 <circle cx="${l[0]}" cy="${l[1]}" r="7" fill="#2b2042" stroke="#ffd77d" stroke-width="2"/><circle cx="${r[0]}" cy="${r[1]}" r="7" fill="#2b2042" stroke="#ffd77d" stroke-width="2"/>
 <!-- Boots, waist, breastplate and purple crystal insignia -->
 <path d="M40 103h17v17l-3 5H32v-6l8-5zM63 103h17v12l8 5v5H66l-3-5Z" fill="#171524" stroke="#e1b960" stroke-width="2.4"/>
 <path d="M35 79 43 65h34l8 14-9 29-16 9-16-9z" fill="#171526" stroke="#d6a94f" stroke-width="3"/>
 <path d="M30 60 43 64l5 16-17 3-9-9zM90 60 77 64l-5 16 17 3 9-9z" fill="#302443" stroke="#f0c86e" stroke-width="2.5"/>
 <path d="M38 71 48 70 60 79 72 70 82 71l-6 28-16 9-16-9Z" fill="#3c2c58" stroke="#9370cb" stroke-width="1.5"/>
 <path d="M47 99h26M46 102 60 113l14-11" fill="none" stroke="#e1b960" stroke-width="2"/>
 <path d="M60 79 69 91 60 101 51 91z" fill="#ab7af2" stroke="#ffe4a0" stroke-width="2"/><path d="M60 82v15l6-6z" fill="#f0d6fc"/>
 <!-- Helmet, mask and crown form a tall, recognisable silhouette -->
 <path d="M35 32Q60 20 85 32L91 45 82 63 72 69H48l-10-6-9-18Z" fill="#191629" stroke="#0b0a12" stroke-width="3.5"/>
 <path d="M39 33h42l5 11-5 16-13 5H52l-13-5-5-16Z" fill="#60438b" stroke="#e9bf62" stroke-width="2"/>
 <path d="M42 39 78 39 80 49 74 59 60 63 46 59 40 49Z" fill="#100e1b" stroke="#b388db" stroke-width="1.5"/>
 <path class="blink" d="${eyes}" fill="none" stroke="#ffe18a" stroke-width="3.5"/>
 <path d="${mouth}" fill="none" stroke="#cdb6ee" stroke-width="2"/>
 <path d="M57 36 60 31 63 36" fill="#efc55e"/><path d="M34 48 39 58M86 48 81 58" fill="none" stroke="#eac165" stroke-width="2.4"/>
 <path d="M33 33 29 12l15 9L60 1l16 20 15-9-4 21Z" fill="#a97733" stroke="#140e1e" stroke-width="3"/>
 <path d="M35 28 33 17l13 9L60 6l14 20 13-9-2 11Z" fill="#edc15c" stroke="#fff0ae" stroke-width="1.2"/>
 <path d="M36 28h48v7H36Z" fill="#83602d" stroke="#edc15c" stroke-width="2"/>
 <path d="M60 13 65 21 60 28 55 21Z" fill="#6e45a7" stroke="#fff0ae" stroke-width="1.7"/><path d="M60 15v10l3-4Z" fill="#d8b9ff"/>
 <circle cx="43" cy="31.5" r="2.1" fill="#fff0ae"/><circle cx="77" cy="31.5" r="2.1" fill="#fff0ae"/>
 </g>`.replace(/<!--[^]*?-->/g,"").replace(/>\s+</g,"><").trim();
}
// Reusable face gesture vocabulary; each prestigious avatar still has its own drawing.
function royalExpression(mood,x,y,ink){
 const eyes=mood==="sad"?"M-13-2l8 3M5 1l8-3":mood==="fire"?"M-13-4l8 4M5 0l8-4":mood==="happy"?"M-13 0q4-6 8 0M5 0q4-6 8 0":"M-13-1h8M5-1h8";
 const mouth=mood==="sad"?"M-5 10q5-5 10 0":mood==="think"?"M-3 8h6":mood==="fire"?"M-6 7q6 10 12 0Z":"M-6 7q6 6 12 0";
 return `<g transform="translate(${x} ${y})" fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"><path class="blink" d="${eyes}" stroke-width="3.4"/><path d="${mouth}" stroke-width="2"/></g>`;
}
const polishRoyal=svg=>svg.replace(/<!--[^]*?-->/g,"").replace(/>\s+</g,"><").trim();
const royalPulse=(mood,heat,color)=>heat>=3||mood==="fire"?`<g class="flame" opacity=".75" fill="${color}"><path d="M7 83l4 12 5-8 2 13-8 10zM113 83l-4 12-5-8-2 13 8 10zM37 127l5-7 4 7-4 4zM79 127l-5-7-4 7 4 4z"/></g>`:"";
// Black-chrome sentinel: angular helmet, luminous energy facets and sweeping metal pauldrons.
function onyxInner(mood="idle",heat=0){
 const raised=mood==="happy"||mood==="fire",think=mood==="think";
 const left=raised?"M34 76 18 63 10 45":"M34 76 16 93 15 110";
 const right=raised?"M86 76 102 63 110 45":think?"M86 76 98 83 79 50":"M86 76 104 93 105 110";
 const l=raised?[10,45]:[15,110],r=raised?[110,45]:think?[79,50]:[105,110];
 return polishRoyal(`<g aria-hidden="true"><path d="M60 7 108 32v54l-48 35-48-35V32Z" fill="#18b9ba" opacity=".08"/><path d="M60 7 108 32v54l-48 35-48-35V32Z" fill="none" stroke="#5ce8da" stroke-dasharray="3 7" opacity=".44"/><g fill="#a9fff2"><path d="M8 21l3 7-3 7-3-7zM112 21l3 7-3 7-3-7z"/><circle cx="26" cy="16" r="2"/><circle cx="94" cy="16" r="2"/></g></g>
 ${royalPulse(mood,heat,"#66f5e3")}
 <g class="cb onyxCharacter" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="60" cy="127" rx="44" ry="5" fill="#09141d" opacity=".5"/>
 <!-- Asymmetric shoulder fins and overlapping obsidian shoulder shells -->
 <path d="M33 63Q17 60 5 49L11 79 25 95 36 90M87 63q16-3 28-14l-6 30-14 16-11-5" fill="#172934" stroke="#a1bebf" stroke-width="2.7"/>
 <path d="M8 53 26 77 34 68M112 53 94 77 86 68" fill="#41616b" stroke="#46d5ce" stroke-width="2"/>
 <path d="${left}M${right.slice(1)}" fill="none" stroke="#0b1c24" stroke-width="15"/><path d="${left}M${right.slice(1)}" fill="none" stroke="#526e79" stroke-width="10"/>
 <path d="${left}M${right.slice(1)}" fill="none" stroke="#66e6d7" stroke-width="1.6"/>
 <rect x="${l[0]-6}" y="${l[1]-6}" width="12" height="12" rx="3" fill="#142b35" stroke="#a5f4e9" stroke-width="2"/>
 <rect x="${r[0]-6}" y="${r[1]-6}" width="12" height="12" rx="3" fill="#142b35" stroke="#a5f4e9" stroke-width="2"/>
 <path d="M36 103h20l-3 16-5 7H30v-7zM64 103h20l6 16v7H72l-5-7z" fill="#101f28" stroke="#9ebec0" stroke-width="2.5"/>
 <path d="M34 75 45 64h30l11 11-7 25-19 17-19-17Z" fill="#172a34" stroke="#617f8d" stroke-width="3"/>
 <path d="M34 75l12 7 14 2 14-2 12-7-9 14-17 5-17-5Z" fill="#40606d"/>
 <path d="M43 96 60 111 77 96M45 68l15 11 15-11" fill="none" stroke="#abd4d5" stroke-width="1.6"/>
 <path d="M60 83 70 92 60 103 50 92Z" fill="#0e706f" stroke="#7bffed" stroke-width="2.5"/><path d="M60 86 66 92 60 99Z" fill="#d5fff4"/>
 <!-- Twin antenna fins are ornamental; smooth cyan display marks the face -->
 <path d="M27 34 18 9 42 21l18-7 18 7 24-12-9 25 6 15-12 19-27 8-27-8-12-19Z" fill="#12222a" stroke="#0b131d" stroke-width="3.3"/>
 <path d="M24 16 39 23 32 34 30 27ZM96 16 81 23 88 34 90 27Z" fill="#80c7c8"/>
 <path d="M42 23 60 18 78 23 89 40v15L77 65l-17 5-17-5-12-10V40Z" fill="#3c5561" stroke="#97b7c1" stroke-width="2.3"/>
 <path d="M38 39h44l7 10-10 11-19 5-19-5-10-11Z" fill="#0b2029" stroke="#48cfc5" stroke-width="2"/>
 ${royalExpression(mood,60,48,"#9bfff0")}
 <path d="M54 26 60 22 66 26 60 33Z" fill="#7df5de" stroke="#cffff7" stroke-width="1.5"/>
 <path d="M25 48l5 10M95 48l-5 10" stroke="#d2eeeb" stroke-width="2.3"/>
 </g>`);
}
// Astral explorer: luminous porthole helmet, planetary rings and silver-blue jacket.
function astralInner(mood="idle",heat=0){
 const raised=mood==="happy"||mood==="fire",think=mood==="think";
 const l=raised?[17,43]:[19,99],r=raised?[103,43]:think?[81,54]:[101,99];
 return polishRoyal(`<g aria-hidden="true"><circle cx="60" cy="60" r="53" fill="#547cf1" opacity=".105"/><ellipse cx="60" cy="66" rx="60" ry="32" transform="rotate(-30 60 66)" fill="none" stroke="#7abaff" stroke-width="1.6" opacity=".66"/><ellipse cx="60" cy="66" rx="58" ry="31" transform="rotate(36 60 66)" fill="none" stroke="#bba8ff" stroke-width=".8" stroke-dasharray="4 6" opacity=".7"/><g fill="#e8f7ff"><path d="M18 17l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM102 23l1 4 5 1-5 2-1 4-2-4-4-2 4-1z"/><circle cx="108" cy="69" r="3"/><circle cx="9" cy="79" r="1.6"/></g></g>
 ${royalPulse(mood,heat,"#9dc8ff")}
 <g class="cb astralCharacter" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="60" cy="127" rx="38" ry="5" fill="#0c1b3a" opacity=".35"/>
 <path d="M45 107h11l-1 12q-3 7-22 4l-1-5 11-6zM64 107h11l2 5 11 6-1 5q-19 3-22-4Z" fill="#44568c" stroke="#d2e8ff" stroke-width="2.2"/>
 <path d="M41 67Q24 69 ${l[0]} ${l[1]}M79 67q17 2 ${r[0]-79} ${r[1]-67}" stroke="#27365c" stroke-width="14" fill="none"/><path d="M41 67Q24 69 ${l[0]} ${l[1]}M79 67q17 2 ${r[0]-79} ${r[1]-67}" stroke="#7eafe5" stroke-width="10" fill="none"/>
 <path d="M41 67Q24 69 ${l[0]} ${l[1]}M79 67q17 2 ${r[0]-79} ${r[1]-67}" stroke="#e5f4ff" stroke-width="2" fill="none"/>
 <circle cx="${l[0]}" cy="${l[1]}" r="6.5" fill="#203c66" stroke="#d3f4ff" stroke-width="2"/><circle cx="${r[0]}" cy="${r[1]}" r="6.5" fill="#203c66" stroke="#d3f4ff" stroke-width="2"/>
 <path d="M36 72q24-16 48 0l-2 28-9 13H47l-9-13Z" fill="#344a85" stroke="#c4dcff" stroke-width="3"/>
 <path d="M40 76 60 87 80 76 76 96 60 108 44 96Z" fill="#5a7ac2"/>
 <path d="M37 98H83v8H37Z" fill="#202f5c" stroke="#a1c1ee" stroke-width="1.3"/>
 <circle cx="60" cy="102" r="5.5" fill="#bceeff" stroke="white" stroke-width="1.8"/>
 <path d="M40 81 46 86m34-5-6 5" stroke="#c9e8ff" stroke-width="2.7"/>
 <circle cx="60" cy="82" r="10" fill="#293c6b" stroke="#b7deff" stroke-width="1.8"/><path d="M60 74l2.5 5.5 6 2.5-6 2.5L60 90l-2.5-5.5L51.5 82l6-2.5Z" fill="#a5f7ff"/>
 <!-- Big orbital helmet and frosted curved visor -->
 <path d="M20 38a40 40 0 1 1 80 0v9q-4 21-18 27H38Q24 69 20 47Z" fill="#182b56" stroke="#e2f1ff" stroke-width="3.3"/>
 <path d="M26 40a34 34 0 0 1 68 0v5Q88 64 77 65H43Q32 64 26 45Z" fill="#325c9b" stroke="#96c3f4" stroke-width="2"/>
 <path d="M32 40Q60 19 88 40v5Q81 59 72 60H48Q39 59 32 45Z" fill="#10223f" stroke="#719bd2" stroke-width="2.3"/>
 <path d="M36 27Q48 11 71 17" fill="none" stroke="#d8f6ff" stroke-width="4.5" opacity=".75"/><path d="M40 33Q43 29 50 27" fill="none" stroke="#d8f6ff" stroke-width="2" opacity=".8"/>
 ${royalExpression(mood,60,44,"#b3eeff")}
 <rect x="30" y="66" width="60" height="10" rx="4" fill="#6689bf" stroke="#d8ecff" stroke-width="2"/>
 <path d="M21 45v7m78-7v7" stroke="#c7a0fb" stroke-width="4"/>
 <path d="M60 2v-4m-7 8-6-4m20 4 6-4" stroke="#b8dcff" stroke-width="1.8"/>
 </g>`);
}
// Emerald scholar: elegant long woven robe, raised hood and illuminated book.
function emeraldInner(mood="idle",heat=0){
 const raised=mood==="happy"||mood==="fire",think=mood==="think";
 const bookY=raised?77:89;
 return polishRoyal(`<g aria-hidden="true"><path d="M60 7Q9 25 9 81l24 39h54l24-39Q111 25 60 7Z" fill="#65d4a2" opacity=".09"/><path d="M60 7Q9 25 9 81l24 39h54l24-39Q111 25 60 7Z" fill="none" stroke="#9fe6c4" stroke-dasharray="3 7" opacity=".44"/><g fill="#ffe6a0"><path d="M14 37l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM105 32l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/><circle cx="18" cy="66" r="1.6"/><circle cx="102" cy="62" r="1.6"/></g></g>
 ${royalPulse(mood,heat,"#efd480")}
 <g class="cb emeraldCharacter" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="60" cy="127" rx="44" ry="5.5" fill="#081f1d" opacity=".48"/>
 <!-- Mantle and long emerald brocade with gold edging -->
 <path d="M36 61 84 61l16 27 10 33-19-2-13 7-18-3-18 3-13-7-19 2 10-33Z" fill="#123d35" stroke="#202921" stroke-width="3"/>
 <path d="M39 69 81 69l17 36 5 13-14-5-12 7-17-2-17 2-12-7-14 5 5-13Z" fill="#2b826b" stroke="#e2c275" stroke-width="2"/>
 <path d="M40 75 50 69l10 22 10-22 10 6-5 41-15 6-15-6Z" fill="#185346" stroke="#d3bd70" stroke-width="1.8"/>
 <path d="M60 92v25M31 96l-4 16m62-16 4 16" fill="none" stroke="#9fe1b5" stroke-width="1.6"/>
 <path d="M28 79 35 67 51 76 37 93 23 96zM92 79 85 67 69 76 83 93 97 96z" fill="#3e9d7c" stroke="#f3d68e" stroke-width="2.2"/>
 <path d="M25 93 40 ${bookY+6}M95 93 80 ${think?62:bookY+6}" stroke="#19453f" stroke-width="13" fill="none"/>
 <path d="M25 93 40 ${bookY+6}M95 93 80 ${think?62:bookY+6}" stroke="#b8a46a" stroke-width="3" fill="none"/>
 <path d="M31 68 40 64l20 15 20-15 9 4-9 12-20 7-20-7Z" fill="#ddbd69" stroke="#fff1c0" stroke-width="1.5"/>
 <!-- Folded hood and layered scholar collar -->
 <path d="M23 48 29 20 48 5h24l19 15 6 28-13 18-24 8-24-8Z" fill="#123b35" stroke="#182c2c" stroke-width="3.3"/>
 <path d="M30 44 35 23 48 12h24l13 11 5 21-11 18-19 8-19-8Z" fill="#479b7c" stroke="#efd087" stroke-width="2.5"/>
 <path d="M39 32 49 20h22l10 12-1 17-9 13H49l-9-13Z" fill="#0f302c" stroke="#d6bc6d" stroke-width="1.8"/>
 <path d="M35 25 48 11h24l13 14-25-6Z" fill="#d4b36b" stroke="#ffebbb" stroke-width="1.4"/>
 <path d="M60 9 67 17 60 25 53 17Z" fill="#73e7ae" stroke="#eaffd2" stroke-width="2"/><path d="M60 12v9l4-4Z" fill="#d4ffcd"/>
 ${royalExpression(mood,60,44,"#e2ffd4")}
 <path d="M31 47l7 13m51-13-7 13" stroke="#dbbf7b" stroke-width="2.5"/>
 <!-- The scholar presents the open book; no effects affect gameplay -->
 <g transform="translate(0 ${bookY})"><path d="M29-4q17-5 31 3 14-8 31-3v22q-17-2-31 6-14-8-31-6Z" fill="#4e3926" stroke="#d9b85c" stroke-width="2.5"/><path d="M33-8q16-4 27 4 11-8 27-4v22q-16-2-27 6-11-8-27-6Z" fill="#fff3c5" stroke="#d5bc70" stroke-width="1.7"/><path d="M60-3v22M39-1l14 4m-14 1 14 4m14-5 14-4m-14 9 14-4" stroke="#8d9f70" stroke-width="1.2" fill="none"/><circle cx="60" cy="-2" r="2" fill="#91d6ab"/></g>
 </g>`);
}
// Phoenix: compact winged bird, ruby fan-tail and bright feathered crown.
function phoenixInner(mood="idle",heat=0){
 const raised=mood==="happy"||mood==="fire",sad=mood==="sad",think=mood==="think";
 const wingLeft=raised?"M41 78Q18 48 6 29Q0 64 12 91 25 112 45 104Z":sad?"M41 76Q15 80 5 103Q23 118 45 104Z":"M41 77Q20 55 3 53Q7 95 45 104Z";
 const wingRight=raised?"M79 78q23-30 35-49 6 35-6 62-13 21-33 13Z":sad?"M79 76q26 4 36 27-18 15-40 1Z":"M79 77q21-22 38-24-4 42-42 51Z";
 const eyes=mood==="sad"?"M43 43l9 3m16 0 9-3":mood==="fire"?"M43 40l9 4m16 0 9-4":raised?"M43 45q4-6 9 0m16 0q5-6 9 0":"M43 43h9m16 0h9";
 return polishRoyal(`<g aria-hidden="true"><circle cx="60" cy="69" r="52" fill="#ef8054" opacity=".10"/><circle cx="60" cy="69" r="55" fill="none" stroke="#eda65c" stroke-width="1" opacity=".5" stroke-dasharray="2 8"/><g fill="#ffe5aa"><path d="M15 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM106 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="112" cy="77" r="1.8"/><circle cx="8" cy="74" r="1.8"/></g></g>
 ${royalPulse(mood,heat,"#ffb15d")}
 <g class="cb phoenixCharacter" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="60" cy="127" rx="41" ry="5.5" fill="#3d1821" opacity=".36"/>
 <!-- Tail fan, each feather individually drawn -->
 <path d="M46 94Q27 102 16 119l35-6-7 17 16-9 16 9-7-17 35 6Q93 102 74 94Z" fill="#74304e" stroke="#eaa34f" stroke-width="2.8"/>
 <path d="M53 100 48 115 60 122 72 115 67 100Z" fill="#e95b47" stroke="#ffd37a" stroke-width="1.8"/>
 <path d="M38 112l12-12m32 12-12-12" stroke="#f6bb63" stroke-width="2"/>
 <!-- Spread wings have a low-energy or triumphant pose -->
 <path d="${wingLeft}" fill="#a93451" stroke="#6b203b" stroke-width="3"/><path d="${wingRight}" fill="#a93451" stroke="#6b203b" stroke-width="3"/>
 <path d="${wingLeft}" fill="#f09350" stroke="#ffce72" stroke-width="1.7" opacity=".3"/><path d="${wingRight}" fill="#f09350" stroke="#ffce72" stroke-width="1.7" opacity=".3"/>
 <path d="${raised?'M9 46q10 28 30 40M15 74l27 21M111 46q-10 28-30 40m24-12-27 21':sad?'M11 102l31-12m67 12L78 90':'M9 61q14 22 30 32M14 81l28 18m69-38Q97 83 81 93m25-12-28 18'}" stroke="#ffd077" stroke-width="2.6" fill="none"/>
 <path d="M43 71 35 82 42 109 60 122 78 109 85 82 77 71Z" fill="#a4334b" stroke="#6c293c" stroke-width="3"/>
 <path d="M43 78 60 88 77 78l-4 26-13 12-13-12Z" fill="#f37d45" stroke="#f8c46f" stroke-width="2.3"/>
 <path d="M49 94 60 101 71 94m-20 8 9 5 9-5" fill="none" stroke="#ffe0a4" stroke-width="2.1"/>
 <path d="M43 114 39 121l-5 2m5-2 8 2m30-9 4 7 5 2m-5-2-8 2" stroke="#ffda87" stroke-width="3.2" fill="none"/>
 <!-- Crest and cheek feathers frame the beak -->
 <path d="M26 41 15 28l18 4 4-16 14 9L60 2l9 23 14-9 4 16 18-4-11 13 4 12-16 19-22 7-22-7-16-19Z" fill="#a5354d" stroke="#6a203b" stroke-width="3.3"/>
 <path d="M37 33 40 18l12 13L60 7l8 24 12-13 3 15-23 7Z" fill="#ffd374" stroke="#ffe9ae" stroke-width="2"/>
 <path d="M28 43q10-14 28-9l4 7 4-7q18-5 28 9v14L78 70l-18 7-18-7-14-13Z" fill="#ed8551" stroke="#ffcb73" stroke-width="2.3"/>
 <path d="M33 44 51 39l9 8 9-8 18 5-8 14-19-1-19 1Z" fill="#713147" stroke="#ffe3a0" stroke-width="1.7"/>
 <path class="blink" d="${eyes}" stroke="#fff2b6" stroke-width="3.4" fill="none"/>
 <path d="M53 51h14l-7 11Z" fill="#ffcf60" stroke="#6b3919" stroke-width="1.6"/>
 <path d="${think?'M57 65h6':sad?'M54 67q6-4 12 0':'M53 64q7 6 14 0'}" fill="none" stroke="#6b2939" stroke-width="2"/>
 <path d="M27 49 17 45l16 18m60-14 10-4-16 18" fill="#f9cb75" stroke="#f9cb75" stroke-width="2.2"/>
 </g>`);
}
function charInner(id,mood="idle",heat=0){if(isRoyalAvatar(id))return ({sovereign:sovereignInner,onyx:onyxInner,astral:astralInner,emerald:emeraldInner,phoenix:phoenixInner})[id](mood,heat);if(!CHARS[id])id="pixel";const k=CHARS[id];
  const feet=k.foot?`<ellipse cx="47" cy="${k.foot+4}" rx="9" ry="5" fill="${k.d}"/><ellipse cx="73" cy="${k.foot+4}" rx="9" ry="5" fill="${k.d}"/>`:"";
  return `${heat>=3||mood==="fire"?charFlames():""}<g class="cb">${feet}${charArms(id,mood)}${charBody(id)}${charFace(id,mood)}</g>`}
function charSVG(id,mood="idle",heat=0,cls=""){return `<svg class="char ${cls} m-${mood}" viewBox="-6 -6 132 140" xmlns="http://www.w3.org/2000/svg">${charInner(id,mood,heat)}</svg>`}
function avHTML(id,size=34,heat=0,mood="idle"){return `<span class="avc h${heatLvl(heat)}" style="width:${size}px;height:${size}px">${charSVG(id,mood,0)}</span>`}

const AV = CHAR_IDS;
const SH = ["▲","◆","●","■"];
const INK = {C:[0,174,239],M:[236,0,140],J:[255,242,0],N:[35,31,32]};
const INKNAME = {C:"Cyan",M:"Magenta",J:"Jaune",N:"Noir"};
