{
const DN=["Neděle","Pondělí","Úterý","Středa","Čtvrtek","Pátek","Sobota"];
const DS=["Ne","Po","Út","St","Čt","Pá","So"];
const KEYS=["sun","mon","tue","wed","thu","fri","sat"];
const SPORT={swim:["Plavání","var(--swim)"],bike:["Kolo","var(--bike)"],run:["Běh","var(--run)"],strength:["Posilovna","var(--str)"],football:["Fotbal","#d9a400"],fixed:["Pevný bod","var(--fix)"],rest:["Regenerace","var(--rest)"],other:["Ostatní","var(--lake)"]};
const st={plan:null,done:{},sel:null};
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const fromIso=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const monday=d=>addD(d,-((d.getDay()+6)%7));
const fmt=v=>Math.floor(v/60)+":"+pad(v%60);
let todayIso=iso(new Date());
st.sel=todayIso;

const ls={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
st.done=ls.get("done",{});
st.plan=ls.get("plan",null);

function sessionsFor(ds){
  if(!st.plan)return[];
  const ov=(st.plan.days||{})[ds];
  let list;
  if(Array.isArray(ov))list=ov;
  else if(ov&&Array.isArray(ov.sessions))list=ov.sessions;
  else{const t=(st.plan.template||{})[KEYS[fromIso(ds).getDay()]];list=Array.isArray(t)?t:[]}
  return list.filter(s=>s&&(!s.from||ds>=s.from)&&(!s.until||ds<=s.until))
    .slice().sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
}
const doneOf=(ds,id)=>((st.done[ds]||{})[id])||null;
const checkable=s=>s.sport!=="fixed";

function renderHead(){
  const d=fromIso(st.sel),meta=(st.plan&&st.plan.meta)||{};
  $("dayTitle").textContent=st.sel===todayIso?"Dnes · "+DN[d.getDay()]:DN[d.getDay()];
  const ov=st.plan&&st.plan.days&&st.plan.days[st.sel];
  $("daySub").textContent=d.getDate()+". "+(d.getMonth()+1)+". "+d.getFullYear()+(ov&&ov.note?" · "+ov.note:"");
  const ph=(meta.phases||[]).find(p=>st.sel>=p.s&&st.sel<=p.e);
  $("phase").textContent=ph?ph.n+" · "+ph.h:"Road to Klagenfurt";
  const w=Math.ceil((fromIso(meta.raceDate||"2027-06-13")-fromIso(todayIso))/6048e5);
  $("togo").textContent=w>=0?w+" týdnů do "+(meta.raceShort||"závodu"):"";
  const m=monday(d);let h="";
  for(let i=0;i<7;i++){
    const x=addD(m,i),xs=iso(x),ss=sessionsFor(xs).filter(checkable),dn=ss.filter(s=>(doneOf(xs,s.id)||{}).done).length;
    const pct=ss.length?Math.round(dn/ss.length*100):0;
    h+=`<button class="d${xs===st.sel?" sel":""}${xs===todayIso?" today":""}" data-d="${xs}" aria-label="${DN[x.getDay()]} ${x.getDate()}. ${x.getMonth()+1}."><small>${DS[x.getDay()]}</small><b>${x.getDate()}</b><span class="bar"><i style="width:${pct}%"></i></span></button>`;
  }
  $("days").innerHTML=h;
}

function renderList(){
  const m=st.plan&&st.plan.meta&&st.plan.meta.message;
  $("msg").innerHTML=m?`<div class="msg"><b>Od trenéra</b>${esc(m)}</div>`:"";
  if(!st.plan){$("list").innerHTML='<div class="empty">Načítám plán…</div>';return}
  const ss=sessionsFor(st.sel);
  if(!ss.length){$("list").innerHTML='<div class="empty">Na tento den nic není — volno a regenerace.</div>';return}
  $("list").innerHTML=ss.map(s=>{
    const sp=SPORT[s.sport]||SPORT.other,dn=doneOf(st.sel,s.id),isD=dn&&dn.done,fx=!checkable(s),t=String(s.time||"").split("–");
    const steps=Array.isArray(s.steps)&&s.steps.length?`<ol class="steps">${s.steps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>`:"";
    const rpe=[1,2,3,4,5,6,7,8,9,10].map(n=>`<button data-rpe="${n}" class="${dn&&dn.rpe===n?"on":""}" aria-label="RPE ${n}">${n}</button>`).join("");
    return `<article class="s${fx?" fixed":""}${isD?" done":""}" style="--c:${sp[1]}" data-id="${esc(s.id)}">
      <div class="hd"><div class="tm">${esc(t[0])}<small>${s.min?esc(s.min)+" min":esc(t[1]||"")}</small></div>
      <div class="hb"><span class="tag">${esc(sp[0])}</span><h3 class="ttl">${esc(s.title)}</h3>${s.target?`<div class="tgt">${esc(s.target)}</div>`:""}</div>
      ${fx?"":`<button class="chk" data-chk aria-pressed="${isD?"true":"false"}" aria-label="Označit jako hotové"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>`}</div>
      ${steps}${s.note?`<div class="note">${esc(s.note)}</div>`:""}
      ${fx?"":`<div class="fb"><label>Jak těžké to bylo? (RPE 1–10)</label><div class="rpe">${rpe}</div><label for="n-${esc(s.id)}">Poznámka pro trenéra</label><input id="n-${esc(s.id)}" data-note placeholder="např. těžké nohy, zkrátil jsem o 10 min" value="${esc(dn&&dn.note||"")}"></div>`}
    </article>`}).join("");
}

function weekData(){
  const m=monday(fromIso(st.sel)),agg={},rows=[];let pT=0,dT=0;
  for(let i=0;i<7;i++){const x=addD(m,i),xs=iso(x);sessionsFor(xs).filter(checkable).forEach(s=>{
    const k=SPORT[s.sport]?s.sport:"other",mm=Number(s.min)||0,dn=doneOf(xs,s.id);
    agg[k]=agg[k]||{p:0,d:0};agg[k].p+=mm;pT+=mm;if(dn&&dn.done){agg[k].d+=mm;dT+=mm}
    rows.push({x,s,dn})})}
  return{m,agg,rows,pT,dT};
}
function renderSum(){
  const{m,agg,pT,dT}=weekData();
  $("sumTitle").textContent=iso(m)===iso(monday(fromIso(todayIso)))?"Tento týden":"Týden od "+m.getDate()+". "+(m.getMonth()+1)+".";
  const rows=Object.keys(agg).map(k=>{const a=agg[k],sp=SPORT[k];return `<div class="row" style="--c:${sp[1]}"><span>${sp[0]}</span><span class="tr"><i style="width:${a.p?Math.round(a.d/a.p*100):0}%"></i></span><span>${fmt(a.d)} / ${fmt(a.p)} h</span></div>`}).join("");
  $("sum").innerHTML=rows?rows+`<div class="tot"><span>Celkem odjeto</span><span>${fmt(dT)} / ${fmt(pT)} h</span></div>`:'<div class="empty" style="border:0;padding:8px">Žádné tréninky v plánu.</div>';
}
function render(){renderHead();renderList();renderSum();
  const u=st.plan&&st.plan.meta&&st.plan.meta.updated;$("upd").textContent=u?"Plán naposledy upraven "+u+".":"";}

function saveDone(ds,id,patch){
  st.done[ds]=st.done[ds]||{};
  st.done[ds][id]=Object.assign({},st.done[ds][id]||{},patch);
  ls.set("done",st.done);render();
}

function weekReport(){
  const{m,rows,pT,dT}=weekData();
  let t="Týden od "+m.getDate()+". "+(m.getMonth()+1)+". "+m.getFullYear()+" — odjeto "+fmt(dT)+" z "+fmt(pT)+" h\n";
  rows.forEach(r=>{const d=r.dn||{};t+=(d.done?"✔ ":"✘ ")+DS[r.x.getDay()]+" "+r.s.title+(r.s.min?" ("+r.s.min+"')":"")+(d.rpe?" · RPE "+d.rpe:"")+(d.note?" · "+d.note:"")+"\n"});
  return t;
}
$("copy").addEventListener("click",async()=>{
  const t=weekReport();
  try{await navigator.clipboard.writeText(t);$("status").textContent="Zkopírováno — vlož to Claudovi do chatu."}
  catch(e){$("report").value=t;$("report").hidden=false;$("report").select();$("status").textContent="Označ text a zkopíruj ho ručně."}
});

$("days").addEventListener("click",e=>{const b=e.target.closest("[data-d]");if(!b)return;st.sel=b.dataset.d;render()});
$("prev").addEventListener("click",()=>{st.sel=iso(addD(fromIso(st.sel),-7));render()});
$("next").addEventListener("click",()=>{st.sel=iso(addD(fromIso(st.sel),7));render()});
$("list").addEventListener("click",e=>{
  const card=e.target.closest("article[data-id]");if(!card)return;const id=card.dataset.id;
  if(e.target.closest("[data-chk]")){saveDone(st.sel,id,{done:!(doneOf(st.sel,id)||{}).done})}
  const r=e.target.closest("[data-rpe]");if(r)saveDone(st.sel,id,{rpe:Number(r.dataset.rpe)});
});
$("list").addEventListener("change",e=>{if(!e.target.matches("[data-note]"))return;const card=e.target.closest("article[data-id]");
  const v=e.target.value.trim().slice(0,300);if(((doneOf(st.sel,card.dataset.id)||{}).note||"")!==v)saveDone(st.sel,card.dataset.id,{note:v})});

async function loadPlan(){
  try{
    const r=await fetch("plan.json?t="+Date.now(),{cache:"no-store"});
    if(!r.ok)throw new Error(r.status);
    st.plan=await r.json();ls.set("plan",st.plan);$("status").textContent="";
  }catch(e){$("status").textContent=st.plan?"Jsi offline — ukazuju poslední stažený plán.":"Plán se nepodařilo stáhnout. Zkontroluj internet."}
  render();
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){const n=iso(new Date());if(n!==todayIso){if(st.sel===todayIso)st.sel=n;todayIso=n}loadPlan()}});
render();loadPlan();
if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js").catch(()=>{})}
}
