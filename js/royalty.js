// Only offer the collection to the locally verified owner. Remote cosmetics confer no permissions.
const royalSettings=()=>Account.founder?[Account.choice("aura"),Account.choice("frame"),Account.choice("sigil"),Account.choice("title")]:null;
function safeRoyal(v){
 return Array.isArray(v)&&v.length===4&&v.every(x=>Number.isInteger(x)&&x>=0&&x<3)?v:null
}
function displayNamePlate(name,style){
 const s=safeRoyal(style);
 if(!s||!["etcho","yassir youssfi"].includes(name))return esc(name);
 const titles=[dual("Fondateur","المؤسس"),dual("Architecte des mondes","مهندس العوالم"),dual("Maître du temps","سيّد الزمن")];
 return `<bdi class="royalPlate color${s[0]} frame${s[1]}" title="${titles[s[3]]}"><i>${["♛","✦","♜"][s[2]]}</i>${esc(name)}${Account.badge()}</bdi>`
}
function regaliaPicker(){
 return [["frame",dual(["Impérial","Ailes","Prisme"],["إمبراطوري","الأجنحة","المنشور"])],["sigil",["♛","✦","♜"]]].map(([k,opts])=>`<div class="auras">${opts.map((n,i)=>`<button data-regal="${k}" data-choice="${i}" aria-pressed="${Account.choice(k)===i}">${n}</button>`).join("")}</div>`).join("")
}
