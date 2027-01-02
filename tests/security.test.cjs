const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const read=n=>fs.readFileSync(__dirname+"/../js/"+n+".js","utf8");
const run=(names,ret,context={})=>vm.runInNewContext(names.map(read).join("\n")+"\n;("+ret+")",context);
test("short legacy passwords can sign in, new passwords require 12 characters",()=>{
 const validate=run(["account"],"validateCredentials");
 validate("login","person@example.test","short");
 for(const mode of ["join","link"]){
  assert.throws(()=>validate(mode,"person@example.test","short"));
  assert.throws(()=>validate(mode,"person@example.test"," ".repeat(15)));
  assert.throws(()=>validate(mode,"bad email","x".repeat(12)));
  validate(mode,"person@example.test","x".repeat(12))
 }
});
test("failed attempts are limited across reloads and mail has an independent budget",()=>{
 const values=new Map();let now=1000;
 const ctx={Date:{now:()=>now},localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}};
 const attempt=()=>run(["account"],"AuthAttempts",{...ctx});
 for(let i=0;i<5;i++)attempt().reserve("login");
 assert.throws(()=>attempt().reserve("join"),{code:"auth/too-many-requests"});
 for(let i=0;i<3;i++)attempt().reserve("reset");
 assert.throws(()=>attempt().reserve("send"),{code:"auth/too-many-requests"});
 now+=60001;attempt().reserve("login");attempt().reserve("send")
});
test("link ids, homework rows and answer values have bounded formats",()=>{
 const api=run(["core","ai-studio","homework"],"{privateLinkId,validHomeworkRow,validAnswerValue,buildQuiz}",{crypto:require("node:crypto").webcrypto,document:{querySelector(){},addEventListener(){}},window:{}});
 const ids=new Set(Array.from({length:100},()=>api.privateLinkId()));
 assert.equal(ids.size,100);for(const id of ids)assert.match(id,/^[a-z0-9]{20}$/);
 const row={n:"Student",score:1,at:5,q:["Q"],r:[1],ty:["mcq"]};
 assert.ok(api.validHomeworkRow(row));
 for(const patch of [{n:{}},{score:"x"},{q:[]},{r:[1.5]},{ty:["other"]}])assert.equal(api.validHomeworkRow({...row,...patch}),false);
 assert.ok(api.validAnswerValue([1,0]));for(const bad of [{},[{}],Infinity,"x".repeat(501)])assert.equal(api.validAnswerValue(bad),false);
 assert.throws(()=>api.buildQuiz(Array(501).fill({})))
});
test("spreadsheet exports keep text as text",()=>{
 const csv=run(["results"],"resultCSV");
 const out=csv({quiz:"=title",date:1,questions:[{q:" +text"}],players:[{rank:1,n:"@student",score:1,r:[1]}]});
 for(const value of ["'=title","' +text","'@student"])assert.ok(out.includes(value))
});
test("a new session cannot read another teacher's recovery data",()=>{
 const saved=new Map();let uid="teacher";
 const api=run(["host"],"{savedHost,hostKey}",{addEventListener(){},Account:{key:k=>uid+"/"+k},sessionStorage:{getItem:k=>saved.get(k)}});
 saved.set(api.hostKey(),JSON.stringify({v:1,at:Date.now(),code:"1234"}));
 assert.equal(api.savedHost().code,"1234");uid="other";assert.equal(api.savedHost(),null)
});
test("room-wide reads are denied and admin grants stay server-owned",()=>{
 const r=JSON.parse(fs.readFileSync(__dirname+"/../database.rules.json")).rules;
 const c=r.rooms.$code;
 assert.equal(c[".read"],undefined);assert.match(c.p[".read"],/host\/uid/);
 assert.match(c.p.$uid[".write"],/auth.uid === \$uid/);assert.match(c.p.$uid[".write"],/host\/at/);
 assert.equal(r.users.$uid[".write"],undefined);assert.equal(r.libraryAdmins.$uid[".write"],false)
});
