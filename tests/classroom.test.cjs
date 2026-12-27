const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const {performance}=require("node:perf_hooks");
const source=["characters","core","adventures","royalty","results","arena"].map(k=>fs.readFileSync(__dirname+"/../js/"+k+".js","utf8")).join("\n");
const RULES=JSON.parse(fs.readFileSync(__dirname+"/../database.rules.json","utf8")).rules;
const roomLimit=Number(RULES.rooms.$code.st[".validate"].match(/length\s*<\s*(\d+)/)[1]);
function create(mode,prefs={}){
 const n=15,size=[4,5].includes(mode)?2:30;
 const QBY=Object.fromEntries(Array.from({length:n},(_,i)=>["q"+i,{id:"q"+i,type:i===7?"poll":"mcq",q:"Question "+(i+1)+" / الفصل",opts:["A","B","C"],t:25,a:0}]));
 const mockApp={};
 const ctx={mockApp,document:{querySelector(sel){return sel==="#app"?mockApp:null},addEventListener(){}},setTimeout(){},LANG:"fr",BUILTIN_IDS:new Set(),QBY,
  navigator:{deviceMemory:prefs.weak?2:8,hardwareConcurrency:8},matchMedia:m=>({matches:m.includes("reduced-motion")?!!prefs.reduced:!!prefs.narrow}),
  Account:{badge:()=>"<verified>",choice:()=>1,founder:false}};
 const api=vm.runInNewContext(source+"\n;({Engine,mission,buildResult,qRates,arenaHTML,arenaPresentation,arenaPreferences,won,bossLife,showCinema})",ctx);
 const e=new api.Engine(Object.keys(QBY),1,"1234");e.quest=api.mission(e,mode);if(mode===7)e.teams=4;
 for(let i=0;i<size;i++)e.addPlayer("p"+i,"Élève "+i,"pixel",false,i===0?[1,1,1,1]:null,i===0);
 e.start();
 return {...api,e,n,size,ctx};
}
for(let mode=0;mode<=8;mode++)test("classroom 15 questions / mode "+mode,()=>{
 const {e,size,n,buildResult,qRates,arenaHTML}=create(mode);
 let maxState=0,maxHTML=0,maxRender=0,rounds=0;
 while(e.ph!=="end"){
  assert.equal(e.ph,"q");
  for(const p of e.players.values())e.submit(p.id,e.seq,e.qi===0?0:Number(p.id.slice(1))%7===0&&e.qi%4===0?1:0,1300+Number(p.id.slice(1))*17);
  // A retransmission should never award points twice.
  e.submit("p0",e.seq,1,0);
  e.reveal();
  const s=e.state(e.players.size);
  assert.equal(s.pl.length,size);
  const bytes=Buffer.byteLength(JSON.stringify(s));maxState=Math.max(maxState,bytes);
  assert.ok(bytes<roomLimit,"snapshot exceeds deployed room-state limit");
  assert.ok(Number.isFinite(e.players.get("p0").score));
  for(const p of e.players.values())assert.ok(Number.isFinite(p.score)&&p.score>=0);
  if(e.qi===0){
   const founder=e.players.get("p0"),normal=e.players.get("p1");
   // Time varies slightly by participant; verify expected +25% against exact time.
   const earned=Math.round(600+400*Math.max(0,1-founder.ans[0].t/(e.T()*1000)))*(e.quest?.factor||1);
   assert.ok(Math.abs(founder.last-Math.round(earned*1.25))<=2);
   assert.equal(normal.founderBonus,false);
  }
  const before=JSON.stringify(e.toJSON());
  const start=performance.now(),html=arenaHTML(s,null,true);maxRender=Math.max(maxRender,performance.now()-start);
  maxHTML=Math.max(maxHTML,Buffer.byteLength(html));
  assert.equal(JSON.stringify(e.toJSON()),before,"scene render mutates engine");
  if(mode!==0)assert.ok(html.includes("arenaStatus"));
  const old=e.players.get("p0").score;e.reveal();assert.equal(e.players.get("p0").score,old);
  rounds++;
  if(rounds===5){
   const resumed=e.constructor.fromJSON(JSON.parse(JSON.stringify(e)));
   assert.equal(resumed.players.get("p0").score,old);
   assert.equal(resumed.players.get("p0").founderBonus,true);
  }
  e.next();
  assert.ok(rounds<=n);
 }
 const r=buildResult(e,"Classroom test");
 assert.equal(r.players.length,size);
 assert.ok(r.questions.length<=n);assert.ok(qRates(r).every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 for(const p of r.players)assert.equal(p.score,[...e.players.values()].find(v=>v.n===p.n).score);
 console.log("mode "+mode+": "+size+" players, "+rounds+" rounds, max state "+maxState+" B, max scene "+maxHTML+" B, max scene markup "+maxRender.toFixed(2)+" ms, result "+Buffer.byteLength(JSON.stringify(r))+" B");
});
test("reduced-motion and weak devices use a static light arena; mobile quiz is compact",()=>{
 const {e,arenaHTML,arenaPreferences,arenaPresentation}=create(4,{weak:true,reduced:true,narrow:true});
 const s=e.state();
 assert.equal(arenaPreferences().weak,true);assert.equal(arenaPreferences().reduced,true);
 assert.equal(arenaPresentation(s,"p0",true).compact,true);
 const compact=arenaHTML(s,"p0",true);
 assert.ok(compact.includes("arenaCompact"));assert.ok(!compact.includes("faceoff"));
 e.submit("p0",e.seq,0,1000);e.submit("p1",e.seq,1,1200);e.reveal();
 const review=arenaHTML(e.state(),"p0");
 assert.ok(review.includes("arenaQuiet"));assert.ok(review.includes("arenaAvatar"));
 assert.ok(review.includes("arenaStatus"));
});
test("reduced motion never opens a correction modal automatically; replay closes with Escape",()=>{
 const {e,ctx,showCinema}=create(4,{reduced:true,narrow:true});
 const shown=[];let focused=false,nowFocused=false;
 const original={isConnected:true,focus(){focused=true}};
 ctx.document.activeElement=original;ctx.document.querySelector=()=>null;
 ctx.document.createElement=tag=>{
  const node={tag,isConnected:false,
   setAttribute(){},addEventListener(name,fn){this[name]=fn},remove(){this.isConnected=false},
   querySelector(){return {focus(){nowFocused=true}}}
  };
  return node;
 };
 ctx.mockApp.append=node=>{node.isConnected=true;shown.push(node)};
 ctx.clearTimeout=()=>{};ctx.setTimeout=()=>0;
 const source={isConnected:true,append(button){this.replay=button}};
 e.submit("p0",e.seq,0,1000);e.submit("p1",e.seq,1,1200);e.reveal();
 showCinema(source,e.state(),"p0");
 assert.equal(shown.length,0);source.replay.onclick();
 assert.equal(shown.length,1);assert.ok(shown[0].isConnected);assert.ok(nowFocused);
 shown[0].keydown({key:"Escape",preventDefault(){}});
 assert.equal(shown[0].isConnected,false);assert.ok(focused);
});
