"use strict";
const legacy=window.CalculusEngine,E=window.CountdownLevels,$=id=>document.getElementById(id);
const mi=v=>'<mi>'+v+'</mi>',mn=v=>'<mn>'+v+'</mn>',mo=v=>'<mo>'+v+'</mo>',row=(...v)=>'<mrow>'+v.join('')+'</mrow>',frac=(a,b)=>'<mfrac>'+a+b+'</mfrac>',pow=(a,b)=>'<msup>'+a+b+'</msup>',math=v=>'<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline">'+v+'</math>',x=mi('x'),group=v=>row(mo('('),v,mo(')'));
const number=v=>v<0?row(mo('−'),mn(-v)):mn(v);
const argPower=a=>(a.q||1)===1?x:pow(x,mn(a.q));
const symbols={D:frac(mi('d'),row(mi('d'),x)),I:mo('∫'),M:mo('×'),R:frac(mn(1),row(mi('f'),group(x))),A:mo('+'),S:mo('−'),C:row(mi('f'),group(row(mi('g'),group(x))))};
function expr(f){
 if(!f.length)return mn(0);
 return row(...f.map((a,i)=>{
  const factors=[];
  if(a.p)factors.push(a.p===2?x:pow(x,a.p%2?frac(number(a.p),mn(2)):number(a.p/2)));
  if(a.e)factors.push(pow(mi('e'),row(a.e===1?'':a.e===-1?mo('−'):number(a.e),argPower(a))));
  if(a.t)factors.push(row(mi(a.t===1?'sin':'cos'),group(row(a.k===1?'':mn(a.k),argPower(a)))));
  if(a.l)factors.push(a.l===1?row(mi('ln'),x):pow(group(row(mi('ln'),x)),mn(a.l)));
  const c=Math.abs(a.n)===1&&a.d===1&&factors.length?'':a.d===1?mn(Math.abs(a.n)):frac(mn(Math.abs(a.n)),mn(a.d));
  return row(a.n<0?mo('−'):i?mo('+'):'',c,...factors);
 }));
}
const par=f=>f.length>1||f[0]?.n<0?group(expr(f)):expr(f);
function working(s){
 const [a,b]=s.inputs,A=expr(a),B=b?expr(b):'';let left;
 if(s.op==='D')left=row(symbols.D,group(A));
 if(s.op==='I')left=row(mo('∫'),group(A),mi('d'),x);
 if(s.op==='R')left=frac(mn(1),A);
 if(s.op==='M'||s.op==='A'||s.op==='S')left=row(par(a),symbols[s.op],par(b));
 if(s.op==='C')return '<div class="composition-definitions"><div class="composition-definition formula">'+math(row(mi('f'),group(x),mo('='),A))+'</div><div class="composition-definition formula">'+math(row(mi('g'),group(x),mo('='),B))+'</div></div><div class="composition-result formula">'+math(row(symbols.C,mo('='),expr(s.out)))+'</div>';
 return '<div class="equation formula">'+math(left)+math(row(mo('='),expr(s.out)))+'</div>';
}
function rule(s){
 if(s.op==='I'){const f=s.inputs[0];return 'Antiderivative; take C = 0.'+(f.some(a=>a.l&&a.p!==-2||a.p&&(a.e||a.t)&&(a.q||1)===1)?' Integration by parts.':'')+(f.some(a=>a.l&&a.p===-2||(a.q||1)>1)?' Reverse chain rule.':'')}
 if(s.op==='D'){const f=s.inputs[0];return f.some(a=>[a.p,a.e,a.t,a.l].filter(Boolean).length>1)?'Product rule (and chain rule where needed).':f.some(a=>Math.abs(a.e)>1||a.k>1||(a.q||1)>1)?'Chain rule.':'Differentiate term by term.'}
 return {M:'Multiply and simplify.',A:'Collect like terms.',S:'Subtract and simplify.',R:'Take the reciprocal.',C:'Substitute g(x) into f(x).'}[s.op];
}
let history=[],index=-1,revealed=0,showHint=false,deadline=null,remaining=120000,tick=null;
// Keep seen deals even when a back-navigation branch is abandoned.
const seenDeals=new Set();
const defaults={level:'easy',difficulty:'standard',count:4,mode:'classic',ops:E.defaultsFor('easy')};
const levelNames={easy:'Easy',medium:'Medium',hard:'Hard'};
const levelText={easy:'Powers of x only (including constants, negative and fractional powers).',medium:'Powers of x, sin x and cos x. Composition is available.',hard:'Powers of x, sin x, cos x, exponential and logarithmic functions. Composition is available.'};
function tier(s){return s.level||(s.course==='AS'||['polynomial','powers'].includes(s.family)?'easy':s.family==='trigonometric'?'medium':'hard')}
for(const [op,name] of Object.entries(E.OPS)){
 const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=op;input.name='operation';label.append(input,document.createTextNode(name));$('checks').append(label);
}
function sync(s){const level=tier(s);for(const k of ['difficulty','count','mode'])$(k).value=s[k];for(const el of $('checks').querySelectorAll('input')){el.checked=s.ops.includes(el.value);el.disabled=el.value==='C'&&level==='easy';if(el.disabled)el.checked=false}for(const b of document.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',String(b.dataset.level===level));$('level-description').textContent=levelText[level]}
function read(){return {level:tier(current()?.settings||defaults),difficulty:$('difficulty').value,count:+$('count').value,mode:$('mode').value,ops:[...$('checks').querySelectorAll('input:checked')].map(e=>e.value)}}
for(const b of document.querySelectorAll('[data-level]'))b.onclick=()=>{const s=current()?.settings||defaults,level=b.dataset.level;if(s.level===level)return;const ops=s.ops.filter(o=>o!=='C');if(level!=='easy')ops.push('C');if(generate({...s,level,ops})){settings(false);window.scrollTo(0,0)}};
function current(){return history[index]}
function dealKey(p){return JSON.stringify([E.key(p.target),p.cards.map(c=>E.key(c.expr)).sort()])}
function status(s,error=false){$('status').textContent=s;$('status').className=error?'error':''}
function fit(){
 const visible=[...document.querySelectorAll('.formula math,.tile math')].filter(m=>m.getClientRects().length);
 for(const m of visible)m.style.fontSize='';
 for(const m of visible){
  const p=m.parentElement;
  // Re-measure after each resize: MathML font metrics and wrapping are
  // not necessarily proportional to a single font-size adjustment.
  for(let i=0;i<8;i++){
   const style=getComputedStyle(p),available=p.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
   const w=m.getBoundingClientRect().width;
   if(available<=0||w<=available-1)break;
   const size=parseFloat(getComputedStyle(m).fontSize);
   const next=Math.max(1,size*Math.min(.94,Math.max(1,available-2)/w*.94));
   if(next>=size)break;
   m.style.fontSize=next+'px';
  }
 }
}
window.addEventListener('resize',fit);
function settings(on){$('settings').hidden=!on;$('settings-toggle').setAttribute('aria-expanded',String(on));if(on)$('settings').scrollIntoView({block:'nearest'})}
$('settings-toggle').onclick=()=>settings($('settings').hidden);
function renderSolution(){
 const p=current();if(!p)return;const el=$('solution');el.hidden=!revealed&&!showHint;document.body.classList.toggle('solution-open',!el.hidden);
 let h='<h2>'+(revealed?'Worked solution':'Hint')+'</h2>';
 if(showHint&&!revealed)h+=p.steps.length===1?'<p>Try '+(p.steps[0].op==='D'?'differentiating':'integrating')+' this card:</p><div class="formula hint-formula">'+math(expr(p.steps[0].inputs[0]))+'</div>':'<p>One useful intermediate function is:</p><div class="formula hint-formula">'+math(expr(p.steps[0].out))+'</div>';
 if(revealed){h+='<div class="steps">';for(let i=0;i<revealed;i++){const s=p.steps[i];h+='<div class="step"><div class="label">Step '+(i+1)+' · '+E.OPS[s.op]+'</div><div class="formula">'+working(s)+'</div><p>'+rule(s)+'</p></div>'}h+='</div>';if(revealed===p.steps.length)h+='<p>Target achieved in '+p.steps.length+' operations. Other valid routes may exist.</p>'}
 el.innerHTML=h;$('step').disabled=revealed===p.steps.length;$('full').disabled=revealed===p.steps.length;$('hide').disabled=el.hidden;$('hint').disabled=showHint||revealed>0;fit();
}
function render(){
 const p=current();if(!p)return;revealed=0;showHint=false;sync(p.settings);
 $('meta').textContent='Puzzle '+(index+1)+' · '+(p.version===3?levelNames[p.settings.level]:'Archived '+p.settings.course)+' · '+p.settings.difficulty[0].toUpperCase()+p.settings.difficulty.slice(1)+' length';
 $('target').innerHTML=math(expr(p.target));$('cards').style.setProperty('--card-count',p.cards.length);$('cards').innerHTML=p.cards.map(c=>'<div class="tile formula">'+math(expr(c.expr))+'</div>').join('');
 $('ops').innerHTML=p.settings.ops.map(op=>'<div class="op"><div class="formula">'+math(symbols[op])+'</div><small>'+E.OPS[op]+'</small></div>').join('');
 $('rules').textContent=p.settings.mode==='all'?'Challenge: use every starting card to reach the target.':p.settings.mode==='efficient'?'Challenge: find the shortest route you can.':'Challenge: construct the target using the permitted operations.';
 $('prev').disabled=index===0;renderSolution();resetTimer();status('');
 const q=new URLSearchParams({v:p.version===3?'3':'2',seed:String(p.seed),...(p.version===3?{level:p.settings.level}:{course:p.settings.course,family:p.settings.family}),difficulty:p.settings.difficulty,count:String(p.settings.count),mode:p.settings.mode,ops:p.settings.ops.join('')});window.history.replaceState(null,'','?'+q);fit();
}
function generate(settings,seed,old=false){
 try{
  const engine=old?legacy:E;
  // Shared links are exact replays; only fresh random deals skip repeats.
  for(let attempt=0;attempt<(seed==null?12:1);attempt++){
   const p=engine.generate(seed??crypto.getRandomValues(new Uint32Array(1))[0],settings);
   if(!engine.replay(p))throw Error('Puzzle validation failed.');
   const key=dealKey(p);
   if(seed==null&&seenDeals.has(key))continue;
   seenDeals.add(key);
   history=history.slice(0,index+1);history.push(p);index++;render();return true;
  }
  throw Error('Could not find a new puzzle with these settings. Try again or change the settings.');
 }catch(e){status(e.message,true);return false}
}
function duration(){return +$('minutes').value*1000}
function updateClock(){
 const seconds=Math.ceil(remaining/1000),state=remaining===0?'expired':tick!==null?'running':remaining<duration()?'paused':'ready';
 const clock=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 if($('clock').textContent!==clock)$('clock').textContent=clock;
 $('timer-panel').dataset.state=state;$('timer-panel').dataset.urgent=String(seconds<=10);
 const label={ready:'Ready',running:'Running',paused:'Paused',expired:'Time’s up!'}[state];
 if($('timer-state').textContent!==label)$('timer-state').textContent=label;
 $('start').textContent={ready:'Start',running:'Pause',paused:'Resume',expired:'Restart'}[state];
 $('timer-progress').max=duration()/1000;$('timer-progress').value=remaining/1000;
}
function stop(){clearInterval(tick);tick=null;deadline=null}
function resetTimer(){stop();remaining=duration();updateClock()}
function refreshTimer(){remaining=Math.max(0,deadline-Date.now());if(remaining===0)stop();updateClock()}
$('timer-toggle').onclick=()=>{
 const show=$('timer-panel').hidden;
 if(!show)resetTimer();
 $('timer-panel').hidden=!show;$('timer-toggle').setAttribute('aria-expanded',String(show));$('timer-toggle').textContent=show?'Hide timer':'Show timer';
 if(show){updateClock();$('timer-panel').scrollIntoView({block:'nearest'})}
};
$('start').onclick=()=>{
 if($('timer-panel').hidden)return;
 if(tick!==null){remaining=Math.max(0,deadline-Date.now());stop();updateClock();return}
 if(remaining===0)resetTimer();
 deadline=Date.now()+remaining;tick=setInterval(refreshTimer,100);updateClock();
};
$('reset').onclick=resetTimer;$('minutes').onchange=resetTimer;
$('prev').onclick=()=>{if(index>0){index--;render()}};
$('next').onclick=()=>{
 const s=current()?.settings||defaults;
 // New puzzle is always a fresh draw, never forward navigation.
 generate(s.level?s:{...s,level:tier(s),ops:[...new Set([...s.ops,...(tier(s)==='easy'?[]:['C'])])]});
};
$('apply').onclick=()=>{if(generate(read())){settings(false);window.scrollTo(0,0)}else $('status').scrollIntoView({block:'nearest'})};
$('hint').onclick=()=>{showHint=true;renderSolution();$('solution').scrollIntoView({block:'nearest'})};
$('step').onclick=()=>{revealed=Math.min(current().steps.length,revealed+1);renderSolution();$('solution').scrollIntoView({block:'nearest'})};
$('full').onclick=()=>{revealed=current().steps.length;renderSolution();$('solution').scrollIntoView({block:'nearest'})};
$('hide').onclick=()=>{revealed=0;showHint=false;renderSolution();window.scrollTo(0,0)};
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);status('Puzzle link copied.')}catch{status('Copy this URL from your address bar.')}};
$('project').onclick=()=>{const on=document.body.classList.toggle('projection');$('project').textContent=on?'Exit projection':'Projection mode';$('project').setAttribute('aria-pressed',String(on));if(on)settings(false);fit()};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{status('Full screen is unavailable in this browser.')}};
document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Exit full screen':'Full screen';fit()});
sync(defaults);
const q=new URLSearchParams(location.search);
const validSeed=/^\d{1,10}$/.test(q.get('seed')||'')&&+q.get('seed')<=4294967295;
if(['2','3'].includes(q.get('v'))&&validSeed){
 const old=q.get('v')==='2';const s={...(old?{course:q.get('course'),family:q.get('family')}:{level:q.get('level')}),difficulty:q.get('difficulty'),count:+q.get('count'),mode:q.get('mode'),ops:(q.get('ops')||'').split('')};
 if(!generate(s,+q.get('seed'),old)){generate(defaults);status('The shared puzzle could not be generated; a new puzzle is displayed.',true)}
}else{generate(defaults);if(q.has('seed'))status('This puzzle link is from an older or invalid generator version. A new puzzle is displayed.',true)}
