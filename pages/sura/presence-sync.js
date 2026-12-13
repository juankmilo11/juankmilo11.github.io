// One in-flight request and one timer. Slow connections back off rather than
// collecting heartbeat promises or running a second rendering loop.
export function presenceInterval({moving=false,peers=0,rtt=0,saveData=false,failures=0}={}){
 const base=saveData?4500:moving||peers>0?1000:4000;
 return Math.min(30000,Math.max(base,Math.min(10000,rtt*1.8),failures?Math.min(30000,2000*2**Math.min(4,failures-1)):0));
}
export function createPresenceSync({send,ready,sharing,metrics=()=>({}),now=()=>performance.now(),setTimer=setTimeout,clearTimer=clearTimeout}){
 let timer=null,busy=false,again=false,lastMode=null,lastStarted=-Infinity,rtt=0,failures=0,epoch=0;
 const clear=()=>{if(timer!==null)clearTimer(timer);timer=null;};
 const schedule=delay=>{clear();timer=setTimer(()=>{timer=null;run();},Math.max(0,delay));};
 async function run(){clear();if(!ready())return;if(busy){again=true;return;}const mode=sharing();if(mode===false&&lastMode===false)return;
  const interval=presenceInterval({...metrics(),rtt,failures});if(mode===lastMode&&now()-lastStarted<interval){schedule(interval-(now()-lastStarted));return;}
  busy=true;again=false;const version=epoch,start=now();lastStarted=start;
  try{await send();if(version===epoch){rtt=rtt?rtt*.7+(now()-start)*.3:now()-start;failures=0;lastMode=mode;}}
  catch{if(version===epoch)failures++;}
  finally{busy=false;if(!ready())return;if(again||version!==epoch||sharing()!==mode)schedule(0);else if(mode)schedule(presenceInterval({...metrics(),rtt,failures})-(now()-lastStarted));}
 }
 return {poke(){clear();if(busy){again=true;return;}return run();},stop(){epoch++;clear();again=false;lastMode=null;lastStarted=-Infinity;rtt=0;failures=0;},snapshot:()=>({busy,timer:timer!==null,rtt,failures,lastMode})};
}
