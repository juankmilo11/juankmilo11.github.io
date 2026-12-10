import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url),out=new URL('dist/lbds/',root);
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});await cp(new URL('pages/sura/',root),out,{recursive:true});await mkdir(new URL('shared/',out),{recursive:true});for(const file of ['api.js','api-config.js'])await cp(new URL('shared/'+file,root),new URL('shared/'+file,out));
const html=await readFile(new URL('index.html',out),'utf8');await writeFile(new URL('index.html',out),html.replaceAll('../../shared/','shared/'));
await writeFile(new URL('sw.js',out),(await readFile(new URL('sw.js',out),'utf8')).replaceAll('../../shared/','shared/'));
await writeFile(new URL('_headers',out),'/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n/sw.js\n  Cache-Control: no-cache\n');
console.log('LBDSeguros standalone: dist/lbds');
