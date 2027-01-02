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

test("continuous playback does not keep seeking or restarting during buffering",()=>{
 const control=M.transition(M.initial(code,sid,0,now),{type:"playback",playing:true,position:0},now,1);
 let mem={};
 const step=(elapsed,time,playing,buffering,ended=false)=>{
   const out=M.playbackPlan(control,now+elapsed,{duration:30,time,playing,buffering,ended},mem);mem=out.next;return out
 };
 assert.equal(step(0,0,false,false).play,true);
 // Former loop: every 0.5 seconds the player was told to seek again.
 for(let t=500;t<=6000;t+=500){const out=step(t,0,false,true);assert.equal(out.seek,null);assert.equal(out.play,false)}
 assert.equal(step(6500,5.9,true,false).seek,null);
 for(let t=7000;t<25000;t+=500){const out=step(t,t/1000,true,false);assert.equal(out.seek,null);assert.equal(out.play,false);assert.equal(out.pause,false)}
 assert.equal(step(30000,30,false,false,true).play,false);
 assert.equal(step(30500,30,false,false,true).seek,null);
});
test("new commands apply once, explicit restart works, small drift never seeks",()=>{
 let control=M.transition(M.initial(code,sid,0,now),{type:"playback",playing:true,position:0},now,1),mem={};
 const step=(t,time,playing,buffering=false,ended=false)=>{const out=M.playbackPlan(control,t,{duration:20,time,playing,buffering,ended},mem);mem=out.next;return out};
 assert.equal(step(now+1500,0,false).seek,1.5);
 assert.equal(step(now+2000,0,false,true).seek,null);
 assert.equal(step(now+2500,1.8,true).seek,null);
 control=M.transition(control,{type:"playback",playing:false,position:5},now+5000,1);
 let out=step(now+5000,4,true);assert.equal(out.pause,true);assert.equal(out.seek,5);
 out=step(now+5500,4,false,true);assert.equal(out.pause,false);assert.equal(out.seek,null);
 control=M.transition(control,{type:"playback",playing:true,position:0,restart:true},now+6000,1);
 out=step(now+6000,5,false);assert.equal(out.seek,0);assert.equal(out.play,true);
 assert.equal(step(now+6500,0,false,true).seek,null)
});

test("ended clip never autoplays on repeated snapshots, pause-at-end never seeks to duration",()=>{
 let control=M.transition(M.initial(code,sid,0,now),{type:"playback",playing:true,position:0},now,1),mem={};
 const step=(t,time,playing,buffering=false,ended=false,force=false)=>{const out=M.playbackPlan(control,t,{duration:30,time,playing,buffering,ended},mem,force);mem=out.next;return out};
 assert.equal(step(now,0,false).play,true);
 // A player that reports paused/cued instead of ended must never get retried.
 for(let t=5000;t<30000;t+=500){let out=step(now+t,0,false,false);assert.equal(out.play,false);assert.equal(out.seek,null)}
 assert.equal(step(now+30000,30,false,false,true).play,false);
 assert.equal(step(now+30500,0,false,false,false,true).play,false);
 control=M.transition(control,{type:"playback",playing:false,position:30},now+31000,1);
 const stop=step(now+31000,0,false);assert.equal(stop.finish,true);assert.equal(stop.seek,null);assert.equal(stop.pause,true);
 control=M.transition(control,{type:"playback",playing:true,position:0,restart:true},now+32000,1);
 const replay=step(now+32000,0,false);assert.equal(replay.play,true);assert.equal(replay.next.finished,false)
});
test("no correction seeks during steady playback, even with large drift; detect provider rewind",()=>{
 const control=M.transition(M.initial(code,sid,0,now),{type:"playback",playing:true,position:0},now,1);
 let out=M.playbackPlan(control,now,{duration:60,time:0,playing:false,buffering:false,ended:false});
 out=M.playbackPlan(control,now+25000,{duration:60,time:2,playing:true,buffering:false,ended:false},out.next);
 assert.equal(out.seek,null);assert.equal(out.play,false);
 assert.equal(M.unexpectedRewind(9.8,0.1),true);assert.equal(M.unexpectedRewind(null,0.1),false);assert.equal(M.unexpectedRewind(9.8,9.4),false);
});

test("natural host end lets an already-playing trainee finish delayed final frames without triggering play",()=>{
 const playing=M.transition(M.initial(code,sid,0,now),{type:"playback",playing:true,position:0},now,1);
 const stop=M.transition(playing,{type:"playback",playing:false,position:10},now+10000,1);
 let plan=M.playbackPlan(stop,now+10000,{duration:10,time:8.5,playing:true,buffering:false,ended:false},{rev:playing.rev});
 assert.equal(plan.next.tail,true);assert.equal(plan.pause,false);assert.equal(plan.play,false);assert.equal(plan.seek,null);
 plan=M.playbackPlan(stop,now+11500,{duration:10,time:10,playing:false,buffering:false,ended:true},plan.next);
 assert.equal(plan.next.finished,true);assert.equal(plan.next.tail,false);assert.equal(plan.play,false);
});
