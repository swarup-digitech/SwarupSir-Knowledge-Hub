/* End Session / Start New Session  (JNVST + School)
   Needs sql/core/END_SESSION_RESET.sql (run once).  Open with  endSessionOpen()
   Fee records are never touched. */
(function(root){
'use strict';
const q$=id=>document.getElementById(id);
const e=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const say=m=>{try{(root.notify||alert)(m)}catch(_){alert(m)}};
const ST={classes:[],students:[],pick:new Set(),cls:'',ok:false,backedUp:false};
const DATA_TABLES={
  tests:['attempts','assignment_students','mock_test_attempts','mock_test_students','school_assessment_students','school_answer_submissions'],
  omr:['omr_responses','aissee_omr_results','school_paper_results','school_paper_answers','school_descriptive_grades'],
  errorbank:['student_question_performance','school_student_question_performance']};
const LABEL={attempts:'Online tests (attempts)',assignment_students:'Assigned tests',mock_test_attempts:'Mock test attempts',mock_test_students:'Mock tests assigned',school_assessment_students:'School tests assigned',school_answer_submissions:'School answer sheets',omr_responses:'OMR answers',aissee_omr_results:'AISSEE OMR results',school_paper_results:'School paper results',school_paper_answers:'School paper answers',school_descriptive_grades:'Descriptive grades',student_question_performance:'Error bank (JNVST)',school_student_question_performance:'Error bank (School)',class_membership:'Removed from classes',kept_because_of_fee_record:'Names kept (fee record exists)',logins_deleted:'Logins deleted completely',logins_blocked_fee_kept:'Logins blocked (fee record kept)'};

async function uid(){const r=await sb.auth.getUser();return r?.data?.user?.id}
async function load(){
  const me=await uid();
  const cr=await sb.from('classes').select('id,name,course').eq('teacher_id',me).order('name');if(cr.error)throw cr.error;
  ST.classes=cr.data||[];
  const ids=ST.classes.map(c=>c.id);let cs=[];
  for(let i=0;i<ids.length;i+=50){const r=await sb.from('class_students').select('class_id,student_id').in('class_id',ids.slice(i,i+50));if(r.error)throw r.error;cs=cs.concat(r.data||[]);}
  const sids=[...new Set(cs.map(x=>x.student_id))];let pr=[];
  for(let i=0;i<sids.length;i+=100){const r=await sb.from('profiles').select('id,full_name,roll_no').in('id',sids.slice(i,i+100));if(r.error)throw r.error;pr=pr.concat(r.data||[]);}
  const pm=new Map(pr.map(p=>[p.id,p])),cm=new Map(ST.classes.map(c=>[c.id,c]));
  const by=new Map();
  cs.forEach(x=>{const p=pm.get(x.student_id);if(!p)return;let o=by.get(p.id);if(!o)by.set(p.id,o={id:p.id,name:p.full_name||'',roll:p.roll_no||'',classes:[],classIds:[]});o.classes.push(cm.get(x.class_id)?.name||'');o.classIds.push(x.class_id)});
  ST.students=[...by.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
function shown(){return ST.students.filter(s=>!ST.cls||s.classIds.includes(ST.cls))}
function paint(){
  const box=q$('esRows');if(!box)return;const rows=shown();
  box.innerHTML=rows.map(s=>`<label style="display:flex;gap:10px;align-items:center;padding:6px 8px;border-bottom:1px solid #e2e8f0;cursor:pointer"><input type="checkbox" style="width:20px;height:20px" ${ST.pick.has(s.id)?'checked':''} onchange="endSessionTick('${s.id}',this.checked)"><b>${e(s.name)}</b><span class="small muted">${e(s.roll?'Roll '+s.roll+' · ':'')}${e(s.classes.join(', '))}</span></label>`).join('')||'<div class="muted">No students.</div>';
  const c=q$('esCount');if(c)c.textContent=ST.pick.size+' selected';
}
function opts(){
  return {clear:{tests:!!q$('esTests')?.checked,omr:!!q$('esOmr')?.checked,errorbank:!!q$('esEb')?.checked},
    remove:!!q$('esRemove')?.checked,delLogin:!!q$('esLogin')?.checked,skip:!!q$('esSkip')?.checked,label:(q$('esLabel')?.value||'').trim()};
}
async function call(dry){
  const o=opts();
  if(!ST.pick.size)throw new Error('Select at least one student.');
  if(!o.clear.tests&&!o.clear.omr&&!o.clear.errorbank&&!o.remove&&!o.delLogin)throw new Error('Tick at least one thing to clear.');
  const r=await sb.rpc('session_reset',{p_student_ids:[...ST.pick],p_clear:o.clear,p_remove:o.remove,p_delete_login:o.delLogin,p_skip_balance:o.skip,p_dry_run:dry,p_label:o.label||null,p_captcha:CID});
  if(r.error)throw r.error;return r.data;
}
function show(d){
  const rows=Object.entries(d.counts||{}).map(([k,v])=>`<tr><td>${e(LABEL[k]||k)}</td><td style="text-align:right"><b>${v}</b></td></tr>`).join('');
  const sk=(d.skipped_with_balance||[]);
  return `<div class="${d.dry_run?'notice':'success'}"><b>${d.students} student(s)</b> ${d.dry_run?'will be reset.':'were reset.'}</div>
   <table style="margin-top:8px"><tbody>${rows||'<tr><td class="muted">Nothing to clear.</td></tr>'}</tbody></table>
   ${sk.length?`<div class="notice small" style="margin-top:8px"><b>Skipped (balance fee is due, data kept):</b> ${e(sk.join(', '))}</div>`:''}
   <div class="small muted" style="margin-top:6px">Fee accounts and payments are never changed.</div>`;
}
async function preview(){
  const b=q$('esOut');b.innerHTML='Counting…';
  try{const d=await call(true);b.innerHTML=show(d);ST.ok=true;}
  catch(x){ST.ok=false;b.innerHTML=`<div class="notice">${e(/does not exist|schema cache|Could not find/i.test(x.message||'')?'Run sql/core/END_SESSION_RESET.sql once in Supabase SQL Editor first.':(x.message||x))}</div>`}
}
async function allRows(t,ids){
  let out=[];
  for(let i=0;i<ids.length;i+=80){
    for(let from=0;;from+=1000){
      const r=await sb.from(t).select('*').in('student_id',ids.slice(i,i+80)).range(from,from+999);
      if(r.error)return out.length?out:null;           // table missing -> skip
      out=out.concat(r.data||[]);if((r.data||[]).length<1000)break;
    }
  }return out;
}
async function backup(step){step=step||(()=>{});
  if(typeof skhLib==='function')await skhLib('xlsx');
  if(!root.XLSX)throw new Error('Excel library did not load. Check internet and try again.');
  const o=opts(),ids=[...ST.pick],wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(ST.students.filter(s=>ST.pick.has(s.id)).map(s=>({Name:s.name,Roll:s.roll,Class:s.classes.join(', '),ID:s.id}))),'Students');
  const jobs=['student_fee_accounts','student_fee_payments'];['tests','omr','errorbank'].forEach(k=>{if(o.clear[k])DATA_TABLES[k].forEach(t=>jobs.push(t))});let done=0;
  step('Backup: reading fee records (0/'+jobs.length+')');
  const fa=await allRows('student_fee_accounts',ids);step('Backup: reading data (1/'+jobs.length+')');const fp=await allRows('student_fee_payments',ids);done=2;
  if(fa)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(fa.length?fa:[{note:'none'}]),'Fee accounts');
  if(fp)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(fp.length?fp:[{note:'none'}]),'Fee payments');
  for(const k of ['tests','omr','errorbank'])if(o.clear[k])for(const t of DATA_TABLES[k]){
    step('Backup: reading '+(LABEL[t]||t)+' ('+(++done-1)+'/'+jobs.length+')');const rows=await allRows(t,ids);if(!rows||!rows.length)continue;
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.map(r=>{const c={};Object.keys(r).forEach(h=>{c[h]=typeof r[h]==='object'&&r[h]!==null?JSON.stringify(r[h]):r[h]});return c})),t.slice(0,31));
  }
  XLSX.writeFile(wb,'Session_Backup_'+(o.label||new Date().toISOString().slice(0,10)).replace(/[^\w.-]+/g,'_')+'.xlsx');
}
function prog(n,msg,bad){
  const b=q$('esProg');if(!b)return;
  const names=['1. Excel backup','2. Clearing data','3. Done'];
  b.innerHTML=`<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${names.map((t,i)=>`<span style="padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:${i+1<n||n>=3&&!bad?'#bbf7d0':i+1===n?(bad?'#fecaca':'#fde68a'):'#e2e8f0'}">${i+1<n||n>=3&&!bad?'✔ ':''}${t}</span>`).join('')}</div>
  <div style="height:8px;background:#e2e8f0;border-radius:6px;overflow:hidden"><div style="height:100%;width:${bad?100:Math.min(100,(n-1)*50+25)}%;background:${bad?'#dc2626':'#16a34a'};${bad||n>=3?'':'animation:esPulse 1s infinite alternate'}"></div></div>
  <div style="margin-top:8px;font-weight:700;color:${bad?'#b91c1c':'#0f172a'}">${bad?'':n<3?'⏳ ':''}${e(msg)}</div>${n<3&&!bad?'<div class="small muted">This can take a minute for many students. Please wait. Do not close or refresh this page.</div>':''}`;
  b.scrollIntoView({block:'nearest'});
}
async function go(){
  const w=(q$('esWord')?.value||'').trim(),btn=q$('esGo'),b=q$('esOut');
  if(!ST.ok){prog(1,'First click the button "1. Show what will be cleared" above, check the numbers, then come back here.',true);return}
  if(w!=='RESET'){prog(1,'Type the word RESET (capital letters) in the box, then click again.',true);return}
  if(!document.getElementById('esStyle')){const st=document.createElement('style');st.id='esStyle';st.textContent='@keyframes esPulse{from{opacity:.45}to{opacity:1}}';document.head.appendChild(st)}
  btn.disabled=true;const t0=Date.now();
  const tick=setInterval(()=>{const m=q$('esTime');if(m)m.textContent=Math.round((Date.now()-t0)/1000)+' sec'},500);
  prog(1,'Starting… preparing the Excel backup');
  try{
    await backup(m=>prog(1,m));
    prog(2,'Backup downloaded. Now clearing the data…');
    const d=await call(false);
    prog(3,'Finished. '+d.students+' student(s) reset. The backup Excel file is in your Downloads.');
    b.innerHTML=show(d);
    ST.pick.clear();ST.ok=false;await load();paint();
  }catch(x){console.error(x);prog(1,'Stopped: '+(x.message||x)+'. Nothing was deleted after this point. You can try again.',true);btn.disabled=false}
  finally{clearInterval(tick)}
}
async function open(){
  const old=q$('esDlg');if(old)old.remove();
  const d=document.createElement('div');d.id='esDlg';
  d.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99990;display:flex;align-items:center;justify-content:center;padding:14px';
  d.innerHTML=`<div class="card" style="max-width:1000px;width:100%;margin:0;max-height:94vh;overflow:auto">
   <div style="display:flex;justify-content:space-between;gap:10px"><div><h2 style="margin:0">🔄 End Session / Start New Session</h2><div class="small muted">Clear old data of chosen students. Fee records, total collection and balance are never touched.</div></div><button class="secondary" onclick="document.getElementById('esDlg').remove()">Close</button></div>
   <div id="esBody" class="muted" style="margin-top:10px">Loading…</div></div>`;
  document.body.appendChild(d);
  otpStep();
}
async function begin(){
  try{await load()}catch(x){q$('esBody').innerHTML=`<div class="notice">${e(x.message||x)}</div>`;return}
  q$('esBody').innerHTML=`<div class="grid">
    <div><label>Show class / group</label><select id="esCls" onchange="endSessionClass(this.value)"><option value="">All students</option>${ST.classes.map(c=>`<option value="${c.id}">${e(c.name)}</option>`).join('')}</select></div>
    <div><label>Old session name (for your record)</label><input id="esLabel" placeholder="e.g. 2026-27"></div></div>
   <div class="actions" style="margin:8px 0;align-items:center"><button class="secondary" onclick="endSessionAll(true)">Tick all shown</button><button class="secondary" onclick="endSessionAll(false)">Clear ticks</button><span id="esCount" class="small muted"></span></div>
   <div id="esRows" style="max-height:230px;overflow:auto;border:1px solid #e2e8f0;border-radius:10px"></div>
   <h3 style="margin:14px 0 4px">What to clear</h3>
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="esTests" checked> Online tests, answers and assignments</label>
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="esOmr" checked> OMR results, school paper results and grades</label>
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="esEb" checked> Error bank (mistake lists)</label>
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="esRemove"> Also remove students from their classes / groups (they will not appear in the new session)</label>
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="esLogin"> Delete student credentials (user id + password) — login stops working. Fee records stay safe.</label>
   <label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="esSkip" checked> Skip students who still have balance fee (keep their data)</label>
   <div class="actions" style="margin-top:12px"><button onclick="endSessionPreview()">1. Show what will be cleared</button></div>
   <div id="esOut" style="margin-top:8px"></div>
   <div class="card" style="border:2px solid #dc2626;background:#fef2f2;margin-top:10px">
     <b>2. Confirm</b><div class="small muted">An Excel backup downloads first, then data is deleted. This cannot be undone.</div>
     <div class="actions" style="margin-top:6px;align-items:center"><input id="esWord" placeholder="Type RESET" style="max-width:160px"><button id="esGo" class="danger" onclick="endSessionGo()">Backup &amp; Reset</button></div><div id="esProg"></div></div>`;
  paint();
  ['esTests','esOmr','esEb','esRemove','esLogin','esSkip'].forEach(i=>q$(i).addEventListener('change',()=>{ST.ok=false;0;q$('esOut').innerHTML=''}));
}
/* ---- captcha gate ---- */
let CID=null;
function drawCaptcha(text){
  const cv=q$('esCv');if(!cv)return;const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);
  x.fillStyle='#f1f5f9';x.fillRect(0,0,cv.width,cv.height);
  for(let i=0;i<7;i++){x.strokeStyle='hsl('+Math.random()*360+',50%,55%)';x.lineWidth=1+Math.random()*1.5;x.beginPath();x.moveTo(Math.random()*cv.width,Math.random()*cv.height);x.lineTo(Math.random()*cv.width,Math.random()*cv.height);x.stroke();}
  for(let i=0;i<text.length;i++){x.save();x.translate(18+i*27,30+Math.random()*8);x.rotate((Math.random()-.5)*.6);x.font='bold '+(26+Math.random()*6)+'px Arial';x.fillStyle='hsl('+Math.random()*360+',60%,30%)';x.fillText(text[i],0,0);x.restore();}
  for(let i=0;i<60;i++){x.fillStyle='rgba(0,0,0,.25)';x.fillRect(Math.random()*cv.width,Math.random()*cv.height,2,2);}
}
async function newCaptcha(){
  const m=q$('esOtpMsg');if(m)m.textContent='';const c=q$('esCode');if(c)c.value='';
  const r=await sb.rpc('session_captcha_new');
  if(r.error){if(m)m.innerHTML='<span style="color:#b91c1c">'+e(/does not exist|schema cache|Could not find/i.test(r.error.message||'')?'Run sql/core/END_SESSION_RESET.sql once in Supabase SQL Editor first.':r.error.message)+'</span>';return}
  CID=r.data.id;drawCaptcha(r.data.text);
}
function otpStep(){
  CID=null;
  q$('esBody').innerHTML=`<div class="notice">For safety, solve this captcha to continue. Type the letters and numbers you see.</div>
   <div class="actions" style="margin-top:10px;align-items:center"><canvas id="esCv" width="160" height="48" style="border:1px solid #cbd5e1;border-radius:8px"></canvas><button class="secondary" onclick="endSessionNewCaptcha()">↻ New</button></div>
   <div class="actions" style="margin-top:8px"><input id="esCode" maxlength="8" placeholder="Type here" autocomplete="off" style="max-width:170px;text-transform:uppercase"><button onclick="endSessionVerify()">Verify</button></div><div id="esOtpMsg" class="small" style="margin-top:8px"></div>`;
  newCaptcha();
}
root.endSessionNewCaptcha=newCaptcha;
root.endSessionVerify=async()=>{
  const m=q$('esOtpMsg'),t=(q$('esCode').value||'').trim();if(!t||!CID)return;m.textContent='Checking…';
  const r=await sb.rpc('session_captcha_check',{p_id:CID,p_answer:t});
  if(r.error||!r.data){m.innerHTML='<span style="color:#b91c1c">Wrong captcha. Try again.</span>';newCaptcha();return}
  q$('esBody').innerHTML='Loading…';begin();
};
root.endSessionOpen=open;
root.endSessionTick=(id,on)=>{on?ST.pick.add(id):ST.pick.delete(id);ST.ok=false;const g=q$('esGo');q$('esOut').innerHTML='';const c=q$('esCount');if(c)c.textContent=ST.pick.size+' selected'};
root.endSessionAll=on=>{shown().forEach(s=>on?ST.pick.add(s.id):ST.pick.delete(s.id));ST.ok=false;0;q$('esOut').innerHTML='';paint()};
root.endSessionClass=v=>{ST.cls=v;paint()};
root.endSessionPreview=preview;root.endSessionGo=go;
/* ---- "Danger zone" group: shown only on the teacher HOME page, to the right of Teacher Tools ---- */
(function css(){if(q$('esZoneCss'))return;const st=document.createElement('style');st.id='esZoneCss';
  st.textContent='.esRow{display:flex;gap:14px;align-items:stretch;flex-wrap:wrap;margin:0 0 16px}.esRow>.esMain{flex:1 1 520px;min-width:0;margin:0!important}'
  +'.esRow>.esSide{flex:0 0 210px;display:none}.esRow>.esSide.on{display:block}'
  +'.esBox{height:100%;box-sizing:border-box;border:2px solid #dc2626;background:#fef2f2;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px}'
  +'.esBox h3{margin:0;color:#991b1b;font-size:17px}.esBox button{background:#b91c1c!important;color:#fff!important;border:0;width:100%;font-weight:700;padding:10px 6px;border-radius:10px;cursor:pointer}'
  +'.esBox small{color:#7f1d1d}@media(max-width:760px){.esRow>.esSide{flex:1 1 100%}}';
  document.head.appendChild(st)})();
function fill(slot){
  if(!slot.firstChild)slot.innerHTML='<div class="esBox"><h3>⚠ Danger zone</h3><button onclick="endSessionOpen()">🔄 End Session / New Session</button><small>Captcha needed</small></div>';
  slot.classList.add('on');
}
let _role=null;
async function check(){
  try{
    const old=q$('esZone');if(old)old.remove();
    const slot=q$('esZoneSlot');if(!slot)return;
    const u=(await sb.auth.getUser())?.data?.user;
    if(!u){_role=null}else if(!_role||_role.id!==u.id){const r=await sb.from('profiles').select('role').eq('id',u.id).maybeSingle();_role={id:u.id,role:r?.data?.role}}
    if(_role&&_role.role==='teacher')fill(slot);else{slot.classList.remove('on');slot.innerHTML=''}
  }catch(_){}
}
try{new MutationObserver(()=>{const sl=q$('esZoneSlot');if(sl&&!sl.classList.contains('on'))check()}).observe(document.body,{childList:true,subtree:true})}catch(_){}
setInterval(check,2500);check();
})(window);
