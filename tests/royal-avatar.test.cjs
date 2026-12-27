const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const src=["characters","core","adventures","royalty","arena","host"].map(n=>fs.readFileSync(__dirname+"/../js/"+n+".js","utf8")).join("\n");
function kit(){
 const ctx={document:{querySelector(){},addEventListener(){}},window:{addEventListener(){}},addEventListener(){},setTimeout(){},LANG:"fr",NET:{status:"fb"},BUILTIN_IDS:new Set(),QBY:{q:{id:"q",type:"mcq",q:"Une question",t:20,a:0}},Account:{badge:()=>"<verified>"}};
 return vm.runInNewContext(src+"\n;({AV,CHAR_IDS,ROYAL_AVATAR,ROYAL_AVATARS,isRoyalAvatar,CHARS,allowedAvatar,profileAvatarIds,charSVG,charInner,Engine,mission,arenaHTML,arenaAvatarId,syncPeers,hostMode:(e,mode)=>{H={engine:e,code:e.code};NET.status=mode}})",ctx);
}
test("original sovereign art, all five moods distinct and compact; random pool unchanged",()=>{
 const a=kit();
 assert.equal(a.AV.length,8);assert.ok(!a.CHAR_IDS.includes(a.ROYAL_AVATAR));
 assert.equal(a.profileAvatarIds(true)[0],a.ROYAL_AVATAR);
 assert.ok(!a.profileAvatarIds(false).includes(a.ROYAL_AVATAR));
 const art=["idle","happy","sad","think","fire"].map(m=>a.charSVG(a.ROYAL_AVATAR,m,5));
 assert.equal(new Set(art).size,5);
 for(const s of art){assert.ok(s.includes("sovereignCharacter"));assert.ok(s.includes("sovereignAura"));assert.ok(s.includes("#edc15c"));assert.ok(Buffer.byteLength(s)<4500);assert.ok(!s.includes("<!--"));assert.ok(!s.includes("undefined"))}
 assert.equal(a.allowedAvatar(a.ROYAL_AVATAR,false),"pixel");
 assert.equal(a.allowedAvatar(a.ROYAL_AVATAR,true),a.ROYAL_AVATAR);
 assert.equal(a.allowedAvatar(a.ROYAL_AVATAR,"true"),"pixel");
 assert.equal(a.allowedAvatar("tampon",false),"tampon");
});
test("engine blocks forged avatar, bot, and local unlinked account; keeps verified cosmetics",()=>{
 const a=kit(),e=new a.Engine(["q"]);
 e.addPlayer("fake","etcho",a.ROYAL_AVATAR,false,[0,0,0,0]);
 assert.equal(e.players.get("fake").av,"pixel");
 e.addPlayer("bot","Bot",a.ROYAL_AVATAR,true,null,true,true);
 assert.equal(e.players.get("bot").av,"pixel");
 e.addPlayer("email-only","etcho",a.ROYAL_AVATAR,false,null,true,false);
 assert.equal(e.players.get("email-only").av,"pixel");
 e.addPlayer("linked","etcho",a.ROYAL_AVATAR,false,null,true);
 assert.equal(e.players.get("linked").av,a.ROYAL_AVATAR);
 e.setOffline("linked");
 e.addPlayer("new-fake","etcho",a.ROYAL_AVATAR);
 assert.ok(e.players.has("linked"));assert.equal(e.players.get("new-fake").av,"pixel");
 const state=e.state();assert.equal(state.pl.find(row=>row[0]==="linked")[21].avatarVerified,true);
 const from=a.Engine.fromJSON(JSON.parse(JSON.stringify(e.toJSON())));
 assert.equal(from.players.get("linked").av,a.ROYAL_AVATAR);assert.equal(from.players.get("email-only").avatarVerified,false);
});
test("verified avatar can appear in homework without changing scored answer",()=>{
 const a=kit(),e=new a.Engine(["q"]);
 e.addPlayer("owner","etcho",a.ROYAL_AVATAR,false,null,false,true);
 e.addPlayer("other","guest","pixel");
 e.start();e.submit("owner",e.seq,0,1000);e.submit("other",e.seq,0,1000);e.reveal();
 assert.equal(e.players.get("owner").score,e.players.get("other").score);
 assert.equal(e.players.get("owner").founderBonus,false);
 assert.equal(e.players.get("owner").av,a.ROYAL_AVATAR);
});
test("host authorizes only Firebase protected UID metadata, not presence claim, nickname or PeerJS",()=>{
 const a=kit(),e=new a.Engine(["q"],1,"1234");a.hostMode(e,"fb");
 const peer=(id,verified)=>({peer:id,kind:"viewer",founderVerified:verified,presence:{r:"p",c:"1234",n:"etcho",av:a.ROYAL_AVATAR,royal:[0,0,0,0],founderVerified:true,avatarVerified:true}});
 a.syncPeers([peer("anonymous",false),peer("owner",true)]);
 assert.equal(e.players.get("anonymous").av,"pixel");assert.equal(e.players.get("anonymous").royal,null);
 assert.equal(e.players.get("owner").av,a.ROYAL_AVATAR);
 assert.equal(e.players.get("owner").founderBonus,true);
 a.hostMode(e,"peer");a.syncPeers([peer("forged-peer",true)]);
 assert.equal(e.players.get("forged-peer").av,"pixel");
});
for(const mode of [1,2,6])test("crowded arena preserves sovereign alone / mode "+mode,()=>{
 const a=kit(),e=new a.Engine(["q"]);e.quest=a.mission(e,mode);
 e.addPlayer("owner","etcho",a.ROYAL_AVATAR,false,null,true);
 for(let i=0;i<29;i++)e.addPlayer("p"+i,"etcho",a.ROYAL_AVATAR,false,[0,0,0,0]);
 e.start();const s=e.state();
 // Simulate a malformed client snapshot containing the reserved avatar without trusted metadata.
 const fake=s.pl.find(p=>p[0]==="p0");fake[2]=a.ROYAL_AVATAR;
 assert.equal(a.arenaAvatarId(fake),"pixel");fake[21].founderBonus=true;fake[21].avatarVerified=false;assert.equal(a.arenaAvatarId(fake),"pixel");
 const html=a.arenaHTML(s,null,true);
 assert.equal((html.match(/sovereignCharacter/g)||[]).length,1);
});

test("exactly five original founder characters, each mood render compact and guests excluded",()=>{
 const a=kit(),ids=Array.from(a.ROYAL_AVATARS);
 assert.equal(ids.length,5);assert.equal(new Set(ids).size,5);assert.equal(ids[0],"sovereign");
 assert.deepEqual(Array.from(a.profileAvatarIds(true)).slice(0,5),ids);
 assert.equal(a.profileAvatarIds(false).length,8);
 const names=new Set(),artSet=new Set();
 for(const id of ids){
  assert.equal(a.isRoyalAvatar(id),true);
  assert.equal(a.allowedAvatar(id,false),"pixel");assert.equal(a.allowedAvatar(id,"true"),"pixel");
  assert.equal(a.allowedAvatar(id,true),id);assert.ok(!a.AV.includes(id));assert.ok(!a.CHAR_IDS.includes(id));
  assert.ok(!a.profileAvatarIds(false).includes(id));names.add(a.CHARS[id].n);
  const art=["idle","happy","sad","think","fire"].map(m=>a.charSVG(id,m,5));
  assert.equal(new Set(art).size,5,"mood art should differ for "+id);
  for(const svg of art){assert.ok(svg.includes(id+"Character"));assert.ok(!svg.includes("undefined"));assert.ok(!svg.includes("<!--"));assert.ok(Buffer.byteLength(svg)<4500);}
  artSet.add(a.charInner(id,"idle"));
 }
 assert.equal(names.size,5);assert.equal(artSet.size,5);
});
test("all five founders work in the host UID gate, reject spoofed/bot selections and preserve ordinary score",()=>{
 const a=kit(),e=new a.Engine(["q"],1,"1234");a.hostMode(e,"fb");
 const peer=(key,id,verified)=>({peer:key,kind:"viewer",founderVerified:verified,presence:{r:"p",c:"1234",n:"etcho",av:id,royal:[0,0,0,0],avatarVerified:true,founderVerified:true}});
 for(const id of a.ROYAL_AVATARS){
  a.syncPeers([peer("anonymous",id,false),peer("owner",id,true)]);
  e.addPlayer("bot","Bot",id,true,null,true,true);
  assert.equal(e.players.get("anonymous").av,"pixel");
  assert.equal(e.players.get("owner").av,id);
  assert.equal(e.players.get("bot").av,"pixel");
  assert.equal(e.players.get("owner").founderBonus,true);
  assert.equal(e.players.get("anonymous").founderBonus,false);
  e.start();e.submit("owner",e.seq,0,1000);e.submit("anonymous",e.seq,0,1000);e.reveal();
  assert.equal(e.players.get("owner").score,Math.round(1.25*e.players.get("anonymous").score));
 }
});
for(const mode of [1,2,6])test("every exclusive avatar remains visible in large lightweight scene / mode "+mode,()=>{
 const a=kit();
 for(const id of a.ROYAL_AVATARS){
  const e=new a.Engine(["q"]);e.quest=a.mission(e,mode);
  e.addPlayer("owner","etcho",id,false,null,true);
  for(let i=0;i<29;i++)e.addPlayer("p"+i,"Classmate",id,false);
  e.start();const st=e.state();
  assert.equal(a.arenaAvatarId(st.pl.find(p=>p[0]==="owner")),id);
  assert.equal((a.arenaHTML(st,null,true).match(new RegExp(id+"Character","g"))||[]).length,1);
 }
});
