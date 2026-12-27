"use strict";
let rows=[],stats={json:0,unused:0,ignored:0},practice=false,running=false,canceling=false,filter='all',currentId=-1,index=0;
const modes=['all','ready','existing','copy','review'],pageSize=8;
const sizeText=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const tick=()=>new Promise(r=>setTimeout(r,0));
function message(txt){assignText('feedback',txt);$('feedback').hidden=!txt}
let answer=null;
function ask(title,txt,yes=t('close'),only=false){
 if($('modal').open)return Promise.resolve(false);
 if(answer)return answer.then(()=>ask(title,txt,yes,only));
 assignText('msgTitle',title);assignText('msg',txt);assignText('yes',yes);assignText('no',t('cancel'));$('no').hidden=only;
 const q=$('modal');q.returnValue='';q.showModal();
 answer=new Promise(done=>q.addEventListener('close',()=>{const okay=q.returnValue==='accept';answer=null;done(okay)},{once:true}));return answer
}
const tell=(title,txt)=>ask(title,txt,t('close'),true);
function check(){if(canceling)throw Error('canceled')}
function progress(a,n){$('progress').querySelector('progress').value=n?100*a/n:0;assignText('amount',a+' / '+n)}
async function task(key,fn){
 if(running)return;
 running=true;canceling=false;message('');assignText('phase',t(key));progress(0,0);
 $('progress').showModal();
 let error='';
 try{await tick();await fn()}
 catch(e){error=Object.hasOwn(words,e.message)?e.message:'failed'}
 finally{running=false;$('progress').close()}
 if(error==='canceled')message(t('canceled'));
 else if(error)await tell(t('error'),t(error))
}
function saveBlob(file,name){
 const url=URL.createObjectURL(file),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),120000);message(t('sent'))
}
function reportCSV(list,zone,paths=new Map()){
 const cell=x=>{
  let s=String(x??'').replace(/[\0-\x1f\u202a-\u202e\u2066-\u2069]/g,' ');
  if(/^[\s\ufeff]*[=+@\-＝＋－＠]/u.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"'
 };
 const records=[['Input','JSON','Result','Reason','EXIF before','Offset before','Takeout local time','Zone','UTC offset','Takeout Unix seconds','Output copy']];
 for(const x of list)records.push([x.path,x.side?.path,x.state,t(x.reason),x.existing,x.offset,x.when?.display,zone,x.when?.offset,x.sec,paths.get(x.id)]);
 return new Blob(['\ufeff'+records.map(x=>x.map(cell).join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'})
}
function filterList(){
 const s=PhotoPairs.fold($('query').value.trim());
 return rows.filter(r=>(filter==='all'||r.state===filter)&&(!s||r.key.includes(s)))
}
const picked=()=>rows[currentId];
function paintDetail(){
 const r=picked(),allowed=r&&(r.state==='ready'||r.state==='copy');
 assignText('selectedName',r?r.name:t('none'));assignText('status',r?t(r.state):'');$('status').className=r?.state||'';
 assignText('why',r?t(r.reason):rows.length?t('select'):t('pickHint'));assignText('jsonName',r?.side?.name||'—');
 assignText('current',r?.existing?r.existing+' '+r.offset:'—');
 assignText('date',r?.when?r.when.display+'  '+r.when.offset:'—');
 $('one').disabled=!allowed;assignText('one',t(r?.state==='ready'?'getOne':r?.state==='copy'?'getCopy':r?.state==='existing'?'keep':'blocked'));
}
function paintTable(reset=false){
 const sub=filterList();if(reset)index=0;index=Math.max(0,Math.min(index,Math.ceil(sub.length/pageSize)-1));const part=sub.slice(index*pageSize,(index+1)*pageSize);
 if(!part.some(x=>x.id===currentId))currentId=part[0]?.id??-1;
 $('rows').replaceChildren();assignText('scope',t(filter)+' · '+sub.length);
 if(!part.length)$('rows').append(make('p',rows.length?t('blank'):t('pickHint'),'empty'));
 for(const row of part){
  const b=make('button','','result');b.dataset.id=row.id;b.title=row.path;b.setAttribute('aria-pressed',String(row.id===currentId));
  const left=make('span','','media'),name=make('span','','filename');
  const pic=row.jpeg?'JPG':row.name.split('.').at(-1).slice(0,4).toUpperCase();
  if(practice){const img=make('img','');img.src=row.art;img.alt='';left.append(img)}
  else left.append(make('span',pic,'symbol'));
  name.append(make('b',row.name),make('small',(row.dir?row.dir+' · ':'')+sizeText(row.size)));left.append(name);
  const badge=make('small',t(row.state),row.state);
  b.append(left,badge,make('time',row.when?.display||'—'));b.onclick=()=>{currentId=row.id;for(const x of $('rows').querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));paintDetail()};
  $('rows').append(b)
 }
 $('previous').disabled=index===0;$('next').disabled=(index+1)*pageSize>=sub.length;
 assignText('interval',(part.length?index*pageSize+1:0)+'–'+(index*pageSize+part.length)+' / '+sub.length);
 paintDetail()
}
function dashboard(){
 assignText('library',rows.length?(practice?t('demo'):t('selection')):t('none'));const more=cn?' 个 JSON · 未配对 ':' JSON · unused ';
 assignText('meta',rows.length?stats.json+more+stats.unused+(stats.ignored?' · '+(cn?'忽略 ':'ignored ')+stats.ignored:''):'');
 $('forget').disabled=$('audit').disabled=!rows.length;
 $('stats').replaceChildren();
 const counts={all:rows.length,ready:0,copy:0,review:0,existing:0};for(const r of rows)counts[r.state]++;
 for(const key of modes){
  const b=make('button','','count '+key);b.dataset.group=key;b.setAttribute('aria-pressed',String(filter===key));b.append(make('span',t(key)),make('strong',String(counts[key])));
  b.onclick=()=>{filter=key;$('query').value='';currentId=-1;index=0;dashboard()};$('stats').append(b)
 }
 paintTable();edition.refresh()
}
function zoneRows(list,zone){
 const dates=list.map(r=>r.sec===null?null:PhotoPairs.stamp(r.sec,zone));list.forEach((r,i)=>r.when=dates[i]);
}
let priorZone='UTC';
function translate(){
 document.documentElement.lang=cn?'zh-CN':'en';assignText('lang',cn?'English':'中文');assignText('badge',t(edition.label));
 for(const el of document.querySelectorAll('[data-t]'))el.textContent=t(el.dataset.t);
 $('query').placeholder=t('filter');$('query').setAttribute('aria-label',t('filter'));
 for(const [key,w] of [['previous','prev'],['next','next'],['stats','all'],['part','part']])if($(key))$(key).setAttribute('aria-label',t(w));
 message('');dashboard()
}
function reset(){
 currentId=-1;filter='all';index=0;$('query').value='';edition.reset();message('')
}
function removeSelection(){
 rows=[];stats={json:0,unused:0,ignored:0};practice=false;reset();dashboard()
}
async function loadFiles(files,sample=false){
 if(running||!files.length)return;
 if(rows.length&&!practice&&!await ask(t('ask'),t('replace'),t('ok')))return;
 await task('busy',async()=>{
  const found=await PhotoPairs.scan(files,{tick:progress,check});
  const next=found.rows;zoneRows(next,$('zone').value);
  for(const r of next)r.key=PhotoPairs.fold(r.path);
  next.sort((m,n)=>modes.indexOf(m.state)-modes.indexOf(n.state)||m.path.localeCompare(n.path));next.forEach((r,i)=>r.id=i);
  if(sample)for(const item of next)item.art='data:'+item.file.type+';base64,'+PRACTICE[item.name];
  check();rows=next;stats={json:found.json,unused:found.unused,ignored:found.ignored};practice=sample;reset();dashboard()
 });
}
function demoFiles(){
 const files=Object.entries(PRACTICE).map(([name,v])=>new File([Uint8Array.from(atob(v),s=>s.charCodeAt(0))],name,{type:name.endsWith('.json')?'application/json':name.endsWith('.png')?'image/png':'image/jpeg'}));
 return loadFiles(files,true)
}
async function getOutput(r){
 if(!r||!r.when)throw Error('failed');
 if(r.state==='ready')return PhotoJPEG.copy(r.file,r.when,'');
 if(r.state==='copy')return r.file;
 throw Error('failed')
}
$('one').onclick=()=>task('exporting',async()=>{
 const r=picked();check();const data=await getOutput(r);check();
 saveBlob(data,r.when.prefix+'_'+PhotoPairs.safeBase(r.name))
});
$('audit').onclick=()=>{if(rows.length)saveBlob(reportCSV(rows,$('zone').value),'Photo-Dates-review.csv')};
$('lang').onclick=()=>{cn=!cn;translate()};
$('cancel').onclick=()=>{canceling=true};
$('progress').oncancel=e=>{e.preventDefault();canceling=true};
$('example').onclick=demoFiles;$('pick').onclick=()=>$('files').click();$('choose').onclick=()=>$('pairs').click();
for(const id of ['files','pairs'])$(id).onchange=e=>{const selection=[...e.target.files];e.target.value='';loadFiles(selection)};
$('forget').onclick=async()=>{if(practice||await ask(t('clear'),t('replace'),t('clear')))removeSelection()};
$('help').onclick=()=>tell(t('help'),t('helpBody'));$('limits').onclick=()=>tell(t('limits'),t('limitBody'));$('privacy').onclick=()=>tell(t('privacy'),t('privateBody'));
$('previous').onclick=()=>{index--;paintTable()};$('next').onclick=()=>{index++;paintTable()};$('query').oninput=()=>paintTable(true);
const localZone=Intl.DateTimeFormat().resolvedOptions().timeZone,choices=new Set(['UTC',localZone,'America/New_York','America/Los_Angeles','Europe/London','Europe/Berlin','Asia/Shanghai','Asia/Kolkata','Asia/Tokyo','Australia/Sydney',...Intl.supportedValuesOf('timeZone')]);
for(const zone of choices)$('zone').add(new Option(zone==='UTC'?'UTC · +00:00':zone.replaceAll('_',' '),zone));
$('zone').value='UTC';$('zone').onchange=()=>{
 try{zoneRows(rows,$('zone').value);priorZone=$('zone').value;edition.reset(false);dashboard();message('')}
 catch(e){$('zone').value=priorZone;tell(t('error'),t('zone'))}
};
edition.init();translate();demoFiles();
