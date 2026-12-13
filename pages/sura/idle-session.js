export function createIdleSession({warn,clear,expire,now=()=>Date.now(),schedule=fn=>setInterval(fn,1000),cancel=id=>clearInterval(id)}){
 let active=false,last=0,warning=false,timer;
 function stop(){active=false;warning=false;cancel(timer);clear();}
 function check(){if(!active)return;const elapsed=now()-last;if(elapsed>=600000){stop();expire();}else if(elapsed>=540000&&!warning){warning=true;warn();}}
 function activity(){if(!active)return;check();if(!active)return;last=now();if(warning){warning=false;clear();}}
 return {check,activity,stop,start(){stop();active=true;last=now();timer=schedule(check);}};
}
