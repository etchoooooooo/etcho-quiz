/* One short-lived room, no uploads to the quiz database. Only the host can send lessons. */
const ARTransfer=(()=>{
 const CHUNK=12288, MAX_META=1400000;
 const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
 const prefix='etcho-ar-';
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 function host({file,title,plan},events){
  const id=key(),secret=key(),peer=new Peer(prefix+id);
  let done=false,count=0,active=0;
  const meta=new TextEncoder().encode(JSON.stringify({title,plan,type:file.type.slice(0,100)}));
  if(meta.byteLength>MAX_META){peer.destroy();throw Error('size')}
  const content=new Blob([meta,file]).arrayBuffer();
  function close(){done=true;clearTimeout(timeout);peer.destroy()}
  function fail(){if(!done){close();events.fail()}}
  const timeout=setTimeout(fail,20000);
  peer.on('open',()=>{if(!done){clearTimeout(timeout);events.open(id+'.'+secret)}});
  peer.on('error',e=>{if(!['webrtc','peer-unavailable'].includes(e.type))fail()});
  peer.on('disconnected',fail);
  peer.on('connection',conn=>{
   if(conn.metadata?.key!==secret||conn.serialization!=='raw'||done){conn.close();return}
   let expired=false,started=false,complete=false,timer;
   function notify(){if(!done)events.progress(active,count)}
   function finish(){
    if(expired)return;
    expired=true;clearTimeout(timer);if(started){active--;notify()}
   }
   const keep=()=>{clearTimeout(timer);timer=setTimeout(()=>{finish();conn.close()},45000)};
   conn.on('error',finish);conn.on('close',finish);keep();
   conn.on('data',data=>{
    if(data==='received'&&complete&&!expired){count++;finish();conn.close()}
   });
   conn.on('open',async()=>{
    try{
     if(expired||done)return;
     started=true;active++;notify();
     const buf=await content;
     conn.send(JSON.stringify({v:1,meta:meta.length,total:buf.byteLength}));
     for(let i=0;i<buf.byteLength;i+=CHUNK){
      while(!done&&!expired&&conn.open&&(conn.dataChannel.bufferedAmount>262144||conn.bufferSize>4))await delay(18);
      if(done||expired||!conn.open)return;
      conn.send(buf.slice(i,i+CHUNK));keep();
     }
     complete=true;
    }catch{finish();conn.close()}
   })
  });
  return close
 }
 function receive(token,progress){
  return new Promise((resolve,reject)=>{
   if(!/^[a-f0-9]{32}\.[a-f0-9]{32}$/.test(token)){reject(Error('token'));return}
   const [id,key]=token.split('.'),peer=new Peer();
   let ended=false,timer,header,size=0,parts=[];
   function fail(){if(!ended){ended=true;clearTimeout(timer);peer.destroy();reject(Error('network'))}}
   function keep(){clearTimeout(timer);timer=setTimeout(fail,30000)}
   keep();peer.on('error',fail);peer.on('connection',c=>c.close());
   peer.on('open',()=>{
    const c=peer.connect(prefix+id,{reliable:true,serialization:'raw',metadata:{key}});
    c.on('error',fail);c.on('close',fail);
    c.on('data',async data=>{
     if(ended)return;
     try{
      keep();
      if(!header){
       if(typeof data!=='string'||data.length>150)throw Error();
       const h=JSON.parse(data);
       if(h.v!==1||!Number.isInteger(h.meta)||h.meta<1||h.meta>MAX_META||!Number.isInteger(h.total)||h.total<=h.meta||h.total-h.meta>EtchoLesson.limit)throw Error();
       header=h;return
      }
      if(!(data instanceof ArrayBuffer)||data.byteLength!==Math.min(CHUNK,header.total-size)||!data.byteLength)throw Error();
      parts.push(data);size+=data.byteLength;progress(size/header.total);
      if(size===header.total){
       const blob=new Blob(parts);parts=[];
       const meta=JSON.parse(await blob.slice(0,header.meta).text());
       const type=typeof meta.type==='string'&&/^audio\/[a-z0-9.+-]+$/i.test(meta.type)?meta.type:'audio/mpeg';
       if(typeof meta.title!=='string'||meta.title.length>90||!meta.plan)throw Error();
       const lesson={title:meta.title,plan:meta.plan,file:blob.slice(header.meta,blob.size,type)};
       c.send('received');ended=true;clearTimeout(timer);resolve(lesson);
       setTimeout(()=>peer.destroy(),1000)
      }
     }catch{fail()}
    })
   })
  })
 }
 return {host,receive}
})();
