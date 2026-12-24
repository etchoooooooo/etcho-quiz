// Run with node --test tests/ar.test.cjs. No dependencies or external services.
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm');
const file=name=>fs.readFileSync(__dirname+'/../assets/ar/'+name);
const lesson=vm.runInNewContext(file('lesson.js')+'\nEtchoLesson');
const parse=(cues,d=12)=>lesson.parse({version:1,duration:12,cues},d,fr=>fr);
const first={at:0,animation:'Greeting'};
test('the gesture list matches the GLB, including natural durations',()=>{
 const glb=file('robot.glb');
 assert.equal(glb.toString('ascii',0,4),'glTF');
 const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
 for(const [name,d] of Object.entries(lesson.lengths)){
  const anim=json.animations.find(a=>a.name===name);
  assert(anim,name);
  assert(Math.abs(json.accessors[anim.samplers[0].input].max[0]-d)<.001,name);
 }
 assert(json.nodes.some(n=>n.name==='Smile'));
});
test('invalid cue ordering, unknown animations and mismatched audio are rejected',()=>{
 for(const cues of [[],[{...first,at:1}],[first,first],[first,{...first,at:.3}],[first,{...first,at:12}],[{...first,animation:'constructor'}],[{...first,caption:'x'.repeat(181)}]]){
  assert.throws(()=>parse(cues));
 }
 assert.throws(()=>parse([first],13));
 assert.equal(parse([first,{at:.4,animation:'Question',caption:'سؤال'}]).cues[1].caption,'سؤال');
});
test('stage 1 requests tagged narration, stage 2 carries exact audio duration',()=>{
 const voice=lesson.voice({duration:3,pace:125,language:'darija',course:'Exemple'});
 for(const text of ['375','darija','[warmly]','Exemple'])assert(voice.includes(text));
 const motion=lesson.motion('[pause] مرحبا',12.439);
 for(const text of ['مرحبا','"duration":12.439','Explaining'])assert(motion.includes(text));
});
test('sample cues remain valid for short and long recordings',()=>{
 for(const d of [.4,3,14.5,82.498,3600,3900]){
  const plan=lesson.example(d);
  assert.equal(lesson.parse(JSON.stringify(plan),d,fr=>fr).cues.length,plan.cues.length);
 }
});
test('flight retains teaching gestures, with separate hover animation and engines',()=>{
 const read=name=>{
  const data=file(name);
  return JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
 };
 const desk=read('robot.glb'),air=read('flight.glb');
 assert(!desk.nodes.some(n=>n.name==='Jetpack'));
 assert(air.nodes.some(n=>n.name==='Jetpack'));
 assert.equal(air.nodes.filter(n=>n.name.startsWith('Turbine.')).length,2);
 const hover=air.animations.find(a=>a.name==='Hover');
 const path=c=>c.target.node+':'+c.target.path;
 const flight=new Set(hover.channels.map(path));
 for(const [name] of Object.entries(lesson.lengths)){
  const clip=air.animations.find(a=>a.name===name);
  assert(clip);
  assert(!clip.channels.some(c=>flight.has(path(c))));
 }
});
test('backup round trip preserves private fields, timing, and audio bytes',async()=>{
 let output;
 const env={Blob,TextEncoder,URL:{createObjectURL:b=>{output=b;return 'blob:lesson'}},
  document:{createElement:()=>({click(){},remove(){}}),body:{append(){}}},setTimeout:()=>{}};
 const db=vm.runInNewContext(file('../../js/ar-library.js')+'\nARLibrary',env);
 const item={title:'درس',form:{course:'Texte source',script:'[warmly] Bonjour'},plan:lesson.example(8),
  audio:new Blob([new Uint8Array([5,1,0,7])],{type:'audio/mpeg'}),filename:'voice.mp3'};
 db.download(item);
 const restored=await db.unpack(output);
 assert.equal(restored.form.script,item.form.script);assert.equal(restored.form.course,item.form.course);
 assert.equal(restored.title,item.title);assert.equal(restored.audio.type,item.audio.type);
 assert.equal(JSON.stringify(restored.plan),JSON.stringify(item.plan));
 assert.deepEqual(new Uint8Array(await restored.audio.arrayBuffer()),new Uint8Array([5,1,0,7]));
 await assert.rejects(db.unpack(new Blob(['invalid'])));
 await assert.rejects(db.unpack(output.slice(0,17)));
});
