// Standalone FCT package, preserving the /FCT/ asset base used by GitHub Pages.
import {cp,mkdir,rm,writeFile} from 'node:fs/promises';
const output=new URL('../dist/fct-cloudflare/',import.meta.url);
await rm(output,{recursive:true,force:true});
await mkdir(new URL('img/',output),{recursive:true});
await cp(new URL('../FCT/',import.meta.url),new URL('FCT/',output),{recursive:true});
await cp(new URL('../img/bubble-fct.png',import.meta.url),new URL('img/bubble-fct.png',output));
await writeFile(new URL('_redirects',output),'/ /FCT/ 302\n');
await writeFile(new URL('_headers',output),'/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
console.log('FCT standalone: dist/fct-cloudflare');
