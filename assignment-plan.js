/* V81: School Course — "Planned Assignment".
   A third choice in New Assignment → Assignment Personalization:
     1. the teacher writes HOW MANY questions are wanted from each chapter (rows) and each cognitive level,
        difficulty, question type or marks (columns);
     2. the program selects them from the School Question Bank;
     3. the teacher checks the list and can change, choose, add, remove, keep or move questions;
     4. Save & Assign saves exactly this list (through the normal saveAssignment()).
   No SQL is needed. Loaded by main.html after assignment-schedule.js. */
(function(){
'use strict';
const root=window,$=id=>document.getElementById(id);
const E=v=>typeof esc==='function'?esc(v==null?'':String(v)):String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const say=m=>(typeof notify==='function'?notify(m):alert(m));
const norm=v=>String(v??'').trim().toLowerCase(),code=c=>String(c.chapter_code||c.chapter_number||'');
const typeName={MCQ:'MCQ',TF:'True / False',ONEWORD:'One word',FIB:'Fill in the blanks'};
const typeOf=q=>asqbTypeKey(q);
/* columns of the plan */
const BASIS={
  level:{name:'Cognitive level',cols:['Knowledge','Understanding','Application','HOTS'],of:q=>q.cognitive_level||''},
  difficulty:{name:'Difficulty',cols:['Easy','Medium','Hard'],of:q=>q.difficulty||''},
  type:{name:'Question type',cols:['MCQ','TF','ONEWORD','FIB'],label:k=>typeName[k],of:typeOf},
  marks:{name:'Marks',cols:null,label:k=>k+(k==='1'?' mark':' marks'),of:q=>String(q.marks??'')}
};
const ANY='*';
const fresh=()=>({basis:'level',medium:'',lang:'SW',source:'',diff:{Easy:true,Medium:true,Hard:true},onlyMcq:false,sub:false,avoid:true,order:'chapter',plan:{},list:[],ms:0,loaded:false,subject:''});
let P=fresh();
let Q=[],CH=[];                                   // question bank and chapters
const QM=new Map(),CM=new Map(),DET=new Map();    // by id; DET = options and pictures of a question
let given=new Set(),givenKey=null;

const isPlan=()=>{try{return !!schoolTeacherMode&&document.querySelector('input[name="schoolAssignmentMode"]:checked')?.value==='planned'}catch(_){return false}};

/* ---------- 1. the third choice on the New Assignment screen ---------- */
function inject(){
  const ad=document.querySelector('input[name="schoolAssignmentMode"][value="adaptive"]');
  if(!ad||document.querySelector('input[name="schoolAssignmentMode"][value="planned"]'))return;
  const l=document.createElement('label');
  l.innerHTML='<input type="radio" name="schoolAssignmentMode" value="planned" style="width:auto;margin-right:8px">Planned Assignment — fixed number of questions from each chapter, cognitive level, etc.; check and change the questions before assigning';
  ad.closest('label').insertAdjacentElement('afterend',l);
  P=fresh();
}
new MutationObserver(()=>{try{inject()}catch(_){}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('change',e=>{
  const t=e.target;if(!t)return;
  if(t.name==='schoolAssignmentMode'){try{if(t.value==='planned')toggleAdaptiveAssignmentFields()}catch(_){}showMode()}
  else if(t.id==='asub'&&isPlan())loadPlan();
});
function showMode(){
  const on=isPlan(),qs=$('qs'),builder=$('assignmentSchoolQbBuilder');if(!builder)return;
  const card=builder.parentElement;let box=$('apPanel');
  if(!box){box=document.createElement('div');box.id='apPanel';card.appendChild(box)}
  [...card.children].forEach(c=>{if(c===box||c.tagName==='H3')return;
    if(on){if(c.dataset.apOld===undefined){c.dataset.apOld=c.style.display;c.style.display='none'}}
    else if(c.dataset.apOld!==undefined){c.style.display=c.dataset.apOld;delete c.dataset.apOld}});
  [qs,qs?.previousElementSibling].forEach(x=>{if(x&&x!==card)x.style.display=on?'none':''});
  box.style.display=on?'':'none';
  if(on)loadPlan();
  else if(box.dataset.used){ // the other types start with their own selection
    delete box.dataset.used;assignmentSchoolQbSelected=null;assignmentSchoolQbQuestions=[];assignmentSchoolQbMedium='';root.assignmentSchoolQbTypeMode='AUTO';root.assignmentSchoolQbSource='';
    if(document.querySelector('input[name="schoolAssignmentMode"]:checked')?.value==='adaptive'&&!builder.innerHTML)openSchoolAssignmentQbBuilder();
  }
}

/* ---------- 2. loading ---------- */
async function loadPlan(){
  const box=$('apPanel');if(!box)return;
  const sid=$('asub')?.value||'',sub=(schoolSubjects||[]).find(x=>String(x.id)===String(sid));
  if(!sub){box.innerHTML='<div class="notice"><b>Select the Subject above first.</b> The chapters of that subject will be shown here.</div>';return}
  box.innerHTML='<div class="muted">Loading the School Question Bank…</div>';
  try{
    if(!P.loaded){
      const [a,b]=await Promise.all([
        sbFetchAll(()=>sb.from('school_question_bank_questions').select('*').eq('teacher_id',current.id).eq('course_type','SCHOOL')),
        sbFetchAll(()=>sb.from('school_question_bank_chapters').select('*').eq('teacher_id',current.id))]);
      if(a.error||b.error)throw a.error||b.error;
      Q=a.data||[];CH=b.data||[];QM.clear();CM.clear();DET.clear();Q.forEach(q=>QM.set(q.id,q));CH.forEach(c=>CM.set(c.id,c));P.loaded=true;givenKey=null;
    }
    if(P.subject!==sid){P.subject=sid;P.plan={};P.list=[];P.ms=0;P.medium='';setSelected()}
    setGlobals(sub);
    if(!P.medium){const n={};Q.filter(q=>assignmentSchoolQbSubjectMatches(q)).forEach(q=>{const m=mediumOf(q);n[m]=(n[m]||0)+1});P.medium=Object.entries(n).sort((x,y)=>y[1]-x[1])[0]?.[0]||'ENGLISH';langFor();setGlobals(sub)}
    draw();
  }catch(e){box.innerHTML=`<div class="notice">Could not load the School Question Bank: ${E(e.message||e)}</div>`}
}
const mediumOf=q=>{const m=norm(q.medium).toUpperCase();return m==='ENGLISH'||m==='ASSAMESE'?m:'BOTH'};
const langFor=()=>{P.lang=P.medium==='ENGLISH'?'EN':P.medium==='ASSAMESE'?'AS':'SW'};
/* the shared filters of the existing builder are used, so that both screens give the same questions */
function setGlobals(sub){
  assignmentSchoolQbMode='SCHOOL';assignmentSchoolQbQuestions=Q;assignmentSchoolQbChapters=CH;assignmentSchoolQbSubject=sub?.id||P.subject;
  assignmentSchoolQbSubjectName=sub?.name||assignmentSchoolQbSubjectName;assignmentSchoolQbMedium=P.medium;assignmentSchoolQbLessons=new Set();
  root.assignmentSchoolQbTypeMode=P.onlyMcq?'MCQ':'AUTO';root.assignmentSchoolQbSource=P.source;
}
function pool(){ // every question that may be used with the chosen filters
  return assignmentSchoolQbBaseFiltered().filter(q=>!DET.get(q.id)?.bad&&(P.diff[q.difficulty||'Medium']!==false));
}
const byCode=(a,b)=>code(a).localeCompare(code(b),undefined,{numeric:true});
function rowOf(q){ // the plan row of a question: main chapter, or the subchapter itself
  let c=CM.get(q.chapter_id);if(!c)return '';
  if(!P.sub)for(let g=0;g<20&&c.parent_chapter_id&&CM.has(c.parent_chapter_id);g++)c=CM.get(c.parent_chapter_id);
  return c.id;
}
const pathOf=c=>{const p=[];for(let g=0;c&&g<20;g++){p.unshift(c);c=CM.get(c.parent_chapter_id)}return p.map(code).join(' › ')};
const chapterName=q=>{const c=CM.get(q.chapter_id);return c?`${code(c)}. ${c.chapter_name}`:'No chapter'};
function cols(qs){const B=BASIS[P.basis];return B.cols||[...new Set(qs.map(B.of).filter(Boolean))].sort((a,b)=>a-b)}
const colName=k=>k===ANY?'Any':BASIS[P.basis].label?BASIS[P.basis].label(k):k;
const cellKey=(r,k)=>r+'|'+k,want=(r,k)=>Number(P.plan[cellKey(r,k)])||0;
function table(){
  const qs=pool(),C=cols(qs),n={},rows=new Map();
  qs.forEach(q=>{const r=rowOf(q);if(!r)return;rows.set(r,CM.get(r));const k=BASIS[P.basis].of(q);n[cellKey(r,k)]=(n[cellKey(r,k)]||0)+1;n[cellKey(r,ANY)]=(n[cellKey(r,ANY)]||0)+1});
  const R=[...rows.values()].sort((a,b)=>P.sub?pathOf(a).localeCompare(pathOf(b),undefined,{numeric:true}):byCode(a,b));
  return {qs,C:[...C,ANY],n,R};
}
const planTotal=()=>Object.values(P.plan).reduce((a,b)=>a+(Number(b)||0),0);

/* ---------- 3. the plan ---------- */
function draw(){
  const box=$('apPanel');if(!box)return;const T=table();
  /* numbers of rows or columns that are no longer shown must not stay in the plan */
  const live=new Set(T.R.flatMap(r=>T.C.map(k=>cellKey(r.id,k))));Object.keys(P.plan).forEach(k=>{if(!live.has(k))delete P.plan[k]});
  const sel=(id,v,opts)=>`<select id="${id}" onchange="apSet('${id}',this.value)">${opts.map(([a,b])=>`<option value="${a}" ${a===v?'selected':''}>${b}</option>`).join('')}</select>`,tick=(id,on,t)=>`<label style="display:flex;gap:7px;align-items:center;font-weight:400;margin:0"><input id="${id}" type="checkbox" style="width:auto;margin:0" ${on?'checked':''} onchange="apSet('${id}',this.checked)">${t}</label>`;
  const saved=plans();
  box.innerHTML=`${modelCard()}<div class="card" style="border:2px solid #0f766e;background:#f0fdfa;margin:0"><h3 style="margin:0">📋 Step 1: Plan</h3><p class="small muted" style="margin:4px 0 10px">Write how many questions you want in each box. The small number shows how many questions are available.</p>
  <div class="grid"><div><label>Columns show</label>${sel('apBasis',P.basis,Object.entries(BASIS).map(([k,b])=>[k,b.name]))}</div><div><label>Medium</label>${sel('apMedium',P.medium,[['BOTH','English + Assamese'],['ENGLISH','English'],['ASSAMESE','Assamese']])}</div>
  <div><label>Language for students</label>${sel('apLang',P.lang,P.medium==='BOTH'?[['SW','Both, student can switch'],['EN','English'],['AS','Assamese'],['BOTH','Both together']]:P.medium==='ENGLISH'?[['EN','English']]:[['AS','Assamese']])}</div>
  <div><label>Question source</label>${sel('apSource',P.source,[['','All questions (without OLD)'],['PYQ','PYQ only'],['SIMILAR','Similar PYQ only'],['PYQ_SIMILAR','PYQ and Similar PYQ'],['ALL_OLD','All questions with OLD'],['OLD','OLD questions only']])}</div></div>
  <div style="display:flex;gap:8px 18px;flex-wrap:wrap;margin:10px 0">${P.basis==='difficulty'?'':['Easy','Medium','Hard'].map(d=>tick('apDiff_'+d,P.diff[d],d)).join('')}${tick('apOnlyMcq',P.onlyMcq,'MCQ only')}${tick('apSub',P.sub,'Show subchapters separately')}${tick('apAvoid',P.avoid,'Avoid questions already given to these students')}</div>
  ${T.R.length?`<div class="actions" style="align-items:center;margin:0 0 8px"><span class="small">Total</span><input id="apFill" type="number" min="1" value="${planTotal()||20}" style="width:84px;margin:0"><button type="button" class="secondary" onclick="apDivide()">Divide equally</button><button type="button" class="secondary" onclick="apClear()">Clear the plan</button>
    ${saved.length?`<select id="apSaved" style="width:auto;margin:0"><option value="">My saved plans…</option>${saved.map((x,i)=>`<option value="${i}">${E(x.name)}</option>`).join('')}</select><button type="button" class="secondary" onclick="apLoadPlan()">Use</button><button type="button" class="secondary" onclick="apDeletePlan()">Delete</button>`:''}<button type="button" class="secondary" onclick="apSavePlan()">💾 Save this plan</button></div>
  <div style="overflow:auto"><table style="width:100%;border-collapse:collapse;background:#fff"><thead><tr><th style="text-align:left;padding:6px 8px">Chapter</th>${T.C.map(k=>`<th style="padding:6px 8px">${E(colName(k))}</th>`).join('')}<th style="padding:6px 8px">Total</th></tr></thead><tbody>
  <tr style="background:#ecfeff"><td style="padding:5px 8px"><b>Same for every chapter</b></td>${T.C.map(k=>`<td style="text-align:center;padding:5px"><input type="number" min="0" placeholder="–" style="width:62px;margin:0;text-align:center" onchange="apAll('${E(k)}',this.value)" aria-label="Every chapter, ${E(colName(k))}"></td>`).join('')}<td></td></tr>
  ${T.R.map(r=>`<tr style="border-top:1px solid #e2e8f0"><td style="padding:5px 8px">${E(P.sub?pathOf(r):code(r))}. ${E(r.chapter_name)}</td>${T.C.map(k=>{const a=T.n[cellKey(r.id,k)]||0;return `<td style="text-align:center;padding:5px"><input type="number" min="0" max="${a}" data-r="${r.id}" data-k="${E(k)}" value="${want(r.id,k)||''}" ${a?'':'disabled'} style="width:62px;margin:0;text-align:center" oninput="apCell(this)" onchange="apRefresh()" aria-label="${E(r.chapter_name)}, ${E(colName(k))}"><div class="small muted">${a?'of '+a:'none'}</div></td>`}).join('')}<td style="text-align:center;font-weight:700" id="apR_${r.id}"></td></tr>`).join('')}
  </tbody><tfoot><tr style="border-top:2px solid #94a3b8"><td style="padding:6px 8px"><b>Total</b></td>${T.C.map(k=>`<td style="text-align:center;font-weight:700" data-tot="${E(k)}"></td>`).join('')}<td style="text-align:center;font-weight:700;font-size:18px" id="apTot"></td></tr></tfoot></table></div>
  <div class="small muted" style="margin-top:4px"><b>Any</b> = from this chapter, whatever the ${E(BASIS[P.basis].name.toLowerCase())}. These are added to the other boxes of the row.</div>
  <div id="apWarn" class="small" style="color:#b91c1c;margin-top:4px"></div>
  <div class="actions" style="margin-top:10px;align-items:center"><button type="button" id="apGo" onclick="apSelect()" style="font-weight:700">🎲 Select the questions</button><label style="margin:0">Order</label>${sel('apOrder',P.order,[['chapter','Chapter by chapter'],['easy','Easy to hard'],['mixed','Mixed']]).replace('<select','<select style="width:auto;margin:0"')}<span id="apMsg" class="small"></span></div>`:`<div class="notice">No online question is available for this subject with these choices. Try another Medium or Question source.</div>`}
  </div><div id="apList"></div>`;
  box.dataset.used='1';totals();drawList();
}
function totals(){
  const T=table(),warn=[];if(!$('apTot'))return;
  T.R.forEach(r=>{let s=0,spec=0;T.C.forEach(k=>{const w=want(r.id,k),a=T.n[cellKey(r.id,k)]||0;s+=w;if(k!==ANY)spec+=w;if(w>a)warn.push(`${code(r)}. ${r.chapter_name}, ${colName(k)}: only ${a}`)});
    if(want(r.id,ANY)&&s>(T.n[cellKey(r.id,ANY)]||0)&&want(r.id,ANY)<=(T.n[cellKey(r.id,ANY)]||0))warn.push(`${code(r)}. ${r.chapter_name}: only ${T.n[cellKey(r.id,ANY)]} in all`);
    const e=$('apR_'+r.id);if(e)e.textContent=s||''});
  document.querySelectorAll('#apPanel [data-tot]').forEach(e=>{e.textContent=T.R.reduce((a,r)=>a+want(r.id,e.dataset.tot),0)||''});
  $('apTot').textContent=planTotal();$('apWarn').textContent=warn.length?'More than available: '+warn.slice(0,6).join('; ')+(warn.length>6?' …':''):'';
}
root.apCell=function(i){const v=Math.max(0,Math.floor(Number(i.value)||0));const k=cellKey(i.dataset.r,i.dataset.k);if(v)P.plan[k]=v;else delete P.plan[k];totals()};
root.apRefresh=function(){if(P.list.length)drawList()};
root.apAll=function(k,v){const T=table(),n=Math.max(0,Math.floor(Number(v)||0));T.R.forEach(r=>{const x=Math.min(n,T.n[cellKey(r.id,k)]||0);if(x)P.plan[cellKey(r.id,k)]=x;else delete P.plan[cellKey(r.id,k)]});draw()};
root.apClear=function(){P.plan={};draw()};
root.apDivide=function(){ // one question at a time: every chapter in turn, and every column in turn
  const total=Math.floor(Number($('apFill')?.value)||0);if(total<1)return say('Write the total number of questions.');
  const T=table(),C=T.C.filter(k=>k!==ANY),plan={},rowN=new Map(),colN=new Map();let left=total;
  while(left>0){
    let best=null;
    T.R.forEach((r,ri)=>C.forEach((k,ci)=>{const key=cellKey(r.id,k);if((plan[key]||0)>=(T.n[key]||0))return;
      const s=[rowN.get(r.id)||0,plan[key]||0,colN.get(k)||0,ri,(ci+ri)%C.length];if(!best||cmp(s,best.s)<0)best={s,key,r:r.id,k}}));
    if(!best)break;plan[best.key]=(plan[best.key]||0)+1;rowN.set(best.r,(rowN.get(best.r)||0)+1);colN.set(best.k,(colN.get(best.k)||0)+1);left--;
  }
  P.plan=plan;draw();if(left)say(`Only ${total-left} questions are available with these choices.`);
};
const cmp=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0};
root.apSet=function(id,v){
  if(id==='apBasis'){P.basis=v;P.plan={}}else if(id==='apMedium'){P.medium=v;langFor();P.list=[];P.ms=0}else if(id==='apLang')P.lang=v;else if(id==='apSource')P.source=v;else if(id==='apOnlyMcq')P.onlyMcq=v;
  else if(id==='apSub'){P.sub=v;P.plan={}}else if(id==='apAvoid')P.avoid=v;else if(id==='apOrder'){P.order=v;if(P.list.length){sortList();setSelected();drawList()}return}else if(id.startsWith('apDiff_'))P.diff[id.slice(7)]=v;
  setGlobals((schoolSubjects||[]).find(x=>String(x.id)===String(P.subject)));setSelected();draw();
};
/* saved plans: kept in this browser only */
const PK=()=>'skh_assignment_plans_'+(current?.id||'')+'_'+P.subject;
function plans(){try{return JSON.parse(localStorage.getItem(PK())||'[]')}catch(_){return []}}
const storePlans=l=>{try{localStorage.setItem(PK(),JSON.stringify(l));return true}catch(_){say('This browser did not allow saving the plan.');return false}};
root.apSavePlan=function(){if(!planTotal())return say('Write the numbers first.');const name=(prompt('Name of this plan','Plan '+(plans().length+1))||'').trim();if(!name)return;const l=plans().filter(x=>x.name!==name);l.push({name,basis:P.basis,sub:P.sub,plan:{...P.plan}});if(storePlans(l)){draw();say('Plan saved in this browser.')}};
root.apLoadPlan=function(){const x=plans()[$('apSaved')?.value];if(!x||$('apSaved').value==='')return say('Choose a saved plan.');P.basis=x.basis;P.sub=!!x.sub;P.plan={...x.plan};draw()};
root.apDeletePlan=function(){const i=$('apSaved')?.value;if(i===''||i==null)return say('Choose a saved plan.');const l=plans();if(!confirm(`Delete the plan “${l[i].name}”?`))return;l.splice(i,1);if(storePlans(l))draw()};

/* ---------- V83: Model Set — all questions of one set in their fixed order ----------
   A question belongs to a set when its Textbook_Reference starts with "Model MCQ Set 3 - Q17". */
const msRef=q=>{const m=/^\s*Model\s+MCQ\s+Set\s*(\d+)\s*[-–—:]\s*Q\s*(\d+)/i.exec(String(q.textbook_reference||''));return m?{set:+m[1],no:+m[2]}:null};
function modelSets(){ // Map: set number -> Map(question number -> newest copy)
  const S=new Map();Q.filter(q=>String(q.subject_id||'')===String(P.subject)).forEach(q=>{const r=msRef(q);if(!r)return;if(!S.has(r.set))S.set(r.set,new Map());const m=S.get(r.set),o=m.get(r.no);if(!o||String(q.created_at||'')>String(o.created_at||''))m.set(r.no,q)});
  return new Map([...S].sort((a,b)=>a[0]-b[0]));
}
function modelCard(){
  const S=modelSets();if(!S.size)return '';
  return `<div class="card" style="border:2px solid #7c3aed;background:#faf5ff;margin:0 0 12px"><h3 style="margin:0">🎯 Model Set</h3><p class="small muted" style="margin:4px 0 8px">Give a complete model set. No plan is needed. These questions are not used in any other assignment.</p><div class="actions" style="align-items:center;margin:0"><select id="apModel" style="width:auto;margin:0">${[...S].map(([n,m])=>`<option value="${n}" ${n===P.ms?'selected':''}>Set ${n} (${m.size} questions)</option>`).join('')}</select><button type="button" id="apModelGo" onclick="apUseModel()">Use this set</button><span id="apModelMsg" class="small"></span></div>
  ${S.size>1?`<div style="border-top:1px dashed #c4b5fd;margin-top:12px;padding-top:12px"><b>All ${S.size} sets together</b><p class="small muted" style="margin:4px 0 8px">Makes one assignment from each set and gives all of them to the students selected on this page. The number is added to the Title you write above: Title ${[...S.keys()][0]}, Title ${[...S.keys()][1]} and so on.</p>
  <label for="apAllDesc">Description (# becomes the set number)</label><input id="apAllDesc" value="${E(P.allDesc??ALL_DESC)}" onchange="apAllDescSet(this.value)">
  <label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;margin:10px 0 0"><input id="apAllSeq" type="checkbox" style="width:auto;margin:3px 0 0" ${P.seq===false?'':'checked'} onchange="apAllSeqSet(this.checked)"><span><b>Open one by one</b><br><span class="small muted">Each student gets the next set only after submitting the one before it. Any score counts.</span></span></label>
  <button type="button" id="apAllGo" onclick="apAssignAll()" style="background:#7c3aed;font-weight:700;margin-top:8px">🚀 Build and assign all ${S.size} sets</button></div>`:''}</div>`;
}
root.apUseModel=async function(){
  const n=Number($('apModel')?.value),m=modelSets().get(n);if(!m)return say('Choose a model set.');
  const b=$('apModelGo');b.disabled=true;$('apModelMsg').textContent='Loading…';
  try{
    const qs=[...m].sort((a,b)=>a[0]-b[0]).map(x=>x[1]),size=Math.max(...[...modelSets().values()].map(x=>Math.max(...x.keys()))),miss=[];for(let i=1;i<=size;i++)if(!m.has(i))miss.push(i);
    await details(qs.map(q=>q.id));
    const bad=qs.filter(q=>DET.get(q.id).bad).map(q=>msRef(q).no);
    if((miss.length||bad.length)&&!confirm(`Set ${n} is not complete.${miss.length?`\nNot in the Question Bank: Q${miss.join(', ')}.`:''}${bad.length?`\nNo options or answer: Q${bad.join(', ')}.`:''}\n\nUse the other questions?`))return;
    const count={};qs.forEach(q=>{const k=mediumOf(q);count[k]=(count[k]||0)+1});const med=Object.entries(count).sort((x,y)=>y[1]-x[1])[0][0];
    if(med!==P.medium){P.medium=med;langFor()}
    P.plan={};P.ms=n;P.list=qs.filter(q=>!DET.get(q.id).bad).map(q=>({id:q.id,r:rowOf(q),k:ANY,keep:false}));
    setGlobals((schoolSubjects||[]).find(x=>String(x.id)===String(P.subject)));setSelected();draw();
    const t=$('at');if(t&&(!t.value.trim()||/^Model MCQ Assignment \d+$/.test(t.value.trim())))t.value=`Model MCQ Assignment ${n}`;
    $('apList').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){say('Could not load the model set: '+(e.message||e))}finally{if($('apModelGo'))$('apModelGo').disabled=false;if($('apModelMsg'))$('apModelMsg').textContent=''}
};

/* ---------- V84: every model set as its own assignment, with one button ----------
   Each set is saved by the normal saveAssignment(), so the time, result and language choices of this page apply to all of them.
   A student who already has an assignment with the same title is left out, so pressing the button again never gives a set twice. */
const ALL_DESC='Model Question Set No. # for the coming HSLC Exam 2027';
root.apAllDescSet=v=>{P.allDesc=v};root.apAllSeqSet=v=>{P.seq=v};
async function alreadyGiven(titles){ // Map: title -> Map(assignment id -> Set of student ids who have it)
  const out=new Map(titles.map(t=>[t,new Map()]));
  const {data,error}=await sb.from('assignments').select('id,title').eq('created_by',current.id).in('title',titles);if(error)throw error;
  const title=new Map((data||[]).map(a=>[a.id,a.title])),ids=[...title.keys()];(data||[]).forEach(a=>out.get(a.title).set(a.id,new Set()));
  for(let i=0;i<ids.length;i+=60)for(let from=0;;from+=1000){
    const {data:l,error:e}=await sb.from('assignment_students').select('assignment_id,student_id').in('assignment_id',ids.slice(i,i+60)).order('assignment_id').order('student_id').range(from,from+999);
    if(e)throw e;(l||[]).forEach(x=>out.get(title.get(x.assignment_id)).get(x.assignment_id).add(x.student_id));if(!l||l.length<1000)break}
  return out;
}
/* V85: set n opens after set n-1. unlock_after of a set = every assignment made from the set before it (a student has only one of them). */
async function link(sets,people,have){
  for(let i=1;i<sets.length;i++){
    const before=[...have.get(sets[i-1].title).keys()],mine=[...have.get(sets[i].title)].filter(([,who])=>people.studentIds.some(id=>who.has(id))).map(x=>x[0]);
    if(!before.length||!mine.length)continue;
    const {error}=await sb.from('assignments').update({unlock_after:before}).in('id',mine).eq('created_by',current.id);if(error)throw error;
  }
}
const SEQ_SQL='“Open one by one” needs a small database step first: run sql/V85_OPEN_ONE_BY_ONE.sql once in the Supabase SQL Editor. Or remove the tick to open all sets together.';
function allBox(html){
  let o=$('apAllBox');if(!o){o=document.createElement('div');o.id='apAllBox';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.65);display:flex;align-items:center;justify-content:center;padding:16px';document.body.appendChild(o)}
  o.innerHTML=`<div style="background:#fff;border-radius:14px;padding:20px;max-width:560px;width:100%;max-height:90vh;overflow:auto">${html}</div>`;return o;
}
root.apAllClose=()=>$('apAllBox')?.remove();
let allRunning=false;
root.apAssignAll=async function(){
  if(allRunning)return;
  const S=modelSets(),title=($('at')?.value||'').trim().replace(/^(Model MCQ Assignment) \d+$/,'$1');
  if(!title){say('Write the Title first. The numbers are added to it by themselves.');$('at')?.focus();return}
  if((document.querySelector('input[name="assignmentType"]:checked')?.value||'video')==='video')return say('Choose “Without Video” at the top first.');
  const text=($('apAllDesc')?.value||'').trim(),seq=!!$('apAllSeq')?.checked;
  allRunning=true;const btn=$('apAllGo');if(btn)btn.disabled=true;
  const real={from:sb.from,notify:root.notify,home:root.teacherHome,who:root.getNewAssignmentRecipients},old={title:$('at').value,desc:$('adesc').value};
  const done=[],skipped=[],failed=[];let go=false;
  const stay=e=>{e.preventDefault();e.returnValue=''};
  try{
    const people=await real.who();if(!people.studentIds.length)throw new Error('Select at least one student.');
    if(seq){const {error}=await sb.from('assignments').select('unlock_after').limit(1);if(error)throw new Error(/unlock_after|column|schema/i.test(error.message||'')?SEQ_SQL:error.message)}
    allBox('<b>Checking the sets…</b>');
    const size=Math.max(...[...S.values()].map(m=>Math.max(...m.keys()))),sets=[...S].map(([n,m])=>({n,title:`${title} ${n}`,qs:[...m].sort((a,b)=>a[0]-b[0]).map(x=>x[1])}));
    await details(sets.flatMap(s=>s.qs.map(q=>q.id)));
    sets.forEach(s=>{s.qs=s.qs.filter(q=>!DET.get(q.id).bad)});
    const have=await alreadyGiven(sets.map(s=>s.title));
    sets.forEach(s=>{s.ids=people.studentIds.filter(id=>![...have.get(s.title).values()].some(w=>w.has(id)))});
    const todo=sets.filter(s=>s.ids.length&&s.qs.length),short=todo.filter(s=>s.qs.length<size);
    sets.filter(s=>!s.ids.length).forEach(s=>skipped.push(s.title));
    if(!todo.length&&seq){ // everything is given already: only the order has to be set
      go=await new Promise(res=>{allBox(`<h3 style="margin-top:0">These sets are already given</h3><p>The selected students already have all ${sets.length} assignments with the title “${E(title)}”. Nothing new will be made.</p><p>Do you want them to open <b>one by one</b>? Work that is already submitted stays as it is.</p><div class="actions"><button type="button" id="apAllYes">Yes, open one by one</button><button type="button" class="secondary" id="apAllNo">Cancel</button></div>`);$('apAllYes').onclick=()=>res(true);$('apAllNo').onclick=()=>res(false)});
      if(!go){apAllClose();return}
      allBox('<b>Saving…</b>');await link(sets,people,have);
      allBox(`<h3 style="margin-top:0">✔ Finished</h3><p>The ${sets.length} sets now open one by one for each student.</p><button type="button" onclick="apAllClose()">OK</button>`);return;
    }
    if(!todo.length){allBox(`<h3 style="margin-top:0">Nothing to do</h3><p>The selected students already have all ${sets.length} assignments with the title “${E(title)}”.</p><button type="button" onclick="apAllClose()">Close</button>`);return}
    const part=todo.some(s=>s.ids.length<people.studentIds.length);
    go=await new Promise(res=>{
      const o=allBox(`<h3 style="margin-top:0">🚀 Build and assign ${todo.length} assignments?</h3>
       <p><b>${E(todo[0].title)}</b>${todo.length>1?` to <b>${E(todo[todo.length-1].title)}</b>`:''}<br>Students selected: <b>${people.studentIds.length}</b><br>Time and results: ${E($('v30cMean')?.textContent||'as set on this page')}<br>Opening: ${seq?'<b>one by one</b>, each set after the one before it is submitted':'all sets together'}</p>
       ${text?`<p class="small">Description of the first one: ${E(text.replace(/#/g,todo[0].n))}</p>`:''}
       ${short.length?`<div class="notice small"><b>Not complete:</b> ${short.map(s=>`Set ${s.n} has ${s.qs.length} of ${size} questions`).join('; ')}.</div>`:''}
       ${skipped.length?`<div class="notice small">Already given to these students, so left out: ${skipped.map(E).join(', ')}.</div>`:''}
       ${part?'<div class="notice small">Some of these students already have some of the sets. They will not get them twice.</div>':''}
       <div class="actions" style="margin-top:12px"><button type="button" id="apAllYes">Yes, assign all</button><button type="button" class="secondary" id="apAllNo">Cancel</button></div>`);
      $('apAllYes').onclick=()=>res(true);$('apAllNo').onclick=()=>res(false);$('apAllYes').focus();
    });
    if(!go){apAllClose();return}
    root.addEventListener('beforeunload',stay);
    const sub=(schoolSubjects||[]).find(x=>String(x.id)===String(P.subject));
    /* one by one: set 1 first, so that no later set is ever open without its lock. Otherwise the last set is saved first: lists show the newest on top. */
    const line=seq?todo:[...todo].reverse();
    for(let i=0;i<line.length;i++){
      const s=line[i];let ok=false,msgs=[];
      allBox(`<h3 style="margin-top:0">Building the assignments…</h3><p><b>${i+1} of ${line.length}</b>: ${E(s.title)}</p><div style="height:10px;background:#e5e7eb;border-radius:5px;overflow:hidden"><div style="height:100%;width:${Math.round(i*100/line.length)}%;background:#7c3aed"></div></div><p class="small muted">Please do not close this page.</p>`);
      const count={};s.qs.forEach(q=>{const k=mediumOf(q);count[k]=(count[k]||0)+1});const med=Object.entries(count).sort((x,y)=>y[1]-x[1])[0][0];
      setGlobals(sub);
      assignmentSchoolQbSelected={ids:s.qs.map(q=>q.id),total:s.qs.length,lang:med===P.medium?P.lang:med==='ENGLISH'?'EN':med==='ASSAMESE'?'AS':'SW',subject:assignmentSchoolQbSubject,subject_name:assignmentSchoolQbSubjectName,medium:med,course_type:'SCHOOL'};
      $('at').value=s.title;$('adesc').value=text.replace(/#/g,s.n);
      root.notify=m=>{msgs.push(String(m?.message||m))};root.teacherHome=()=>{ok=true};root.getNewAssignmentRecipients=async()=>({...people,studentIds:s.ids,recipients:(people.recipients||[]).filter(r=>s.ids.includes(r.student_id))});
      if(seq){ // the lock is saved together with the assignment
        const before=sets[sets.indexOf(s)-1],prev=before?[...have.get(before.title).keys()]:[];s.id=crypto.randomUUID();
        sb.from=function(t){const q=real.from.call(sb,t);if(t==='assignments'){const ins=q.insert;q.insert=function(row,o){return ins.call(q,{...row,id:s.id,unlock_after:prev.length?prev:null},o)}}return q};
      }
      try{await save()}catch(e){msgs.push(e.message||String(e))}
      finally{sb.from=real.from;root.notify=real.notify;root.teacherHome=real.home;root.getNewAssignmentRecipients=real.who}
      if(ok){done.push(s);if(seq)have.get(s.title).set(s.id,new Set(s.ids))}else{failed.push({s,why:msgs[msgs.length-1]||'not saved'});break} // the same problem would stop the others too
    }
    const left=line.length-done.length;let linkErr='';
    if(seq&&done.length)try{await link(sets,people,have)}catch(e){linkErr=e.message||String(e)}
    allBox(`<h3 style="margin-top:0">${failed.length?'⚠ Stopped':'✔ Finished'}</h3><p><b>${done.length} of ${line.length}</b> assignments were given to the students.</p>
     ${done.length?`<div class="success small">${(seq?done:[...done].reverse()).map(s=>E(s.title)).join('<br>')}</div>`:''}${seq&&!failed.length&&!linkErr?'<p class="small">They open one by one for each student.</p>':''}${linkErr?`<div class="notice">The order of some older assignments could not be saved: ${E(linkErr)}</div>`:''}
     ${failed.length?`<div class="notice"><b>${E(failed[0].s.title)}:</b> ${E(failed[0].why)}<br>Correct this and press the button again. Only the ${left} that are left will be made.</div>`:''}
     <div class="actions" style="margin-top:12px">${failed.length?'<button type="button" onclick="apAllClose()">Close</button>':''}${done.length?`<button type="button" ${failed.length?'class="secondary" ':''}onclick="apAllClose();teacherHome()">${failed.length?'See the assignments':'OK'}</button>`:''}</div>`);
  }catch(e){apAllClose();say(e.message||e)}
  finally{
    root.removeEventListener('beforeunload',stay);allRunning=false;if($('apAllGo'))$('apAllGo').disabled=false;
    if($('at'))$('at').value=old.title;if($('adesc'))$('adesc').value=old.desc;
    if(go){setGlobals((schoolSubjects||[]).find(x=>String(x.id)===String(P.subject)));setSelected()}
  }
};

/* ---------- 4. selecting ---------- */
async function loadGiven(){
  try{await readGiven()}catch(e){console.error(e);if(givenKey!=='error')say('Could not check which questions were given before, so they are not avoided: '+(e.message||e));given=new Set();givenKey='error'}
}
async function readGiven(){
  let ids=[];try{ids=(await getNewAssignmentRecipients()).studentIds}catch(_){}
  const key=[...ids].sort().join();if(key===givenKey)return;given=new Set();
  if(ids.length){
    const links=[]; // assignment_students has no id column, so sbFetchByIds cannot be used here
    for(let a=0;a<ids.length;a+=60)for(let from=0;;from+=1000){
      const {data,error}=await sb.from('assignment_students').select('assignment_id,student_id').in('student_id',ids.slice(a,a+60)).order('assignment_id').order('student_id').range(from,from+999);
      if(error)throw error;links.push(...(data||[]));if(!data||data.length<1000)break}
    const aid=[...new Set(links.map(x=>x.assignment_id))];
    if(aid.length){const q=await sbFetchByIds('questions','id,assignment_id,source_school_question_bank_id','assignment_id',aid,'id');if(q.error)throw q.error;(q.data||[]).forEach(x=>{if(x.source_school_question_bank_id)given.add(x.source_school_question_bank_id)})}
  }
  givenKey=key;
}
/* options and pictures; a question that cannot be answered online is marked as bad */
async function details(ids){
  const need=[...new Set(ids)].filter(id=>!DET.has(id));if(!need.length)return;
  const [o,b]=await Promise.all([sbFetchByIds('school_question_bank_options','question_id,display_order,option_label,option_text_en,option_text_as,is_correct','question_id',need,'display_order'),sbFetchByIds('school_question_bank_blocks','question_id,block_order,block_type,text_en,text_as,image_url,image_lang','question_id',need,'block_order')]);
  if(o.error||b.error)throw o.error||b.error;
  need.forEach(id=>DET.set(id,{opts:[],blocks:[]}));(o.data||[]).forEach(x=>DET.get(x.question_id)?.opts.push(x));(b.data||[]).forEach(x=>DET.get(x.question_id)?.blocks.push(x));
  need.forEach(id=>{const d=DET.get(id),q=QM.get(id),t=typeOf(q),L=new Set(d.opts.map(x=>x.option_label));
    if(t==='TF')d.bad=!String(q.correct_answer||'').trim();
    else if(t==='MCQ')d.bad=!/^[A-D]$/i.test(String(q.correct_answer||'').trim())||(L.size<2&&!d.blocks.some(x=>x.block_type==='IMAGE'));
    else d.bad=root.assignmentFibMode==='CHOICE'?L.size<4:!accepted(q,d).length});
}
const accepted=(q,d)=>[...new Set([...d.opts.filter(o=>o.is_correct).flatMap(o=>[o.option_text_en,o.option_text_as]),...String(q.correct_answer||'').split('|').filter(x=>!/^\s*[A-D]\s*$/i.test(x))].map(x=>String(x||'').trim()).filter(Boolean))];
const group=q=>norm(q.variation_group);
const shuffle=a=>asqbShuffle(a);
/* new questions first; questions already given only when nothing else is left */
const rank=l=>{const s=shuffle(l);return P.avoid?[...s.filter(q=>!given.has(q.id)),...s.filter(q=>given.has(q.id))]:s};
const inCell=(q,r,k)=>rowOf(q)===r&&(k===ANY||BASIS[P.basis].of(q)===k);
root.apSelect=async function(){
  if(!planTotal())return say('Write how many questions you want in the boxes, or press “Divide equally”.');
  const b=$('apGo'),msg=t=>{if($('apMsg'))$('apMsg').textContent=t};b.disabled=true;msg('Selecting…');
  try{
    if(P.avoid)await loadGiven();
    const keep=P.list.filter(x=>x.keep&&QM.has(x.id));let list,short;
    for(let round=0;round<8;round++){ // a question that cannot be used online is replaced
      const r=choose(keep);list=r.list;short=r.short;await details(list.map(x=>x.id));if(!list.some(x=>DET.get(x.id).bad))break;
      keep.splice(0,keep.length,...list.filter(x=>x.keep&&!DET.get(x.id).bad));
    }
    list=list.filter(x=>!DET.get(x.id).bad);P.list=list;P.ms=0;P.short=short;sortList();setSelected();draw();
    $('apList').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){say('Could not select the questions: '+(e.message||e))}finally{if($('apGo'))$('apGo').disabled=false;msg('')}
};
function choose(keep){
  const qs=pool(),used=new Set(),groups=new Set(),list=[],short=[];
  const add=(q,r,k,kp)=>{used.add(q.id);if(group(q))groups.add(group(q));list.push({id:q.id,r,k,keep:!!kp})};
  const T=table(),left={};T.R.forEach(r=>T.C.forEach(k=>{if(want(r.id,k))left[cellKey(r.id,k)]={r:r.id,k,n:want(r.id,k),a:T.n[cellKey(r.id,k)]||0}}));
  /* kept questions first; each one fills a box of the plan */
  keep.forEach(x=>{const q=QM.get(x.id),c=Object.values(left).filter(c=>c.n>0&&inCell(q,c.r,c.k)).sort((a,b)=>(a.k===ANY)-(b.k===ANY))[0];if(c)c.n--;add(q,c?c.r:rowOf(q),c?c.k:ANY,true)});
  /* boxes with few questions to spare are filled first; "Any" boxes last */
  Object.values(left).sort((x,y)=>(x.k===ANY)-(y.k===ANY)||(x.a-x.n)-(y.a-y.n)).forEach(c=>{
    let n=c.n;for(const q of rank(qs.filter(q=>inCell(q,c.r,c.k)))){if(n<=0)break;if(used.has(q.id)||(group(q)&&groups.has(group(q))))continue;add(q,c.r,c.k);n--}
    if(n>0)short.push(`${chapterRow(c.r)}, ${colName(c.k)}: ${n} less`)});
  return {list,short};
}
const chapterRow=id=>{const c=CM.get(id);return c?`${code(c)}. ${c.chapter_name}`:'No chapter'};
function sortList(){
  if(P.ms)return; // a Model Set keeps its own order
  const d={Easy:0,Medium:1,Hard:2},lv=BASIS.level.cols,ch=q=>{const c=CM.get(q.chapter_id);return c?pathOf(c):'~'};
  if(P.order==='mixed'){P.list=shuffle(P.list);return}
  P.list.sort((x,y)=>{const a=QM.get(x.id),b=QM.get(y.id),c=ch(a).localeCompare(ch(b),undefined,{numeric:true}),e=(d[a.difficulty]??1)-(d[b.difficulty]??1),l=lv.indexOf(a.cognitive_level)-lv.indexOf(b.cognitive_level);return P.order==='easy'?e||l||c:c||l||e});
}
function setSelected(){
  assignmentSchoolQbSelected=P.list.length?{ids:P.list.map(x=>x.id),total:P.list.length,lang:P.lang,subject:assignmentSchoolQbSubject,subject_name:assignmentSchoolQbSubjectName,medium:P.medium,course_type:'SCHOOL'}:null;
}

/* ---------- 5. checking and changing ---------- */
const show=v=>typeof jnvstMathPreview==='function'?jnvstMathPreview(v):E(v);
function body(q,small){
  const d=DET.get(q.id)||{opts:[],blocks:[]},t=typeOf(q),two=P.lang==='SW'||P.lang==='BOTH',langs=two?['EN','AS']:[P.lang];
  const text=l=>{const b=d.blocks.filter(x=>x.block_type==='TEXT').map(x=>l==='AS'?x.text_as||x.text_en:x.text_en||x.text_as).filter(Boolean).join('\n').trim();return b||(l==='AS'?q.question_text_as||q.question_text_en:q.question_text_en||q.question_text_as)||''};
  const T=[...new Set(langs.map(text))].filter(x=>x&&!/^\[IMAGE QUESTION/i.test(x)),imgs=[...new Set([...d.blocks.filter(x=>x.block_type==='IMAGE').map(x=>x.image_url),...(d.blocks.length?[]:[q.image_url])].filter(Boolean))],ans=String(q.correct_answer||'').trim();
  const opt=()=>{if(t==='TF')return `<div style="margin-top:6px"><b>Answer:</b> ${/^(true|t|সত্য|শুদ্ধ)$/i.test(ans)?'True':'False'}</div>`;
    if((t==='FIB'||t==='ONEWORD')&&root.assignmentFibMode!=='CHOICE')return `<div style="margin-top:6px"><b>Accepted answer:</b> ${accepted(q,d).map(show).join(' / ')}</div>`;
    return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr));gap:4px 12px;margin-top:6px">${d.opts.filter(o=>/^[A-D]$/.test(o.option_label)).map(o=>{const ok=o.option_label===ans.toUpperCase(),v=[...new Set(langs.map(l=>l==='AS'?o.option_text_as||o.option_text_en:o.option_text_en||o.option_text_as).filter(Boolean))];return `<div style="${ok?'background:#dcfce7;font-weight:700;':''}border-radius:6px;padding:3px 7px">(${o.option_label}) ${v.map(show).join(' / ')}${ok?' ✓':''}</div>`}).join('')||`<div><b>Answer:</b> ${E(ans)}</div>`}</div>`};
  return `<div style="line-height:1.5;white-space:pre-line">${T.map(show).join('<br>')||'<span class="muted">Picture question</span>'}</div>${imgs.map(u=>`<img src="${E(u)}" alt="Question picture" loading="lazy" style="display:block;max-width:100%;max-height:${small?110:190}px;object-fit:contain;margin-top:6px">`).join('')}${d.opts.length||d.blocks.length||t==='TF'?opt():''}${!small&&q.explanation?`<details style="margin-top:6px"><summary class="small">Explanation</summary><div class="small" style="white-space:pre-line">${show(q.explanation)}</div></details>`:''}`;
}
const tags=q=>[chapterName(q),q.topic,q.cognitive_level,q.difficulty,typeName[typeOf(q)],q.pyq_year?'PYQ '+q.pyq_year:''].filter(Boolean).map(t=>`<span class="tag" style="background:#f1f5f9;color:#334155">${E(t)}</span>`).join(' ')+(given.has(q.id)?' <span class="tag" style="background:#fef3c7;color:#92400e">Given before</span>':'');
function drawList(){
  const box=$('apList');if(!box)return;if(!P.list.length){box.innerHTML='';return}
  const C=BASIS[P.basis],names=cols(P.list.map(x=>QM.get(x.id))),n={};P.list.forEach(x=>{const q=QM.get(x.id),k=C.of(q);n[k]=(n[k]||0)+1});
  /* the plan against the list as it is now */
  const diff=[];{const left=P.list.map(x=>QM.get(x.id));Object.entries(P.plan).sort((a,b)=>a[0].endsWith('|*')-b[0].endsWith('|*')).forEach(([key,w])=>{const i=key.lastIndexOf('|'),r=key.slice(0,i),k=key.slice(i+1);let got=0;for(let j=left.length-1;j>=0&&got<w;j--)if(inCell(left[j],r,k)){left.splice(j,1);got++}if(got<w)diff.push(`${chapterRow(r)}, ${colName(k)}: ${w-got} less`)});left.forEach(q=>diff.push(`extra: ${chapterName(q)}, ${C.label?C.label(C.of(q)):C.of(q)||'–'}`))}
  box.innerHTML=`<div class="card" style="border:2px solid #1d4ed8;background:#fff;margin:14px 0 0"><h3 style="margin:0">👁 Step 2: Check the questions</h3>
  <p style="margin:6px 0"><b>${P.list.length}</b> selected ${P.ms?'':`· ${planTotal()} planned `}· ${names.filter(k=>n[k]).map(k=>`${E(colName(k))}: ${n[k]}`).join(' · ')}</p>
  ${P.ms?`<div class="success small"><b>Model Set ${P.ms}</b>, in its own order.</div>`:diff.length?`<div class="notice small"><b>Different from the plan:</b> ${E(diff.slice(0,8).join('; '))}${diff.length>8?` and ${diff.length-8} more`:''}. You can still assign it.</div>`:'<div class="success small">The list matches the plan.</div>'}
  <div class="actions" style="margin:10px 0"><button type="button" class="secondary" onclick="apSelect()">🎲 Select again, except 📌 kept</button><button type="button" class="secondary" onclick="apPick(-1)">+ Add a question</button><button type="button" class="secondary" onclick="apKeepAll(${P.list.every(x=>x.keep)?'false':'true'})">${P.list.every(x=>x.keep)?'Remove 📌 from all':'📌 Keep all'}</button></div>
  ${P.list.map((x,i)=>{const q=QM.get(x.id);return `<div class="assignment" id="apQ${i}" style="margin:10px 0;${x.keep?'border-left:4px solid #1d4ed8;':''}"><div style="display:flex;gap:10px;align-items:flex-start"><b style="min-width:28px">${i+1}.</b><div style="flex:1;min-width:0"><div class="small" style="margin-bottom:5px">${tags(q)}</div>${body(q)}</div></div>
   <div class="actions" style="margin:8px 0 0 38px"><button type="button" onclick="apSwap(${i})" title="Another question of the same chapter and kind">🔄 Change</button><button type="button" class="secondary" onclick="apPick(${i})">🔍 Choose another</button><button type="button" class="secondary" aria-pressed="${!!x.keep}" onclick="apKeep(${i})">${x.keep?'📌 Kept':'📌 Keep'}</button><button type="button" class="secondary" ${i?'':'disabled'} onclick="apMove(${i},-1)" aria-label="Move up">▲</button><button type="button" class="secondary" ${i<P.list.length-1?'':'disabled'} onclick="apMove(${i},1)" aria-label="Move down">▼</button><button type="button" class="secondary" onclick="apRemove(${i})">✕ Remove</button></div></div>`}).join('')}
  <div class="small muted">When the list is right, press <b>Save &amp; Assign</b> below. The students get exactly these questions, in this order. If the list has more than one type, their screen shows the types one after another (MCQ, True / False and so on).</div></div>`;
  try{jnvstTypesetWhenReady([box])}catch(_){}
}
const redo=i=>{setSelected();drawList();if(i>=0)$('apQ'+i)?.scrollIntoView({block:'nearest'})};
root.apKeep=i=>{P.list[i].keep=!P.list[i].keep;redo(i)};
root.apKeepAll=on=>{P.list.forEach(x=>x.keep=on);redo(-1)};
root.apMove=(i,d)=>{const j=i+d;if(j<0||j>=P.list.length)return;[P.list[i],P.list[j]]=[P.list[j],P.list[i]];redo(j)};
root.apRemove=i=>{P.list.splice(i,1);redo(Math.min(i,P.list.length-1))};
const taken=i=>{const ids=new Set(),g=new Set();P.list.forEach((x,j)=>{ids.add(x.id);if(j!==i){const q=QM.get(x.id);if(group(q))g.add(group(q))}});return {ids,g}};
root.apSwap=async function(i){
  const x=P.list[i],q=QM.get(x.id),t=taken(i);x.seen=x.seen||[x.id];
  try{
    if(P.avoid)await loadGiven();
    const of=BASIS[P.basis].of,ok=pool().filter(z=>!t.ids.has(z.id)&&!(group(z)&&t.g.has(group(z)))&&rowOf(z)===rowOf(q)&&of(z)===of(q));
    let c=rank(ok.filter(z=>!x.seen.includes(z.id)));if(!c.length){c=rank(ok);x.seen=[]}
    for(let k=0;k<c.length;k+=10){const part=c.slice(k,k+10);await details(part.map(z=>z.id));const z=part.find(z=>!DET.get(z.id).bad);if(z){P.list[i]={...x,id:z.id,keep:false,seen:[...x.seen,z.id]};return redo(i)}}
    say(`There is no other question in ${chapterName(q)} with ${BASIS[P.basis].name.toLowerCase()} “${colName(of(q))}”. Press “Choose another” to see questions of other kinds.`);
  }catch(e){say('Could not change the question: '+(e.message||e))}
};

/* the window for choosing a question by hand */
let W=null;
root.apPick=async function(i){
  $('apWin')?.remove();const q=i>=0?QM.get(P.list[i].id):null;
  W={i,ch:q?rowOf(q):'',lv:q?q.cognitive_level||'':'',df:'',ty:'',s:'',n:20};
  if(P.avoid)try{await loadGiven()}catch(_){}
  const d=document.createElement('div');d.id='apWin';d.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.6);display:flex;align-items:flex-start;justify-content:center;padding:20px 12px;overflow:auto';
  const T=table(),sel=(k,o)=>`<select onchange="apWinSet('${k}',this.value)" style="margin:0">${o.map(([a,b])=>`<option value="${E(a)}" ${a===W[k]?'selected':''}>${E(b)}</option>`).join('')}</select>`,all=(n,l)=>[['',n],...l.map(x=>[x,x])];
  d.innerHTML=`<div role="dialog" aria-label="Choose a question" style="background:#fff;border-radius:14px;max-width:900px;width:100%;padding:16px 18px"><div style="display:flex;justify-content:space-between;gap:10px"><h2 style="margin:0">${i>=0?`Choose another question for No. ${i+1}`:'Add a question'}</h2><button type="button" class="secondary" onclick="apWinClose()">✕ Close</button></div>
   <div class="grid" style="margin:10px 0"><div><label>Chapter</label>${sel('ch',[['','All chapters'],...T.R.map(r=>[r.id,`${P.sub?pathOf(r):code(r)}. ${r.chapter_name}`])])}</div><div><label>Cognitive level</label>${sel('lv',all('All levels',BASIS.level.cols))}</div><div><label>Difficulty</label>${sel('df',all('All',BASIS.difficulty.cols))}</div><div><label>Type</label>${sel('ty',[['','All types'],...Object.entries(typeName)])}</div></div>
   <input placeholder="Search words in the question or topic" oninput="apWinSet('s',this.value)" style="margin:0 0 8px"><div id="apWinList"></div></div>`;
  document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d)root.apWinClose()});winList();
};
root.apWinClose=()=>{$('apWin')?.remove();W=null};
let winT=null;root.apWinSet=(k,v)=>{if(!W)return;W[k]=v;W.n=20;clearTimeout(winT);winT=setTimeout(winList,k==='s'?250:0)};
root.apWinMore=()=>{W.n+=20;winList()};
async function winList(){
  const box=$('apWinList');if(!box||!W)return;const me=W,t=taken(W.i),s=norm(W.s);
  const l=pool().filter(q=>!t.ids.has(q.id)&&(!W.ch||rowOf(q)===W.ch)&&(!W.lv||q.cognitive_level===W.lv)&&(!W.df||q.difficulty===W.df)&&(!W.ty||typeOf(q)===W.ty)&&(!s||norm([q.question_text_en,q.question_text_as,q.topic,q.variation_group].join(' ')).includes(s))).sort((a,b)=>given.has(a.id)-given.has(b.id));
  const part=l.slice(0,W.n);box.innerHTML='<div class="muted small">Loading…</div>';
  try{await details(part.map(q=>q.id))}catch(e){box.innerHTML=`<div class="notice">Could not load the questions: ${E(e.message||e)}</div>`;return}
  if(W!==me||!$('apWinList'))return;const good=part.filter(q=>!DET.get(q.id).bad);
  box.innerHTML=`<div class="small muted">${l.length} question(s) found</div>${good.map(q=>`<div class="assignment" style="margin:8px 0"><div class="small" style="margin-bottom:5px">${tags(q)}${group(q)&&t.g.has(group(q))?' <span class="tag" style="background:#fee2e2;color:#991b1b">Similar to one in the list</span>':''}</div>${body(q,true)}<div class="actions" style="margin-top:6px"><button type="button" onclick="apTake('${q.id}')">${me.i>=0?'Use this question':'+ Add'}</button></div></div>`).join('')}${l.length>W.n?'<button type="button" class="secondary" onclick="apWinMore()">Show more</button>':''}`;
  try{jnvstTypesetWhenReady([box])}catch(_){}
}
root.apTake=function(id){
  if(!W||!QM.has(id))return;const i=W.i;
  if(i>=0)P.list[i]={...P.list[i],id,keep:true};else P.list.push({id,keep:true});
  if(i>=0){root.apWinClose();redo(i)}else{redo(-1);winList();say('Added as question '+P.list.length+'.')}
};

/* ---------- 6. saving ---------- */
const save=root.saveAssignment;
if(typeof save==='function'&&!save.__ap){
  const w=async function(){
    if(isPlan()){
      if(!P.list.length)return say('Press “🎲 Select the questions” first, and check the list.');
      const n=planTotal();if(!P.ms&&n!==P.list.length&&!confirm(`The plan has ${n} questions, but the list has ${P.list.length}. Assign ${P.list.length} questions?`))return;
      setGlobals((schoolSubjects||[]).find(x=>String(x.id)===String(P.subject)));setSelected();
    }
    return save.apply(this,arguments);
  };w.__ap=true;w.__v30=save.__v30;root.saveAssignment=w;
}
inject();
})();
