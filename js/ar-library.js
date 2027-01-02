/* Local, origin-scoped lessons. Listing metadata never reads audio or scripts. */
const ARLibrary=(()=>{
  'use strict';
  const database='etcho-quiz-ar', stores=['titles','lessons'];
  const maxHeader=12*1024*1024, maxAudio=50*1024*1024;
  // The standalone AR editor uses the same Firebase Auth persistence as the main page.
  // QR viewers never open the editor database. Existing device lessons stay in guest mode.
  let authReady;
  async function editorUser(){
    if(!FIREBASE_CONFIG)return null;
    if(!window.isSecureContext)throw Error('HTTPS required');
    const base='https://www.gstatic.com/firebasejs/'+FB_VERSION+'/';
    await loadScriptOnce([base+'firebase-app-compat.js']);
    await loadScriptOnce([base+'firebase-auth-compat.js']);
    const auth=firebase.initializeApp(FIREBASE_CONFIG).auth();
    return new Promise((resolve,reject)=>{
      let initial;
      auth.onAuthStateChanged(user=>{
        const uid=user?.uid||null;
        if(initial!==undefined&&initial!==uid){location.replace('../../index.html');return}
        initial=uid;resolve(uid)
      },reject)
    })
  }
  async function scope(){
    if(typeof Account==='undefined')return authReady??=editorUser().catch(e=>{authReady=null;throw e});
    if(!Account.ready&&typeof NET!=='undefined'&&NET.status==='pending')await Account.auth();
    return Account.user?.uid||null
  }
  async function open(){
    const owner=await scope();
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open(owner?database+'-'+owner:database,1);
      req.onupgradeneeded=()=>stores.forEach(s=>req.result.createObjectStore(s,{keyPath:'id'}));
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>resolve(req.result);
    });
  }
  async function transaction(names,mode,fn){
    const db=await open();
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(names,mode);
        let req;
        tx.oncomplete=()=>resolve(req?.result);
        tx.onabort=()=>reject(tx.error||Error('aborted'));
        try{req=fn(...names.map(k=>tx.objectStore(k)))}
        catch(e){tx.abort();reject(e)}
      });
    }finally{db.close()}
  }
  const list=async()=>(await transaction(['titles'],'readonly',s=>s.getAll())).sort((a,b)=>b.updated-a.updated);
  const get=id=>transaction(['lessons'],'readonly',s=>s.get(id));
  const remove=id=>transaction(stores,'readwrite',(meta,content)=>{meta.delete(id);content.delete(id)});
  async function save(item){
    const id=item.id||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    const updated=Date.now(),{title,plan,form,audio}=item;
    const metadata={id,title,updated,duration:plan.duration,language:form.language,count:plan.cues.length,size:audio.size};
    // Copy into a Blob independent of the file picker and the source file's lifetime.
    const copy=new Blob([await audio.arrayBuffer()],{type:audio.type});
    await transaction(stores,'readwrite',(meta,content)=>{
      meta.put(metadata);content.put({...item,id,updated,audio:copy})
    });
    return id;
  }
  // .etcho holds the private editor fields and recording. QR guests never get this file.
  function download({title,plan,form,audio,filename}){
    const head=new TextEncoder().encode(JSON.stringify({format:'etcho-ar/1',title,plan,form,type:audio.type,filename}));
    if(head.length>maxHeader)throw Error('size');
    const prefix=new DataView(new ArrayBuffer(4));prefix.setUint32(0,head.length);
    const url=URL.createObjectURL(new Blob([prefix,head,audio],{type:'application/octet-stream'}));
    const a=document.createElement('a');a.href=url;a.download=(title.replace(/[^\p{L}\p{N}_ -]/gu,'').trim()||'Etcho')+'.etcho';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function unpack(file){
    const size=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0);
    if(size>maxHeader||size+4>=file.size||file.size-size-4>maxAudio)throw Error('size');
    const h=JSON.parse(await file.slice(4,4+size).text());
    if(!h||h.format!=='etcho-ar/1'||typeof h.title!=='string'||h.title.length>90||!h.form||typeof h.form!=='object'||!h.plan)throw Error('format');
    const type=typeof h.type==='string'&&/^audio\/[a-z0-9.+-]+$/i.test(h.type)?h.type:'';
    return {title:h.title,form:h.form,plan:h.plan,audio:file.slice(4+size,file.size,type),filename:String(h.filename||'Audio').slice(0,200)};
  }
  return {save,get,list,remove,download,unpack};
})();
