const test=require("node:test"),assert=require("node:assert/strict");
const M=require("../js/course-classroom.js"),LM=require("../js/interactive-course.js");
const code="1234",sid="0123456789abcdef01234567",now=10000;
test("strict course marker separates quiz rooms and session tokens",()=>{
 const a=M.initial(code,sid,0,now);assert.equal(a.mode,"teacher");
 assert.equal(M.state({v:3,c:code},code),null);
 assert.equal(M.state({...a,session:"abc"},code),null);
 assert.equal(M.state({...a,index:3},code,sid,2),null);
 assert.equal(M.state({...a,position:61},code),null);
 assert.equal(M.state({...a,playing:1},code),null)
});
test("instructor playback, pause, next concept and free mode",()=>{
 let a=M.initial(code,sid,0,now);
 a=M.transition(a,{type:"playback",playing:true,position:3},now,3);
 assert.equal(M.position(a,now+2500),5.5);
 a=M.transition(a,{type:"playback",playing:false,position:5.5},now+2500,3);assert.equal(M.position(a,now+9000),5.5);
 a=M.transition(a,{type:"index",index:2},now+9000,3);assert.equal(a.position,0);assert.equal(a.playing,false);
 a=M.transition(a,{type:"mode",mode:"free"},now+10000,3);assert.equal(a.mode,"free");
 assert.equal(M.transition(a,{type:"playback",playing:true,position:0},now,3),null);
 a=M.transition(a,{type:"mode",mode:"teacher"},now+11000,3);assert.equal(a.index,2);assert.equal(a.playing,false);
 assert.equal(M.transition(a,{type:"index",index:3},now,3),null)
});
test("lesson envelope validates exact session and existing short-video constraints",()=>{
 const lesson={version:1,title:"Course",modules:[{keyword:"Offset",explanation:"Un exemple concret",howItWorks:"Un procédé démontré",video:null,question:{text:"Comment ?",choices:["A","B"],correct:0}}]};
 const raw=JSON.stringify({kind:M.KIND,version:1,session:sid,lesson});assert.equal(M.envelope(raw,sid,LM).title,"Course");
 assert.throws(()=>M.envelope(raw,"ffffffffffffffffffffffff",LM),/lesson/);
 assert.throws(()=>M.envelope(JSON.stringify({kind:M.KIND,version:1,session:sid,lesson:{...lesson,modules:[{...lesson.modules[0],video:{url:"https://youtu.be/ABCDEFGHIJK",duration:61,title:"demo",source:"source"}}]}}),sid,LM),/video/);
 assert.throws(()=>M.envelope("x".repeat(M.MAX+1),sid,LM),/lesson/);
});
