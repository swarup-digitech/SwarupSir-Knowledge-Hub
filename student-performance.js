/* Swarup Sir's Knowledge Hub — V60 student view: "My Performance" (School Course).
 * Shows the student's OMR results, chapter-wise accuracy, questions to revise and descriptive grades.
 * Needs sql/school/V60_PAPER_SETS_PERFORMANCE_ERROR_BANK.sql. Loaded by main.html (optional). */
(function(){
'use strict';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GR={GOOD:['Good','#dcfce7'],NEEDS_IMPROVEMENT:['Needs Improvement','#fef3c7'],POOR:['Poor','#fee2e2']};
const pct=(a,b)=>b?Math.round(a*1000/b)/10:0,col=p=>p<40?'#fee2e2':p<60?'#fef3c7':'#dcfce7';
function inject(){
  try{
    if(typeof profile==='undefined'||profile?.role!=='student'||String(profile.course||'').toUpperCase()!=='SCHOOL')return;
    const c=document.getElementById('school-dashboard-content');if(!c||document.getElementById('spStuCard'))return;
    const d=document.createElement('div');d.className='card';d.id='spStuCard';
    d.innerHTML='<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><div><h2 style="margin:0">📈 My Performance</h2><div class="muted">Your test results, weak chapters and questions to revise.</div></div><button onclick="spStudentReport()">Open</button></div>';
    c.parentNode.insertBefore(d,c);
  }catch(_){}
}
new MutationObserver(inject).observe(document.documentElement,{childList:true,subtree:true});inject();
window.spStudentReport=async function(){
  try{
    render(`<div class="wrap">${header('My Performance',false)}<div class="card">Loading…</div></div>`);
    const [r,a,g]=await Promise.all([
      sb.from('school_paper_results').select('*').eq('student_id',current.id).order('created_at',{ascending:false}),
      sb.from('school_paper_answers').select('paper_id,question_id,is_correct,attempted,marked,key,chapter_name,q_text,cognitive_level').eq('student_id',current.id).limit(5000),
      sb.from('school_descriptive_grades').select('paper_id,paper_title,qno,grade,q_text,chapter_name').eq('student_id',current.id).order('qno').limit(2000)]);
    const err=r.error||a.error||g.error;if(err)throw err;
    const res=r.data||[],ans=a.data||[],gr=g.data||[];
    const ch=new Map();ans.forEach(x=>{const k=x.chapter_name||'Other';let o=ch.get(k);if(!o)ch.set(k,o={n:0,ok:0});o.n++;if(x.is_correct)o.ok++});
    const chRows=[...ch.entries()].map(([k,o])=>({k,n:o.n,p:pct(o.ok,o.n)})).sort((x,y)=>x.p-y.p);
    const papers=new Map();res.forEach(x=>papers.set(x.paper_id,{title:x.paper_title||'Test',date:x.created_at,res:x,ans:[],gr:[]}));
    ans.forEach(x=>papers.get(x.paper_id)?.ans.push(x));
    gr.forEach(x=>{if(!papers.has(x.paper_id))papers.set(x.paper_id,{title:x.paper_title||'Test',date:null,res:null,ans:[],gr:[]});papers.get(x.paper_id).gr.push(x)});
    const body=!papers.size?'<div class="card"><div class="muted">No test results have been added yet.</div></div>':`
    <div class="card"><h3 style="margin-top:0">Chapter-wise accuracy (MCQ)</h3>${chRows.map(o=>`<div style="margin:6px 0"><div style="display:flex;justify-content:space-between"><span>${E(o.k)}</span><b>${o.p}%</b></div><div style="background:#e2e8f0;border-radius:6px;height:10px"><div style="width:${o.p}%;background:${o.p<40?'#ef4444':o.p<60?'#f59e0b':'#22c55e'};height:10px;border-radius:6px"></div></div></div>`).join('')||'<div class="muted">—</div>'}
    ${chRows.filter(o=>o.p<50).length?`<div class="notice" style="margin-top:10px"><b>Focus on:</b> ${chRows.filter(o=>o.p<50).map(o=>E(o.k)).join('; ')}</div>`:''}</div>
    ${[...papers.values()].map(P=>{const wrong=P.ans.filter(x=>!x.is_correct);return `<div class="card"><h3 style="margin-top:0">${E(P.title)}</h3>${P.res?`<div style="display:flex;gap:18px;flex-wrap:wrap"><div><div class="muted small">Marks</div><h2 style="margin:0">${P.res.total_marks} / ${P.res.max_marks}</h2></div><div><div class="muted small">Percentage</div><h2 style="margin:0">${pct(P.res.total_marks,P.res.max_marks)}%</h2></div><div><div class="muted small">Right / Wrong / Blank</div><h2 style="margin:0">${P.res.correct} / ${P.res.incorrect} / ${P.res.not_attempted}</h2></div></div>`:''}
      ${wrong.length?`<details style="margin-top:10px"><summary><b>Questions to revise (${wrong.length})</b></summary>${wrong.map(x=>`<div class="student-card"><div class="qb-sp-math">${E(x.q_text||'')}</div><div class="small muted">${E(x.chapter_name||'')} · You marked <b>${E(x.marked||'—')}</b> · Correct <b>${E(x.key||'')}</b></div></div>`).join('')}</details>`:''}
      ${P.gr.length?`<h4 style="margin:12px 0 4px">Descriptive questions</h4><table><thead><tr><th>Q</th><th>Question</th><th>Grade</th></tr></thead><tbody>${P.gr.map(x=>`<tr><td>${x.qno}</td><td class="qb-sp-math">${E(x.q_text||'')}</td><td style="background:${(GR[x.grade]||[])[1]||'#fff'}"><b>${(GR[x.grade]||[x.grade])[0]}</b></td></tr>`).join('')}</tbody></table>`:''}</div>`}).join('')}`;
    render(`<div class="wrap">${header('My Performance',false)}<div class="card"><button class="secondary" onclick="schoolStudentHome()">← Dashboard</button></div>${body}</div>`);
    try{for(let i=0;i<60&&!window.MathJax?.typesetPromise;i++)await new Promise(z=>setTimeout(z,50));await window.MathJax?.typesetPromise?.([...document.querySelectorAll('.qb-sp-math')])}catch(_){}
  }catch(e){console.error(e);render(`<div class="wrap">${header('My Performance',false)}<div class="card"><div class="notice">Could not load your performance: ${E(e.message||e)}</div><button onclick="schoolStudentHome()">← Dashboard</button></div></div>`)}
};
})();
