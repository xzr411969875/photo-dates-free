const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const sample={};
for(const f of fs.readdirSync('qa/practice').sort()){
 if(!/^(Hills|Harbor|Dunes|Valley|Twilight)(?:\(1\))?\.(jpg|png)(\.supplemental-metadata(?:\(1\))?)?(\.json)?$/.test(f))throw Error('Unexpected practice file');
 sample[f]=fs.readFileSync('qa/practice/'+f).toString('base64')
}
if(Object.keys(sample).length!==9)throw Error('Practice files incomplete');
function build({controls,modules,name,lang=''}){
 const policy="default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; script-src 'unsafe-inline'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
 const head='<!doctype html><html lang="'+(lang||'en')+'"'+(lang?' data-lang="1"':'')+'><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,follow"><link rel="icon" href="data:,"><title>Photo Dates | Vid2Prompt</title><style>'+read('src/style.css')+'</style></head>';
 const dom=read('src/body.html').replace('%%CONTROLS%%',controls);
 const js=['"use strict";','const PRACTICE='+JSON.stringify(sample)+';',...['strings.js','jpeg.js','match.js',...modules,'app.js'].map(f=>read('src/'+f))].join('\n');
 if(/<\/script/i.test(js)||dom.includes('%%'))throw Error('Invalid source file');
 const page=head+dom.replace('</body>',()=>'<script>'+js+'</script></body></html>');
 fs.mkdirSync('build',{recursive:true});fs.writeFileSync('build/'+name,page);console.log('built',name,Buffer.byteLength(page))
}
function free(lang='',name='Photo Dates Free.html'){
 build({name,lang,modules:['free.js'],controls:'<p id="details"></p><a class="solid" id="offer" target="_blank" rel="noopener noreferrer"></a>'})
}
if(require.main===module)free();module.exports={build,free};
