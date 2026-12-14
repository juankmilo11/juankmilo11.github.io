// The current intro and its reduced-motion variant share the desktop QA timeline.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const args=[path.join(__dirname,'qa-home-solar.cjs'),'--intro-only'];
if(process.argv.includes('--visual'))args.push('--visual');
const run=spawnSync(process.execPath,args,{stdio:'inherit',env:process.env});
process.exitCode=run.status??1;
