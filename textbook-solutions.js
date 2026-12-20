/* Swarup Sir's Knowledge Hub — V73 Textbook Solutions (School Course).
 * Teacher (teacher-dashboard.html): books, import solutions made by solution_importer.py, browse / search by author,
 *   authors, student access.      -> TBS.teacherHome()
 * Student (school-dashboard.html): books in the student's subscription; each solution opens as Strategy, then Why, then
 *   the worked solution. The author code and date are never sent to a student.   -> TBS.studentHome()
 * Needs sql/V73_TEXTBOOK_SOLUTIONS.sql (run once). */
(function(){
'use strict';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{try{notify(m)}catch(_){alert(m instanceof Error?m.message:m)}};
const SQLMSG='Please run sql/V73_TEXTBOOK_SOLUTIONS.sql in Supabase → SQL Editor once, then refresh this page.';
const notReady=err=>!!err&&(['42P01','PGRST205','PGRST202','42883'].includes(err.code)||(/textbook_/.test(err.message||'')&&/does not exist|schema cache|not find/i.test(err.message||'')));
const fail=err=>say(notReady(err)?SQLMSG:(err&&err.message)||String(err));
const nat=(a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true,sensitivity:'base'});
const IS_TEACHER=()=>typeof teacher!=='undefined'&&!!teacher&&typeof schoolSubjects!=='undefined';
const paint=(h,keepScroll)=>{css();document.getElementById('app').innerHTML=h;if(!keepScroll)window.scrollTo(0,0)};
const goBack=()=>IS_TEACHER()?window.home():window.schoolHome();
const fmtDate=iso=>{if(!iso)return '—';const d=new Date(iso+'T00:00:00');return isNaN(d)?E(iso):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
const hdr=t=>(typeof header==='function')?header(t):`<h1>${E(t)}</h1>`;
// Supabase returns at most 1000 rows per request, so long lists are read page by page.
async function pageAll(make){
  const out=[];
  for(let from=0;;from+=1000){
    const {data,error}=await make().range(from,from+999);
    if(error)throw error;
    out.push(...(data||[]));
    if(!data||data.length<1000)break;
  }
  return out;
}
/* ---------- the question (from the School Question Bank, English + Assamese) ---------- */
// Same text rules as the Question Bank: $...$ and $$...$$ are LaTeX, line breaks are kept.
function mathHtml(t){
  let s=String(t==null?'':t);if(!s)return '';
  s=s.replace(/\$\$(.*?)\$\$/gs,'\\[$1\\]').replace(/(?<!\\)\$(?!\$)(.*?)(?<!\\)\$/gs,'\\($1\\)').replace(/\\\$/g,'$');
  return E(s).replace(/\n/g,'<br>');
}
const has=v=>!!String(v==null?'':v).trim();
function qHasAs(q){return !!q&&(has(q.as)||(q.blocks||[]).some(b=>b.type==='TEXT'&&has(b.as))||(q.options||[]).some(o=>has(o.as)))}
function qHasAny(q){return !!q&&(has(q.en)||has(q.as)||(q.blocks||[]).length>0)}
function medium(){
  try{const v=localStorage.getItem('skh_medium_'+(typeof current!=='undefined'&&current&&current.id||''));if(v==='AS'||v==='EN')return v}catch(_){}
  const sub=String((typeof schoolGroupName!=='undefined'?schoolGroupName:window._skhSubName)||'').trim();
  return (/^(as|assamese)$/i.test(sub)||/assamese|অসমীয়া/i.test(sub))?'AS':'EN';
}
function qBody(q,lang){
  const pick=(en,as)=>(lang==='AS'?(has(as)?as:en):(has(en)?en:as))||'';
  let h='';
  (q.blocks||[]).forEach(b=>{
    if(b.type==='TEXT'){const t=pick(b.en,b.as);if(has(t))h+=`<p>${mathHtml(t)}</p>`}
    else if(b.type==='IMAGE'&&/^https?:\/\//.test(b.url||'')&&(!b.lang||b.lang==='ALL'||b.lang===lang)){
      const w=Math.min(100,Math.max(10,Number(b.width)||70));
      h+=`<p style="text-align:center"><img class="qimg" src="${E(b.url)}" alt="${E(b.alt||'')}" style="width:${w}%;max-width:100%"></p>`;
    }
  });
  if(!h){const t=pick(q.en,q.as);if(has(t))h=`<p>${mathHtml(t)}</p>`}
  const opts=(q.options||[]).filter(o=>has(pick(o.en,o.as)));
  if(opts.length)h+=`<div style="margin-top:6px">${opts.map(o=>`<div>${E(o.label)}. ${mathHtml(pick(o.en,o.as))}</div>`).join('')}</div>`;
  return h;
}
function typeset(){try{if(window.MathJax&&window.MathJax.typesetPromise)window.MathJax.typesetPromise([document.getElementById('app')]).catch(()=>{})}catch(_){}}

/* ---------- styles (added once) ---------- */
function css(){
  if(document.getElementById('tbs-css'))return;
  const s=document.createElement('style');s.id='tbs-css';
  s.textContent=`
  .tbs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
  .tbs-book{border:1px solid #dbe3ee;border-radius:12px;padding:14px;background:#fff}
  .tbs-book h3{margin:0 0 4px}
  .tbs-chip{display:inline-block;padding:2px 9px;border-radius:99px;background:#eef2ff;color:#3730a3;font-size:12px;margin:0 6px 4px 0}
  .tbs-q{display:inline-block;margin:0 8px 8px 0;padding:7px 12px;border-radius:9px;border:1px solid #cbd5e1;background:#fff;color:#172033;font-weight:600}
  .tbs-q:hover{border-color:#2563eb;background:#eff6ff}
  .tbs-sec{padding:6px 12px;border-radius:99px;border:1px solid #cbd5e1;background:#fff;color:#172033;margin:0 6px 8px 0}
  .tbs-sec.on{background:#2563eb;color:#fff;border-color:#2563eb}
  .tbs-tbl{width:100%;border-collapse:collapse;font-size:14px}
  .tbs-tbl th,.tbs-tbl td{padding:7px 8px;border-bottom:1px solid #e5eaf1;text-align:left;vertical-align:middle}
  .tbs-tbl th{background:#f1f5f9;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#475569}
  .tbs-step{border-left:4px solid var(--c);background:#fff;box-shadow:0 0 0 1px #e8edf3 inset;border-radius:0 8px 8px 0;padding:10px 14px;margin:12px 0}
  .tbs-step h3{margin:0 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--c)}
  .tbs-step.q{--c:#475569;background:#f8fafc}.tbs-step.q h4{margin:10px 0 2px;font-size:12px;color:#64748b}.tbs-step.s{--c:#1f6feb}.tbs-step.w{--c:#b7791f}.tbs-step.o{--c:#1d8a4f}
  .tbs-body{font-family:"Times New Roman",Georgia,serif;font-size:18px;line-height:1.5;color:#172033}
  .tbs-body p{margin:.35em 0}
  .tbs-body img.eq{vertical-align:middle;max-width:100%;height:auto}
  .tbs-body .tab{display:inline-block;width:1.6em}
  .tbs-body p>.tab:first-child{width:2.6em}
  .tbs-meta{display:flex;flex-wrap:wrap;gap:6px 16px;color:#475569;font-size:14px}
  .tbs-meta b{color:#1e3a8a}
  .tbs-warn{color:#b45309}.tbs-ok{color:#166534}.tbs-bad{color:#b91c1c}
  `;
  document.head.appendChild(s);
}

/* ---------- safe HTML: only what the importer produces ---------- */
const OKTAG={P:1,B:1,I:1,U:1,SUP:1,SUB:1,BR:1,SPAN:1,IMG:1,STRONG:1,EM:1};
function clean(html){
  const doc=new DOMParser().parseFromString('<body>'+String(html||'')+'</body>','text/html');
  (function walk(n){
    [...n.childNodes].forEach(c=>{
      if(c.nodeType===3)return;
      if(c.nodeType!==1){c.remove();return}
      if(!OKTAG[c.tagName]){c.replaceWith(doc.createTextNode(c.textContent));return}
      for(const a of [...c.attributes]){
        let keep=false;
        if(c.tagName==='IMG'){
          keep=(a.name==='src'&&/^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(a.value))||(a.name==='class'&&a.value==='eq')||
               (a.name==='style'&&/^width:[\d.]+em$/.test(a.value))||a.name==='alt';
        }else if(c.tagName==='SPAN'){keep=a.name==='class'&&a.value==='tab'}
        if(!keep)c.removeAttribute(a.name);
      }
      if(c.tagName==='IMG'&&!c.getAttribute('src')){c.remove();return}
      walk(c);
    });
  })(doc.body);
  return doc.body.innerHTML;
}

/* ---------- one solution card (student: stepwise; teacher: all at once) ---------- */
let ST={step:0,row:null,teacherView:false,meta:null,backFn:null,previewStudent:false};
const LBL={EN:{q:'Question',s:'Strategy',w:'Why',o:'Solution',name:'English'},AS:{q:'প্ৰশ্ন',s:'কৌশল',w:'কিয়',o:'সমাধান',name:'অসমীয়া'}};
const solHas=x=>!!x&&(has(x.strategy)||has(x.why)||has(x.solution));
const curLang=()=>{const r=ST.row;return (qHasAs(r.q)||solHas(r.sol.AS))?medium():'EN'};
function questionPanel(full,L){
  const q=ST.row.q;
  if(!qHasAny(q))return ST.teacherView?`<div class="notice small" style="margin:12px 0"><b>No question linked.</b> Add it in the Question Bank with <b>Textbook Reference = ${E((ST.meta&&ST.meta.book_code||'')+'-'+ST.row.section_code+'-'+ST.row.question_no)}</b> and it will appear here in both languages.</div>`:'';
  if(full){ // teacher: both languages one after the other
    return `<div class="tbs-step q"><h3>Question</h3><div class="tbs-body"><h4>English</h4>${qBody(q,'EN')||'<span class="muted">—</span>'}${qHasAs(q)?`<h4>অসমীয়া</h4>${qBody(q,'AS')}`:''}</div></div>`;
  }
  return `<div class="tbs-step q"><h3>${LBL[L].q}</h3><div class="tbs-body">${qBody(q,L)}</div></div>`;
}
const stepBlock=(cls,title,html)=>`<div class="tbs-step ${cls}"><h3${/[\u0980-\u09FF]/.test(title)?' style="letter-spacing:0;font-size:14px"':''}>${title}</h3><div class="tbs-body">${clean(html)||'<span class="muted">—</span>'}</div></div>`;
function cardHtml(){
  const r=ST.row,full=ST.teacherView&&!ST.previewStudent,m=ST.meta||{};
  const L=curLang(),anyAs=qHasAs(r.q)||solHas(r.sol.AS);
  let h=`<div class="card"><div class="tbs-meta"><span>Book <b>${E(full?(m.book_code?m.book_code+' — ':'')+(m.book_title||''):(m.book_title||''))}</b></span><span>Section <b>${E(r.section_code)}</b></span>`+
        (anyAs&&!full?`<button type="button" class="secondary" aria-label="Change language" style="margin-left:auto;padding:4px 12px;font-weight:700" onclick="TBS.setLang('${L==='AS'?'EN':'AS'}')">${L==='AS'?'English':'অসমীয়া'}</button>`:'')+`</div>
    <h2 style="margin:8px 0 12px">Question ${E(r.question_no)}</h2>`+questionPanel(full,L);
  let step=full?2:ST.step,more=false;
  if(full){ // teacher: every language, every part
    const langs=['EN','AS'].filter(l=>solHas(r.sol[l]));
    if(!langs.length)h+='<div class="notice">No solution saved for this question.</div>';
    langs.forEach(l=>{const S=r.sol[l];
      h+=`<div class="tbs-meta" style="margin-top:16px"><b>${LBL[l].name} solution</b><span>Author <b>${E(S.author||'—')}</b></span><span>Written <b>${fmtDate(S.date)}</b></span></div>`+
         stepBlock('s',LBL[l].s,S.strategy)+stepBlock('w',LBL[l].w,S.why)+stepBlock('o',LBL[l].o,S.solution);
    });
  }else{
    const other=L==='AS'?'EN':'AS',U=solHas(r.sol[L])?L:solHas(r.sol[other])?other:null;
    if(!U)h+='<div class="notice">The solution for this question is not available yet.</div>';
    else{
      const S=r.sol[U],T=LBL[U],note=U!==L?` <span style="text-transform:none;letter-spacing:0;color:#64748b">(${LBL[U].name})</span>`:'';
      h+=stepBlock('s',T.s+note,S.strategy);
      if(step>=1)h+=stepBlock('w',T.w+note,S.why);
      if(step>=2)h+=stepBlock('o',T.o+note,S.solution);
      more=step<2;
    }
  }
  h+='<div class="actions" style="margin-top:10px">';
  if(!full&&more)h+=`<button onclick="TBS.next()">${step===0?'Show Why':'Show solution'}</button>`;
  if(!full&&step>0)h+=`<button class="secondary" onclick="TBS.reset()">Start over</button>`;
  if(ST.teacherView)h+=`<button class="secondary" onclick="TBS.togglePreview()">${ST.previewStudent?'Show full (teacher)':'👁 Preview as student'}</button>`;
  h+=`<button class="secondary" onclick="TBS._back()">← Back</button></div></div>`;
  return h;
}
function drawCard(title){paint(`${hdr(title)}${cardHtml()}`);typeset()}

/* =====================================================================================
   TEACHER
   ===================================================================================== */
let T={books:[],authors:[],counts:{}};
const tid=()=>teacher.id;
async function loadBooks(){
  const [b,a]=await Promise.all([
    sb.from('textbook_books').select('*').eq('teacher_id',tid()).order('book_code'),
    sb.from('textbook_authors').select('*').eq('teacher_id',tid()).order('author_code')
  ]);
  if(b.error)throw b.error;if(a.error)throw a.error;
  T.books=(b.data||[]).sort((x,y)=>nat(x.book_code,y.book_code));T.authors=a.data||[];
  T.counts={};
  await Promise.all(T.books.map(async bk=>{
    const {count}=await sb.from('textbook_solutions').select('id',{count:'exact',head:true}).eq('book_id',bk.id);
    T.counts[bk.id]=count||0;
  }));
}
const bookById=id=>T.books.find(b=>b.id===id);
const authorLabel=code=>{const a=T.authors.find(x=>x.author_code===String(code));return a&&a.name?`${a.name} (${code})`:String(code||'—')};

async function teacherHome(){
  css();
  try{await loadBooks()}catch(e){return fail(e)}
  paint(`${hdr('📖 Textbook Solutions')}
  <div class="card">
    <p class="muted" style="margin-top:0">Solutions written by teachers in Word are converted with <b>solution_importer.py</b> and imported here. Students see them only for books you give them access to, and never see the author.</p>
    <div class="actions">
      <button onclick="TBS.bookForm()">➕ Add Book</button>
      <button onclick="TBS.importScreen()">📥 Import Solutions</button>
      <button class="secondary" onclick="TBS.browse()">🔎 Browse / Search</button>
      <button class="secondary" onclick="TBS.authorsScreen()">👤 Authors</button>
      <button class="secondary" onclick="TBS.accessScreen()">👥 Student Access</button>
      <button class="secondary" onclick="TBS._back()">← Dashboard</button>
    </div>
  </div>
  <div class="card"><h2 style="margin-top:0">Books</h2>
  ${T.books.length?`<div class="tbs-grid">${T.books.map(b=>`<div class="tbs-book">
      <h3>${E(b.title)}</h3><div><span class="tbs-chip">Book ${E(b.book_code)}</span><span class="tbs-chip">${T.counts[b.id]||0} solution(s)</span>${b.active?'':'<span class="tbs-chip" style="background:#fee2e2;color:#991b1b">Hidden</span>'}</div>
      <div class="actions" style="margin-top:8px"><button class="secondary" onclick="TBS.browse('${b.id}')">Open</button><button class="secondary" onclick="TBS.bookForm('${b.id}')">Edit</button></div></div>`).join('')}</div>`
    :'<div class="notice">No book yet. Click <b>➕ Add Book</b>, or just import solutions — missing books can be created automatically.</div>'}
  </div>`);
}

function bookForm(id){
  const b=id?bookById(id):null;
  paint(`${hdr(b?'Edit Book':'Add Book')}<div class="card">
    <label>Book ID <span class="small muted">(first part of the solution ID, e.g. 5131)</span></label><input id="tbBk" value="${E(b?b.book_code:'')}" ${b?'':'placeholder="5131"'}>
    <label>Book title</label><input id="tbTt" value="${E(b?b.title:'')}" placeholder="e.g. Class VI Mathematics">
    ${b?`<label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input id="tbAc" type="checkbox" style="width:auto" ${b.active?'checked':''}> Visible to students with access</label>`:''}
    <div class="actions" style="margin-top:12px"><button onclick="TBS.saveBook('${b?b.id:''}')">Save</button>
      ${b?`<button class="secondary" style="color:#b91c1c" onclick="TBS.deleteBook('${b.id}')">🗑 Delete book and its ${T.counts[b.id]||0} solution(s)</button>`:''}
      <button class="secondary" onclick="TBS.teacherHome()">Cancel</button></div></div>`);
}
async function saveBook(id){
  const code=document.getElementById('tbBk').value.trim(),title=document.getElementById('tbTt').value.trim();
  if(!code||!title)return say('Enter both the Book ID and the title.');
  const row={teacher_id:tid(),book_code:code,title};
  const ac=document.getElementById('tbAc');if(ac)row.active=ac.checked;
  const q=id?sb.from('textbook_books').update(row).eq('id',id):sb.from('textbook_books').insert(row);
  const {error}=await q;
  if(error)return say(error.code==='23505'?`Book ID ${code} already exists.`:notReady(error)?SQLMSG:error.message);
  teacherHome();
}
async function deleteBook(id){
  const b=bookById(id);
  if(!confirm(`Delete book ${b.book_code} and ALL its solutions and student access? This cannot be undone.`))return;
  const {error}=await sb.from('textbook_books').delete().eq('id',id);
  if(error)return fail(error);teacherHome();
}

/* ----- Import ----- */
let IMP={rows:[],books:new Map()};
function importScreen(){
  IMP={rows:[],books:new Map()};
  paint(`${hdr('📥 Import Textbook Solutions')}<div class="card">
    <div class="notice small"><b>How:</b> on your computer run <code>python3 solution_importer.py *.doc --bundle solutions.json</code> (see the importer file), then choose <b>solutions.json</b> here. You can also choose several single-solution <code>.json</code> files at once.</div>
    <label>Solution file(s) (.json)</label><input id="tbFile" type="file" accept=".json,application/json" multiple onchange="TBS.readFiles(this.files)">
    <div id="tbImpOut" class="small muted" style="margin-top:10px"></div>
    <div class="actions" style="margin-top:12px"><button class="secondary" onclick="TBS.teacherHome()">← Back</button></div></div>`);
}
async function readFiles(files){
  const out=document.getElementById('tbImpOut');out.textContent='Reading…';
  const rows=[],problems=[];
  for(const f of files){
    try{
      const j=JSON.parse(await f.text());
      (Array.isArray(j)?j:[j]).forEach(r=>rows.push(r));
    }catch(e){problems.push(`${f.name}: not a valid JSON file`)}
  }
  const seen=new Set();
  IMP.rows=rows.map(r=>{
    const x={book:String(r.book_id||'').trim(),section:String(r.section_id||r.section_code||'').trim(),qno:String(r.question_no||'').trim(),lang:String(r.lang||'EN').toUpperCase()==='AS'?'AS':'EN',
      author:String(r.author_id||r.author_code||'').trim(),date:/^\d{4}-\d{2}-\d{2}$/.test(r.written_date||'')?r.written_date:null,
      strategy:clean(r.strategy_html),why:clean(r.why_html),solution:clean(r.solution_html),eq:r.equation_count||0,warn:[...(r.warnings||[])]};
    x.key=`${x.book}|${x.section}|${x.qno}|${x.lang}`;
    if(!x.book||!x.section||!x.qno)x.error='ID incomplete';
    else if(!x.solution)x.error='no solution text';
    else if(seen.has(x.key))x.error='same ID twice in this upload';
    seen.add(x.key);
    return x;
  });
  if(!IMP.rows.length){out.innerHTML=`<span class="tbs-bad">Nothing to import. ${E(problems.join('; '))}</span>`;return}
  try{await loadBooks()}catch(e){return fail(e)}
  // which of these already exist?
  const existing=new Set();
  for(const bk of new Set(IMP.rows.map(r=>r.book))){
    const b=T.books.find(x=>x.book_code===bk);if(!b)continue;
    let data;try{data=await pageAll(()=>sb.from('textbook_solutions').select('section_code,question_no,lang').eq('book_id',b.id).order('id'))}catch(e){return fail(e)}
    (data||[]).forEach(d=>existing.add(`${bk}|${d.section_code}|${d.question_no}|${d.lang||'EN'}`));
  }
  IMP.rows.forEach(r=>{r.exists=existing.has(r.key)});
  const missing=[...new Set(IMP.rows.map(r=>r.book).filter(b=>b&&!T.books.some(x=>x.book_code===b)))];
  const ok=IMP.rows.filter(r=>!r.error),bad=IMP.rows.length-ok.length,upd=ok.filter(r=>r.exists).length;
  out.innerHTML=`<div class="notice"><b>${ok.length}</b> solution(s) ready: <b>${ok.length-upd}</b> new, <b>${upd}</b> already in the system (${ok.filter(r=>r.lang==='EN').length} English, ${ok.filter(r=>r.lang==='AS').length} Assamese).${bad?` <span class="tbs-bad">${bad} cannot be imported.</span>`:''}${problems.length?`<br><span class="tbs-bad">${E(problems.join('; '))}</span>`:''}
    ${missing.length?`<br>Book(s) not created yet: <b>${E(missing.join(', '))}</b> — they will be created automatically (you can rename them later).`:''}</div>
    <label style="display:flex;gap:8px;align-items:center"><input id="tbOver" type="checkbox" style="width:auto" ${upd?'checked':''}> Replace solutions that already exist (otherwise they are skipped)</label>
    <div style="max-height:340px;overflow:auto;margin-top:10px"><table class="tbs-tbl"><tr><th>ID</th><th>Language</th><th>Author</th><th>Written</th><th>Equations</th><th>Status</th></tr>
    ${IMP.rows.slice(0,300).map(r=>`<tr><td>${E(r.book)}-${E(r.section)}-${E(r.qno)}</td><td>${r.lang==='AS'?'অসমীয়া':'English'}</td><td>${E(r.author||'—')}</td><td>${fmtDate(r.date)}</td><td>${r.eq}</td>
      <td>${r.error?`<span class="tbs-bad">${E(r.error)}</span>`:r.exists?'<span class="tbs-warn">will replace</span>':'<span class="tbs-ok">new</span>'}${r.warn.length?` <span class="tbs-warn" title="${E(r.warn.join('; '))}">⚠</span>`:''}</td></tr>`).join('')}</table></div>
    ${IMP.rows.length>300?`<div class="small muted">Showing the first 300 of ${IMP.rows.length}.</div>`:''}
    ${ok.length?`<div class="actions" style="margin-top:12px"><button id="tbGo" onclick="TBS.runImport()">Import ${ok.length} solution(s)</button></div>`:''}`;
}
async function runImport(){
  const btn=document.getElementById('tbGo'),out=document.getElementById('tbImpOut');
  const over=document.getElementById('tbOver').checked;
  const ok=IMP.rows.filter(r=>!r.error&&(over||!r.exists));
  if(!ok.length)return say('Nothing to import (everything already exists and "Replace" is off).');
  btn.disabled=true;
  try{
    // 1. books
    const need=[...new Set(ok.map(r=>r.book))].filter(b=>!T.books.some(x=>x.book_code===b));
    if(need.length){
      const {error}=await sb.from('textbook_books').insert(need.map(b=>({teacher_id:tid(),book_code:b,title:`Book ${b}`})));
      if(error)throw error;
    }
    const {data:books,error:be}=await sb.from('textbook_books').select('id,book_code').eq('teacher_id',tid());
    if(be)throw be;const bid=new Map((books||[]).map(b=>[b.book_code,b.id]));
    // 2. authors (kept if already named)
    const codes=[...new Set(ok.map(r=>r.author).filter(Boolean))];
    if(codes.length){
      const {error}=await sb.from('textbook_authors').upsert(codes.map(c=>({teacher_id:tid(),author_code:c})),{onConflict:'teacher_id,author_code',ignoreDuplicates:true});
      if(error)throw error;
    }
    // 3. solutions, a few at a time (each carries its equation pictures)
    const now=new Date().toISOString();let done=0;
    for(let i=0;i<ok.length;i+=8){
      const chunk=ok.slice(i,i+8).map(r=>({teacher_id:tid(),book_id:bid.get(r.book),section_code:r.section,question_no:r.qno,lang:r.lang,author_code:r.author||null,
        written_date:r.date,strategy_html:r.strategy,why_html:r.why,solution_html:r.solution,updated_at:now}));
      const {error}=await sb.from('textbook_solutions').upsert(chunk,{onConflict:'book_id,section_code,question_no,lang'});
      if(error)throw error;
      done+=chunk.length;out.innerHTML=`<div class="notice">Importing… ${done} / ${ok.length}</div>`;
    }
    say(`Imported ${done} solution(s).`);teacherHome();
  }catch(e){btn.disabled=false;fail(e)}
}

/* ----- Browse / search (teacher sees author and date) ----- */
let BR={book:'',section:'',author:'',q:'',rows:[],limit:100};
async function browse(bookId){
  try{await loadBooks()}catch(e){return fail(e)}
  if(!T.books.length)return say('Add a book first.');
  BR.book=bookId||BR.book||T.books[0].id;BR.section='';BR.author='';BR.q='';BR.limit=100;
  paint(`${hdr('🔎 Textbook Solutions')}<div class="card"><div class="grid">
    <div><label>Book</label><select id="tbBook" onchange="TBS.browse(this.value)">${T.books.map(b=>`<option value="${b.id}" ${b.id===BR.book?'selected':''}>${E(b.book_code)} — ${E(b.title)}</option>`).join('')}</select></div>
    <div><label>Section</label><input id="tbSec" placeholder="e.g. 1.9" oninput="TBS.filterRows()"></div>
    <div><label>Question no.</label><input id="tbQ" placeholder="e.g. 108SS" oninput="TBS.filterRows()"></div>
    <div><label>Author</label><select id="tbAu" onchange="TBS.filterRows()"><option value="">All authors</option>${T.authors.map(a=>`<option value="${E(a.author_code)}">${E(authorLabel(a.author_code))}</option>`).join('')}</select></div>
    <div><label>Language</label><select id="tbLg" onchange="TBS.filterRows()"><option value="">Both</option><option value="EN">English</option><option value="AS">Assamese</option></select></div>
    <div><label>Question</label><select id="tbQs2" onchange="TBS.filterRows()"><option value="">All</option><option value="missing">Question missing in Question Bank</option><option value="linked">Question found</option></select></div>
  </div><div class="actions" style="margin-top:10px"><button class="secondary" onclick="TBS.teacherHome()">← Back</button></div></div>
  <div class="card" id="tbList"><div class="muted">Loading…</div></div>`);
  let data,refs;
  const code=(bookById(BR.book)||{}).book_code||'';
  try{
    data=await pageAll(()=>sb.from('textbook_solutions').select('id,section_code,question_no,lang,author_code,written_date').eq('book_id',BR.book).order('id'));
    refs=await pageAll(()=>sb.from('school_question_bank_questions').select('id,textbook_reference').eq('teacher_id',tid()).like('textbook_reference',code+'-%').order('id'));
  }catch(e){return fail(e)}
  BR.refs=new Set(refs.map(r=>String(r.textbook_reference||'').trim()));BR.code=code;
  BR.rows=(data||[]).sort((a,b)=>nat(a.section_code,b.section_code)||nat(a.question_no,b.question_no)||String(a.lang).localeCompare(String(b.lang)));
  filterRows();
}
function filterRows(){
  const sec=(document.getElementById('tbSec')||{}).value||'',q=((document.getElementById('tbQ')||{}).value||'').trim().toLowerCase(),au=(document.getElementById('tbAu')||{}).value||'';
  const qs=(document.getElementById('tbQs2')||{}).value||'',lg=(document.getElementById('tbLg')||{}).value||'';
  const hasQ=r=>BR.refs&&BR.refs.has(`${BR.code}-${r.section_code}-${r.question_no}`);
  const rows=BR.rows.filter(r=>(!sec||r.section_code.startsWith(sec.trim()))&&(!q||r.question_no.toLowerCase().includes(q))&&(!au||r.author_code===au)&&(!lg||(r.lang||'EN')===lg)&&(!qs||(qs==='linked')===!!hasQ(r)));
  const box=document.getElementById('tbList');if(!box)return;
  box.innerHTML=`<div class="small muted" style="margin-bottom:8px">${rows.length} solution(s)</div>
   ${rows.length?`<table class="tbs-tbl"><tr><th>Section</th><th>Question</th><th>Language</th><th>Author</th><th>Written</th><th>Question text</th><th></th></tr>${rows.slice(0,BR.limit).map(r=>`<tr>
     <td>${E(r.section_code)}</td><td><b>${E(r.question_no)}</b></td><td>${r.lang==='AS'?'অসমীয়া':'English'}</td><td>${E(authorLabel(r.author_code))}</td><td>${fmtDate(r.written_date)}</td><td>${hasQ(r)?'<span class="tbs-ok">✔ found</span>':'<span class="tbs-warn">missing</span>'}</td>
     <td style="text-align:right;white-space:nowrap"><button class="secondary" onclick="TBS.view('${r.id}')">View</button> <button class="secondary" style="color:#b91c1c" onclick="TBS.del('${r.id}')">🗑</button></td></tr>`).join('')}</table>
   ${rows.length>BR.limit?`<div class="actions" style="margin-top:10px"><button class="secondary" onclick="TBS.more()">Show more</button></div>`:''}`:'<div class="notice">No solution found.</div>'}`;
}
function more(){BR.limit+=200;filterRows()}
async function view(id){
  const one=await sb.from('textbook_solutions').select('*').eq('id',id).single();
  if(one.error)return fail(one.error);
  const k=one.data;
  const all=await sb.from('textbook_solutions').select('*').eq('book_id',k.book_id).eq('section_code',k.section_code).eq('question_no',k.question_no);
  if(all.error)return fail(all.error);
  const b=bookById(k.book_id)||{};
  const row={book_id:k.book_id,section_code:k.section_code,question_no:k.question_no,sol:{EN:null,AS:null}};
  (all.data||[]).forEach(x=>{row.sol[x.lang==='AS'?'AS':'EN']={id:x.id,strategy:x.strategy_html,why:x.why_html,solution:x.solution_html,author:authorLabel(x.author_code),date:x.written_date}});
  row.q=await teacherQuestion(b.book_code,k);
  ST={step:2,row,teacherView:true,previewStudent:false,meta:{book_code:b.book_code,book_title:b.title},backFn:()=>browse(k.book_id)};
  drawCard('📖 Solution');
}
async function teacherQuestion(bookCode,sol){
  try{
    const ref=`${bookCode}-${sol.section_code}-${sol.question_no}`;
    const {data:qs,error}=await sb.from('school_question_bank_questions').select('*').eq('teacher_id',tid()).eq('textbook_reference',ref).order('created_at',{ascending:false}).limit(1);
    if(error||!(qs||[]).length)return null;
    const q=qs[0];
    const [bl,op]=await Promise.all([
      sb.from('school_question_bank_blocks').select('*').eq('question_id',q.id).order('block_order'),
      sb.from('school_question_bank_options').select('*').eq('question_id',q.id).order('display_order')
    ]);
    return {en:q.question_text_en,as:q.question_text_as,
      blocks:(bl.data||[]).map(b=>({type:b.block_type,en:b.text_en,as:b.text_as,url:b.image_url,width:b.image_width,lang:b.image_lang,alt:b.alt_text})),
      options:(op.data||[]).map(o=>({label:o.option_label,en:o.option_text_en,as:o.option_text_as,url:o.image_url}))};
  }catch(_){return null}
}
async function del(id){
  const r=BR.rows.find(x=>x.id===id);
  if(!confirm(`Delete solution ${r?r.section_code+' / '+r.question_no:''}? This cannot be undone.`))return;
  const {error}=await sb.from('textbook_solutions').delete().eq('id',id);
  if(error)return fail(error);
  BR.rows=BR.rows.filter(x=>x.id!==id);filterRows();
}

/* ----- Authors ----- */
async function authorsScreen(){
  try{await loadBooks()}catch(e){return fail(e)}
  paint(`${hdr('👤 Authors')}<div class="card"><p class="muted" style="margin-top:0">The author code (AID) comes from the Word file. Add the teacher's name so you can recognise it. Students never see either.</p>
    <table class="tbs-tbl"><tr><th>Author code</th><th>Name</th><th></th></tr>
    ${T.authors.map(a=>`<tr><td><b>${E(a.author_code)}</b></td><td><input id="au_${a.id}" value="${E(a.name||'')}" placeholder="Name"></td><td><button class="secondary" onclick="TBS.saveAuthor('${a.id}')">Save</button></td></tr>`).join('')||'<tr><td colspan="3" class="muted">No authors yet — they are added when you import solutions.</td></tr>'}
    </table>
    <h3>Add an author</h3><div class="grid"><div><label>Author code</label><input id="auNewC"></div><div><label>Name</label><input id="auNewN"></div></div>
    <div class="actions" style="margin-top:10px"><button onclick="TBS.addAuthor()">Add</button><button class="secondary" onclick="TBS.teacherHome()">← Back</button></div></div>`);
}
async function saveAuthor(id){
  const {error}=await sb.from('textbook_authors').update({name:document.getElementById('au_'+id).value.trim()||null}).eq('id',id);
  if(error)return fail(error);say('Saved.');
}
async function addAuthor(){
  const c=document.getElementById('auNewC').value.trim(),n=document.getElementById('auNewN').value.trim();
  if(!c)return say('Enter the author code.');
  const {error}=await sb.from('textbook_authors').upsert({teacher_id:tid(),author_code:c,name:n||null},{onConflict:'teacher_id,author_code'});
  if(error)return fail(error);authorsScreen();
}

/* ----- Student access ----- */
let AC={book:'',cls:''};
async function accessScreen(bookId,clsId){
  try{await loadBooks()}catch(e){return fail(e)}
  if(!T.books.length)return say('Add a book first.');
  AC.book=bookId||AC.book||T.books[0].id;AC.cls=clsId!==undefined?clsId:AC.cls;
  const {data:acc,error}=await sb.from('textbook_access').select('*').eq('book_id',AC.book);
  if(error)return fail(error);
  const byId=new Map((students||[]).map(s=>[s.id,s]));
  const clsStudents=(students||[]).filter(s=>!AC.cls||s.class_id===AC.cls).sort((a,b)=>nat(a.roll_no||'',b.roll_no||''));
  const have=new Map((acc||[]).map(a=>[a.student_id,a]));
  paint(`${hdr('👥 Textbook Access')}<div class="card"><div class="grid">
      <div><label>Book</label><select onchange="TBS.accessScreen(this.value)">${T.books.map(b=>`<option value="${b.id}" ${b.id===AC.book?'selected':''}>${E(b.book_code)} — ${E(b.title)}</option>`).join('')}</select></div>
      <div><label>Class</label><select onchange="TBS.accessScreen('${AC.book}',this.value)"><option value="">All classes</option>${(classes||[]).map(c=>`<option value="${c.id}" ${c.id===AC.cls?'selected':''}>${E(c.name)}</option>`).join('')}</select></div>
      <div><label>Access until <span class="small muted">(empty = no end date)</span></label><input id="acDate" type="date"></div>
    </div>
    <div style="max-height:360px;overflow:auto;margin-top:12px"><table class="tbs-tbl"><tr><th style="width:36px"><input type="checkbox" onchange="document.querySelectorAll('.acBox').forEach(x=>x.checked=this.checked)"></th><th>Student</th><th>Roll</th><th>Class</th><th>Access</th></tr>
    ${clsStudents.map(s=>{const a=have.get(s.id);const expired=a&&a.valid_until&&a.valid_until<new Date().toISOString().slice(0,10);
      return `<tr><td><input class="acBox" type="checkbox" value="${s.id}"></td><td>${E(s.full_name)}</td><td>${E(s.roll_no||'')}</td><td>${E(s.className||'')}</td>
      <td>${a?(expired?`<span class="tbs-bad">expired ${fmtDate(a.valid_until)}</span>`:`<span class="tbs-ok">${a.valid_until?'until '+fmtDate(a.valid_until):'no end date'}</span>`):'<span class="muted">none</span>'}</td></tr>`}).join('')||'<tr><td colspan="5" class="muted">No students.</td></tr>'}
    </table></div>
    <div class="actions" style="margin-top:12px"><button onclick="TBS.grant()">✔ Give access to ticked students</button><button class="secondary" style="color:#b91c1c" onclick="TBS.revoke()">Remove access from ticked students</button><button class="secondary" onclick="TBS.teacherHome()">← Back</button></div>
    <div class="small muted" style="margin-top:8px">${(acc||[]).length} student(s) have this book in total${[...have.keys()].some(id=>!byId.has(id))?' (some are not in the list above)':''}.</div></div>`);
}
function ticked(){return [...document.querySelectorAll('.acBox:checked')].map(x=>x.value)}
async function grant(){
  const ids=ticked();if(!ids.length)return say('Tick at least one student.');
  const until=document.getElementById('acDate').value||null;
  const rows=ids.map(id=>({student_id:id,book_id:AC.book,valid_until:until,granted_by:tid()}));
  const {error}=await sb.from('textbook_access').upsert(rows,{onConflict:'student_id,book_id'});
  if(error)return fail(error);say(`Access given to ${ids.length} student(s).`);accessScreen(AC.book,AC.cls);
}
async function revoke(){
  const ids=ticked();if(!ids.length)return say('Tick at least one student.');
  if(!confirm(`Remove this book from ${ids.length} student(s)?`))return;
  const {error}=await sb.from('textbook_access').delete().eq('book_id',AC.book).in('student_id',ids);
  if(error)return fail(error);accessScreen(AC.book,AC.cls);
}

/* =====================================================================================
   STUDENT
   ===================================================================================== */
let SB={books:[],book:null,index:[],section:'',q:''};
async function studentHome(){
  css();
  paint(`${hdr('📖 Textbook Solutions')}<div class="card"><div class="muted">Loading…</div></div>`);
  const {data,error}=await sb.rpc('textbook_student_books');
  if(error)return paint(`${hdr('📖 Textbook Solutions')}<div class="card"><div class="notice">${E(notReady(error)?'Textbook solutions are not available yet.':error.message)}</div><div class="actions"><button class="secondary" onclick="TBS._back()">← Back</button></div></div>`);
  SB.books=data||[];
  paint(`${hdr('📖 Textbook Solutions')}<div class="card">
    ${SB.books.length?`<div class="tbs-grid">${SB.books.map(b=>`<div class="tbs-book"><h3>${E(b.title)}</h3>
      <div><span class="tbs-chip">${Number(b.solution_count)||0} solution(s)</span>${b.valid_until?`<span class="tbs-chip" style="background:#fef3c7;color:#92400e">until ${fmtDate(b.valid_until)}</span>`:''}</div>
      <div class="actions" style="margin-top:8px"><button onclick="TBS.studentBook('${b.id}')">Open</button></div></div>`).join('')}</div>`
      :'<div class="notice">No textbook solutions are in your subscription. Please ask your teacher.</div>'}
    <div class="actions" style="margin-top:12px"><button class="secondary" onclick="TBS._back()">← Back</button></div></div>`);
}
async function studentBook(id){
  SB.book=SB.books.find(b=>b.id===id)||SB.book;SB.section='';SB.q='';
  paint(`${hdr('📖 '+E(SB.book.title))}<div class="card"><div class="muted">Loading…</div></div>`);
  let data;try{data=await pageAll(()=>sb.rpc('textbook_student_index',{p_book:id}))}catch(e){return say(e.message)}
  SB.index=(data||[]).sort((a,b)=>nat(a.section_code,b.section_code)||nat(a.question_no,b.question_no));
  drawBook();
}
function drawBook(keep){
  const secs=[...new Set(SB.index.map(r=>r.section_code))].sort(nat);
  const q=SB.q.trim().toLowerCase();
  const rows=SB.index.filter(r=>(!SB.section||r.section_code===SB.section)&&(!q||r.question_no.toLowerCase().includes(q)||r.section_code.startsWith(q)));
  const show=SB.section||q;
  paint(`${hdr('📖 '+E(SB.book.title))}<div class="card">
    <input id="tbSq" type="search" placeholder="Search by question no. or section (e.g. 108SS or 1.9)" value="${E(SB.q)}" oninput="TBS.studentSearch(this.value)" autocomplete="off">
    <div style="margin-top:10px"><span class="small muted">Section:</span><br>
      <button class="tbs-sec ${SB.section?'':'on'}" onclick="TBS.pickSection('')">All</button>${secs.map(s=>`<button class="tbs-sec ${SB.section===s?'on':''}" onclick="TBS.pickSection('${E(s)}')">${E(s)}</button>`).join('')}</div>
    <div id="tbQs" style="margin-top:10px">${studentList(rows,show)}</div>
    <div class="actions" style="margin-top:12px"><button class="secondary" onclick="TBS.studentHome()">← My books</button></div></div>`,keep);
  const i=document.getElementById('tbSq');if(i&&SB.q){i.focus();i.setSelectionRange(i.value.length,i.value.length)}
}
function studentList(rows,show){
  if(!show)return '<div class="notice">Choose a section, or type a question number.</div>';
  if(!rows.length)return '<div class="notice">No solution found.</div>';
  const by={};rows.forEach(r=>(by[r.section_code]=by[r.section_code]||[]).push(r));
  return Object.keys(by).sort(nat).map(s=>`<div style="margin-bottom:8px"><div class="small muted" style="margin-bottom:4px">Section ${E(s)}</div>${by[s].slice(0,300).map(r=>`<button class="tbs-q" onclick="TBS.studentOpen('${r.id}')">${E(r.question_no)}</button>`).join('')}</div>`).join('');
}
function studentSearch(v){SB.q=v;drawBook(true)}
function pickSection(s){SB.section=s;drawBook()}
async function studentOpen(id){
  const {data,error}=await sb.rpc('textbook_student_solution',{p_id:id});
  if(error)return say(error.message);
  const r=(data||[])[0];if(!r)return say('This solution is not in your subscription.');
  r.q={en:r.question_en,as:r.question_as,blocks:Array.isArray(r.question_blocks)?r.question_blocks:[],options:Array.isArray(r.question_options)?r.question_options:[]};
  const pack=(a,b,c)=>solHas({strategy:a,why:b,solution:c})?{strategy:a,why:b,solution:c}:null;
  r.sol={EN:pack(r.strategy_html,r.why_html,r.solution_html),AS:pack(r.strategy_as,r.why_as,r.solution_as)};
  ST={step:0,row:r,teacherView:false,previewStudent:false,meta:{book_title:SB.book&&SB.book.title},backFn:()=>drawBook()};
  drawCard('📖 Solution');
}

/* ---------- shared handlers ---------- */
window.TBS={
  teacherHome,bookForm,saveBook,deleteBook,importScreen,readFiles,runImport,browse,filterRows,more,view,del,
  authorsScreen,saveAuthor,addAuthor,accessScreen,grant,revoke,
  studentHome,studentBook,studentSearch,pickSection,studentOpen,
  next(){ST.step=Math.min(2,ST.step+1);drawCard('📖 Solution')},
  reset(){ST.step=0;drawCard('📖 Solution')},
  setLang(m){try{localStorage.setItem('skh_medium_'+(typeof current!=='undefined'&&current&&current.id||''),m)}catch(_){}drawCard('📖 Solution')},
  togglePreview(){ST.previewStudent=!ST.previewStudent;ST.step=0;drawCard('📖 Solution')},
  _back(){if(ST.backFn&&document.querySelector('.tbs-step')){const f=ST.backFn;ST.backFn=null;f();return}goBack()}
};
})();
