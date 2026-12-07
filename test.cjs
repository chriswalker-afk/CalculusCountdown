const assert=require('node:assert/strict');
const E=require('./engine.js');
const t=E.term,n=E.norm;
const val=(f,x)=>f.reduce((sum,a)=>sum+a.n/a.d*x**(a.p/2)*Math.exp(a.e*x)*(a.t===1?Math.sin(a.k*x):a.t===2?Math.cos(a.k*x):1)*Math.log(x)**a.l,0);
const near=(a,b)=>assert.ok(Math.abs(a-b)<=1e-4*Math.max(1,Math.abs(a),Math.abs(b)),`${a} vs ${b}`);
const derivative=(f,x)=>(val(f,x+1e-5)-val(f,x-1e-5))/2e-5;
for(const f of [[t(1,1,-2)],[t(1,1,1)],[t(1,1,4,1)],[t(1,1,4,0,1,2)],[t(1,1,2,0,0,0,1)],[t(1,1,-2,0,0,0,1)],[t(3,2,0,0,2,3)]])assert.ok(E.eq(E.diff(E.apply('I',n(f))),n(f)));
assert.deepEqual(E.term(2n**60n,2n**59n),t(2));
assert.throws(()=>E.sanitize({ops:[]}));assert.throws(()=>E.sanitize({mode:'all',ops:['D','C']}));
let total=0,checks=0;const used=new Set();
function verify(p){assert.ok(E.replay(p));assert.ok(p.steps.some(s=>s.op==='D'||s.op==='I'));assert.equal(p.cards.length,p.settings.count);assert.ok(p.steps.every(s=>s.out.length<=5));
 for(const s of p.steps){used.add(s.op);const [a,b]=s.inputs;for(const x of [0.81,1.23,1.71]){const A=val(a,x),B=b?val(b,x):null,V=val(s.out,x);if(s.op==='D')near(V,derivative(a,x));if(s.op==='I'){near(derivative(s.out,x),A);assert.ok(E.eq(E.diff(s.out),a))}if(s.op==='M')near(V,A*B);if(s.op==='A')near(V,A+B);if(s.op==='S')near(V,A-B);if(s.op==='R')near(V,1/A);if(s.op==='C')near(V,val(a,B));checks++;}}
 assert.equal(E.shortcut(p.cards,p.target,p.settings,p.shortcutChecked),null);total++;
}
for(const family of E.FAMILIES)for(const difficulty of Object.keys(E.DIFFICULTY))for(const mode of ['classic','all','efficient'])for(const seed of [1,19,123456]){const s={course:'AL',family,difficulty,mode,count:4,ops:['D','I','M','R']};const p=E.generate(seed,s);verify(p);assert.deepEqual(p,E.generate(seed,s))}
for(const family of ['mixed','polynomial','powers'])for(const seed of [2,99,177])for(const difficulty of ['standard','platinum'])verify(E.generate(seed,{course:'AS',family,difficulty,count:4,ops:['D','I','M','R']}));
for(const course of ['AS','AL','Custom'])for(const family of E.FAMILIES.filter(f=>course!=='AS'||['mixed','polynomial','powers'].includes(f)))for(const difficulty of Object.keys(E.DIFFICULTY))for(const count of [3,4,5,6])for(const mode of ['classic','all','efficient'])for(const ops of [['D','I','M','R'],['D','I','M','R','A','S','C']])verify(E.generate(17,{course,family,difficulty,count,mode,ops}));
verify(E.generate(1,{course:'AL',family:'composite',difficulty:'standard',count:4,ops:['D','C']}));
assert.equal(used.size,7);console.log(`${total} puzzles; ${checks} independent numerical operation checks; ${used.size} operations`);
