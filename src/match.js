"use strict";
const PhotoPairs=(()=>{
 const encoder=new TextEncoder(),normal=s=>s.normalize('NFC'),fold=s=>normal(s).toLowerCase();
 const picExt=/\.(?:jpe?g|jfif|heic|heif|png|gif|webp|avif|tiff?|dng|arw|cr2|cr3|nef|mov|mp4|m4v|3gp|avi|mkv|webm)$/i;
 const isJPEG=s=>/\.(?:jpe?g|jfif)$/i.test(s);
 const cleanName=s=>normal(s).replace(/[\x00-\x1f\x7f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/g,'_').trim().replace(/[. ]+$/,'');
 function safeBase(raw){
  let s=cleanName(raw),m=s.match(/\.(?:[A-Za-z0-9]+)$/),ext=m?m[0]:'',stem=(m?s.slice(0,-ext.length):s).replace(/^[. ]+/,'')||'item';
  if(/^(?:aux|con|nul|prn|com[0-9]|lpt[0-9])(?:\.|$)/i.test(stem))stem='_'+stem;
  const points=Array.from(stem);while(points.length>90||encoder.encode(points.join('')).length>138)points.pop();return points.join('').replace(/[. ]+$/,'')+ext;
 }
 const dupName=name=>name.match(/^(.*?)\s*\((\d+)\)(\.[a-z0-9]+)$/i);
 const alias=(file,dir='')=>{
  const byPath=file.webkitRelativePath||dir+file.name;
  const raw=byPath.replace(/\\/g,'/'),name=raw.slice(raw.lastIndexOf('/')+1);
  return {file,name,dir:raw.slice(0,raw.length-name.length),path:raw};
 };
 const id=(dir,name)=>dir+'\0'+fold(name);
 function forms(full){
  const aliases=new Map();
  const add=(n,title,requireTitle=false)=>{if(!aliases.has(fold(n)))aliases.set(fold(n),{title,requireTitle})};
  const names=[{root:full,count:'',title:full}];const m=dupName(full);
  if(m)names.push({root:m[1]+m[3],count:'('+m[2]+')',title:full});
  for(const {root,count,title} of names){
   const x='.supplemental-metadata';
   const endings=['',x];for(let n=2;n<x.length;n++)endings.push(x.slice(0,n));
   for(const e of endings){
    const need=e!==''&&e!==x;add(root+e+count+'.json',title,need);if(count)add(root+count+e+'.json',title,need)
   }
  }
  return aliases;
 }
 function parseTime(s){
  if(typeof s!=='number'&&typeof s!=='string')return null;
  if(!/^-?\d{1,11}$/.test(String(s)))return null;
  const n=Number(s);if(!Number.isSafeInteger(n)||n===0||n< -2208988800||n>=4102444800)return null;
  return n;
 }
 const formatters=new Map(),pad=(n,l=2)=>String(n).padStart(l,'0');
 function stamp(sec,zone='UTC'){
  const ms=sec*1000;
  if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'}));
  const v=Object.fromEntries(formatters.get(zone).formatToParts(ms).map(e=>[e.type,e.value]));
  const {year:y,month:m,day:d,hour:h,minute:i,second:s}=v;
  const wall=Date.UTC(+y,+m-1,+d,+h,+i,+s);
  let delta=(wall-ms)/60000;if(!Number.isInteger(delta)||Math.abs(delta)>840)throw Error('zone');
  const offset=(delta<0?'-':'+')+pad(Math.floor(Math.abs(delta)/60))+':'+pad(Math.abs(delta)%60);
  const date=y+':'+m+':'+d+' '+h+':'+i+':'+s;
  return {date,offset,display:y+'-'+m+'-'+d+' '+h+':'+i+':'+s,prefix:y+'-'+m+'-'+d+'_'+h+i+s,folder:y+'/'+m+'/',sec,ymd:[+y,+m,+d,+h,+i,+s]};
 }
 async function scan(inputs,{tick=()=>{},check=()=>{},inspect=PhotoJPEG.probe}={}){
  if(!inputs.length)throw Error('noMedia');
  if(inputs.length>40000)throw Error('scanLimit');
  const media=[],byName=new Map(),js=new Map(),allJSON=[];
  for(const f of inputs){
   const m=f.file&&f.path?f:alias(f),key=id(m.dir,m.name);
   if(picExt.test(m.name)){
    media.push(m);byName.set(key,1+(byName.get(key)||0));
   }else if(/\.json$/i.test(m.name)){
    allJSON.push(m);if(!js.has(key))js.set(key,[]);js.get(key).push(m);
   }
  }
  if(!media.length)throw Error('noMedia');
  if(media.length>15000)throw Error('scanLimit');
  const seen=new Map(),pairs=media.map(m=>{
   const candidates=[];
   for(const [test,rule] of forms(m.name)){
    const found=js.get(m.dir+'\0'+test);if(!found)continue;
    for(const side of found){seen.set(side,1+(seen.get(side)||0));candidates.push({...rule,side})}
   }
   return {...m,jpeg:isJPEG(m.name),candidates};
  });
  const results=[];let cursor=0,done=0;
  async function analyze(m){
   const {candidates,...v}=m;
   const row={...v,state:'review',reason:'',sec:null,existing:'',offset:'',size:v.file.size};
   const mark=reason=>({...row,reason});
   if(byName.get(id(m.dir,m.name))!==1||candidates.length>1)return mark('ambiguous');
   if(!candidates.length)return mark('unpaired');
   const {side,requireTitle}=candidates[0];row.side=side;
   if(seen.get(side)!==1)return mark('ambiguous');
   if(side.file.size>1024*1024)return mark('sideLarge');
   let data;
   try{data=JSON.parse((await side.file.text()).replace(/^\uFEFF/,''))}catch{return mark('badJSON')}
   const title=data?.title;
   const dupe=dupName(row.name);
   if((typeof title!=='string'||!title.trim())&&requireTitle)return mark('conflict');
   if(title!==undefined&&(typeof title!=='string'||(fold(title)!==fold(row.name)&&!(dupe&&fold(title)===fold(dupe[1]+dupe[3])))))return mark('conflict');
   row.sec=parseTime(data?.photoTakenTime?.timestamp);if(row.sec===null)return mark('noDate');
   if(!row.size)return mark('empty');if(row.size>512*1024*1024)return mark('fileLarge');
   if(!row.jpeg)return {...row,state:'copy',reason:'renameOnly'};
   try{
    const meta=await inspect(row.file);
    row.existing=meta.date||'';row.offset=meta.offset||'';
    if(meta.date&&!/^\s*(:\s*)*$/.test(meta.date)){
     if(!/^\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}$/.test(meta.date))return mark('exif');
     return {...row,state:'existing',reason:'hasDate'};
    }
    return {...row,state:'ready',reason:'missing'};
   }catch(e){return mark(['jpeg','motion','exif','oversize'].includes(e.message)?e.message:'readError')}
  }
  const worker=async()=>{while(cursor<pairs.length){check();const i=cursor++;results[i]=await analyze(pairs[i]);check();done++;if(done===pairs.length||done%12===0){tick(done,pairs.length);await new Promise(r=>setTimeout(r,0))}}};
  const doneWorkers=await Promise.allSettled(Array.from({length:Math.min(3,pairs.length)},worker));
  const problem=doneWorkers.find(w=>w.status==='rejected');
  if(problem)throw problem.reason;
  check();
  return {rows:results,json:allJSON.length,unused:allJSON.filter(j=>!seen.get(j)).length,ignored:inputs.length-media.length-allJSON.length};
 }
 return {scan,stamp,parseTime,forms,safeBase,alias,fold,isJPEG};
})();
if(typeof module!=='undefined')module.exports=PhotoPairs;
