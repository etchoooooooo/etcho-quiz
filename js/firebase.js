/* Etcho Quiz · Firebase (optionnel, activé quand js/firebase-config.js contient une configuration)
   - Parties en direct par Firebase Realtime Database (remplace PeerJS) :
       rooms/{code}/host  {uid, at}       → qui anime la salle
       rooms/{code}/st    "…json…"        → état du jeu écrit par l'hôte (lu par les élèves)
       rooms/{code}/p/{uid} "…json…"      → présence et réponses de chaque élève
   - Quiz enregistrés dans le cloud pour le formateur connecté avec Google :
       users/{uid}/quizzes/{id} "…json…"
   Les objets sont stockés en texte JSON (évite les pièges de Firebase avec les tableaux et les valeurs vides).
   Deux "apps" Firebase : "play" (connexion anonyme, une identité par onglet) pour jouer,
   et l'app par défaut pour la connexion Google du formateur (gardée entre les visites). */


const ROOM_TTL=12*3600*1000; // une salle inactive depuis 12 h peut être réutilisée
const FB={ready:false,online:false,main:null,play:null,playUid:null,
  async init(){
    if(!window.isSecureContext||location.protocol==="file:")return false;
    if(typeof FIREBASE_CONFIG==="undefined"||!FIREBASE_CONFIG)return false;
    const b=`https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
    // The compatibility modules depend on app, but not on one another.
    await loadScriptOnce([b+"firebase-app-compat.js"]);
    const check=typeof RECAPTCHA_SITE_KEY!=="undefined"&&RECAPTCHA_SITE_KEY;
    await Promise.all([
      loadScriptOnce([b+"firebase-auth-compat.js"]),
      loadScriptOnce([b+"firebase-database-compat.js"]),
      check?loadScriptOnce([b+"firebase-app-check-compat.js"]).catch(e=>console.warn("App Check indisponible",e)):null
    ]);
    this.main=firebase.apps.find(a=>a.name==="[DEFAULT]")||firebase.initializeApp(FIREBASE_CONFIG);
    // dans une iframe (pages de test : plusieurs joueurs dans un même onglet) : instance à part, sans identité héritée
    const pn=window.top!==window?"play-"+Math.random().toString(36).slice(2,8):"play";
    this.play=firebase.apps.find(a=>a.name===pn)||firebase.initializeApp(FIREBASE_CONFIG,pn);
    // App Check (reCAPTCHA v3) : seules les pages du site peuvent utiliser la base (clé dans firebase-config.js)
    if(check&&firebase.appCheck){try{
      for(const a of [this.main,this.play])firebase.appCheck(a).activate(new firebase.appCheck.ReCaptchaV3Provider(RECAPTCHA_SITE_KEY),true)}catch(e){console.warn("App Check indisponible",e)}}
    if(!this.authBound){
      this.authBound=true;
      this.main.auth().onAuthStateChanged(u=>Cloud.onUser(u));
      this.main.auth().getRedirectResult().catch(e=>toast(accountError(e),4500));
    }
    // une identité par onglet (gardée si on recharge la page : le formateur retrouve sa salle, l'élève son score) ;
    // dans une iframe (pages de test : 3 joueurs dans un même onglet) chacun garde une identité à part
    await this.play.auth().setPersistence(window.top!==window?firebase.auth.Auth.Persistence.NONE:firebase.auth.Auth.Persistence.SESSION);
    const cred=await this.play.auth().signInAnonymously();this.playUid=cred.user.uid;
    this.play.database().ref(".info/connected").on("value",s=>{this.online=!!s.val()});


    this.ready=true;return true},
  // statistiques anonymes : compteurs par jour (stats/AAAA-MM-JJ/clé), aucune donnée personnelle
  count(key,n=1){if(!this.ready||!n)return;const d=new Date().toISOString().slice(0,10);
    // increment atomique côté serveur : pas besoin de lire (les stats ne sont pas lisibles publiquement)
    this.play.database().ref(`stats/${d}/${key}`).set(firebase.database.ServerValue.increment(n)).catch(()=>{})}};

/* ---------- salle de l'hôte : même forme que peerHostRoom ---------- */
async function fbHostRoom(code,opts){
  const uid=FB.playUid,base=FB.play.database().ref("rooms/"+code);
  const res=await base.child("host").transaction(cur=>{if(cur&&cur.uid!==uid&&cur.at>Date.now()-ROOM_TTL)return;return {uid,at:Date.now()}});
  if(!res.committed)throw {type:"unavailable-id"};
  if(!(opts&&opts.resume))await Promise.all([base.child("p").remove(),base.child("st").remove(),base.child("img").remove()]).catch(()=>{});
  const pres=new Map(),ph=[],checked=new Set(),owners=new Set();
  const snap=()=>[...pres.entries()].map(([id,p])=>({peer:id,by:null,isMe:false,sameTab:false,kind:"viewer",guest:false,presence:p,founderVerified:owners.has(id),updatedAt:now()}));
  base.child("p").on("value",s=>{const v=s.val()||{};const next=new Map();
    for(const [id,str] of Object.entries(v)){try{const p=JSON.parse(str);if(p&&typeof p==="object")next.set(id,p)}catch(e){}}
    const joined=[...next.keys()].filter(k=>!pres.has(k)).map(peer=>({peer}));
    pres.clear();next.forEach((p,k)=>pres.set(k,p));const s2=snap();
    ph.forEach(f=>{try{f({peers:s2,joined,left:[],updated:[]})}catch(e){}});
    // Verify the rule-protected database path UID, never a field sent by a player.
    if(FOUNDER_UID_SHA256)for(const id of next.keys())if(!checked.has(id)){checked.add(id);Account.matchesUid(id).then(ok=>{if(!ok)return;owners.add(id);const peers=snap();ph.forEach(f=>{try{f({peers,joined:[],left:[],updated:[{peer:id}]})}catch(e){}})}).catch(()=>{})}});
  const hb=setInterval(()=>base.child("host/at").set(Date.now()).catch(()=>{}),60000);
  let last="",lastAt=0;
  return {
    // l'hôte réémet l'état chaque seconde : on n'écrit que s'il a changé (ou toutes les 5 s pour recaler les chronos)
    emit:async(topic,data)=>{if(topic!=="st")return;const str=JSON.stringify(data);const key=str.replace(/"left":\d+,/,"");
      if(key===last&&now()-lastAt<5000)return;last=key;lastAt=now();await base.child("st").set(str)},
    on:()=>()=>{},presence:async()=>{},peers:snap,onPeers:f=>{ph.push(f);return()=>{}},join:async()=>{throw 0},
    connected:()=>FB.online,
    // fin de partie : on efface la salle (prénoms, réponses, état) et on libère le code
    close:async()=>{clearInterval(hb);base.child("p").off();
      await base.update({st:null,p:null,img:null,host:null}).catch(()=>{})}}}

/* ---------- salle de l'élève : même forme que peerPlayerRoom ---------- */
async function fbPlayerRoom(code){
  const founder=!!FOUNDER_UID_SHA256&&Account.founder&&Cloud.enabled()&&await Account.matchesUid(Account.user.uid).catch(()=>false);
  const uid=founder?Account.user.uid:FB.playUid,db=(founder?FB.main:FB.play).database(),base=db.ref("rooms/"+code);
  const h=(await base.child("host").get()).val();
  if(!h||!(h.at>Date.now()-ROOM_TTL))throw {type:"nogame"};
  const meRef=base.child("p/"+uid);let my={};const th={},ph=[];
  const me=()=>[{peer:uid,by:null,isMe:true,sameTab:true,kind:"viewer",guest:false,presence:my,updatedAt:now()}];
  base.child("st").on("value",s=>{const v=s.val();if(typeof v!=="string")return;let d;try{d=JSON.parse(v)}catch(e){return}
    (th.st||[]).forEach(f=>{try{f({topic:"st",data:d,peer:"host",isMe:false})}catch(e){}})});
  // à chaque (re)connexion : la présence disparaît si l'élève ferme la page, puis on la réécrit
  db.ref(".info/connected").on("value",s=>{if(!s.val())return;meRef.onDisconnect().remove();if(Object.keys(my).length)meRef.set(JSON.stringify(my)).catch(()=>{})});
  return {emit:async()=>{},on:(t,f)=>{(th[t]=th[t]||[]).push(f);return()=>{}},
    presence:async patch=>{for(const k in patch){if(patch[k]===null)delete my[k];else my[k]=patch[k]}await meRef.set(JSON.stringify(my))},
    peers:me,onPeers:f=>{ph.push(f);setTimeout(()=>f({peers:me(),joined:me(),left:[],updated:[]}),0);return()=>{}},
    connected:()=>FB.online}}

/* ---------- quiz dans le cloud (formateur connecté avec Google) ---------- */
const cloudId=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(id)&&!Object.hasOwn(Object.prototype,id);
const Cloud={user:null,lastSync:0,busy:false,
  enabled(){return !!(FB.main&&this.user&&this.user.uid===FB.main.auth().currentUser?.uid)},
  ref(){return FB.main.database().ref("users/"+this.user.uid+"/quizzes")},
  async signIn(){const p=new firebase.auth.GoogleAuthProvider();
    try{await FB.main.auth().signInWithPopup(p)}
    catch(e){if(e&&/popup-blocked|operation-not-supported/.test(e.code||""))await FB.main.auth().signInWithRedirect(p);else throw e}},
  signOut(){return FB.main.auth().signOut()},
  onUser(u){const previous=this.user;this.user=u||null;Account.changed(this.user,previous);if(u)this.sync().catch(e=>{console.warn(e);toast("Synchronisation des quiz impossible : "+(e.message||e),4500)});
    if(VIEW==="studio"&&typeof asDrawMine==="function")asDrawMine()},
  // fusion : pour chaque quiz, la version modifiée le plus récemment gagne
  async sync(){if(!this.enabled())return;const session=this.user;this.busy=true;
    try{const remote=(await this.ref().get()).val()||{};if(this.user!==session)return;const byId=new Map(Quizzes.list().map(z=>[z.id,z]));let changed=false;
      const rz=Object.create(null);for(const [id,str] of Object.entries(remote)){
        try{const z=JSON.parse(str);if(cloudId(id)&&z?.id===id&&Array.isArray(z.questions))rz[id]=z}catch{}
      }
      for(const z of Object.values(rz)){if(!z||!z.id||!Array.isArray(z.questions))continue;const l=byId.get(z.id);if(!l||(z.updated||0)>(l.updated||0)){byId.set(z.id,z);changed=true}}
      const ups={};for(const z of byId.values()){if(!cloudId(z.id))continue;const r=rz[z.id];if(!r||(z.updated||0)>(r.updated||0))ups[z.id]=JSON.stringify(z)}
      if(Object.keys(ups).length)await this.ref().update(ups);
      if(this.user!==session)return;
      // résultats : on récupère ceux des autres appareils
      try{const rr=(await FB.main.database().ref("users/"+this.user.uid+"/results").get()).val()||{};if(this.user!==session)return;const loc=Results.list();const ids=new Set(loc.map(x=>x.id));let add=0;
        for(const [id,s] of Object.entries(rr)){try{const x=JSON.parse(s);if(cloudId(id)&&x?.id===id&&Array.isArray(x.players)&&Array.isArray(x.questions)&&!ids.has(x.id)){loc.push(x);add++}}catch(e){}}
        for(const x of loc)if(!rr[x.id])this.putResult(x);if(add)Results.saveAll(loc.sort((a,b)=>b.date-a.date))}catch(e){}
      if(this.user!==session)return;
      if(changed)Quizzes.saveAll([...byId.values()].sort((a,b)=>(b.updated||b.created||0)-(a.updated||a.created||0)));
      this.lastSync=Date.now()}
    finally{this.busy=false;if(VIEW==="studio"&&typeof asDrawMine==="function")asDrawMine()}},
  // résultats des parties : users/{uid}/results/{id}
  putResult(r){if(this.enabled()&&cloudId(r.id))FB.main.database().ref("users/"+this.user.uid+"/results/"+r.id).set(JSON.stringify(r)).catch(()=>{})},
  delResult(id){if(this.enabled()&&cloudId(id))FB.main.database().ref("users/"+this.user.uid+"/results/"+id).remove().catch(()=>{})},
  put(z){if(this.enabled()&&cloudId(z.id))this.ref().child(z.id).set(JSON.stringify(z)).catch(e=>toast("Sauvegarde en ligne impossible : "+(e.message||e),4500))},
  del(id){if(this.enabled()&&cloudId(id))this.ref().child(id).remove().catch(()=>{})}};
