const test=require("node:test"),assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs"),{webcrypto,createHash}=require("node:crypto");
const email="owner@example.test";
const digest=createHash("sha256").update("etcho-quiz/owner/v1:"+email).digest("hex");
const secondEmail="second@example.test";
const secondDigest=createHash("sha256").update("etcho-quiz/owner/v1:"+secondEmail).digest("hex");
const source=fs.readFileSync(__dirname+"/../js/account.js","utf8").replace(/const FOUNDER_UID_SHA256="[a-f0-9]*";/,'const FOUNDER_UID_SHA256="";').replace(/const YASSIR_EMAIL_SHA256="[a-f0-9]{64}";/,'const YASSIR_EMAIL_SHA256="'+secondDigest+'";').replace(/key=== "[a-f0-9]{64}"/,'key=== "'+digest+'"');
function setup(){
 const Cloud={user:null};
 const account=vm.runInNewContext(source+"\nAccount",{crypto:webcrypto,Cloud,TextEncoder,dual:s=>s,clean:s=>s,esc:s=>s});
 return {account,Cloud}
}
test("only the verified owner qualifies, independent of display name",async()=>{
 const {account}=setup();
 assert.equal(await account.matches({email,emailVerified:false,displayName:"etcho"}),false);
 assert.equal(await account.matches({email:"other@example.test",emailVerified:true,displayName:"etcho"}),false);
 assert.equal(await account.matches({email:email.toUpperCase(),emailVerified:true}),true);
 assert.equal(await account.verifiedName({email,emailVerified:true}),"etcho");
 assert.equal(await account.verifiedName({email:secondEmail,emailVerified:true}),"yassir youssfi");
 assert.equal(await account.matches({email:secondEmail,emailVerified:false}),false);
 assert.equal(await account.matches(null),false)
});
test("profile data stays separated from guests and other accounts",()=>{
 const {account,Cloud}=setup();
 const key=account.key("plus_progress");
 Cloud.user={uid:"A",displayName:"etcho"};
 const first=account.key("plus_progress");
 assert.notEqual(first,key);
 assert.doesNotMatch(account.label(),/verified/);
 Cloud.user={uid:"B"};
 assert.notEqual(account.key("plus_progress"),first);
 account.founder=true;account.founderName="etcho";
 assert.match(account.label(),/etcho<svg class="verified"/)
});

test("founder profile has a 999999 floor without modifying guests or other accounts",()=>{
 const Cloud={user:null};const Account={get user(){return Cloud.user}, founder:false,key(k){return this.user?this.user.uid+"/"+k:k}};
 const storage=new Map(),ls={get:k=>storage.get(k)};
 const ctx={Account,ls,localStorage:{setItem:(k,v)=>storage.set(k,v)},addEventListener(){},document:{documentElement:{style:{setProperty(){}}}},dual:s=>s};
 const api=vm.runInNewContext(fs.readFileSync(__dirname+"/../js/learn.js","utf8")+"\n;({profilePlus,earn})",ctx);
 assert.equal(api.profilePlus().xp,0);
 Cloud.user={uid:"founder"};Account.founder=true;
 assert.equal(api.profilePlus().xp,999999);assert.equal(api.profilePlus().days,999999);
 api.earn({g:"x"}, {p:[0,0,0,1000],i:0});
 assert.equal(api.profilePlus().xp,1000019);assert.equal(api.profilePlus().days,999999);
 api.earn({g:"x"}, {p:[0,0,0,1000],i:0});
 assert.equal(api.profilePlus().xp,1000019);
 Cloud.user={uid:"normal"};Account.founder=false;
 assert.equal(api.profilePlus().xp,0);assert.equal(api.profilePlus().days,0);
 Cloud.user=null;assert.equal(api.profilePlus().xp,0)
});
test("live identity is unavailable until the exact UID fingerprint is linked",async()=>{
 const {account}=setup();
 const uid="mock-verified-uid";
 const hash=createHash("sha256").update("etcho-quiz/live-owner/v1:"+uid).digest("hex");
 assert.equal(await account.uidFingerprint(uid),hash);
 assert.equal(await account.matchesUid(uid),false);
 const linked=vm.runInNewContext(source.replace('FOUNDER_UID_SHA256=""','FOUNDER_UID_SHA256="'+hash+'"')+"\nAccount",{crypto:webcrypto,Cloud:{user:null},TextEncoder,dual:s=>s,clean:s=>s,esc:s=>s});
 assert.equal(await linked.matchesUid(uid),true);assert.equal(await linked.matchesUid("fake-uid"),false)
});

test("Firebase host verifies only the authenticated database path, never a claimed identity",async()=>{
 const uid="verified-account-uid",fake="another-uid",hash=createHash("sha256").update("etcho-quiz/live-owner/v1:"+uid).digest("hex");
 let onValue;const writes=[];
 const db={ref:p=>ref(p)};
 function ref(p){return {child:k=>ref(p+"/"+k),
  transaction:async()=>({committed:true}),remove:async()=>{},on:(event,f)=>{if(p.endsWith("/p"))onValue=f},
  off(){},set:async x=>writes.push([p,x]),get:async()=>({val:()=>({uid:"host",at:Date.now()})}),
  onDisconnect:()=>({remove:async()=>{}})}}
 const ctx={crypto:webcrypto,TextEncoder,now:()=>Date.now(),setInterval:()=>0,clearInterval(){},dual:s=>s,clean:s=>s,esc:s=>s};
 const config=source.replace('FOUNDER_UID_SHA256=""','FOUNDER_UID_SHA256="'+hash+'"');
 const fb=fs.readFileSync(__dirname+"/../js/firebase.js","utf8");
 const api=vm.runInNewContext(config+"\n"+fb+"\n;({Account,FB,Cloud,fbHostRoom,fbPlayerRoom})",ctx);
 api.FB.play={database:()=>db};api.FB.playUid="anonymous";
 const host=await api.fbHostRoom("1234");
 let peers=[];host.onPeers(x=>peers=x.peers);
 onValue({val:()=>({[uid]:JSON.stringify({n:"etcho",royal:[0,0,0,0]}),[fake]:JSON.stringify({n:"etcho",royal:[0,0,0,0],founderVerified:true})})});
 for(let i=0;i<20&&!peers.find(p=>p.peer===uid)?.founderVerified;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(peers.find(p=>p.peer===uid).founderVerified,true);
 assert.equal(peers.find(p=>p.peer===fake).founderVerified,false);
 api.Cloud.user={uid};api.FB.main={database:()=>db,auth:()=>({currentUser:api.Cloud.user})};api.Account.founder=true;
 const owner=await api.fbPlayerRoom("1234");assert.equal(owner.peers()[0].peer,uid);
 api.Account.founder=false;
 const guest=await api.fbPlayerRoom("1234");assert.equal(guest.peers()[0].peer,"anonymous")
});
