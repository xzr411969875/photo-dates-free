"use strict";
// Read JPEG headers and append replacement TIFF tables. Offsets in the original payload remain stable.
const PhotoJPEG=(()=>{
 const must=(ok,msg='exif')=>{if(!ok)throw Error(msg)};
 const text=new TextEncoder(),ascii=new TextDecoder('latin1');
 const view=v=>new DataView(v.buffer,v.byteOffset,v.byteLength);
 const same=(v,p,s)=>{for(let i=0;i<s.length;i++)if(v[p+i]!==s.charCodeAt(i))return false;return true};
 const empty=Uint8Array.from([73,73,42,0,0,0,0,0]);
 const sizes=[0,1,1,2,4,8,1,1,2,4,8,4,8,4];
 function parse(old){
  const source=old||empty,d=view(source);
  must(d.byteLength>=8);const le=d.getUint16(0)===0x4949;
  must(le||d.getUint16(0)===0x4d4d);must(d.getUint16(2,le)===42);
  const number=(p)=>d.getUint32(p,le);
  function readIFD(start){
   if(!start)return {entries:new Map(),next:0};
   must(start>=8&&start+2<=source.length);
   const n=d.getUint16(start,le),end=start+2+n*12;must(end+4<=source.length);
   const entries=new Map();
   for(let i=0;i<n;i++){
    const p=start+2+i*12,tag=d.getUint16(p,le),type=d.getUint16(p+2,le),count=number(p+4);
    must(!entries.has(tag)&&sizes[type]>0);
    const size=sizes[type]*count,at=size<=4?p+8:number(p+8);
    must(at>=8&&at+size<=source.length);
    entries.set(tag,{raw:source.slice(p,p+12),type,count,size,at});
   }
   const next=number(end);must(next===0||next>=8&&next+2<=source.length);
   return {entries,next};
  }
  const root=number(4);must(!old||root!==0);
  const primary=readIFD(root),pointer=primary.entries.get(0x8769);
  if(pointer)must(pointer.type===4&&pointer.count===1&&number(pointer.at)!==root&&number(pointer.at)>0);
  const ex=readIFD(pointer?number(pointer.at):0);
  const take=tag=>{
   const ent=ex.entries.get(tag);if(!ent)return '';
   must(ent.type===2&&ent.size<=48);
   return ascii.decode(source.slice(ent.at,ent.at+ent.size)).split('\0')[0].trim();
  };
  const date=take(0x9003),offset=take(0x9011);
  function write(stamp){
   must(/^\d{4}:\d\d:\d\d \d\d:\d\d:\d\d$/.test(stamp.date)&&/^[+-]\d\d:\d\d$/.test(stamp.offset));
   const out=new Uint8Array(65527);must(source.length<=out.length,'oversize');out.set(source);
   const w=view(out);let at=(source.length+1)&~1;
   function reserve(n){must(at+n<=out.length,'oversize');const pos=at;at+=n;at+=(at%2);must(at<=out.length,'oversize');return pos}
   function set(table,tag,kind,content){
    const raw=new Uint8Array(12),h=view(raw);h.setUint16(0,tag,le);h.setUint16(2,kind,le);
    if(typeof content==='number'){h.setUint32(4,1,le);h.setUint32(8,content,le)}
    else{
     const bytes=text.encode(content+(kind===2?'\0':''));h.setUint32(4,bytes.length,le);
     if(bytes.length<=4)raw.set(bytes,8);
     else{const pos=reserve(bytes.length);out.set(bytes,pos);h.setUint32(8,pos,le)}
    }
    table.set(tag,{raw});
   }
   function place(table,next){
    const pos=reserve(2+12*table.size+4);w.setUint16(pos,table.size,le);let n=pos+2;
    for(const [,ent] of [...table.entries()].sort((a,b)=>a[0]-b[0])){out.set(ent.raw,n);n+=12}
    w.setUint32(n,next,le);return pos
   }
   const oldPrimary=new Map(primary.entries),tags=new Map(ex.entries);
   set(tags,0x9003,2,stamp.date);set(tags,0x9011,2,stamp.offset);tags.delete(0x9291);
   if(!tags.has(0x9000))set(tags,0x9000,7,'0232');
   if(!tags.has(0x9004)){set(tags,0x9004,2,stamp.date);set(tags,0x9012,2,stamp.offset)}
   const exAt=place(tags,ex.next);set(oldPrimary,0x8769,4,exAt);
   const zeroAt=place(oldPrimary,primary.next);w.setUint32(4,zeroAt,le);
   return out.slice(0,at)
  }
  return {date,offset,write}
 }
 function header(bytes){
  const r=view(bytes);must(bytes[0]===0xff&&bytes[1]===0xd8,'jpeg');
  let p=2,insert=2,old=null,start=-1,end=-1,block=false,frame=false,sos=false;
  const parts=[];
  while(p<bytes.length-1){
   must(bytes[p]===255,'jpeg');let s=p;while(bytes[p]===255)p++;
   const m=bytes[p++];must(m!==0&&m!==0xd9&&m!==0xd8&&p+2<=bytes.length,'jpeg');
   const n=r.getUint16(p),next=p+n,from=p+2;must(n>=2,'jpeg');must(next<=bytes.length,'oversize');
   if(m===0xda){must(n>=6,'jpeg');sos=true;break}
   if([0xc0,0xc1,0xc2].includes(m)){
    must(n>=8&&r.getUint16(from+1)>0&&r.getUint16(from+3)>0,'jpeg');frame=true;
   }
   if(m===0xe0&&s===insert)insert=next;
   if(m===0xe1&&same(bytes,from,'Exif\0\0')){
    must(!old&&n>=16);old=bytes.slice(from+6,next);start=s;end=next;
   }
   if(m===0xe1&&!same(bytes,from,'Exif\0\0')){
    const x=ascii.decode(bytes.subarray(from,next));
    if(/MotionPhoto|MicroVideo|Container:Directory|GDepth:|hdrgm:|GainMap/i.test(x))block=true;
    if(/^(?:Exif|EXIF)/.test(x))throw Error('exif');
   }
   if(m===0xe2&&same(bytes,from,'MPF\0'))block=true;
   if(m===0xeb&&same(bytes,from,'JP'))throw Error('exif');
   p=next;
  }
  must(!block,'motion');must(frame&&sos,'jpeg');
  const meta=parse(old);
  if(start<0)start=end=insert;
  return {start,end,date:meta.date,offset:meta.offset,make:stamp=>{
   const result=meta.write(stamp);
   const verify=parse(result);must(verify.date===stamp.date&&verify.offset===stamp.offset);
   const segment=new Uint8Array(10+result.length);
   segment.set([255,225,0,0,69,120,105,102,0,0]);view(segment).setUint16(2,8+result.length);segment.set(result,10);
   return segment;
  }}
 }
 async function inspect(file){
  const n=Math.min(file.size,1024*1024);
  const bytes=new Uint8Array(await file.slice(0,n).arrayBuffer());must(bytes.length>=20,'jpeg');
  const end=file.size===n?bytes:new Uint8Array(await file.slice(-2).arrayBuffer());
  must(end[end.length-2]===255&&end[end.length-1]===217,'jpeg');
  return header(bytes);
 }
 async function probe(file){
  const scan=await inspect(file);scan.make({date:'2000:02:01 12:00:00',offset:'+00:00'});
  return {date:scan.date,offset:scan.offset};
 }
 async function copy(file,stamp,existing=''){
  const scan=await inspect(file);must(scan.date===existing,'changed');
  const app=scan.make(stamp),out=new Blob([file.slice(0,scan.start),app,file.slice(scan.end)],{type:'image/jpeg'});
  const check=await inspect(out);must(check.date===stamp.date&&check.offset===stamp.offset);
  return out;
 }
 return {probe,copy,header};
})();
if(typeof module!=='undefined')module.exports=PhotoJPEG;
