"use strict";
const E=window.CalculusEngine,$=id=>document.getElementById(id);
const symbols={D:"d/dx",I:"∫",M:"×",R:"1/f(x)",A:"+",S:"−",C:"f(g(x))"};
const frac=(n,d)=>'<span class="frac"><span>'+n+'</span><span>'+d+'</span></span>';
const pow=(b,n)=>n===1?b:b+'<sup>'+n+'</sup>';
function expr(f){
 if(!f.length)return "0";
 return f.map((a,i)=>{
  let factors=[];
  if(a.p){const p=a.p/2;factors.push(p===1?"x":pow("x",Number.isInteger(p)?p:a.p+"/2"))}
  if(a.e)factors.push(pow("e",a.e===1?"x":a.e===-1?"−x":a.e+"x"));
  if(a.t)factors.push((a.t===1?"sin":"cos")+"("+ (a.k===1?"":a.k)+"x)");
  if(a.l)factors.push(a.l===1?"ln x":pow("(ln x)",a.l));
  const coefficient=Math.abs(a.n)===1&&a.d===1&&factors.length?"":a.d===1?String(Math.abs(a.n)):frac(Math.abs(a.n),a.d);
  return (a.n<0?(i?" − ":"−"):(i?" + ":""))+coefficient+(coefficient&&factors.length?" ":"")+factors.join(" ");
 }).join("");
}
const par=f=>f.length>1||f[0]?.n<0?"("+expr(f)+")":expr(f);
function working(s){
 const [a,b]=s.inputs, x=expr(a), y=b?expr(b):"";
 let left;
 if(s.op==="D")left=frac("d","dx")+"("+x+")";
 if(s.op==="I")left="∫ ("+x+") dx";
 if(s.op==="R")left=frac("1",x);
 if(s.op==="M")left=par(a)+" × "+par(b);
 if(s.op==="A")left=par(a)+" + "+par(b);
 if(s.op==="S")left=par(a)+" − "+par(b);
 if(s.op==="C")left="f(g(x)), f(x) = "+x+", g(x) = "+y+" ⇒";
 return left+" = "+expr(s.out)+(s.op==="I"?" <small> (C = 0)</small>":"");
}
let history=[],index=-1,revealed=0,showHint=false,deadline=null,remaining=120000,tick=null;
const defaults={course:"AS",family:"mixed",difficulty:"standard",count:4,mode:"classic",ops:["D","I","M","R"]};
for(const [op,name] of Object.entries(E.OPS)){
 const label=document.createElement("label"),input=document.createElement("input");input.type="checkbox";input.value=op;input.name="operation";label.append(input,document.createTextNode(name));$("checks").append(label);
}
function sync(s){for(const k of ["course","family","difficulty","count","mode"])$(k).value=s[k];for(const el of $("checks").querySelectorAll("input"))el.checked=s.ops.includes(el.value);filterFamilies()}
function filterFamilies(){for(const o of $("family").options)o.disabled=$("course").value==="AS"&&!["mixed","polynomial","powers"].includes(o.value);if($("family").selectedOptions[0]?.disabled)$("family").value="mixed"}
$("course").onchange=filterFamilies;
function read(){return {course:$("course").value,family:$("family").value,difficulty:$("difficulty").value,count:+$("count").value,mode:$("mode").value,ops:[...$("checks").querySelectorAll("input:checked")].map(e=>e.value)}}
function current(){return history[index]}
function status(s,error=false){$("status").textContent=s;$("status").className=error?"error":""}
function renderSolution(){
 const p=current();if(!p)return;const el=$("solution");el.hidden=!revealed&&!showHint;
 let h="<h2>"+(revealed?"Worked solution":"Hint")+"</h2>";
 if(showHint&&!revealed)h+='<p>One useful intermediate function is:</p><div class="formula">'+expr(p.steps[0].out)+"</div>";
 if(revealed){for(let i=0;i<revealed;i++){const s=p.steps[i];h+='<div class="step"><div class="label">Step '+(i+1)+' · '+E.OPS[s.op]+'</div><div class="formula">'+working(s)+'</div></div>'}if(revealed===p.steps.length)h+='<p>✓ Target achieved in '+p.steps.length+' operations. Other valid routes may exist.</p>'}
 el.innerHTML=h;$("step").disabled=revealed===p.steps.length;$("full").disabled=revealed===p.steps.length;$("hide").disabled=el.hidden;
}
function render(){
 const p=current();if(!p)return;revealed=0;showHint=false;sync(p.settings);
 $("meta").textContent="Puzzle "+(index+1)+" · "+p.settings.course+" · "+p.settings.difficulty+" · "+p.settings.family;
 $("target").innerHTML=expr(p.target);$("cards").innerHTML=p.cards.map(c=>'<div class="tile formula">'+expr(c.expr)+'</div>').join("");
 $("ops").innerHTML=p.settings.ops.map(op=>'<div class="op"><div class="formula">'+symbols[op]+'</div><small>'+E.OPS[op]+'</small></div>').join("");
 $("rules").textContent=p.settings.mode==="all"?"Challenge: use every starting card to reach the target.":p.settings.mode==="efficient"?"Challenge: find the shortest route you can.":"Challenge: construct the target using the permitted operations.";
 $("prev").disabled=index===0;renderSolution();resetTimer();status("");
 const q=new URLSearchParams({v:"1",seed:String(p.seed),course:p.settings.course,family:p.settings.family,difficulty:p.settings.difficulty,count:String(p.settings.count),mode:p.settings.mode,ops:p.settings.ops.join("")});window.history.replaceState(null,"","?"+q);
}
function generate(settings,seed){
 try{const p=E.generate(seed??crypto.getRandomValues(new Uint32Array(1))[0],settings);if(!E.replay(p))throw Error("Puzzle validation failed.");history=history.slice(0,index+1);history.push(p);index++;render();return true}catch(e){status(e.message,true);return false}
}
function updateClock(){const s=Math.ceil(remaining/1000);$("clock").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function stop(){clearInterval(tick);tick=null;deadline=null;$("start").textContent="Start"}
function resetTimer(){stop();remaining=+$("minutes").value*1000;updateClock()}
$("start").onclick=()=>{if(tick){remaining=Math.max(0,deadline-Date.now());stop();updateClock();return}if(!remaining)resetTimer();deadline=Date.now()+remaining;$("start").textContent="Pause";tick=setInterval(()=>{remaining=Math.max(0,deadline-Date.now());updateClock();if(!remaining){stop();status("Time is up — reveal the solution when ready.")}},100)};
$("reset").onclick=resetTimer;$("minutes").onchange=resetTimer;
$("prev").onclick=()=>{if(index>0){index--;render()}};
$("next").onclick=()=>{if(index<history.length-1){index++;render()}else generate(current()?.settings||defaults)};
$("apply").onclick=()=>{if(generate(read()))$("settings").open=false};
$("hint").onclick=()=>{showHint=true;renderSolution()};
$("step").onclick=()=>{revealed=Math.min(current().steps.length,revealed+1);renderSolution()};
$("full").onclick=()=>{revealed=current().steps.length;renderSolution()};
$("hide").onclick=()=>{revealed=0;showHint=false;renderSolution()};
$("share").onclick=async()=>{try{await navigator.clipboard.writeText(location.href);status("Puzzle link copied.")}catch{status("Copy this URL from your address bar.")}};
$("project").onclick=()=>{const on=document.body.classList.toggle("projection");$("project").textContent=on?"Exit projection":"Projection mode"};
$("fullscreen").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{status("Full screen is unavailable in this browser.")}};
document.addEventListener("fullscreenchange",()=>{$("fullscreen").textContent=document.fullscreenElement?"Exit full screen":"Full screen"});
sync(defaults);
const q=new URLSearchParams(location.search);
if(q.get("v")==="1"&&/^\d{1,10}$/.test(q.get("seed")||"")){
 const s={course:q.get("course"),family:q.get("family"),difficulty:q.get("difficulty"),count:+q.get("count"),mode:q.get("mode"),ops:(q.get("ops")||"").split("")};
 if(!generate(s,+q.get("seed")))generate(defaults);
}else generate(defaults);
