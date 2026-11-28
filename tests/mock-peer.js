/* Faux PeerJS pour les tests : relie des onglets / iframes du même site par BroadcastChannel.
   Il imite seulement ce que js/net.js utilise : new Peer(id?), on(open|connection|error|disconnected),
   connect(id) → connexion avec on(open|data|close|error), send(), open, peer. */
(function(){
  const CH="m102-mockpeer";
  class Em{constructor(){this._h={}}on(k,f){(this._h[k]=this._h[k]||[]).push(f);return this}
    emit(k,...a){(this._h[k]||[]).slice().forEach(f=>{try{f(...a)}catch(e){console.error(e)}})}}
  class Conn extends Em{constructor(p,remote,cid){super();this._p=p;this.peer=remote;this.cid=cid;this.open=false}
    send(d){if(!this.open)return;this._p._bc.postMessage({k:"data",cid:this.cid,to:this.peer,from:this._p.id,d:JSON.parse(JSON.stringify(d))})}
    close(){if(!this.open)return;this.open=false;this._p._bc.postMessage({k:"close",cid:this.cid,to:this.peer,from:this._p.id});this.emit("close")}}
  class Peer extends Em{
    constructor(id){super();this.id=typeof id==="string"?id:"mock-"+Math.random().toString(36).slice(2,10);this.disconnected=false;this._c=new Map();
      this._bc=new BroadcastChannel(CH);this._bc.onmessage=e=>this._msg(e.data);
      // un seul hôte par code : on vérifie qu'aucun autre Peer ne porte déjà cet id
      setTimeout(()=>this.emit("open",this.id),30)}
    _msg(m){if(!m||m.to!==this.id)return;const c=this._c.get(m.cid);
      if(m.k==="connect"){const n=new Conn(this,m.from,m.cid);n.open=true;this._c.set(m.cid,n);this.emit("connection",n);
        this._bc.postMessage({k:"accept",cid:m.cid,to:m.from,from:this.id});setTimeout(()=>n.emit("open"),0)}
      else if(m.k==="accept"){if(c&&!c.open){c.open=true;clearTimeout(c._t);c.emit("open")}}
      else if(m.k==="data"){if(c)c.emit("data",m.d)}
      else if(m.k==="close"){if(c&&c.open){c.open=false;c.emit("close")}}}
    connect(remote){const cid=Math.random().toString(36).slice(2);const c=new Conn(this,remote,cid);this._c.set(cid,c);
      setTimeout(()=>this._bc.postMessage({k:"connect",cid,to:remote,from:this.id}),0);
      c._t=setTimeout(()=>{if(!c.open)this.emit("error",{type:"peer-unavailable"})},3000);return c}
    reconnect(){}
    destroy(){for(const c of this._c.values())c.close();this._bc.close()}}
  window.Peer=Peer;window.__MOCK_PEER=true;
})();
