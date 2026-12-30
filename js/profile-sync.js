/* Private cross-device profile. Firebase /users/{uid} is account-scoped.
   Rewards are idempotent by game ID; preferences use per-field timestamps.
   Pending mutations survive offline reloads. No course text, files, audio,
   email, or AR lesson source material is sent by this module. */
const ProfileModel=(()=>{
 const integer=(v,max=Number.MAX_SAFE_INTEGER)=>Math.min(max,Math.max(0,Math.floor(Number(v)||0)));
 const array=a=>Array.isArray(a)?a:[];
 const id=v=>typeof v==="string"&&v.length>0&&v.length<=160;
 const distinct=a=>[...new Set(a)];
 const fresh=()=>({v:1,xp:0,coins:0,ranges:[],seen:[],wins:[],skins:[0],prefs:{},fav:{}});
 const prefs=["skin","avatar","founder_avatar","regalia_aura","regalia_frame","regalia_sigil","regalia_title"];
 function prefValue(key,v){
  if(key==="avatar"||key==="founder_avatar")return typeof v==="string"&&/^[a-z0-9_-]{1,32}$/i.test(v)?v:null;
  if(key==="skin")return Number.isInteger(v)&&v>=0&&v<5?v:null;
  if(prefs.includes(key))return Number.isInteger(v)&&v>=0&&v<3?v:null;
  return null
 }
 function ranges(a){
  const result=[];
  for(const [start,end] of array(a).filter(r=>Array.isArray(r)&&Number.isInteger(r[0])&&Number.isInteger(r[1])&&r[0]>=0&&r[1]>=r[0]&&r[1]<1000000).sort((a,b)=>a[0]-b[0])){
   const last=result[result.length-1];
   if(last&&start<=last[1]+1)last[1]=Math.max(last[1],end);else result.push([start,end])
  }
  return result
 }
 const stamp=(a,b)=>!b||a[1]>b[1]||(a[1]===b[1]&&a[2]>b[2]);
 function normalize(raw){
  if(!raw||raw.v!==1)throw Error("Invalid profile format");
  const p=fresh();p.xp=integer(raw.xp);p.coins=integer(raw.coins);
  p.ranges=ranges(raw.ranges);p.seen=distinct(array(raw.seen).filter(id));p.wins=distinct(array(raw.wins).filter(x=>Number.isInteger(x)&&x>=0&&x<=8));p.skins=distinct([0,...array(raw.skins).filter(x=>prefValue("skin",x)!==null)]);
  for(const key of prefs){const s=raw.prefs?.[key],value=prefValue(key,s?.[0]);if(value!==null&&Array.isArray(s)&&Number.isFinite(s[1])&&id(s[2]))p.prefs[key]=[value,s[1],s[2]]}
  for(const [key,s] of Object.entries(raw.fav||{}))if(key.startsWith("q:")&&id(key.slice(2))&&Array.isArray(s)&&typeof s[0]==="boolean"&&Number.isFinite(s[1])&&id(s[2]))p.fav[key]=s.slice(0,3);
  return p
 }
 function fromLegacy(progress={},avatar=null,favorites=[],regalia={},founder=false){
  const p=fresh();
  p.xp=integer(progress.xp);p.coins=integer(progress.coins);
  if(founder)p.xp=Math.max(999999,p.xp);
  p.seen=distinct(array(progress.seen).filter(id));p.skins=distinct([0,...array(progress.skins).filter(x=>prefValue("skin",x)!==null)]);p.wins=distinct(array(progress.wins).filter(x=>Number.isInteger(x)&&x>=0&&x<=8));
  const last=integer(progress.last,999999),days=integer(progress.days,10000000);
  const realDays=founder&&days>=999999?days-999998:days;
  if(progress.last!==undefined&&realDays>0)p.ranges=[[Math.max(0,last-realDays+1),last]];
  const selected=prefValue("skin",progress.skin);if(selected!==null&&(founder||p.skins.includes(selected)))p.prefs.skin=[selected,0,"legacy"];
  if(prefValue("avatar",avatar)!==null)p.prefs.avatar=[avatar,0,"legacy"];
  for(const key of prefs.filter(k=>k.startsWith("regalia_"))){const v=prefValue(key,regalia[key]);if(v!==null)p.prefs[key]=[v,0,"legacy"]}
  for(const q of array(favorites).filter(id))p.fav["q:"+q]=[true,0,"legacy"];
  return p
 }
 function apply(base,operations){
  const p=normalize(base),seen=new Set(p.seen);
  for(const op of operations){
   if(!op||!id(op.id)||!Number.isFinite(op.at))continue;
   if(op.type==="award"&&id(op.game)&&!seen.has(op.game)){
    const amount=integer(op.amount,1000000);
    // Owner XP floor remains per account. Coin balances never add legacy snapshots.
    if(op.founder)p.xp=Math.max(999999,p.xp);
    p.xp=integer(p.xp+amount);p.coins=integer(p.coins+Math.ceil(amount/5));p.seen.push(op.game);seen.add(op.game);
    if(Number.isInteger(op.day)&&op.day>=0&&op.day<1000000)p.ranges=ranges([...p.ranges,[op.day,op.day]]);
    if(Number.isInteger(op.win)&&op.win>=0&&op.win<=8&&!p.wins.includes(op.win))p.wins.push(op.win)
   }else if(op.type==="skin"){
    const choice=prefValue("skin",op.value);if(choice===null)continue;
    if(!p.skins.includes(choice)){
     if(!op.founder){if(p.coins<20)continue;p.coins-=20}
     p.skins.push(choice)
    }
    const s=[choice,op.at,op.id];if(stamp(s,p.prefs.skin))p.prefs.skin=s
   }else if(op.type==="pref"&&op.key!=="skin"){
    const v=prefValue(op.key,op.value);if(v===null)continue;
    const s=[v,op.at,op.id];if(stamp(s,p.prefs[op.key]))p.prefs[op.key]=s
   }else if(op.type==="favorite"&&id(op.quiz)&&typeof op.value==="boolean"){
    const k="q:"+op.quiz,s=[op.value,op.at,op.id];if(stamp(s,p.fav[k]))p.fav[k]=s
   }
  }return p
 }
 function view(p,founder=false){
  const last=p.ranges[p.ranges.length-1],days=last?last[1]-last[0]+1:0;
  return {xp:founder?Math.max(999999,p.xp):p.xp,coins:p.coins,days:founder?999999+Math.max(0,days-1):days,last:last?.[1],seen:p.seen.slice(),wins:p.wins.slice(),skins:founder?[0,1,2,3,4]:p.skins.slice(),skin:p.prefs.skin?.[0]??0}
 }
 const favorites=p=>Object.entries(p.fav).filter(([,v])=>v[0]).map(([k])=>k.slice(2));
 function decode(raw,legacy){return raw==null?normalize(legacy):normalize(typeof raw==="string"?JSON.parse(raw):raw)}
 return {fresh,fromLegacy,normalize,apply,view,favorites,decode,prefValue}
})();
const ProfileSync=(()=>{
 let session=null,counter=0,stamp=0,refreshQueued=false;
 const ns=uid=>"account/"+uid+"/";
 const cacheKey=uid=>ns(uid)+"profileV1/cache",prefix=uid=>ns(uid)+"profileV1/out/";
 const get=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}};
 const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const safeUid=()=>Account.user?.uid||"";
 function valid(s){return !!s&&session===s&&safeUid()===s.uid&&Cloud.enabled()}
 function pending(uid){
  try{const base=prefix(uid),result=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(base)){const op=get(k,null);if(op)result.push({k,op})}}
   return result.sort((a,b)=>a.op.at-b.op.at||String(a.op.id).localeCompare(String(b.op.id)))
  }catch{return []}
 }
 function legacy(uid){
  const k=ns(uid),regalia={};for(const part of ["aura","frame","sigil","title"])regalia["regalia_"+part]=get(k+"plus_regalia_"+part,null);
  return ProfileModel.fromLegacy(get(k+"plus_progress",{}),ls.get(k+"m102av"),get(k+"plus_favorites",[]),regalia,Account.founder&&safeUid()===uid)
 }
 function base(uid){try{return ProfileModel.decode(get(cacheKey(uid),null),legacy(uid))}catch{return legacy(uid)}}
 function projected(uid=safeUid()){return ProfileModel.apply(base(uid),pending(uid).map(x=>x.op))}
 function updateUI(s){
  if(!valid(s))return;
  const p=projected(s.uid),owner=!!Account.avatarFounder,key=owner?"founder_avatar":"avatar",avatar=p.prefs[key]?.[0];
  if(avatar&&typeof CHARS!=="undefined"&&CHARS[avatar]&&(typeof allowedAvatar==="undefined"||allowedAvatar(avatar,owner)===avatar))ls.set(ns(s.uid)+(owner?"m102founderav":"m102av"),avatar);
  if(typeof applySkin==="function")applySkin();if(typeof Account.paint==="function")Account.paint();
  if(typeof ProfilePreview!=="undefined")ProfilePreview.remember();
  if(refreshQueued)return;refreshQueued=true;
  setTimeout(()=>{refreshQueued=false;if(!valid(s))return;
   if(typeof VIEW==="undefined")return;
   if(VIEW==="collection"&&typeof showProfilePlus==="function"){const top=scrollY;showProfilePlus();scrollTo(0,top)}
   else if(VIEW==="home"&&typeof renderHome==="function"&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName))renderHome();
  },40)
 }
 function detach(){
  const s=session;session=null;if(!s)return;clearTimeout(s.timer);
  if(s.ref&&s.value)s.ref.off("value",s.value);if(s.info&&s.con)s.info.off("value",s.con)
 }
 function attach(user){
  if(!user||!Cloud.enabled()){detach();return}
  if(valid(session)&&session.uid===user.uid){updateUI(session);schedule(session);return}
  detach();
  const uid=user.uid,s={uid,ref:FB.main.database().ref("users/"+uid+"/profileV1"),info:FB.main.database().ref(".info/connected"),connected:false,status:"loading",running:false,initialized:false,delay:1000};
  session=s;
  s.value=snap=>{
   if(!valid(s))return;
   try{const raw=snap.val();if(raw!=null){const decoded=ProfileModel.decode(raw,legacy(uid));if(!set(cacheKey(uid),decoded)){s.status="storage";updateUI(s);return}s.initialized=true;s.status=s.running||pending(uid).length?"pending":"ready"}else if(!s.initialized)schedule(s)}
   catch{ s.status="error" }
   updateUI(s)
  };
  s.ref.on("value",s.value,()=>{if(valid(s)){s.status="error";updateUI(s)}});
  s.con=snap=>{if(!valid(s))return;s.connected=!!snap.val();if(s.connected){s.delay=1000;schedule(s)}else{s.status="offline";updateUI(s)}};
  s.info.on("value",s.con,()=>{if(valid(s)){s.status="error";updateUI(s)}});
 }
 function schedule(s,ms=100){
  if(!valid(s)||!s.connected||s.running)return;
  clearTimeout(s.timer);s.timer=setTimeout(()=>flush(s),ms)
 }
 async function flush(s){
  if(!valid(s)||!s.connected||s.running)return;
  const batch=pending(s.uid);if(!batch.length&&s.initialized)return;
  const seed=legacy(s.uid);s.running=true;s.status="pending";
  updateUI(s);
  try{
   // A retry uses the authoritative remote value, not the old local balance.
   // applyLocally=false avoids temporary Firebase transaction snapshots in UI.
   const result=await s.ref.transaction(raw=>{
    if(!valid(s))return;
    try{return JSON.stringify(ProfileModel.apply(ProfileModel.decode(raw,seed),batch.map(x=>x.op)))}catch{return}
   },undefined,false);
   if(!valid(s))return;
   if(!result.committed)throw Error("Transaction not committed");
   const state=ProfileModel.decode(result.snapshot.val(),seed);
   if(!set(cacheKey(s.uid),state)){s.status="storage";return}
   s.initialized=true;s.delay=1000;
   for(const {k,op} of batch){
    // Remove only our exact persisted mutation; a parallel tab may replace it.
    if(JSON.stringify(get(k,null))===JSON.stringify(op))try{localStorage.removeItem(k)}catch{}
    if(op.type==="skin"&&!state.skins.includes(op.value)&&!op.founder)toast(dual("Cette couleur n’a pas été achetée : solde insuffisant.","لم تُشترَ هذه الألوان: الرصيد غير كافٍ."))
   }
   s.status=pending(s.uid).length?"pending":"ready"
  }catch{if(valid(s)){s.status=s.connected?"error":"offline";s.delay=Math.min(30000,s.delay*2)}}
  finally{if(valid(s)){s.running=false;updateUI(s);if(s.status!=="storage"&&(pending(s.uid).length||!s.initialized))schedule(s,s.delay)}}
 }
 function enqueue(op){
  const uid=safeUid();if(!uid)return false;
  const at=Math.max(Date.now(),stamp+1);stamp=at;
  const id=op.type==="award"?"game:"+op.game:("op:"+at+":"+(++counter)+":"+Math.random().toString(36).slice(2,12));
  const key=prefix(uid)+encodeURIComponent(id);
  if(op.type==="award"&&pending(uid).some(x=>x.op.id===id))return false;
  if(!set(key,{...op,id,at}))return false;
  if(valid(session)){
   session.status=session.connected?"pending":"offline";schedule(session);
   if(typeof ProfilePreview!=="undefined")ProfilePreview.remember()
  }
  return true
 }
 function use(){return !!safeUid()}
 function view(){return ProfileModel.view(projected(),Account.founder)}
 function pref(k,defaultValue){return projected().prefs[k]?.[0]??defaultValue}
 function favorites(){return ProfileModel.favorites(projected())}
 function status(){
  if(!valid(session))return pending(safeUid()).length? "pending":"loading";
  if(["error","storage"].includes(session.status))return session.status;
  if(pending(session.uid).length)return session.connected?"pending":"offline";
  return session.status
 }
 function chooseSkin(value){const p=view();if(!Account.founder&&!p.skins.includes(value)&&p.coins<20)return "poor";
  return enqueue({type:"skin",value,founder:!!Account.founder})?"ok":"storage"}
 function award(game,amount,day,win){
  if(typeof game!=="string"||!game||game.length>155||view().seen.includes(game))return false;
  return enqueue({type:"award",game,amount,day,win,founder:!!Account.founder})
 }
 function setAvatar(value){
  const owner=!!Account.avatarFounder,key=owner?"founder_avatar":"avatar",local=ns(safeUid())+(owner?"m102founderav":"m102av");
  if(ProfileModel.prefValue(key,value)===null||(typeof allowedAvatar==="function"&&allowedAvatar(value,owner)!==value))return false;
  if(pref(key,null)===value){ls.set(local,value);return true}
  if(!enqueue({type:"pref",key,value}))return false;
  ls.set(local,value);return true
 }
 function setPref(key,value){return ProfileModel.prefValue(key,value)!==null&&enqueue({type:"pref",key,value})}
 function favorite(quiz,value){return enqueue({type:"favorite",quiz,value})}
 if(typeof addEventListener==="function"){
  addEventListener("online",()=>{if(valid(session))schedule(session)});
  addEventListener("storage",e=>{const s=session;if(valid(s)&&e.key?.startsWith(ns(s.uid)+"profileV1/")){updateUI(s);schedule(s)}})
 }
 return {attach,detach,use,view,pref,favorites,status,chooseSkin,award,setAvatar,setPref,favorite}
})();
