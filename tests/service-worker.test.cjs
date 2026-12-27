const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const root='https://example.test/etcho-quiz/',handlers={},added=[],saved=new Map();let fetches=[],fail=false;
 const key=x=>typeof x==='string'?new URL(x,root).href:x.url;
 const response={ok:true,headers:new Headers({'content-length':'10'}),clone(){return this}};
 const cache={add:async file=>{added.push(file);saved.set(key(file),response)},match:async req=>saved.get(key(req)),put:async (req,val)=>saved.set(key(req),val)};
 const ctx={URL,Response,Promise,Number,self:{registration:{scope:root},addEventListener:(n,fn)=>handlers[n]=fn,skipWaiting(){},clients:{claim(){}}},
  caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},fetch:async req=>{fetches.push(req.url);if(fail)throw Error('offline');return response}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../sw.js','utf8'),ctx);
 const install=async()=>{let done;handlers.install({waitUntil:p=>done=p});await done};
 const get=async (url,opts={})=>{let result,wait=[];const req=new Request(new URL(url,root),opts);handlers.fetch({request:req,respondWith:p=>result=p,waitUntil:p=>wait.push(p)});if(result){result=await result;await Promise.all(wait)}return result};
 return {root,install,get,added,fetches,saved,offline(){fail=true}}
}
test('precache only app shell, without AR or audio payloads',async()=>{
 const t=setup();await t.install();
 assert.ok(t.added.includes('./index.html'));assert.ok(t.added.every(f=>!/\/ar\/|\.glb|\.wasm|\.mp3|catalog/i.test(f)));
});
test('versioned application file cache first; unversioned page checks the network',async()=>{
 const t=setup();await t.get('js/core.js?v=__V__');await t.get('js/core.js?v=__V__');assert.equal(t.fetches.length,1);
 await t.get('a-propos.html');await t.get('a-propos.html');assert.equal(t.fetches.length,3)
});
test('heavy model, external origin, other github project and byte ranges use browser network',async()=>{
 const t=setup();assert.equal(await t.get('assets/ar/robot.glb'),undefined);assert.equal(await t.get('https://other.example/js/file.js'),undefined);assert.equal(await t.get('https://example.test/another/index.html'),undefined);assert.equal(await t.get('asset.mp3',{headers:{range:'bytes=0-100'}}),undefined);assert.equal(t.fetches.length,0)
});
