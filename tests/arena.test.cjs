const test=require("node:test"),assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs");
function game(mode,n=15,size=2,poll=false){
 const ctx={document:{querySelector(){},addEventListener(){}},setTimeout(){},LANG:"fr",BUILTIN_IDS:new Set(),
  QBY:{x:{id:"x",type:"mcq",t:20,q:"?",a:0},y:{id:"y",type:"poll",t:20}},
  Account:{badge:()=>"<verified>",choice:()=>1,founder:false}};
 const source=["characters","core","adventures","royalty","results"].map(k=>fs.readFileSync(__dirname+"/../js/"+k+".js","utf8")).join("\n");
 const api=vm.runInNewContext(source+"\n;({Engine,mission,bossLife,won,buildResult,playerRate,qRates,displayNamePlate,royalSettings})",ctx);
 const ids=Array(n).fill("x");if(poll)ids.push("y");
 const e=new api.Engine(ids);e.quest=api.mission(e,mode);if(mode===7)e.teams=size;
 for(let i=0;i<size;i++)e.addPlayer(i,"Player "+i,"pixel");
 e.start();
 function play(...answers){
  if(e.ph==="rev")e.next();
  answers.forEach((v,i)=>e.submit(i,e.seq,v,1000+i*100));
  e.reveal()
 }
 return {...api,e,play,a:e.quest,p:[...e.players.values()],ctx}
}
test("boss holds lethal damage until the 15th correction, including after a resume",()=>{
 const {Engine,e,a,play,p,won,bossLife}=game(1);
 for(let i=0;i<14;i++)play(0,0);
 assert.equal(won(a),false);assert.equal(bossLife(a),1);
 assert.equal(p[0].damage+p[1].damage,a.value);
 const resumed=Engine.fromJSON(JSON.parse(JSON.stringify(e)));
 resumed.next();resumed.reveal();assert.equal(won(resumed.quest),true);
 play(1,1);assert.equal(bossLife(a),0);assert.equal(won(a),true);
 e.reveal();assert.equal(a.value,1400)
});
test("insufficient damage, exact threshold, and trailing unscored polls",()=>{
 const g=game(1,15);for(let i=0;i<15;i++)g.play(1,0);
 assert.equal(g.won(g.a),false);assert.equal(g.bossLife(g.a),300);
 const h=game(1,1,10,true);h.play(0,0,0,0,0,0,0,1,1,1);
 assert.equal(h.a.value,70);assert.equal(h.won(h.a),false);
 h.play(0,0);assert.equal(h.won(h.a),true);assert.equal(h.a.done,1)
});
test("escape is individual, spectators cannot submit and are excluded from rates",()=>{
 const {e,play,p,buildResult,playerRate,qRates}=game(2,3);
 play(0,1);play(0,0);assert.equal(p[0].place,1);assert.equal(p[1].keys,1);
 assert.equal(e.activeCount(),1);play(0,0);assert.equal(p[0].ans[2],undefined);
 assert.equal(p[1].place,2);const report=buildResult(e,"Test");
 assert.equal(playerRate(report.players[0]),1);assert.equal(qRates(report)[2],1)
});
test("duel, survival, battle royale and bomb rules",()=>{
 const duel=game(4,2);duel.play(1,0);assert.equal(duel.p[1].rounds,1);
 const s=game(5,4);for(let i=0;i<3;i++)s.play(1,0);
 s.play(0,0);assert.equal(s.p[0].lives,0);assert.equal(s.p[0].score,0);assert.equal(s.a.value,1);
 const r=game(6,2,3);r.play(0,1,1);r.play(1,0,0);assert.equal(r.a.value,1);assert.equal(r.p[1].score,0);
 const b=game(3,3);for(const t of [30,22,15]){if(b.e.ph==="rev")b.e.next();assert.equal(b.e.T(),t);b.play(1,1)}
 assert.equal(b.a.value,0)
});
test("knockout bracket with 2, 3 or 4 teams",()=>{
 for(const size of [2,3,4]){
  const {play,a,e}=game(7,2,size);
  play(0,0,1,1);play(1,0,0,0);
  assert.equal(a.cup.stages.length,size===2?1:2);
  assert.equal(a.cup.champion,1);assert.equal(e.ranking()[0].team,1)
 }
});
test("regalia is opt-in via founder account, nickname alone and invalid data give no badge",()=>{
 const {ctx,royalSettings,displayNamePlate,e}=game(1);
 assert.equal(displayNamePlate("etcho",royalSettings()),"etcho");
 assert.equal(displayNamePlate("etcho",[1,1,1,99]),"etcho");
 ctx.Account.founder=true;
 assert.match(displayNamePlate("etcho",royalSettings()),/verified/);
 e.addPlayer(42,"etcho","pixel",false,royalSettings());e.setOffline(42);
 assert.equal(e.addPlayer(43,"etcho","pixel").royal,null)
});

test("founder game award is +25% of earned answer points; no bonus for impersonators or missed answers",()=>{
 const {e,play,p}=game(0,3,3);
 e.addPlayer(0,"etcho","pixel",false,[1,1,1,1],true);
 e.addPlayer(1,"etcho","pixel",false,[1,1,1,1]);
 // same answer time: the verified owner gets exactly normal score * 1.25
 e.submit(0,e.seq,0,1000);e.submit(1,e.seq,0,1000);e.submit(2,e.seq,0,1000);e.reveal();
 assert.equal(p[0].last,Math.round(p[1].last*1.25));assert.equal(p[1].last,p[2].last);
 assert.equal(e.state().pl.find(row=>row[0]===0)[21].founderBonus,true);
 play(1,1,1);assert.equal(p[0].last,0);
 e.addPlayer(0,"etcho","pixel",false,[1,1,1,1],false);
 play(0,0,0);assert.equal(p[0].last,980);
});

test("all nine modes award the 25 percent founder answer bonus",()=>{
 for(let mode=0;mode<=8;mode++){
  const {e,p}=game(mode,3,2);
  e.addPlayer(0,"etcho","pixel",false,[1,1,1,1],true);
  e.submit(0,e.seq,0,1000);e.submit(1,e.seq,0,1000);e.reveal();
  assert.equal(p[0].last,Math.round(p[1].last*1.25),"mode "+mode)
 }
});
