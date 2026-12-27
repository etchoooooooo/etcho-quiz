const test=require("node:test"),assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs"),{webcrypto,createHash}=require("node:crypto");
const email="owner@example.test";
const digest=createHash("sha256").update("etcho-quiz/owner/v1:"+email).digest("hex");
const source=fs.readFileSync(__dirname+"/../js/account.js","utf8").replace(/[a-f0-9]{64}/,digest);
function setup(){
 const Cloud={user:null};
 const account=vm.runInNewContext(source+"\nAccount",{crypto:webcrypto,Cloud,TextEncoder,dual:s=>s,clean:s=>s,esc:s=>s});
 return {account,Cloud}
}
test("only the verified owner qualifies, independent of display name",async()=>{
 const {account}=setup();
 assert.equal(await account.matches({email,emailVerified:false,displayName:"etcho"}),false);
 assert.equal(await account.matches({email:"other@example.test",emailVerified:true,displayName:"etcho"}),false);
 assert.equal(await account.matches({email:email.toUpperCase(),emailVerified:true}),true);
 assert.equal(await account.matches(null),false)
});
test("profile data stays separated from guests and other accounts",()=>{
 const {account,Cloud}=setup();
 const key=account.key("plus_progress");
 Cloud.user={uid:"A",displayName:"etcho"};
 const first=account.key("plus_progress");
 assert.notEqual(first,key);
 assert.doesNotMatch(account.label(),/verified/);
 Cloud.user={uid:"B"};
 assert.notEqual(account.key("plus_progress"),first);
 account.founder=true;
 assert.match(account.label(),/etcho<svg class="verified"/)
});
