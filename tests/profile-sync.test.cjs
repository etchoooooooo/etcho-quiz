const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const source=fs.readFileSync(__dirname+"/../js/profile-sync.js","utf8");
const model=vm.runInNewContext(source+"\nProfileModel",{});
const plain=v=>JSON.parse(JSON.stringify(v));
const award=(game,day,amount=50,founder=false)=>({type:"award",id:"game:"+game,game,day,amount,at:day*86400000,founder});
test("same game on two devices / retries award only once, distinct games and late days merge",()=>{
 let state=model.apply(model.fresh(),[award("a",20000),award("b",20002)]);
 state=model.apply(state,[award("a",20000),award("c",20001),award("b",20002)]);
 assert.equal(state.xp,150);assert.equal(state.coins,30);
 assert.deepEqual(plain(state.ranges),[[20000,20002]]);assert.equal(model.view(state).days,3)
});
test("one migration, no legacy double mint; owner floors and acquired skins preserved",()=>{
 const first=model.fromLegacy({xp:999999,coins:20,days:999999,last:20000,seen:["old"],skins:[0,2]}, "pixel",["q1"],{},true);
 const newer=model.fromLegacy({xp:100,coins:100,days:3,last:20000,seen:["old"]});
 let state=model.decode(JSON.stringify(first),newer);
 assert.equal(state.coins,20);
 state=model.apply(state,[award("old",20000,50,true),award("new",20001,25,true)]);
 assert.equal(model.view(state,true).xp,1000024);assert.equal(model.view(state,true).days,1000000);assert.equal(state.coins,25);
 assert.deepEqual(plain(model.favorites(state)),["q1"])
});
test("competing skin purchases spend at most available coins; duplicate purchase free",()=>{
 const base=model.fromLegacy({coins:20});
 const pick=(value,id,at)=>({type:"skin",id,value,at});
 let state=model.apply(base,[pick(1,"deviceA",1),pick(1,"deviceA",1),pick(2,"deviceB",2)]);
 assert.equal(state.coins,0);assert.deepEqual(plain(state.skins),[0,1]);assert.equal(model.view(state).skin,1)
});
test("favorites removal and latest selection are independent across devices",()=>{
 let state=model.apply(model.fresh(),[{type:"favorite",id:"a",at:1,quiz:"q1",value:true},{type:"favorite",id:"b",at:2,quiz:"q2",value:true}]);
 state=model.apply(state,[{type:"favorite",id:"c",at:4,quiz:"q1",value:false},{type:"favorite",id:"a",at:1,quiz:"q1",value:true},{type:"pref",id:"z",at:10,key:"avatar",value:"pixel"},{type:"pref",id:"x",at:9,key:"avatar",value:"fox"},{type:"pref",id:"y",at:10,key:"regalia_aura",value:2}]);
 assert.deepEqual(plain(model.favorites(state)),["q2"]);assert.equal(state.prefs.avatar[0],"pixel");assert.equal(state.prefs.regalia_aura[0],2)
});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(check,limit=2500){for(let n=0;n<limit/20;n++){if(check())return;await wait(20)}assert.ok(check(),"Timed out")}
function fakeServer(){
 const values=new Map(),watchers=new Map();
 const emit=(path,value)=>{for(const f of watchers.get(path)||[])f({val:()=>value})};
 return {values,watchers,emit,db(client){return {ref(path){
  const snap=()=>({val:()=>path===".info/connected"?client.online:values.get(path)??null});
  return {
   on(event,fn){const key=path===".info/connected"?client.key:path;const set=watchers.get(key)||new Set();set.add(fn);watchers.set(key,set);fn(snap())},
   off(event,fn){watchers.get(path===".info/connected"?client.key:path)?.delete(fn)},
   async transaction(fn){if(client.delay)await client.delay();if(!client.online)throw Error("offline");const next=fn(values.get(path)??null);if(next===undefined)return {committed:false};
     // same auth-scoped path checks as Firebase user's /users/$uid rule
     if(path!=="users/"+client.account.user?.uid+"/profileV1")throw Error("wrong-account");
     values.set(path,next);emit(path,next);return {committed:true,snapshot:{val:()=>next}}
   }}
 }}}}
}
function localStorage(map=new Map()){
 return {map,get length(){return map.size},key(i){return [...map.keys()][i]??null},getItem(k){return map.get(k)??null},setItem(k,v){map.set(k,String(v))},removeItem(k){map.delete(k)}}
}
function client(server,key,ls=localStorage(),uid="u"){
 const account={user:{uid},founder:false,paint(){}},c={key,online:false,account};
 const ctx={Account:account,Cloud:{enabled:()=>!!account.user},FB:{main:{database:()=>server.db(c)}},localStorage:ls,ls:{get:k=>ls.getItem(k),set:(k,v)=>ls.setItem(k,v)},addEventListener(){},clearTimeout,setTimeout,toast(){},dual:s=>s};
 c.sync=vm.runInNewContext(source+"\nProfileSync",ctx);
 c.context=ctx;c.connect=online=>{c.online=online;server.emit(c.key,online)};c.switch=uid=>{c.sync.detach();account.user=uid?{uid}:null;c.sync.attach(account.user)};c.sync.attach(account.user);
 c.close=()=>c.sync.detach();return c
}
test("same account on two devices, offline queue/reload, concurrency and safe sign-out",async t=>{
 const server=fakeServer();
 const a=client(server,"a"),b=client(server,"b");
 t.after(()=>{a.close();b.close()});
 assert.equal(a.sync.award("same",50,20000,null),true);
 assert.equal(b.sync.award("same",50,20000,null),true);
 assert.equal(a.sync.award("a2",50,20001,null),true);
 a.connect(true);b.connect(true);
 await until(()=>a.sync.view().xp===100&&b.sync.view().xp===100&&a.sync.status()==="ready"&&b.sync.status()==="ready");
 assert.equal(a.sync.view().coins,20);assert.equal(a.sync.view().days,2);
 a.connect(false);assert.equal(a.sync.chooseSkin(1),"ok");assert.equal(b.sync.chooseSkin(2),"ok");
 await until(()=>b.sync.view().coins===0&&b.sync.status()==="ready");
 // Device A reconnects, receives authoritative balance, pending purchase cannot go negative.
 a.connect(true);await until(()=>a.sync.status()==="ready"&&a.sync.view().coins===0);
 assert.equal(a.sync.view().skins.includes(1),false);assert.equal(a.sync.view().skins.includes(2),true);
 // Offline outbox survives closing and opening the same device.
 a.connect(false);a.sync.award("offline",25,20002,null);const saved=a.context.localStorage;a.close();
 const reloaded=client(server,"reloaded",saved);t.after(()=>reloaded.close());reloaded.connect(true);
 await until(()=>reloaded.sync.status()==="ready"&&reloaded.sync.view().xp===125);
 assert.equal(b.sync.view().xp,125);
 // A paused transaction cannot credit the newly signed-in account.
 let release;const gate=new Promise(r=>{release=r});reloaded.delay=()=>gate;
 reloaded.sync.award("old-user-only",50,20003,null);await wait(120);
 reloaded.switch("other");release();reloaded.delay=null;
 await until(()=>reloaded.sync.status()==="ready");
 assert.equal(reloaded.sync.view().xp,0);assert.equal(b.sync.view().xp,125);
 reloaded.switch("u");await until(()=>reloaded.sync.status()==="ready"&&b.sync.view().xp===175);
 assert.equal(reloaded.sync.view().xp,175)
});
test("a game started by another user cannot be credited after account switch",()=>{
 const Cloud={user:{uid:"current"}},account={get user(){return Cloud.user},founder:false,key:k=>k};
 const context={Account:account,ls:{get:()=>null},document:{documentElement:{style:{setProperty(){}}}},addEventListener(){},dual:s=>s};
 const earn=vm.runInNewContext(fs.readFileSync(__dirname+"/../js/learn.js","utf8")+"\n earn",context);
 assert.equal(earn({g:"g"},{p:[0,0,0,1000]},"old"),"");
 assert.equal(earn({g:"g"},{p:[0,0,0,1000]},null),"")
});
