const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const src=name=>fs.readFileSync(__dirname+"/../"+name,"utf8");
function load(){
 const ctx={console,Blob,TextEncoder,TextDecoder,btoa,atob,dual:(fr,ar)=>fr,shuffle:a=>a,errIdx:q=>[]};
 const code=src("assets/ar/lesson.js")+"\n"+src("js/ai-studio.js")+"\n"+src("js/public-library.js")+"\n;({PublicLibrary,EtchoLesson})";
 return vm.runInNewContext(code,ctx)
}
const id="-abcdefghijklmnopqrs";
const quiz={title:"Quiz",questions:[{type:"mcq",q:"2 + 2 ?",opts:["1","2","3","4"],a:3,ex:"Quatre."}]};
const meta=(kind,count,duration)=>({id,kind,category:"math",title:"Cours A",description:"",author:"Prof",count,duration});
test("quiz sanitizes fields, rejects links, oversized and malformed content",async()=>{
 const {PublicLibrary:p}=load(),raw={...quiz,questions:[{...quiz.questions[0],privateCourse:"secret"}]};
 const data=p.quizPayload(raw);assert.equal(data.count,1);assert.equal(data.duration,0);assert.equal(data.payload.includes("privateCourse"),false);
 const out=await p.validate(meta("quiz",1,0),data.payload);
 assert.equal(out.questions[0].a,3);assert.equal(out.questions[0].opts.length,4);
 assert.throws(()=>p.quizPayload({...quiz,questions:Array(101).fill(quiz.questions[0])}));
 assert.throws(()=>p.quizPayload({...quiz,questions:[{...quiz.questions[0],ex:"https://evil.invalid/"}]}));
 assert.throws(()=>p.metadata({...meta("quiz",1,0),category:"bogus"}));
 await assert.rejects(()=>p.validate(meta("quiz",2,0),data.payload))
});
test("AR source minimization, local models only, rejected invalid audio and oversized lessons",async()=>{
 const {PublicLibrary:p,EtchoLesson:api}=load();
 const plan={version:1,duration:15,cues:[{at:0,animation:"Greeting",caption:"Bonjour",model:"m_dice"},{at:7,animation:"Explaining",caption:"Cube",model:"cube"}],
  models:[{id:"m_dice",label:"Dé",search:"dice",url:"https://raw.githubusercontent.com/my/repo/main/model.glb",author:"Author",license:"CC0"}]};
 const reduced=p.publicPlan(plan,api);assert.equal(reduced.cues[0].model,undefined);assert.equal(reduced.cues[1].model,"cube");assert.equal(reduced.models,undefined);
 assert.throws(()=>p.publicPlan({...plan,duration:601},api));
 const item={plan,audio:new Blob([Uint8Array.of(0x49,0x44,0x33,0,0,0,0,0)],{type:"audio/mpeg"}),form:{course:"secret source",script:"secret script"}};
 const made=await p.arPayload(item);assert.equal(made.payload.includes("secret"),false);assert.equal(made.payload.includes("https"),false);
 const data=await p.validate(meta("ar",2,15),made.payload);assert.equal(data.audio.type,"audio/mpeg");
 assert.throws(()=>p.audioCheck({type:"text/html"},new Uint8Array([60,104,116,109,108])));
 assert.throws(()=>p.audioCheck({type:"audio/mpeg"},new Uint8Array(p.maxAudio+1)));
 await assert.rejects(()=>p.validate(meta("ar",2,15),JSON.stringify({version:1,kind:"ar",plan,type:"audio/mpeg",audio:"<html>"})))
});
test("rules structurally enforce owner-only private submissions and reviewer-only publication",()=>{
 const r=JSON.parse(src("database.rules.json")).rules;
 const reviewer="root.child('libraryAdmins').child(auth.uid).val() === true";
 assert.equal(r.libraryAdmins.$uid[".write"],false);
 assert.match(r.libraryInbox.$uid[".write"],/auth.uid === \$uid/);
 assert.ok(r.libraryInbox.$uid[".write"].includes("librarySettings/submissionsOpen"));
 for(const k of ["libraryCatalog","libraryContent"])assert.ok(r[k].$id[".write"].includes(reviewer));
 assert.ok(r.libraryContent.$id[".read"].includes("libraryCatalog"));
 assert.ok(r.libraryPendingContent.$uid[".read"].includes("auth.uid === $uid"));
 assert.ok(r.libraryPendingContent.$uid[".write"].includes("librarySettings/submissionsOpen"));
 assert.ok(r.librarySettings[".write"].includes(reviewer));
 assert.ok(r.stats[".read"].includes(reviewer));
 assert.equal(r.libraryCatalog.$id.$other[".validate"],false)
});
