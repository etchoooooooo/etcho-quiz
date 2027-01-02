const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),{webcrypto,createHash}=require("node:crypto");
const read=name=>fs.readFileSync(__dirname+"/../js/"+name+".js","utf8");
const email="owner@example.test",uid="verified-account-id";
const hash=s=>createHash("sha256").update(s).digest("hex");
const configured=read("account").replace(/const FOUNDER_UID_SHA256="[a-f0-9]*";/,'const FOUNDER_UID_SHA256="'+hash("etcho-quiz/live-owner/v1:"+uid)+'";')
 .replace("7aab922343f3140ae123fc2916a8f477c1d9b3b59a16c7f74736c052663ba626",hash("etcho-quiz/owner/v1:"+email));
test("exclusive avatar requires verified email and linked UID; sign out resets role",async()=>{
 const Cloud={user:null,enabled(){return !!this.user}};const ctx={Cloud,crypto:webcrypto,TextEncoder,dual:s=>s,clean:s=>s,esc:s=>s,clearTimeout,AS:{},resetStudioAccount(){},applySkin(){},VIEW:"test",IN_GAME:[],renderHome(){},$(){return null},document:{documentElement:{dataset:{},toggleAttribute(){}}},readPlus:(...args)=>args[1]};
 const Account=vm.runInNewContext(configured+"\nAccount",ctx);
 const change=async(u)=>{const previous=Cloud.user;if(u)u.updateProfile=async()=>{};Cloud.user=u;await Account.changed(u,previous)};
 await change({uid:"fake",email,emailVerified:true,displayName:"etcho"});assert.equal(Account.founder,true);assert.equal(Account.avatarFounder,false);
 await change({uid,email,emailVerified:false,displayName:"etcho"});assert.equal(Account.avatarFounder,false);
 await change({uid,email,emailVerified:true,displayName:"etcho"});assert.equal(Account.avatarFounder,true);
 await change(null);assert.equal(Account.avatarFounder,false)
});
test("verified owner defaults to sovereign, guest tampering falls back, separate preference preserves ordinary selections",()=>{
 const values=new Map(),ls={get:k=>values.get(k)||null,set:(k,v)=>values.set(k,v)};
 const Account={founder:false,avatarFounder:false,user:null,key:k=>"p/"+k};
 const ctx={Account,ls,localStorage:{setItem:(k,v)=>values.set(k,v)},addEventListener(){},document:{documentElement:{dataset:{},style:{setProperty(){}}}},dual:s=>s,toast(){}};
 const api=vm.runInNewContext(read("characters")+"\n"+read("learn")+"\n;({currentProfileAvatar,setProfileAvatar,ROYAL_AVATAR,ROYAL_AVATARS})",ctx);
 assert.equal(api.currentProfileAvatar(),"pixel");assert.equal(api.ROYAL_AVATARS.length,5);for(const id of api.ROYAL_AVATARS)assert.equal(api.setProfileAvatar(id),false);
 ls.set("p/m102av",api.ROYAL_AVATAR);assert.equal(api.currentProfileAvatar(),"pixel");
 Account.avatarFounder=true;Account.founder=true;Account.user={uid};
 assert.equal(api.currentProfileAvatar(),api.ROYAL_AVATAR);assert.equal(api.setProfileAvatar("goutte"),true);assert.equal(api.currentProfileAvatar(),"goutte");
 for(const id of api.ROYAL_AVATARS){assert.equal(api.setProfileAvatar(id),true);assert.equal(api.currentProfileAvatar(),id)}
 Account.avatarFounder=false;Account.founder=false;Account.user=null;assert.equal(api.currentProfileAvatar(),"pixel")
});
test("synced founder avatar preference is independent of existing regular avatar",()=>{
 const Model=vm.runInNewContext(read("profile-sync")+"\nProfileModel",{});
 const p=Model.apply(Model.fresh(),[{type:"pref",id:"ordinary",at:1,key:"avatar",value:"pixel"},{type:"pref",id:"founder",at:2,key:"founder_avatar",value:"sovereign"}]);
 assert.equal(p.prefs.avatar[0],"pixel");assert.equal(p.prefs.founder_avatar[0],"sovereign")
});
test("an older synced ordinary avatar does not prevent the royal default",()=>{
 const ls={get:()=>null,set(){}};
 const Account={founder:true,avatarFounder:true,user:{uid},key:k=>k};
 const preferences={avatar:"goutte"};
 const ProfileSync={use:()=>true,pref:(k,d)=>preferences[k]??d,view:()=>({skin:0})};
 const ctx={Account,ProfileSync,ls,addEventListener(){},document:{documentElement:{dataset:{},style:{setProperty(){}}}},dual:s=>s,toast(){}};
 const {currentProfileAvatar}=vm.runInNewContext(read("characters")+"\n"+read("learn")+"\n;({currentProfileAvatar})",ctx);
 assert.equal(currentProfileAvatar(),"sovereign");preferences.founder_avatar="crayon";assert.equal(currentProfileAvatar(),"crayon");
 Account.avatarFounder=false;Account.founder=false;assert.equal(currentProfileAvatar(),"goutte");
 preferences.avatar="sovereign";assert.equal(currentProfileAvatar(),"pixel")
});

test("founder wardrobe exposes exactly five named cosmetic choices only to verified owner",()=>{
 const Account={founder:false,avatarFounder:false,user:null,key:k=>k};
 const ls={get:()=>null,set(){}};
 const ctx={Account,ls,addEventListener(){},document:{documentElement:{dataset:{},style:{setProperty(){}}}},dual:s=>s,esc:s=>s,toast(){}};
 const {royalCollectionPicker,ROYAL_AVATARS}=vm.runInNewContext(read("characters")+"\n"+read("learn")+"\n;({royalCollectionPicker,ROYAL_AVATARS})",ctx);
 assert.equal(royalCollectionPicker("pixel"),"");
 Account.founder=true;assert.equal(royalCollectionPicker("pixel"),"");
 Account.avatarFounder=true;
 for(const id of ROYAL_AVATARS){
  const html=royalCollectionPicker(id);
  assert.equal([...html.matchAll(/data-avplus="/g)].length,5);
  assert.equal([...html.matchAll(/aria-pressed="true"/g)].length,1);
  assert.match(html,new RegExp('data-avplus="'+id+'"[^>]*aria-pressed="true"'))
 }
});
