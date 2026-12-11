// Same frames, dimensions and duration; efficient native video decoding instead of GIF.
import {spawnSync} from 'node:child_process';
import {stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
for(const [source,output]of [['gif6.gif','night-drive.mp4'],['gif4.gif','spiral-galaxy.mp4']]){
 const from=fileURLToPath(new URL('img/fondos/'+source,root)),to=fileURLToPath(new URL('img/fondos/'+output,root));
 const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',from,'-vf','fps=24','-c:v','libx264','-preset','slow','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart','-an',to],{stdio:'inherit'});
 if(result.status!==0)throw new Error('ffmpeg failed: '+source);
 const original=(await stat(from)).size,encoded=(await stat(to)).size;
 console.log(`${source} → ${output}: ${original} → ${encoded} bytes (${(100-encoded/original*100).toFixed(1)}% smaller)`);
}
