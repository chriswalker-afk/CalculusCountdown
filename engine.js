"use strict";
const CalculusEngine = (function createEngine() {
  "use strict";
  const OPS={D:"Differentiate",I:"Integrate",M:"Multiply",R:"Reciprocal",A:"Add",S:"Subtract",C:"Compose"};
  const UNARY=["D","I","R"], BINARY=["M","A","S","C"];
  const FAMILIES=["polynomial","powers","exponential","logarithm","trigonometric","composite","mixed"];
  const DIFFICULTY={starter:[1,2],standard:[2,3],challenge:[3,4],platinum:[4,5]};
  const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b){[a,b]=[b,a%b]}return a||1n};
  function rat(n,d=1){n=BigInt(n);d=BigInt(d);if(!d)throw Error("Invalid rational");if(d<0n){n=-n;d=-d}const g=gcd(n,d),a=Number(n/g),b=Number(d/g);if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b))throw Error("Rational outside supported range");return [a,b]}
  function term(n=1,d=1,p=0,e=0,t=0,k=0,l=0){const r=rat(n,d);return {n:r[0],d:r[1],p,e,t,k:t?k:0,l}}
  const shape=t=>[t.p,t.e,t.t,t.k,t.l].join(",");
  function norm(terms){
    const map=new Map();
    for(const a of terms){if(!a.n)continue;const k=shape(a);const b=map.get(k);map.set(k,b?term(BigInt(a.n)*BigInt(b.d)+BigInt(b.n)*BigInt(a.d),BigInt(a.d)*BigInt(b.d),a.p,a.e,a.t,a.k,a.l):a)}
    const out=[...map.values()].filter(a=>a.n).sort((a,b)=>b.e-a.e||b.p-a.p||b.l-a.l||a.t-b.t||a.k-b.k);
    if(out.length>8||out.some(a=>Math.abs(a.n)>4000||a.d>2000||Math.abs(a.p)>20||Math.abs(a.e)>6||a.k>8||a.l>3))throw Error("Expression outside supported range");
    return out;
  }
  const key=f=>JSON.stringify(f.map(a=>[a.n,a.d,a.p,a.e,a.t,a.k,a.l]));
  const eq=(a,b)=>key(a)===key(b);
  const constant=f=>f.length===0||f.every(a=>!a.p&&!a.e&&!a.t&&!a.l);
  const scale=(a,n,d=1,changes={})=>{const b={...a,...changes};return term(BigInt(a.n)*BigInt(n),BigInt(a.d)*BigInt(d),b.p,b.e,b.t,b.k,b.l)};
  function diff(f){
    const r=[];
    for(const a of f){
      if(a.p)r.push(scale(a,a.p,2,{p:a.p-2}));
      if(a.e)r.push(scale(a,a.e));
      if(a.t)r.push(scale(a,a.t===1?a.k:-a.k,1,{t:a.t===1?2:1}));
      if(a.l)r.push(scale(a,a.l,1,{p:a.p-2,l:a.l-1}));
    }return norm(r);
  }
  function anti(a){
    if(!a.e&&!a.t){
      if(a.p===-2){if(a.l===3)throw Error("Log degree");return [scale(a,1,a.l+1,{p:0,l:a.l+1})]}
      const b=scale(a,2,a.p+2,{p:a.p+2});
      return a.l?[b,...anti(scale(b,-a.l,1,{p:a.p,l:a.l-1}))]:[b];
    }
    if(a.l||a.p<0||a.p%2||a.p>8||a.e&&a.t)throw Error("Antiderivative not supported");
    let b=a.e?scale(a,1,a.e):scale(a,a.t===1?-1:1,a.k,{t:a.t===1?2:1});
    return a.p?[b,...anti(scale(b,-a.p,2,{p:a.p-2}))]:[b];
  }
  function integ(f){return norm(f.flatMap(anti))}
  function multiply(f,g){
    const r=[];
    for(const a of f)for(const b of g){
      if(a.t&&b.t)throw Error("Two trig factors not supported");
      r.push(term(BigInt(a.n)*BigInt(b.n),BigInt(a.d)*BigInt(b.d),a.p+b.p,a.e+b.e,a.t||b.t,a.k||b.k,a.l+b.l));
    }return norm(r);
  }
  function compose(f,g){
    if(f.every(a=>a.p>=0&&a.p%2===0&&!a.e&&!a.t&&!a.l)){
      let out=[];for(const a of f){let v=[term(a.n,a.d)];for(let i=0;i<a.p/2;i++)v=multiply(v,g);out=norm([...out,...v])}return out;
    }
    if(g.length===1&&g[0].p===2&&!g[0].e&&!g[0].t&&!g[0].l&&g[0].d===1&&g[0].n>0&&f.every(a=>!a.p&&!a.l)){
      const n=g[0].n;return norm(f.map(a=>term(a.n,a.d,0,a.e*n,a.t,a.k*n,0)));
    }
    throw Error("Composition not supported");
  }
  function apply(op,f,g){
    try{
      if(op==="D")return diff(f);if(op==="I")return integ(f);
      if(op==="M")return multiply(f,g);
      if(op==="A")return norm([...f,...g]);if(op==="S")return norm([...f,...g.map(a=>scale(a,-1))]);
      if(op==="C")return compose(f,g);
      if(op==="R"&&f.length===1&&!f[0].t&&!f[0].l){const a=f[0];return norm([term(a.d,a.n,-a.p,-a.e)])}
    }catch{}return null;
  }
  function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
  const pick=(r,a)=>a[Math.floor(r()*a.length)], int=(r,a,b)=>a+Math.floor(r()*(b-a+1));
  function shuffle(r,a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=int(r,0,i);[b[i],b[j]]=[b[j],b[i]]}return b}
  function focusMatch(f,family){
    if(family==="mixed")return true;
    if(family==="polynomial")return !constant(f)&&f.every(a=>a.p>=0&&a.p%2===0&&!a.e&&!a.t&&!a.l);
    if(family==="powers")return f.some(a=>!a.e&&!a.t&&!a.l&&(a.p<0||a.p%2));
    if(family==="exponential")return f.some(a=>a.e);
    if(family==="logarithm")return f.some(a=>a.l);
    if(family==="trigonometric")return f.some(a=>a.t);
    if(family==="composite")return f.some(a=>Math.abs(a.e)>1||a.k>1);
    return false;
  }
  function pool(family,r,course){
    const a=int(r,2,5),b=int(r,1,5),n=int(r,2,5),k=int(r,2,4);
    const basic=[[term(1,1,2)],[term(1,1,2*n)],[term(a,1,2*n)],[term(a,1,2),term(b)],[term(1,1,2*n),term(a,1,2),term(-b)],[term(a)],[term(b)],[term(-a)]].map(norm);
    const powers=[-6,-4,-2,-1,1,3,5].map(p=>[term(1,1,p)]).concat([[term(a,1,-2),term(b,1,1)]]);
    const exp=[[term(1,1,0,1)],[term(1,1,0,k)],[term(a,1,0,-k)],[term(1,1,2,1)]];
    const log=[[term(1,1,0,0,0,0,1)],[term(a,1,0,0,0,0,1)],[term(1,1,2,0,0,0,1)],[term(1,1,0,0,0,0,2)]];
    const trig=[[term(1,1,0,0,1,1)],[term(1,1,0,0,2,1)],[term(a,1,0,0,1,k)],[term(1,1,0,0,2,k)],[term(1,1,2,0,1,1)]];
    const composite=[[term(1,1,0,k)],[term(a,1,0,-k)],[term(1,1,0,0,1,k)],[term(a,1,0,0,2,k)]];
    const asPowers=powers.filter(f=>f.every(a=>a.p!==-2));
    const mixed=course==="AS"?[...basic,...asPowers]:[...basic,...powers,...exp,...log,...trig];
    const focus={polynomial:basic,powers:course==="AS"?asPowers:powers,exponential:exp,logarithm:log,trigonometric:trig,composite,mixed};
    const domain=family==="mixed"?mixed:[...basic,...focus[family]];
    return {core:focus[family].map(norm).filter(f=>focusMatch(f,family)&&!constant(f)),all:domain.map(norm)};
  }
  function sanitize(raw={}){
    const course=["AS","AL","Custom"].includes(raw.course)?raw.course:"AS";
    const family=FAMILIES.includes(raw.family)?raw.family:"mixed";
    const difficulty=Object.hasOwn(DIFFICULTY,raw.difficulty)?raw.difficulty:"standard";
    const mode=["classic","all","efficient"].includes(raw.mode)?raw.mode:"classic";
    const count=[3,4,5,6].includes(Number(raw.count))?Number(raw.count):4;
    const ops=[...new Set(Array.isArray(raw.ops)?raw.ops.filter(o=>Object.hasOwn(OPS,o)):["D","I","M","R"])];
    if(!ops.some(o=>o==="D"||o==="I"))throw Error("Choose differentiation or integration.");
    if(mode==="all"&&!ops.some(o=>["M","A","S"].includes(o)))throw Error("Use all cards requires multiplication, addition or subtraction (composition alone is too restrictive).");
    if(course==="AS"&&!["polynomial","powers","mixed"].includes(family))throw Error("Choose A level or Custom for this function family.");
    return {course,family,difficulty,mode,count,ops};
  }
  function courseOK(f,s){return s.course!=="AS"||f.every(a=>!a.e&&!a.t&&!a.l)}
  function allowedResult(f,s){return f&&f.length>0&&courseOK(f,s)}
  // Exhaustive zero-, one- and two-operation search in the supported algebra.
  // A result's mask prevents reuse of a consumed starting card.
  function shortcut(cards,target,s,max){
    const tk=key(target),all=(1<<cards.length)-1;
    const levels=[cards.map((c,i)=>({f:c.expr,mask:1<<i}))];
    const match=e=>key(e.f)===tk&&(s.mode!=="all"||e.mask===all);
    if(levels[0].some(match))return 0;
    for(let depth=1;depth<=max;depth++){
      const out=new Map();let found=false;
      const add=(f,mask)=>{if(!allowedResult(f,s))return;const v={f,mask};if(match(v))found=true;out.set(mask+":"+key(f),v)};
      for(const a of levels[depth-1])for(const op of s.ops.filter(o=>UNARY.includes(o)))add(apply(op,a.f),a.mask);
      for(let i=0;i<depth;i++){const j=depth-1-i;
        for(const a of levels[i])for(const b of levels[j])if(!(a.mask&b.mask))for(const op of s.ops.filter(o=>BINARY.includes(o)))add(apply(op,a.f,b.f),a.mask|b.mask);
      }
      if(found)return depth;
      levels.push([...out.values()]);
    }return null;
  }
  function generate(seed,raw={}){
    const s=sanitize(raw),r=rng(seed);const [lo,hi]=DIFFICULTY[s.difficulty];
    const binary=s.ops.filter(o=>BINARY.includes(o)),unary=s.ops.filter(o=>UNARY.includes(o));
    for(let attempt=0;attempt<260;attempt++){
      const poolData=pool(s.family,r,s.course);
      const core=pick(r,poolData.core);if(!core)continue;
      const cards=[{id:0,expr:core}];const distinct=new Set([key(core)]);
      for(let i=0;i<200&&cards.length<s.count;i++){const f=pick(r,poolData.all);if(!distinct.has(key(f))&&courseOK(f,s)){distinct.add(key(f));cards.push({id:cards.length,expr:f})}}
      if(cards.length!==s.count)continue;
      const min=s.mode==="all"?Math.max(s.count,lo):lo,max=s.mode==="all"?Math.max(s.count+1,hi):hi;
      const length=int(r,min,max);
      let cur=core,id=0,remaining=cards.slice(1),steps=[],focused=false,usedCalc=false;
      const seen=new Set([key(cur)]);
      for(let i=0;i<length;i++){
        const slots=length-i, mustBinary=s.mode==="all"&&remaining.length>=slots;
        const needCalc=!usedCalc&&slots===1;
        const candidates=[];
        const add=(op,a,b,out)=>{
          if(!allowedResult(out,s)||out.length>5||seen.has(key(out))||eq(out,a.expr)||b&&eq(out,b.expr))return;
          const cal=op==="D"||op==="I";
          const focus=cal&&(focusMatch(a.expr,s.family)||focusMatch(out,s.family));
          let w=1+(cal?2:0)+(focus&&!focused?5:0)+(b&&s.mode==="all"?5:0);
          if(constant(out))w*=0.15;
          candidates.push({op,a,b,out,cal,focus,w});
        };
        if(!mustBinary)for(const op of unary)if(!needCalc||op==="D"||op==="I")add(op,{id,expr:cur},null,apply(op,cur));
        if(!needCalc)for(const op of binary)for(const b of remaining){
          const a={id,expr:cur};
          add(op,a,b,apply(op,a.expr,b.expr));
          if(op==="S"||op==="C")add(op,b,a,apply(op,b.expr,a.expr));
        }
        if(!candidates.length)break;
        let ticket=r()*candidates.reduce((sum,c)=>sum+c.w,0);
        let c=candidates.find(v=>(ticket-=v.w)<0)||candidates.at(-1);
        const next=100+i;
        steps.push({op:c.op,ids:c.b?[c.a.id,c.b.id]:[c.a.id],inputs:c.b?[c.a.expr,c.b.expr]:[c.a.expr],out:c.out,id:next});
        if(c.b)remaining=remaining.filter(v=>v.id!==c.a.id&&v.id!==c.b.id);
        cur=c.out;id=next;seen.add(key(cur));focused||=c.focus;usedCalc||=c.cal;
      }
      if(steps.length!==length||!usedCalc||!focused||constant(cur)||distinct.has(key(cur))||(s.mode==="all"&&remaining.length))continue;
      // Reject shortcuts below the requested difficulty, up to two moves.
      const checked=Math.min(2,lo-1);
      if(shortcut(cards,cur,s,checked)!==null)continue;
      return {version:1,seed:seed>>>0,settings:s,cards:shuffle(r,cards),target:cur,steps,shortcutChecked:checked};
    }
    throw Error("No puzzle found for these restrictions. Try another seed, an easier difficulty or more operations.");
  }
  function replay(p){
    const s=sanitize(p.settings),active=new Map(p.cards.map(c=>[c.id,c.expr]));let last=null;
    if(active.size!==s.count)return false;
    for(const step of p.steps){
      if(!s.ops.includes(step.op)||new Set(step.ids).size!==step.ids.length||step.ids.some(id=>!active.has(id))||active.has(step.id))return false;
      if(step.ids.length!==(UNARY.includes(step.op)?1:2))return false;
      const f=active.get(step.ids[0]),g=active.get(step.ids[1]);
      if(!eq(f,step.inputs[0])||g&&!eq(g,step.inputs[1]))return false;
      const out=apply(step.op,f,g);if(!allowedResult(out,s)||!eq(out,step.out))return false;
      step.ids.forEach(id=>active.delete(id));active.set(step.id,out);last=out;
    }
    return !!last&&eq(last,p.target)&&(s.mode!=="all"||active.size===1);
  }
  return {OPS,UNARY,BINARY,FAMILIES,DIFFICULTY,term,norm,key,eq,constant,diff,integ,apply,generate,replay,sanitize,shortcut};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=CalculusEngine;
if(typeof window!=="undefined")window.CalculusEngine=CalculusEngine;
