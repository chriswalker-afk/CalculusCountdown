const assert=require('node:assert/strict');
const E=require('./levels.js');
const {term:t,norm:n}=E;
const val=(f,x)=>f.reduce((sum,a)=>sum+a.n/a.d*(a.p?x**(a.p/2):1)*Math.exp(a.e*x**a.q)*(a.t===1?Math.sin(a.k*x**a.q):a.t===2?Math.cos(a.k*x**a.q):1)*(a.l?Math.log(x)**a.l:1),0);
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-4*Math.max(1,Math.abs(a),Math.abs(b)),`${a} vs ${b}`);
const derivative=(f,x)=>(val(f,x+1e-5)-val(f,x-1e-5))/2e-5;
const sin=[t(1,1,0,0,1,1)],cos=[t(1,1,0,0,2,1)],exp=[t(1,1,0,1)],ln=[t(1,1,0,0,0,0,1)],x2=[t(1,1,4)],twox=[t(2,1,2)];
const sinx2=[t(1,1,0,0,1,1,0,2)],cosx2=[t(1,1,0,0,2,1,0,2)],expx2=[t(1,1,0,1,0,0,0,2)];
assert.deepEqual(E.apply('C',sin,x2),sinx2);
assert.deepEqual(E.apply('C',cos,x2),cosx2);
assert.deepEqual(E.apply('C',exp,x2),expx2);
assert.deepEqual(E.apply('C',sin,twox),[t(1,1,0,0,1,2)]);
assert.deepEqual(E.apply('C',ln,x2),[t(2,1,0,0,0,0,1)]);
assert.deepEqual(E.apply('C',ln,expx2),x2);
assert.deepEqual(E.apply('C',exp,ln),[t(1,1,2)]);
assert.deepEqual(E.diff(sinx2),[t(2,1,2,0,2,1,0,2)]);
assert.deepEqual(E.diff(cosx2),[t(-2,1,2,0,1,1,0,2)]);
assert.deepEqual(E.diff(expx2),[t(2,1,2,1,0,0,0,2)]);
for(const f of [sinx2,cosx2,expx2])assert.deepEqual(E.integ(E.diff(f)),f);
assert.equal(E.apply('I',sinx2),null);
assert.deepEqual(E.apply('R',expx2),[t(1,1,0,-1,0,0,0,2)]);
assert.equal(E.apply('C',ln,[t(-1,1,2)]),null);
assert.ok(!E.sanitize({level:'easy',ops:['D','C']}).ops.includes('C'));
let total=0,checks=0,failures=[],composition={medium:0,hard:0},used=new Set(),nonlinear=0;const cardsSeen={easy:new Set(),medium:new Set(),hard:new Set()};
function verify(p){const s=p.settings;assert.ok(E.replay(p));assert.equal(p.cards.length,s.count);assert.ok(p.steps.some(a=>a.op==='D'||a.op==='I'));assert.equal(E.shortcut(p.cards,p.target,s,p.shortcutChecked),null);
 for(const c of p.cards){const a=c.expr[0];assert.equal(c.expr.length,1);assert.equal(a.q,1);if(a.t)cardsSeen[s.level].add(a.t===1?'sin':'cos');if(a.e)cardsSeen[s.level].add('exp');if(a.l)cardsSeen[s.level].add('log');assert.ok(E.levelOK(c.expr,s));}
 if(s.level==='medium')assert.ok(p.cards.some(c=>c.expr.some(a=>a.t)));if(s.level==='hard')assert.ok(p.cards.some(c=>c.expr.some(a=>a.e||a.l)));
 if(s.level==='easy')assert.ok(!s.ops.includes('C'));
 if(p.steps.some(a=>a.op==='C'))composition[s.level]++;
 for(const a of p.steps){used.add(a.op);if(a.out.some(t=>t.q>1))nonlinear++;assert.ok(E.levelOK(a.out,s));const [f,g]=a.inputs;for(const x of [0.81,1.23,1.37]){const A=val(f,x),B=g?val(g,x):0,V=val(a.out,x);if(a.op==='D')near(V,derivative(f,x));if(a.op==='I'){near(derivative(a.out,x),A);assert.ok(E.eq(E.diff(a.out),f))}if(a.op==='M')near(V,A*B);if(a.op==='A')near(V,A+B);if(a.op==='S')near(V,A-B);if(a.op==='R')near(V,1/A);if(a.op==='C')near(V,val(f,B));checks++}}
 total++;
}
for(const level of E.LEVELS)for(const difficulty of Object.keys(E.DIFFICULTY))for(const count of [3,4,5,6])for(const mode of ['classic','all','efficient'])for(const ops of [E.defaultsFor(level),['D','I','M','R','A','S','C']])for(const seed of [1,17,123456]){try{const s={level,difficulty,count,mode,ops};const p=E.generate(seed,s);verify(p);assert.deepEqual(p,E.generate(seed,s))}catch(e){failures.push({level,difficulty,count,mode,ops,seed,error:e.message})}}
for(const level of E.LEVELS)for(let seed=0;seed<100;seed++){try{verify(E.generate(seed,{level}))}catch(e){failures.push({level,seed,error:e.message})}}
console.log(JSON.stringify({total,checks,composition,nonlinear,used:[...used],cardsSeen:Object.fromEntries(Object.entries(cardsSeen).map(([k,v])=>[k,[...v]])),failures},null,2));assert.equal(failures.length,0);assert.ok(composition.medium>0&&composition.hard>0&&nonlinear>0);assert.equal(used.size,7);
