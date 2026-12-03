/* V36 — pictures / diagrams in the School Question Bank bulk upload (Excel method), English and Assamese separately.

   The teacher selects the Excel file AND the picture folder (or many files, or one .zip).
   Folder layout that works best (the names of the folders English / Assamese matter, the rest is free):
        Ch4_images/
           English/   45.png   46_a.png   46_b.png   triangle.png
           Assamese/  45.png   46_a.png   46_b.png   triangle.png
   How a picture finds its question - the first rule that applies to a row:
     1. Excel columns  "Image File English"  /  "Image File Assamese"  /  "Image File" (same picture for both mediums).
        Several pictures: a.png;b.png   (a path such as English/a.png is also fine)
     2. No column filled: the picture is named after the Excel row number: 45.png, row45.png, q45.png, 45_a.png (order a,b,..)
        The medium comes from the folder (English / Assamese) or from the name: 45_en.png, 45_as.png.
        A picture outside both folders and without _en/_as is used for BOTH mediums.
   Excel column "Image Position": Above question / Below question (default).
   Each picture is stored once even if many rows use it. English and Assamese pictures are stored with image_lang EN / AS
   (run V36_IMAGE_LANGUAGE.sql once); the question paper / assignment shows only the picture of its own medium.
   If the same Excel was imported before, the pictures are attached to the existing questions. */
(function(){
  var IMG=/\.(png|jpe?g|gif|webp|bmp)$/i;
  var S={entries:[],skipped:0};
  window.qbBulkImgState=S;
  window.qbBulkImgCount={added:0,attached:0,had:0};
  function base(p){return String(p||'').split(/[\\\/]/).pop()}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function mime(n){var e=(n.split('.').pop()||'').toLowerCase();return {png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',bmp:'image/bmp'}[e]||'image/jpeg'}
  var LANG_RE=/(?:^|[ _\-.])(en|eng|english|as|asm|assamese)(?=$|[ _\-.\d])/i;
  function langOf(tok){tok=String(tok||'').toLowerCase();if(!tok)return '';return /^(en|eng|english)$/.test(tok)?'EN':'AS'}
  function describe(path,blob){
    var parts=String(path).replace(/\\/g,'/').split('/').filter(Boolean),name=parts.pop();
    var stem=name.replace(/\.[^.]+$/,''),lang='';
    for(var i=parts.length-1;i>=0&&!lang;i--){var m=parts[i].match(/^(en|eng|english|as|asm|assamese)$/i);if(m)lang=langOf(m[1])}
    var sm=stem.match(LANG_RE);if(sm)lang=langOf(sm[1]);
    var rm=stem.replace(LANG_RE,'_').match(/^(?:row|q)?[ _\-]?(\d+)(?=$|[ _\-])/i);
    return {name:name,path:parts.concat([name]).join('/'),key:(parts.concat([name]).join('/')).toLowerCase(),blob:blob,lang:lang,row:rm?Number(rm[1]):0,stem:stem.toLowerCase()};
  }
  async function loadZip(){
    if(window.JSZip)return window.JSZip;
    await new Promise(function(res,rej){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';s.onload=res;s.onerror=function(){rej(Error('Could not load the ZIP reader (internet?). Select the picture folder instead of a ZIP.'))};document.head.appendChild(s)});
    return window.JSZip;
  }
  window.qbBulkImgLoadZip=loadZip;
  function addEntry(path,blob){
    if(!IMG.test(path)){S.skipped++;return}
    var nm=base(path);if(nm.charAt(0)==='.'||/__MACOSX/.test(path))return;
    var d=describe(path,blob);S.entries=S.entries.filter(function(x){return x.key!==d.key});S.entries.push(d);
  }
  window.qbBulkImgReset=function(){S.entries=[];S.skipped=0;window.qbBulkImgCount={added:0,attached:0,had:0};var b=document.getElementById('qbBulkImgPreview');if(b)b.innerHTML=''};
  window.qbBulkImgClear=function(){window.qbBulkImgReset();['qbBulkImgFolder','qbBulkImgFiles'].forEach(function(id){var i=document.getElementById(id);if(i)i.value=''});window.qbBulkImgRefresh()};
  // one reader for: folder (webkitdirectory), several files, ZIP
  window.qbBulkImgRead=async function(ev){
    var box=document.getElementById('qbBulkImgPreview');
    try{
      var list=Array.from(ev.target.files||[]);
      if(box)box.innerHTML='<div class="small muted">Reading pictures…</div>';
      for(var f of list){
        if(/\.zip$/i.test(f.name)){
          var Z=await loadZip(),z=await Z.loadAsync(f);
          for(var p of Object.keys(z.files)){var e=z.files[p];if(e.dir)continue;if(!IMG.test(p)){S.skipped++;continue}
            var buf=await e.async('arraybuffer');addEntry(p,new Blob([buf],{type:mime(p)}))}
        }else addEntry(f.webkitRelativePath||f.name,f);
      }
      window.qbBulkImgRefresh();
    }catch(err){if(box)box.innerHTML='<div class="notice" style="color:#b91c1c">'+esc(err.message)+'</div>'}
  };
  function find(name,want){
    var n=String(name||'').replace(/\\/g,'/').replace(/^\.?\/+/,'').toLowerCase(),b=base(n);
    var c=S.entries.filter(function(e){return e.key===n||e.key.slice(-n.length-1)==='/'+n});
    if(!c.length)c=S.entries.filter(function(e){return e.name.toLowerCase()===b});
    if(!c.length)return null;
    if(c.length>1&&want&&want!=='ALL'){var m=c.filter(function(e){return e.lang===want});if(m.length)return m[0]}
    if(c.length>1){var m2=c.filter(function(e){return !e.lang});if(m2.length)return m2[0]}
    return c[0];
  }
  function names(v){return String(v||'').split(/[;\n|]+/).map(function(s){return s.trim()}).filter(Boolean)}
  // pictures for one Excel row -> {imgs:[{e,lang}],missing:[],warn:''}
  function match(r){
    var imgs=[],seen={},missing=[],explicit=false;
    function add(e,lang){var k=e.key+'|'+lang;if(!seen[k]){seen[k]=1;imgs.push({e:e,lang:lang})}}
    [['imageFile','ALL'],['imageFileEn','EN'],['imageFileAs','AS']].forEach(function(p){
      names(r[p[0]]).forEach(function(n){explicit=true;var e=find(n,p[1]);if(e)add(e,p[1]);else missing.push(n)});
    });
    if(!explicit&&r.row){
      S.entries.filter(function(e){return e.row===r.row}).sort(function(a,b){return a.path.localeCompare(b.path,undefined,{numeric:true})})
        .forEach(function(e){add(e,e.lang||'ALL')});
    }
    var has={ALL:0,EN:0,AS:0};imgs.forEach(function(x){has[x.lang]++});
    var warn='';
    if(imgs.length&&!has.ALL){
      if(has.EN&&!has.AS&&r.assamese)warn='English picture only (no Assamese picture)';
      else if(has.AS&&!has.EN&&r.english)warn='Assamese picture only (no English picture)';
    }
    return {imgs:imgs,missing:missing,warn:warn};
  }
  window.qbBulkImgRefresh=function(){
    var box=document.getElementById('qbBulkImgPreview');if(!box)return;
    var rows=(typeof qbBulkExcelRows!=='undefined'&&qbBulkExcelRows)||[];
    var anyCol=rows.some(function(r){return r.imageFile||r.imageFileEn||r.imageFileAs});
    if(!S.entries.length&&!anyCol){box.innerHTML='';return}
    var used={},withImg=0,needNone=[],miss=[],warns=[],en=0,as=0,both=0;
    rows.forEach(function(r){var m=match(r);
      m.imgs.forEach(function(x){used[x.e.key]=1;if(x.lang==='EN')en++;else if(x.lang==='AS')as++;else both++});
      if(m.imgs.length)withImg++;else if(r.imageRequired)needNone.push(r.row);
      m.missing.forEach(function(n){miss.push(r.row+': '+n)});if(m.warn)warns.push(r.row+' ('+m.warn+')')});
    var unused=S.entries.filter(function(f){return !used[f.key]}).map(function(f){return f.path});
    var h='<div class="success">Pictures loaded: <b>'+S.entries.length+'</b>'+(S.skipped?' (ignored '+S.skipped+' other file(s))':'')+'. Questions that will get a picture: <b>'+withImg+'</b> — English pictures '+en+', Assamese pictures '+as+', for both mediums '+both+'. <button class="secondary" type="button" onclick="qbBulkImgClear()" style="padding:2px 8px">Clear pictures</button></div>';
    if(miss.length)h+='<div class="notice" style="color:#b91c1c"><b>Named in the Excel but not found in the picture folder:</b> '+esc(miss.slice(0,15).join(', '))+(miss.length>15?' …':'')+'<br><span class="small">Those questions will be imported without that picture.</span></div>';
    if(warns.length)h+='<div class="notice"><b>Only one medium has a picture</b> (Excel row '+esc(warns.slice(0,12).join('; '))+(warns.length>12?' …':'')+'). The other medium will show no picture. Add the missing one, or use “Image File” if the same picture serves both.</div>';
    if(needNone.length)h+='<div class="notice"><b>Image Required = YES but no picture yet</b> (Excel row '+esc(needNone.slice(0,30).join(', '))+(needNone.length>30?' …':'')+'). You can add them later: select the same Excel and the pictures again.</div>';
    if(S.entries.length&&unused.length)h+='<div class="notice"><b>Pictures not matched to any row:</b> '+esc(unused.slice(0,15).join(', '))+(unused.length>15?' …':'')+'<br><span class="small">Write the file name in the Excel columns “Image File English / Assamese / Image File”, or name the picture after the Excel row number (e.g. 45.png).</span></div>';
    box.innerHTML=h;
  };
  async function prepare(e){
    var b=e.blob;
    if(b.size<1500000||!/jpe?g/i.test(b.type||mime(e.name)))return b;
    try{
      var bm=await createImageBitmap(b),sc=Math.min(1,1800/Math.max(bm.width,bm.height));
      var c=document.createElement('canvas');c.width=Math.round(bm.width*sc);c.height=Math.round(bm.height*sc);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
      return await new Promise(function(res){c.toBlob(function(x){res(x||b)},'image/jpeg',0.88)});
    }catch(_){return b}
  }
  window.qbBulkImgUpload=async function(e){
    if(e.url)return e.url;
    var blob=await prepare(e);
    var path=teacher.id+'/'+crypto.randomUUID()+'-'+e.name.replace(/[^a-zA-Z0-9._-]/g,'_');
    var up=await sb.storage.from('school-question-bank-images').upload(path,blob,{contentType:blob.type||mime(e.name),upsert:false});
    if(up.error)throw up.error;
    e.url=sb.storage.from('school-question-bank-images').getPublicUrl(path).data.publicUrl;
    window.qbBulkImgCount.added++;return e.url;
  };
  window.qbBulkImgAttach=function(rows){rows.forEach(function(r){r._imgs=S.entries.length||r.imageFile||r.imageFileEn||r.imageFileAs?match(r).imgs:[]})};
  // question already exists: add the missing pictures (a medium that already has a picture is left unchanged)
  window.qbBulkImgReplace=function(){var c=document.getElementById('qbBulkImgReplace');return !!(c&&c.checked)};
  window.qbBulkImgAttachExisting=async function(qid,imgs,replace){
    var cur=await sb.from('school_question_bank_blocks').select('*').eq('question_id',qid);
    if(cur.error)throw cur.error;
    var rows=cur.data||[],imgRows=rows.filter(function(b){return b.block_type==='IMAGE'});
    var todo;
    if(replace){
      // remove the old pictures of the mediums that are being replaced, then add the uploaded ones
      var langs={};imgs.forEach(function(x){langs[x.lang]=1});
      var del=imgRows.filter(function(b){var l=b.image_lang||'ALL';return langs.ALL||langs[l]||(l==='ALL'&&(langs.EN||langs.AS))}).map(function(b){return b.id});
      if(del.length){var d=await sb.from('school_question_bank_blocks').delete().in('id',del);if(d.error)throw d.error;
        rows=rows.filter(function(b){return del.indexOf(b.id)<0})}
      todo=imgs;
    }else{
      var have={};imgRows.forEach(function(b){have[b.image_lang||'ALL']=1});
      var anyHave=Object.keys(have).length>0;
      todo=imgs.filter(function(x){return x.lang==='ALL'?!anyHave:(!have[x.lang]&&!have.ALL)});
      if(!todo.length){if(anyHave)window.qbBulkImgCount.had++;return false}
    }
    if(!todo.length)return false;
    var order=rows.reduce(function(m,b){return Math.max(m,b.block_order||0)},0),blocks=[];
    for(var x of todo){var url=await qbBulkImgUpload(x.e);
      var b={question_id:qid,block_order:++order,block_type:'IMAGE',image_url:url,image_width:70,alt_text:x.e.name};if(x.lang!=='ALL')b.image_lang=x.lang;blocks.push(b)}
    var bi=await sb.from('school_question_bank_blocks').insert((function(a){var k={};a.forEach(function(x){Object.keys(x).forEach(function(n){k[n]=1})});var d={image_lang:"ALL",image_width:70};return a.map(function(x){var o=Object.assign({},x);Object.keys(k).forEach(function(n){if(o[n]===undefined)o[n]=(n in d)?d[n]:null});return o})})(blocks));if(bi.error)throw bi.error;
    var qu=await sb.from('school_question_bank_questions').update({has_images:true,image_required:true}).eq('id',qid);if(qu.error)throw qu.error;
    window.qbBulkImgCount.attached++;return true;
  };
  window.qbBulkImgSummary=function(){var c=window.qbBulkImgCount;if(!c.added&&!c.attached&&!c.had)return '';
    return '<br>Pictures: '+c.added+' file(s) uploaded; added to '+c.attached+' existing question(s)'+(c.had?'; '+c.had+' existing question(s) already had a picture and were left unchanged':'')+'.'};
  // ---- DOWNLOAD: pictures of the questions that are exported to Excel ----
  function extOf(u){var m=String(u||'').split('?')[0].match(/\.(png|jpe?g|gif|webp|bmp)$/i);return m?('.'+m[1].toLowerCase()):'.jpg'}
  window.qbPicPlan=function(q){
    var bs=((typeof qbBlocks!=='undefined'&&qbBlocks)||[]).filter(function(b){return b.question_id===q.id}).sort(function(a,b){return (a.block_order||0)-(b.block_order||0)});
    var imgs=bs.filter(function(b){return b.block_type==='IMAGE'&&b.image_url});
    if(!imgs.length)return null;
    var ft=bs.findIndex(function(b){return b.block_type==='TEXT'}),fi=bs.findIndex(function(b){return b.block_type==='IMAGE'&&b.image_url});
    var cols={ALL:[],EN:[],AS:[]},items=[],k=0;
    imgs.forEach(function(b){var lang=b.image_lang||'ALL';k++;
      var name=String(q.id).slice(0,8)+'_'+k+(lang==='ALL'?'':'_'+lang.toLowerCase())+extOf(b.image_url);
      var folder=lang==='EN'?'Pictures/English/':lang==='AS'?'Pictures/Assamese/':'Pictures/';
      cols[lang].push(name);items.push({url:b.image_url,zipPath:folder+name,name:name})});
    return {pos:(ft>=0&&fi<ft)?'Above question':'Below question',common:cols.ALL.join(';'),en:cols.EN.join(';'),as:cols.AS.join(';'),items:items};
  };
  function toast(t){var el=document.getElementById('qbPicDlBox');if(!el){el=document.createElement('div');el.id='qbPicDlBox';el.style.cssText='position:fixed;right:16px;bottom:16px;z-index:99999;background:#1e3a8a;color:#fff;padding:12px 16px;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.3);font-size:14px;max-width:340px';document.body.appendChild(el)}
    if(t===null){el.remove();return}el.textContent=t}
  window.qbPicZip=async function(wb,X,items,baseName){
    try{
      var Z=await loadZip(),z=new Z(),root=z.folder(baseName);
      root.file(baseName+'.xlsx',X.write(wb,{type:'array',bookType:'xlsx'}));
      var seen={},list=items.filter(function(i){if(seen[i.zipPath])return false;seen[i.zipPath]=1;return true});
      var done=0,fail=[],next=0;
      toast('Downloading pictures 0 / '+list.length+' …');
      async function worker(){
        while(next<list.length){var it=list[next++];
          try{var r=await fetch(it.url);if(!r.ok)throw Error('HTTP '+r.status);root.file(it.zipPath,await r.blob())}
          catch(e){fail.push(it.zipPath+'  ('+e.message+')  '+it.url)}
          toast('Downloading pictures '+(++done)+' / '+list.length+' …')}
      }
      await Promise.all([worker(),worker(),worker(),worker(),worker()]);
      if(fail.length)root.file('Pictures_NOT_downloaded.txt','These pictures could not be downloaded. Their file names are still in the Excel.\r\n\r\n'+fail.join('\r\n'));
      root.file('README.txt','HOW TO USE THIS DOWNLOAD\r\n========================\r\n1. Edit the Excel file (keep the Question ID column).\r\n2. Pictures are in the Pictures folder: Pictures/English (English medium), Pictures/Assamese (Assamese medium), Pictures (both mediums).\r\n   To change a picture: replace the file with a new one of the SAME file name, or write a new file name in the Excel columns Image File English / Image File Assamese / Image File.\r\n3. Question Bank > Bulk Question Update / Upload: select the Excel file AND the Pictures folder (or the whole unzipped folder).\r\n   Tick "Replace the pictures of existing questions" if you changed a picture. Questions whose pictures you did not change keep them.\r\n');
      toast('Making the ZIP file …');
      var blob=await z.generateAsync({type:'blob'});
      var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=baseName+'.zip';document.body.appendChild(a);a.click();
      setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},4000);
      toast(null);
      if(typeof notify==='function')notify(fail.length?('Downloaded. '+fail.length+' picture(s) could not be downloaded - see Pictures_NOT_downloaded.txt in the ZIP.'):'Downloaded the Excel with '+list.length+' picture(s) in one ZIP file.');
    }catch(e){toast(null);if(typeof notify==='function')notify('Download failed: '+e.message);else alert(e.message)}
  };
  // is this picture block for this medium?   lang = 'EN' | 'AS' | 'BOTH'
  window.qbImgVisible=function(b,lang){var l=b&&b.image_lang;return !l||l==='ALL'||lang==='BOTH'||l===(lang==='AS'?'AS':'EN')};
})();
