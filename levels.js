"use strict";
// A bounded exact algebra for the three classroom card levels. Legacy engine.js
// remains untouched so that shared version-2 puzzles remain reproducible.
const CountdownLevels = (function(){
  const legacy=typeof module!=="undefined"&&module.exports?require('./engine.js'):window.CalculusEngine;
  const {OPS,UNARY,BINARY,DIFFICULTY}=legacy;
  const LEVELS=['easy','medium','hard'];
  function term(n=1,d=1,p=0,e=0,t=0,k=0,l=0,q=1){
    return {...legacy.term(n,d,p||0,e||0,t,k,l),q:e||t?q:1};
  }
  const shape=a=>[a.p,a.e,a.t,a.k,a.l,a.q].join(',');
  function scale(a,n,d=1,changes={}){const b={...a,...changes};return term(BigInt(a.n)*BigInt(n),BigInt(a.d)*BigInt(d),b.p,b.e,b.t,b.k,b.l,b.q)}
  function norm(terms){
    const map=new Map();for(const raw of terms){const a=term(raw.n,raw.d,raw.p,raw.e,raw.t,raw.k,raw.l,raw.q);if(!a.n)continue;const k=shape(a),b=map.get(k);map.set(k,b?term(BigInt(a.n)*BigInt(b.d)+BigInt(b.n)*BigInt(a.d),BigInt(a.d)*BigInt(b.d),a.p,a.e,a.t,a.k,a.l,a.q):a)}
    const out=[...map.values()].filter(a=>a.n).sort((a,b)=>b.e-a.e||b.p-a.p||b.l-a.l||a.t-b.t||a.k-b.k||a.q-b.q);
    if(out.length>8||out.some(a=>Math.abs(a.n)>4000||a.d>2000||Math.abs(a.p)>20||Math.abs(a.e)>6||a.k>8||a.l>3||!Number.isInteger(a.q)||a.q<1||a.q>4))throw Error('Expression outside supported range');return out;
  }
  const key=f=>JSON.stringify(f.map(a=>[a.n,a.d,a.p,a.e,a.t,a.k,a.l,a.q||1]));
  const eq=(f,g)=>key(f)===key(g),constant=f=>!f.length||f.every(a=>!a.p&&!a.e&&!a.t&&!a.l);
  function diff(f){const out=[];for(const a of f){
    if(a.p)out.push(scale(a,a.p,2,{p:a.p-2}));
    if(a.e)out.push(scale(a,a.e*a.q,1,{p:a.p+2*(a.q-1)}));
    if(a.t)out.push(scale(a,(a.t===1?1:-1)*a.k*a.q,1,{t:a.t===1?2:1,p:a.p+2*(a.q-1)}));
    if(a.l)out.push(scale(a,a.l,1,{p:a.p-2,l:a.l-1}));
  }return norm(out)}
  function anti(a){
    if(!a.e&&!a.t){
      if(a.p===-2)return [scale(a,1,a.l+1,{p:0,l:a.l+1})];
      const b=scale(a,2,a.p+2,{p:a.p+2});return a.l?[b,...anti(scale(b,-a.l,1,{p:a.p,l:a.l-1}))]:[b];
    }
    if(a.l||a.e&&a.t)throw Error('Unsupported integral');
    const k=a.e||a.k,sgn=a.t===1?-1:1;
    if(a.q>1){if(a.p!==2*(a.q-1))throw Error('Unsupported nonlinear integral');return [scale(a,sgn,k*a.q,{p:0,t:a.t?a.t===1?2:1:0})]}
    if(a.p<0||a.p%2||a.p>8)throw Error('Unsupported integral');
    const b=scale(a,sgn,k,{t:a.t?a.t===1?2:1:0});return a.p?[b,...anti(scale(b,-a.p,2,{p:a.p-2}))]:[b];
  }
  const integ=f=>norm(f.flatMap(anti));
  function multiply(f,g){const out=[];for(const a of f)for(const b of g){
    if(a.t&&b.t|| (a.e||a.t)&&(b.e||b.t)&&a.q!==b.q)throw Error('Unsupported product');
    out.push(term(BigInt(a.n)*BigInt(b.n),BigInt(a.d)*BigInt(b.d),a.p+b.p,a.e+b.e,a.t||b.t,a.k||b.k,a.l+b.l,(a.e||a.t)?a.q:b.q));
  }return norm(out)}
  function compose(f,g){
    if(f.every(a=>a.p>=0&&a.p%2===0&&!a.e&&!a.t&&!a.l)){
      let out=[];for(const a of f){let v=[term(a.n,a.d)];for(let i=0;i<a.p/2;i++)v=multiply(v,g);out=norm([...out,...v])}return out;
    }
    if(g.length!==1)throw Error('Unsupported inner function');const b=g[0];
    // Two exact inverse compositions on the positive common domain.
    if(f.length===1){const a=f[0];
      if(!a.p&&!a.t&&!a.l&&a.e===1&&a.q===1&&b.n===1&&b.d===1&&!b.p&&!b.e&&!b.t&&b.l===1)return norm([term(a.n,a.d,2)]);
      if(!a.p&&!a.e&&!a.t&&a.l===1&&b.n===1&&b.d===1&&!b.p&&b.e&&!b.t&&!b.l)return norm([term(BigInt(a.n)*BigInt(b.e),a.d,2*b.q)]);
    }
    // Positive monomial inner functions; trig/exp arguments remain exact.
    if(b.n<=0||b.d!==1||b.p<=0||b.p%2||b.e||b.t||b.l)throw Error('Unsupported inner function');
    const m=b.p/2,c=b.n;
    if(f.every(a=>!a.p&&!a.l))return norm(f.map(a=>{const factor=c**a.q;return term(a.n,a.d,0,a.e*factor,a.t,a.k*factor,0,a.q*m)}));
    if(c===1&&f.every(a=>!a.e&&!a.t))return norm(f.map(a=>scale(a,m**a.l,1,{p:a.p*m})));
    throw Error('Unsupported composition');
  }
  function apply(op,f,g){try{
    if(op==='D')return diff(f);if(op==='I')return integ(f);if(op==='M')return multiply(f,g);
    if(op==='A')return norm([...f,...g]);if(op==='S')return norm([...f,...g.map(a=>scale(a,-1))]);if(op==='C')return compose(f,g);
    if(op==='R'&&f.length===1&&!f[0].t&&!f[0].l){const a=f[0];return norm([term(a.d,a.n,-a.p,-a.e,0,0,0,a.q)])}
  }catch{}return null}
  const defaultsFor=level=>['D','I','M','R',...(level==='easy'?[]:['C'])];
  function sanitize(raw={}){const level=LEVELS.includes(raw.level)?raw.level:'easy',difficulty=Object.hasOwn(DIFFICULTY,raw.difficulty)?raw.difficulty:'standard',mode=['classic','all','efficient'].includes(raw.mode)?raw.mode:'classic',count=[3,4,5,6].includes(+raw.count)?+raw.count:4;
    const ops=[...new Set(Array.isArray(raw.ops)?raw.ops.filter(o=>Object.hasOwn(OPS,o)):defaultsFor(level))].filter(o=>level!=='easy'||o!=='C');
    if(!ops.some(o=>o==='D'||o==='I'))throw Error('Choose differentiation or integration.');
    if(mode==='all'&&!ops.some(o=>['M','A','S'].includes(o)))throw Error('Use all cards requires multiplication, addition or subtraction.');
    return {level,difficulty,mode,count,ops};
  }
  function levelOK(f,s){return f.every(a=>s.level==='hard'||!a.e&&!a.l&&(s.level==='medium'||!a.t))}
  const allowed=(f,s)=>!!f&&f.length>0&&levelOK(f,s);
  const focus=(f,s)=>s.level==='easy'?true:s.level==='medium'?f.some(a=>a.t):f.some(a=>a.e||a.l);
  function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
  const pick=(r,a)=>a[Math.floor(r()*a.length)],int=(r,a,b)=>a+Math.floor(r()*(b-a+1));
  function shuffle(r,a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=int(r,0,i);[b[i],b[j]]=[b[j],b[i]]}return b}
  function pool(r,s){
    const powers=[2,4,6,8,10,-4,-2,1,3,-1,0].map(p=>[term(1,1,p)]);
    for(let i=0;i<5;i++)powers.push([term(int(r,2,5),1,pick(r,[0,2,4,6,-2,1]))]);
    const trig=[[term(1,1,0,0,1,1)],[term(1,1,0,0,2,1)]];
    const hard=[[term(1,1,0,1)],[term(1,1,0,0,0,0,1)]];
    return {core:s.level==='easy'?powers.filter(f=>!constant(f)):s.level==='medium'?trig:hard,all:[...powers,...(s.level==='easy'?[]:trig),...(s.level==='hard'?hard:[])]};
  }
  function shortcut(cards,target,s,max){const tk=key(target),all=(1<<cards.length)-1,levels=[cards.map((c,i)=>({f:c.expr,mask:1<<i}))],match=e=>key(e.f)===tk&&(s.mode!=='all'||e.mask===all);if(levels[0].some(match))return 0;
    for(let depth=1;depth<=max;depth++){const out=new Map();let found=false;
      const add=(f,mask)=>{if(!allowed(f,s))return;const v={f,mask};if(match(v))found=true;out.set(mask+':'+key(f),v)};
      for(const a of levels[depth-1])for(const op of s.ops.filter(o=>UNARY.includes(o)))add(apply(op,a.f),a.mask);
      for(let i=0;i<depth;i++)for(const a of levels[i])for(const b of levels[depth-1-i])if(!(a.mask&b.mask))for(const op of s.ops.filter(o=>BINARY.includes(o)))add(apply(op,a.f,b.f),a.mask|b.mask);
      if(found)return depth;levels.push([...out.values()]);
    }return null;
  }
  function generate(seed,raw={}){
    const s=sanitize(raw),r=rng(seed),[lo,hi]=DIFFICULTY[s.difficulty],binary=s.ops.filter(o=>BINARY.includes(o)),unary=s.ops.filter(o=>UNARY.includes(o));
    // Prefer a real composition route on roughly one third of eligible seeds.
    // Fall back to another valid route if a very restrictive setting prevents it.
    const preferComposition=s.ops.includes('C')&&r()<0.36;
    for(let attempt=0;attempt<300;attempt++){
      const wantC=preferComposition&&attempt<100;
      const data=pool(r,s),core=pick(r,data.core),cards=[{id:0,expr:core}],distinct=new Set([key(core)]);
      function addCard(f){if(cards.length<s.count&&!distinct.has(key(f))){distinct.add(key(f));cards.push({id:cards.length,expr:f})}}
      if(wantC)addCard(pick(r,[[term(1,1,4)],[term(2,1,2)],[term(1,1,6)]]));
      for(let i=0;i<200&&cards.length<s.count;i++)addCard(pick(r,data.all));if(cards.length!==s.count)continue;
      const min=Math.max(wantC?2:1,s.mode==='all'?Math.max(s.count,lo):lo),max=s.mode==='all'?Math.max(s.count+1,hi):hi,length=int(r,min,max);
      let cur=core,id=0,remaining=cards.slice(1),steps=[],usedCalc=false,usedComposition=false,focused=false;const seen=new Set([key(cur)]);
      for(let i=0;i<length;i++){
        const slots=length-i,mustBinary=s.mode==='all'&&remaining.length>=slots,needCalc=!usedCalc&&slots===1,needC=wantC&&!usedComposition&&(slots===1&&usedCalc||slots===2&&!usedCalc),candidates=[];
        const add=(op,a,b,out)=>{if(needC&&op!=='C'||needCalc&&op!=='D'&&op!=='I'||!allowed(out,s)||out.length>5||seen.has(key(out))||eq(out,a.expr)||b&&eq(out,b.expr))return;
          const cal=op==='D'||op==='I',focusedCalc=cal&&(focus(a.expr,s)||focus(out,s));let w=1+(cal?2:0)+(focusedCalc&&!focused?4:0)+(b&&s.mode==='all'?5:0)+(wantC&&!usedComposition&&op==='C'?12:0);if(constant(out))w*=0.15;candidates.push({op,a,b,out,cal,focusedCalc,w})};
        if(!mustBinary)for(const op of unary)add(op,{id,expr:cur},null,apply(op,cur));
        for(const op of binary)for(const b of remaining){const a={id,expr:cur};add(op,a,b,apply(op,a.expr,b.expr));if(op==='S'||op==='C')add(op,b,a,apply(op,b.expr,a.expr))}
        if(!candidates.length)break;let ticket=r()*candidates.reduce((sum,c)=>sum+c.w,0);const c=candidates.find(v=>(ticket-=v.w)<0)||candidates.at(-1),next=100+i;
        steps.push({op:c.op,ids:c.b?[c.a.id,c.b.id]:[c.a.id],inputs:c.b?[c.a.expr,c.b.expr]:[c.a.expr],out:c.out,id:next});if(c.b)remaining=remaining.filter(v=>v.id!==c.a.id&&v.id!==c.b.id);
        cur=c.out;id=next;seen.add(key(cur));usedCalc||=c.cal;usedComposition||=c.op==='C';focused||=c.focusedCalc;
      }
      if(steps.length!==length||!usedCalc||!focused||wantC&&!usedComposition||constant(cur)||distinct.has(key(cur))||s.mode==='all'&&remaining.length)continue;
      const checked=Math.min(2,lo-1);if(shortcut(cards,cur,s,checked)!==null)continue;
      return {version:3,seed:seed>>>0,settings:s,cards:shuffle(r,cards),target:cur,steps,shortcutChecked:checked};
    }throw Error('No puzzle found for these restrictions. Try another seed, a shorter puzzle or more operations.');
  }
  function replay(p){try{const s=sanitize(p.settings),active=new Map(p.cards.map(c=>[c.id,c.expr]));let last=null,calc=false;if(active.size!==s.count||p.cards.some(c=>!levelOK(c.expr,s)))return false;
    for(const step of p.steps){if(!s.ops.includes(step.op)||step.ids.length!==(UNARY.includes(step.op)?1:2)||new Set(step.ids).size!==step.ids.length||step.ids.some(id=>!active.has(id))||active.has(step.id))return false;
      const f=active.get(step.ids[0]),g=active.get(step.ids[1]);if(!eq(f,step.inputs[0])||g&&!eq(g,step.inputs[1]))return false;const out=apply(step.op,f,g);if(!allowed(out,s)||!eq(out,step.out))return false;step.ids.forEach(id=>active.delete(id));active.set(step.id,out);last=out;calc||=step.op==='D'||step.op==='I';
    }return calc&&!!last&&eq(last,p.target)&&(s.mode!=='all'||active.size===1)}catch{return false}}
  return {OPS,UNARY,BINARY,DIFFICULTY,LEVELS,defaultsFor,term,norm,key,eq,diff,integ,apply,sanitize,shortcut,generate,replay,levelOK};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=CountdownLevels;
if(typeof window!=="undefined")window.CountdownLevels=CountdownLevels;
