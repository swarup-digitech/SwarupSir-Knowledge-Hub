/* Swarup Sir's Knowledge Hub — Previous-knowledge Test (School Course)
 * Question papers + answer key, OMR result import, report cards and class analysis.
 * Needs the pk_... tables (Previous_Knowledge_Test_database.sql). Loaded by teacher-dashboard.html. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{try{notify(m)}catch(_){alert(m)}};
const L=['A','B','C','D'];
const S={tests:[],test:null,topics:[],qs:[],attempts:[],students:new Map(),group:''};
const LEVELS={4:{min:80,en:'Ready',as:'প্ৰস্তুত',bg:'#dcfce7'},3:{min:60,en:'Nearly ready',as:'প্ৰায় প্ৰস্তুত',bg:'#e0f2fe'},2:{min:40,en:'Needs support',as:'সহায়ৰ প্ৰয়োজন',bg:'#fef3c7'},1:{min:0,en:'Needs foundation work',as:'ভেটি মজবুত কৰিব লাগিব',bg:'#fee2e2'}};
const TX={en:{title:'Previous-knowledge Test: Report Card',name:'Name',roll:'Roll No',group:'Group',date:'Date',marks:'Marks',pc:'Percentage',level:'Readiness level',topic:'Topic',correct:'Correct',result:'Result',strong:'Strong',dev:'Developing',weak:'Weak',chapter:'Needed for chapter',sug:'Suggestions',rev:'Questions to revise',none:'Good work in all topics. Keep practising.',remark:"Teacher's remark",prev:'Earlier test',teacher:'Teacher',guardian:'Guardian',few:'Few questions in this topic, so read this result with care.'},
 as:{title:'পূৰ্বজ্ঞান পৰীক্ষা: প্ৰগতি পত্ৰ',name:'নাম',roll:'ক্ৰমিক নং',group:'গোট',date:'তাৰিখ',marks:'নম্বৰ',pc:'শতাংশ',level:'প্ৰস্তুতিৰ স্তৰ',topic:'বিষয়',correct:'শুদ্ধ',result:'ফলাফল',strong:'ভাল',dev:'উন্নতিশীল',weak:'দুৰ্বল',chapter:'কোন অধ্যায়ৰ বাবে লাগে',sug:'পৰামৰ্শ',rev:'পুনৰ চাবলগীয়া প্ৰশ্ন',none:'সকলো বিষয়তে ভাল কৰিছা। অভ্যাস চলাই ৰাখা।',remark:'শিক্ষকৰ মন্তব্য',prev:'আগৰ পৰীক্ষা',teacher:'শিক্ষক',guardian:'অভিভাৱক',few:'এই বিষয়ত প্ৰশ্ন কম, সেয়ে ফলাফলটো সাৱধানে চাব।'}};
const levelOf=p=>p>=80?4:p>=60?3:p>=40?2:1;
const pct=(a,b)=>b?Math.round(a*1000/b)/10:0;
const groupName=id=>(groups||[]).find(g=>g.id===id)?.name||'—';
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const fmtDate=s=>s?new Date(s).toLocaleDateString('en-IN'):'';
const math=t=>typeof qbMathHtml==='function'?qbMathHtml(t):E(t);
const typeset=el=>{try{qbTypeset(el).catch(()=>{})}catch(_){}};
const fail=(e,what)=>{console.error(e);say(/does not exist|schema cache|PGRST205/i.test((e&&(e.message||e.code))||'')?'Run Previous_Knowledge_Test_database.sql once in Supabase → SQL Editor, then refresh.':what+': '+(e.message||e))};
async function fetchAll(q){const out=[];for(let f=0;;f+=1000){const {data,error}=await q().range(f,f+999);if(error)throw error;out.push(...(data||[]));if(!data||data.length<1000)break}return out}
const mine=t=>sb.from(t).select('*').eq('teacher_id',teacher.id);

/* ---------- marking ---------- */
function analyse(marked){
  const t=new Map(S.topics.map(x=>[x.id,{topic:x,ok:0,n:0,wrong:[]}]));let score=0;
  S.qs.forEach((q,i)=>{const o=t.get(q.topic_id),ok=marked[i]===q.answer;if(o){o.n++;if(ok)o.ok++;else o.wrong.push(q.q_no)}if(ok)score++});
  const percent=pct(score,S.qs.length);
  return {score,percent,level:levelOf(percent),topics:[...t.values()].filter(o=>o.n).map(o=>Object.assign(o,{p:pct(o.ok,o.n)}))};
}
const reportRow=(attemptId,a)=>({teacher_id:teacher.id,attempt_id:attemptId,percent:a.percent,level:a.level,
  topic_result:a.topics.map(o=>({code:o.topic.code,ok:o.ok,n:o.n,percent:o.p})),
  suggestions:a.topics.filter(o=>o.p<70).map(o=>({code:o.topic.code,en:o.topic.suggestion_en,as:o.topic.suggestion_as}))});

/* ---------- loading ---------- */
async function loadTest(id){
  S.test=S.tests.find(t=>t.id===id)||null;if(!S.test)return;
  S.topics=await fetchAll(()=>mine('pk_topics').eq('test_id',id).order('code'));
  S.qs=await fetchAll(()=>mine('pk_questions').eq('test_id',id).order('q_no'));
  S.attempts=await fetchAll(()=>mine('pk_attempts').eq('test_id',id).order('id'));
}
/* latest attempt of each student, optionally one group */
function latest(){
  const m=new Map();S.attempts.forEach(a=>{const o=m.get(a.student_id);if(!o||a.attempt_no>o.attempt_no)m.set(a.student_id,a)});
  return [...m.values()].map(a=>({a,s:S.students.get(a.student_id),r:analyse(a.marked)})).filter(x=>x.s&&(!S.group||x.s.school_group_id===S.group))
    .sort((x,y)=>String(x.s.roll_no||'').localeCompare(String(y.s.roll_no||''),undefined,{numeric:true}));
}
const prevOf=a=>S.attempts.filter(x=>x.student_id===a.student_id&&x.attempt_no<a.attempt_no).sort((x,y)=>y.attempt_no-x.attempt_no)[0];

/* ---------- home of the tab ---------- */
window.pkHub=async function(testId,tab){
  try{
    S.students=new Map((students||[]).map(s=>[s.id,s]));
    S.tests=await fetchAll(()=>mine('pk_tests').order('class_level').order('set_name'));
    const id=testId||S.test?.id||S.tests[0]?.id;
    if(S.tests.length)await loadTest(S.tests.some(t=>t.id===id)?id:S.tests[0].id);else S.test=null;
    draw(tab||'paper');
  }catch(e){fail(e,'Could not open the Previous-knowledge Test')}
};
function draw(tab){
  const t=S.test;
  if(!t){$('app').innerHTML=`${header('🧠 Previous-knowledge Test')}<div class="card"><div class="notice">No test is saved yet. Run <b>Previous_Knowledge_Test_database.sql</b> in Supabase → SQL Editor, with your login email in it.</div></div>`;return}
  const tabs=[['paper','1. Question paper & key'],['upload','2. Upload OMR'],['reports','3. Report cards'],['class','4. Class analysis']];
  $('app').innerHTML=`${header('🧠 Previous-knowledge Test')}<div class="card"><label>Class and set</label><select onchange="pkHub(this.value,'${tab}')">${S.tests.map(x=>`<option value="${x.id}" ${x.id===t.id?'selected':''}>Class ${E(x.class_level)} — ${E(x.set_name)} (${x.full_marks} marks)</option>`).join('')}</select>
    <div class="tabs" style="margin-top:12px">${tabs.map(([k,n])=>`<button class="${k===tab?'active':'secondary'}" onclick="pkTab('${k}')">${n}</button>`).join('')}</div></div><div id="pkBody"></div>`;
  ({paper:tabPaper,upload:tabUpload,reports:tabReports,class:tabClass})[tab]();
}
window.pkTab=draw;
const groupSelect=fn=>`<label>Group</label><select onchange="${fn}(this.value)"><option value="">All groups</option>${(groups||[]).map(g=>`<option value="${g.id}" ${g.id===S.group?'selected':''}>${E(g.name)}</option>`).join('')}</select>`;

/* ---------- 1. paper and answer key ---------- */
function tabPaper(){
  const name=new Map(S.topics.map(x=>[x.id,x.name_en])),n=id=>S.qs.filter(q=>q.topic_id===id).length;
  $('pkBody').innerHTML=`<div class="card"><h3 style="margin-top:0">Topics and suggestions</h3><p class="small muted">The suggestion is printed on a student's report card when the topic result is below 70%. You can change the wording.</p><div style="overflow:auto"><table><thead><tr><th>Topic</th><th>Questions</th><th>Needed for</th><th>Suggestion (English)</th><th>Suggestion (Assamese)</th></tr></thead><tbody>${S.topics.map(x=>`<tr><td>${E(x.name_en)}<br><span class="muted">${E(x.name_as)}</span></td><td>${n(x.id)}${n(x.id)<4?' ⚠':''}</td><td>${E(x.prepares_for)}</td><td><textarea rows="3" id="pkSe_${x.id}">${E(x.suggestion_en)}</textarea></td><td><textarea rows="3" id="pkSa_${x.id}">${E(x.suggestion_as)}</textarea></td></tr>`).join('')}</tbody></table></div><div class="actions" style="margin-top:10px"><button onclick="pkSaveSuggestions()">💾 Save suggestions</button></div></div>
  <div class="card"><h3 style="margin-top:0">Answer key</h3><p class="small muted">Check each answer before the first upload. A = ক, B = খ, C = গ, D = ঘ.</p><div style="overflow:auto"><table><thead><tr><th>Q</th><th>Question</th><th>Options</th><th>Topic</th><th>Answer</th></tr></thead><tbody>${S.qs.map(q=>`<tr><td>${q.q_no}</td><td>${math(q.question_en)}<br><span class="muted">${math(q.question_as)}</span>${q.image_en?'<br><span class="tag">Figure in printed paper</span>':''}</td><td>${L.map((l,i)=>`${l}. ${math(q.options_en[i])}`).join('<br>')}</td><td>${E(name.get(q.topic_id))}</td><td><select id="pkK_${q.id}" style="width:75px">${L.map(l=>`<option ${l===q.answer?'selected':''}>${l}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div><div class="actions" style="margin-top:10px"><button onclick="pkSaveKey()">💾 Save answer key</button></div></div>`;
  typeset($('pkBody'));
}
window.pkSaveSuggestions=async function(){
  try{for(const x of S.topics){const en=$('pkSe_'+x.id).value.trim(),as=$('pkSa_'+x.id).value.trim();if(en===x.suggestion_en&&as===x.suggestion_as)continue;
    const {error}=await sb.from('pk_topics').update({suggestion_en:en,suggestion_as:as}).eq('id',x.id).eq('teacher_id',teacher.id);if(error)throw error;x.suggestion_en=en;x.suggestion_as=as}
    say('Suggestions saved.')}catch(e){fail(e,'Could not save')}
};
window.pkSaveKey=async function(){
  const changed=S.qs.filter(q=>$('pkK_'+q.id).value!==q.answer);if(!changed.length)return say('No answer was changed.');
  if(S.attempts.length&&!confirm(`Change ${changed.length} answer(s)? All saved results of this test will be marked again.`))return;
  try{
    for(const q of changed){const answer=$('pkK_'+q.id).value;const {error}=await sb.from('pk_questions').update({answer}).eq('id',q.id).eq('teacher_id',teacher.id);if(error)throw error;q.answer=answer}
    for(const a of S.attempts){const r=analyse(a.marked);let x=await sb.from('pk_attempts').update({score:r.score}).eq('id',a.id).eq('teacher_id',teacher.id);if(x.error)throw x.error;a.score=r.score;
      x=await sb.from('pk_reports').upsert(reportRow(a.id,r),{onConflict:'attempt_id'});if(x.error)throw x.error}
    say('Answer key saved.');
  }catch(e){fail(e,'Could not save')}
};

/* ---------- 2. upload OMR result ---------- */
function tabUpload(){
  S.rows=[];
  $('pkBody').innerHTML=`<div class="card"><div class="notice"><b>Upload the Excel exported by your OMR software</b>, the same type you use for school papers. Needed columns: <b>Roll No</b> and <b>Q 1 Options … Q ${S.qs.length} Options</b>. Students are matched by Roll No.</div>
  <div class="grid" style="margin-top:8px"><div>${groupSelect('pkSetGroup')}</div><div><label>Medium of the paper</label><select id="pkMed"><option value="en">English</option><option value="as">Assamese</option></select></div><div><label>Test date</label><input type="date" id="pkDate" value="${today()}"></div><div><label>Which test is this?</label><select id="pkNo" onchange="pkClearPreview()"><option value="1">First test</option><option value="2">Retest 1</option><option value="3">Retest 2</option></select></div></div>
  <p class="small muted">If a student already has a result for the same test, the new upload replaces it. If some students wrote in Assamese and others in English, upload two files.</p>
  <label>OMR Excel</label><input type="file" id="pkFile" accept=".xlsx,.xls,.csv" onchange="pkRead(event)"><div id="pkPrev" style="margin-top:12px"></div></div>`;
}
window.pkSetGroup=g=>{S.group=g;pkClearPreview()};
window.pkClearPreview=()=>{S.rows=[];if($('pkPrev'))$('pkPrev').innerHTML='';if($('pkFile'))$('pkFile').value=''};
window.pkRead=async function(ev){
  const f=ev.target.files?.[0];if(!f)return;S.rows=[];
  try{
    if(!window.XLSX)await skhLib('xlsx');
    const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:'',raw:false});
    const byRoll=new Map();(students||[]).filter(s=>!S.group||s.school_group_id===S.group).forEach(s=>{const r=String(s.roll_no||'').trim();if(r)byRoll.set(r,(byRoll.get(r)||[]).concat(s))});
    const unmatched=[],double=[],repeated=[],keys=new Map(),seen=new Set(),otherSet=[];let cols=0;
    raw.forEach(row=>{
      const H={};Object.keys(row).forEach(k=>H[String(k).trim().toLowerCase().replace(/\s+/g,' ')]=row[k]);
      const roll=String(H['roll no']||H['roll']||H['roll number']||'').trim();if(!roll)return;
      const list=byRoll.get(roll);if(!list){unmatched.push(roll);return}
      if(list.length>1){double.push(roll);return}
      if(seen.has(roll)){repeated.push(roll);return}seen.add(roll);
      const set=String(H['exam set']||H['set']||'').trim().toUpperCase();if(set&&set!=='A')otherSet.push(roll);
      let found=0;const marked=S.qs.map(q=>{const v=H[`q ${q.q_no} options`]??H[`q${q.q_no} options`];if(v!==undefined)found++;
        const k=String(H[`q ${q.q_no} key`]??'').trim().toUpperCase();if(k&&k!==q.answer)keys.set(q.q_no,k);
        const m=String(v??'').trim().toUpperCase();return m===''||m==='-'?'-':L.includes(m)?m:'*'}).join('');
      cols=Math.max(cols,found);S.rows.push({s:list[0],marked,r:analyse(marked)});
    });
    if(S.rows.length&&cols<S.qs.length){S.rows=[];$('pkPrev').innerHTML=`<div class="notice">The file has only ${cols} of the ${S.qs.length} “Q n Options” columns. Please check that you chose the correct file.</div>`;return}
    const no=Number($('pkNo').value),old=S.rows.filter(x=>S.attempts.some(a=>a.student_id===x.s.id&&a.attempt_no===no)).length;
    const warn=(t,v)=>v.length?`<div class="notice" style="margin-top:8px"><b>${t}</b> ${E(v.join(', '))}</div>`:'';
    $('pkPrev').innerHTML=`<div class="success"><b>${S.rows.length}</b> student(s) ready.${old?` <b>${old}</b> earlier result(s) will be replaced.`:''}</div>${warn('Roll numbers not found (skipped):',unmatched)}${warn('Same Roll No in more than one group (skipped; choose a group):',[...new Set(double)])}${warn('Roll No repeated in the file (only the first row is used):',repeated)}${warn('Exam Set is not A (this test has one paper only, please check):',otherSet)}${warn('Key in the file differs from the saved key (saved key is used):',[...keys].map(([n,k])=>`Q${n} (file ${k})`))}
    <div style="overflow:auto;max-height:280px;margin-top:8px"><table><thead><tr><th>Roll</th><th>Name</th><th>Marks</th><th>%</th><th>Level</th></tr></thead><tbody>${S.rows.map(x=>`<tr><td>${E(x.s.roll_no)}</td><td>${E(x.s.full_name)}</td><td>${x.r.score}/${S.qs.length}</td><td>${x.r.percent}</td><td>${x.r.level} — ${LEVELS[x.r.level].en}</td></tr>`).join('')}</tbody></table></div>
    <div class="actions" style="margin-top:10px"><button id="pkImp" onclick="pkImport()" ${S.rows.length?'':'disabled'}>✅ Save ${S.rows.length} result(s)</button></div>`;
  }catch(e){console.error(e);$('pkPrev').innerHTML=`<div class="notice">Could not read the file: ${E(e.message||e)}</div>`}
};
window.pkImport=async function(){
  if(!S.rows.length)return;$('pkImp').disabled=true;
  const no=Number($('pkNo').value),medium=$('pkMed').value,date=$('pkDate').value||today();
  try{
    const rows=S.rows.map(x=>({teacher_id:teacher.id,test_id:S.test.id,student_id:x.s.id,attempt_no:no,medium,marked:x.marked,score:x.r.score,uploaded_at:date+'T12:00:00+05:30'}));
    let {data,error}=await sb.from('pk_attempts').upsert(rows,{onConflict:'test_id,student_id,attempt_no'}).select('id,student_id');if(error)throw error;
    const ids=new Map(data.map(d=>[d.student_id,d.id]));
    ({error}=await sb.from('pk_reports').upsert(S.rows.map(x=>Object.assign(reportRow(ids.get(x.s.id),x.r),{teacher_remark:null})),{onConflict:'attempt_id'}));if(error)throw error;
    say(`${rows.length} result(s) saved.`);await loadTest(S.test.id);draw('reports');
  }catch(e){fail(e,'Could not save the results');if($('pkImp'))$('pkImp').disabled=false}
};

/* ---------- 3. report cards ---------- */
function tabReports(){
  const list=latest();
  $('pkBody').innerHTML=`<div class="card"><div class="grid"><div>${groupSelect('pkGroupReports')}</div><div><label>Language of report card</label><select id="pkRLang"><option value="">Student's medium</option><option value="en">English</option><option value="as">Assamese</option></select></div></div>
  <div class="actions" style="margin-top:10px"><button onclick="pkPrint()" ${list.length?'':'disabled'}>🖨 Print all report cards (${list.length})</button></div>
  <div style="overflow:auto;margin-top:10px"><table><thead><tr><th>Roll</th><th>Name</th><th>Group</th><th>Marks</th><th>%</th><th>Level</th><th></th></tr></thead><tbody>${list.map(x=>`<tr><td>${E(x.s.roll_no)}</td><td>${E(x.s.full_name)}</td><td>${E(groupName(x.s.school_group_id))}</td><td>${x.r.score}/${S.qs.length}</td><td>${x.r.percent}</td><td style="background:${LEVELS[x.r.level].bg}">${x.r.level} — ${LEVELS[x.r.level].en}</td><td><div class="actions"><button class="secondary" onclick="pkView('${x.a.id}')">View</button><button onclick="pkPrint('${x.a.id}')">🖨</button><button class="danger" onclick="pkDelete('${x.a.id}')">✕</button></div></td></tr>`).join('')||'<tr><td colspan="7" class="muted">No result yet. Use “2. Upload OMR”.</td></tr>'}</tbody></table></div></div><div id="pkOne"></div>`;
}
window.pkGroupReports=g=>{S.group=g;tabReports()};
function card(x,lang,remark){
  const T=TX[lang],{s,a,r}=x,lv=LEVELS[r.level],p=prevOf(a),pr=p?analyse(p.marked):null;
  const tn=o=>lang==='as'?o.topic.name_as:o.topic.name_en;
  const band=v=>v>=70?[T.strong,'#dcfce7']:v>=40?[T.dev,'#fef3c7']:[T.weak,'#fee2e2'];
  const need=r.topics.filter(o=>o.p<70).sort((x,y)=>x.p-y.p);
  return `<div class="pkc"><div style="text-align:center;border-bottom:2px solid #111;padding-bottom:6px;margin-bottom:8px"><div style="font-size:19px;font-weight:700">Swarup Sir's Knowledge Hub</div><div style="font-weight:700">${T.title} (Class ${E(S.test.class_level)})</div></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px 14px"><div>${T.name}: <b>${E(s.full_name)}</b></div><div>${T.roll}: <b>${E(s.roll_no)}</b></div><div>${T.group}: ${E(groupName(s.school_group_id))}</div><div>${T.date}: ${fmtDate(a.uploaded_at)}</div></div>
  <div class="pkbg" style="background:${lv.bg};border:1px solid #999;border-radius:8px;padding:7px 10px;margin:8px 0">${T.marks}: <b>${r.score}/${S.qs.length}</b> &nbsp; ${T.pc}: <b>${r.percent}%</b> &nbsp; ${T.level}: <b>${r.level} — ${lv[lang]}</b>${pr?`<br>${T.prev} (${fmtDate(p.uploaded_at)}): ${pr.score}/${S.qs.length}, ${pr.percent}%`:''}</div>
  <table style="width:100%;border-collapse:collapse"><thead><tr><th>${T.topic}</th><th>${T.correct}</th><th>%</th><th>${T.result}</th><th>${T.chapter}</th></tr></thead><tbody>${r.topics.map(o=>`<tr><td>${E(tn(o))}${o.n<4?' *':''}</td><td>${o.ok}/${o.n}</td><td>${o.p}</td><td class="pkbg" style="background:${band(o.p)[1]}">${band(o.p)[0]}</td><td>${E(o.topic.prepares_for)}</td></tr>`).join('')}</tbody></table>
  ${r.topics.some(o=>o.n<4)?`<div style="font-size:10px">* ${T.few}</div>`:''}
  <div style="margin-top:8px"><b>${T.sug}</b>${need.length?`<ul style="margin:3px 0;padding-left:18px">${need.map(o=>`<li><b>${E(tn(o))}:</b> ${E(lang==='as'?o.topic.suggestion_as:o.topic.suggestion_en)} <span style="color:#555">(${T.rev}: ${o.wrong.join(', ')})</span></li>`).join('')}</ul>`:`<div>${T.none}</div>`}</div>
  <div style="margin-top:8px"><b>${T.remark}:</b> ${remark?E(remark):'<div style="border-bottom:1px solid #777;height:20px"></div><div style="border-bottom:1px solid #777;height:20px"></div>'}</div>
  <div style="display:flex;justify-content:space-between;margin-top:30px"><span>${T.teacher}</span><span>${T.guardian}</span></div></div>`;
}
const CARD_CSS='#qbPrintStage .pkc{font-size:12px}#qbPrintStage .pkc th,#qbPrintStage .pkc td{font-size:12px;border:1px solid #999;padding:2px 5px;text-align:left}#qbPrintStage .pkc{break-after:page;page-break-after:always}#qbPrintStage .pkc:last-child{break-after:auto;page-break-after:auto}#qbPrintStage .pkbg{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:12mm}';
async function remarks(ids){
  const all=await fetchAll(()=>mine('pk_reports').order('id'));
  return new Map(all.filter(x=>ids.includes(x.attempt_id)).map(x=>[x.attempt_id,x.teacher_remark]));
}
const langFor=a=>$('pkRLang')?.value||a.medium;
window.pkView=async function(id){
  try{const x=latest().find(x=>x.a.id===id);if(!x)return;const rm=(await remarks([id])).get(id)||'';
    $('pkOne').innerHTML=`<div class="card"><div style="max-width:800px;overflow:auto">${card(x,langFor(x.a),rm)}</div><label>Teacher's remark</label><textarea id="pkRem" rows="2">${E(rm)}</textarea><div class="actions" style="margin-top:8px"><button onclick="pkSaveRemark('${id}')">💾 Save remark</button><button class="secondary" onclick="pkPrint('${id}')">🖨 Print</button></div></div>`;
    $('pkOne').scrollIntoView({behavior:'smooth'});
  }catch(e){fail(e,'Could not open the report card')}
};
window.pkSaveRemark=async function(id){
  try{const x=latest().find(x=>x.a.id===id);
    const {error}=await sb.from('pk_reports').upsert(Object.assign(reportRow(id,x.r),{teacher_remark:$('pkRem').value.trim()}),{onConflict:'attempt_id'});if(error)throw error;
    say('Remark saved.');pkView(id);
  }catch(e){fail(e,'Could not save the remark')}
};
window.pkPrint=async function(id){
  try{const list=latest().filter(x=>!id||x.a.id===id);if(!list.length)return say('Nothing to print.');
    const rm=await remarks(list.map(x=>x.a.id));
    await qbOpenPrintWindow('Report Cards Class '+S.test.class_level,list.map(x=>card(x,langFor(x.a),rm.get(x.a.id))).join(''),CARD_CSS);
  }catch(e){fail(e,'Could not print')}
};
window.pkDelete=async function(id){
  const x=latest().find(x=>x.a.id===id);if(!x||!confirm(`Delete the latest result of ${x.s.full_name}? This cannot be undone.`))return;
  try{const {error}=await sb.from('pk_attempts').delete().eq('id',id).eq('teacher_id',teacher.id);if(error)throw error;await loadTest(S.test.id);draw('reports')}catch(e){fail(e,'Could not delete')}
};

/* ---------- 4. class analysis ---------- */
function classData(){
  const list=latest();
  const topics=S.topics.map(t=>{const rs=list.map(x=>x.r.topics.find(o=>o.topic.id===t.id)).filter(Boolean);
    return {t,n:S.qs.filter(q=>q.topic_id===t.id).length,avg:pct(rs.reduce((a,o)=>a+o.ok,0),rs.reduce((a,o)=>a+o.n,0)),help:list.filter(x=>x.r.topics.some(o=>o.topic.id===t.id&&o.p<40))}}).sort((a,b)=>a.avg-b.avg);
  const qs=S.qs.map((q,i)=>{const c={};list.forEach(x=>c[x.a.marked[i]]=(c[x.a.marked[i]]||0)+1);const wrong=L.filter(l=>l!==q.answer&&c[l]).sort((a,b)=>c[b]-c[a])[0]||'';
    return {q,p:pct(c[q.answer]||0,list.length),wrong,wn:wrong?c[wrong]:0,blank:c['-']||0}}).sort((a,b)=>a.p-b.p);
  return {list,topics,qs};
}
function tabClass(){
  const {list,topics,qs}=classData();const tn=new Map(S.topics.map(t=>[t.id,t.name_en]));
  $('pkBody').innerHTML=`<div class="card">${groupSelect('pkGroupClass')}<p class="small muted">The latest test of each student is counted.</p>${list.length?`<div class="grid">${[4,3,2,1].map(k=>`<div style="background:${LEVELS[k].bg};border-radius:12px;padding:12px"><div class="small">Level ${k} — ${LEVELS[k].en}</div><div class="stat">${list.filter(x=>x.r.level===k).length}</div></div>`).join('')}</div><p><b>${list.length}</b> students · class average <b>${(list.reduce((a,x)=>a+x.r.percent,0)/list.length).toFixed(1)}%</b></p><div class="actions"><button onclick="pkExcel()">⬇ Excel</button></div>`:'<div class="muted">No result yet.</div>'}</div>
  ${list.length?`<div class="card"><h3 style="margin-top:0">Topics, weakest first</h3><div style="overflow:auto"><table><thead><tr><th>Topic</th><th>Questions</th><th>Class average</th><th>Remedial group (below 40%)</th></tr></thead><tbody>${topics.map(o=>`<tr><td>${E(o.t.name_en)}</td><td>${o.n}${o.n<4?' ⚠':''}</td><td><b>${o.avg}%</b></td><td>${o.help.length?`<b>${o.help.length}:</b> ${E(o.help.map(x=>`${x.s.full_name} (${x.s.roll_no})`).join(', '))}`:'—'}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h3 style="margin-top:0">10 hardest questions</h3><div style="overflow:auto"><table><thead><tr><th>Q</th><th>Question</th><th>Topic</th><th>% correct</th><th>Answer</th><th>Most chosen wrong option</th><th>Blank</th></tr></thead><tbody>${qs.slice(0,10).map(o=>`<tr><td>${o.q.q_no}</td><td>${math(o.q.question_en)}</td><td>${E(tn.get(o.q.topic_id))}</td><td><b>${o.p}%</b></td><td>${o.q.answer}</td><td>${o.wrong?`${o.wrong} (${o.wn})`:'—'}</td><td>${o.blank}</td></tr>`).join('')}</tbody></table></div></div>`:''}`;
  typeset($('pkBody'));
}
window.pkGroupClass=g=>{S.group=g;tabClass()};
window.pkExcel=async function(){
  try{if(!window.XLSX)await skhLib('xlsx');const {list,topics,qs}=classData(),wb=XLSX.utils.book_new(),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),n);
    const order=S.topics;
    add('Students',[['Roll No','Name','Group','Marks','Out of','%','Level',...order.map(t=>t.name_en+' %')],...list.map(x=>[x.s.roll_no,x.s.full_name,groupName(x.s.school_group_id),x.r.score,S.qs.length,x.r.percent,x.r.level,...order.map(t=>x.r.topics.find(o=>o.topic.id===t.id)?.p??'')])]);
    add('Topics',[['Topic','Questions','Class average %','Students below 40%'],...topics.map(o=>[o.t.name_en,o.n,o.avg,o.help.map(x=>x.s.full_name).join(', ')])]);
    add('Questions',[['Q No','% correct','Answer','Most chosen wrong','Blank'],...qs.slice().sort((a,b)=>a.q.q_no-b.q.q_no).map(o=>[o.q.q_no,o.p,o.q.answer,o.wrong,o.blank])]);
    XLSX.writeFile(wb,'PK_Test_Class_'+S.test.class_level+'_Analysis.xlsx');
  }catch(e){fail(e,'Could not make the Excel')}
};
})();
