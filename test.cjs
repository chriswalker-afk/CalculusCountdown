const assert=require('node:assert/strict');
const E=require('./engine.js');
const t=E.term,n=E.norm;
for(const f of [[t(1,1,-2)],[t(1,1,1)],[t(1,1,4,1)],[t(1,1,4,0,1,2)],[t(1,1,2,0,0,0,1)],[t(1,1,-2,0,0,0,1)],[t(3,2,0,0,2,3)]])assert.ok(E.eq(E.diff(E.apply("I",n(f))),n(f)));
let total=0;
for(const family of E.FAMILIES)for(const difficulty of Object.keys(E.DIFFICULTY))for(const mode of ["classic","all","efficient"])for(const seed of [1,19,123456]){
const s={course:"AL",family,difficulty,mode,count:4,ops:["D","I","M","R"]};
const p=E.generate(seed,s);assert.ok(E.replay(p));assert.deepEqual(p,E.generate(seed,s));total++;
}
for(const family of ["mixed","polynomial","powers"])for(const seed of [2,99,177])for(const difficulty of ["standard","platinum"]){assert.ok(E.replay(E.generate(seed,{course:"AS",family,difficulty,count:4,ops:["D","I","M","R"]})));total++}
console.log(total+" generated puzzle checks passed");
