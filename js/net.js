/* Etcho Quiz · transport room + PeerJS */
/* ================= ROOM CONNECTION ================= */
const NET={room:null,status:"pending"};
const PEER_PREFIX="etcho-quiz-";
(async()=>{
  // Wait for the app scripts, not three seconds for an optional host bridge on Pages.
  if(document.readyState==="loading")await new Promise(done=>document.addEventListener("DOMContentLoaded",done,{once:true}));
  if(typeof FIREBASE_CONFIG==="undefined"||!FIREBASE_CONFIG){
    if(!window.claude?.use&&!window.Peer)await loadScriptOnce(["./assets/ar/vendor/peerjs.min.js"]).catch(()=>{})
  }
  try{NET.room=window.claude&&window.claude.use?await window.claude.use("room"):null}catch(e){NET.room=null}
  if(NET.room)NET.status="ok";
  else{ // version hébergée : Firebase si configuré (js/firebase-config.js), sinon pair-à-pair avec PeerJS
    if(typeof FIREBASE_CONFIG!=="undefined"&&FIREBASE_CONFIG){
      // Firebase configuré : pas de repli sur PeerJS, sinon un téléphone lent pourrait se retrouver
      // sur un autre transport que le formateur. On réessaie (réseau d'école lent) avant d'abandonner.
      let fbOk=false;
      for(let t=0;t<3&&!fbOk;t++){
        try{fbOk=await Promise.race([FB.init(),new Promise((_,rej)=>setTimeout(()=>rej(new Error("délai dépassé")),45000))])}
        catch(e){console.warn("Firebase : tentative "+(t+1)+" échouée",e);await new Promise(r=>setTimeout(r,2000))}}
      NET.status=fbOk?"fb":"none"}
    else{for(let i=0;i<60&&!window.Peer;i++)await new Promise(r=>setTimeout(r,100));
      NET.status=window.Peer?"peer":"none"}}
  if(VIEW==="home"&&typeof renderHome==="function")renderHome()})();

/* ---- PeerJS transport, shaped like the room API the game already uses ---- */
const PEER_OPTS={debug:0,config:{iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"},{urls:"stun:global.stun.twilio.com:3478"}]}};
function peerHostRoom(code){return new Promise((res,rej)=>{
  const peer=new window.Peer(PEER_PREFIX+code,PEER_OPTS);const conns=new Map(),pres=new Map(),th={},ph=[];let opened=false;
  const snap=()=>[...pres.entries()].map(([id,p])=>({peer:id,by:null,isMe:false,sameTab:false,kind:"viewer",guest:false,presence:p,updatedAt:now()}));
  const notify=(joined=[])=>{const s=snap();ph.forEach(f=>{try{f({peers:s,joined,left:[],updated:[]})}catch(e){}})};
  peer.on("open",()=>{opened=true;res({
    emit:async(topic,data)=>{for(const c of conns.values())if(c.open)try{c.send({t:"ev",topic,data})}catch(e){}},
    on:(t,f)=>{(th[t]=th[t]||[]).push(f);return()=>{}},
    presence:async()=>{},peers:snap,onPeers:f=>{ph.push(f);return()=>{}},join:async()=>{throw 0},
    connected:()=>!peer.disconnected})});
  peer.on("connection",c=>{c.on("open",()=>{conns.set(c.peer,c)});
    c.on("data",d=>{if(!d||typeof d!=="object")return;if(d.t==="pres"&&d.p&&typeof d.p==="object"){const isNew=!pres.has(c.peer);pres.set(c.peer,d.p);notify(isNew?[{peer:c.peer}]:[])}});
    c.on("close",()=>{conns.delete(c.peer);pres.delete(c.peer);notify()});c.on("error",()=>{})});
  peer.on("disconnected",()=>{setTimeout(()=>{try{peer.reconnect()}catch(e){}},1500)});
  peer.on("error",e=>{if(!opened)rej(e)});
  setTimeout(()=>{if(!opened)rej({type:"timeout"})},15000)})}
function peerPlayerRoom(code){return new Promise((res,rej)=>{
  const peer=new window.Peer(PEER_OPTS);let conn=null,my={},th={},ph=[],done=false,stopped=false;
  const me=()=>[{peer:peer.id,by:null,isMe:true,sameTab:true,kind:"viewer",guest:false,presence:my,updatedAt:now()}];
  const sendPres=()=>{if(conn&&conn.open)try{conn.send({t:"pres",p:my})}catch(e){}};
  const connect=()=>{if(stopped)return;conn=peer.connect(PEER_PREFIX+code,{reliable:true});
    conn.on("open",()=>{sendPres();if(!done){done=true;res(api)}ph.forEach(f=>f({peers:me(),joined:me(),left:[],updated:[]}))});
    conn.on("data",d=>{if(d&&d.t==="ev")(th[d.topic]||[]).forEach(f=>f({topic:d.topic,data:d.data,peer:"host",isMe:false}))});
    conn.on("close",()=>setTimeout(connect,2000));conn.on("error",()=>{})};
  const api={emit:async()=>{},on:(t,f)=>{(th[t]=th[t]||[]).push(f);return()=>{}},
    presence:async patch=>{for(const k in patch){if(patch[k]===null)delete my[k];else my[k]=patch[k]}sendPres()},
    peers:me,onPeers:f=>{ph.push(f);setTimeout(()=>f({peers:me(),joined:me(),left:[],updated:[]}),0);return()=>{}},connected:()=>!!(conn&&conn.open)};
  peer.on("open",connect);
  peer.on("disconnected",()=>{setTimeout(()=>{try{peer.reconnect()}catch(e){}},1500)});
  peer.on("error",e=>{if(!done&&e&&e.type==="peer-unavailable"){stopped=true;rej({type:"nogame"})}else if(!done&&e&&e.type!=="peer-unavailable"){/* keep trying */}});
  setTimeout(()=>{if(!done){stopped=true;rej({type:"timeout"})}},15000)})}

async function openGameRoom(code,asHost=false,opts){
  if(NET.status==="fb"){const r=asHost?await fbHostRoom(code,opts):await fbPlayerRoom(code);return {r,filter:false,peer:true}}
  if(NET.status==="peer"){const r=asHost?await peerHostRoom(code):await peerPlayerRoom(code);return {r,filter:false,peer:true}}
  const r=NET.room;try{const nr=await r.join("m102-"+code);return {r:nr,filter:false}}catch(e){return {r,filter:true}}}
