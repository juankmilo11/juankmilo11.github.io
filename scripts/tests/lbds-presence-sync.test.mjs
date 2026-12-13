import test from 'node:test';import assert from 'node:assert/strict';
import {createPresenceSync,presenceInterval} from '../../pages/sura/presence-sync.js';
function clock(){let now=0,id=0;const jobs=new Map();return {now:()=>now,setTimer:(f,delay)=>{jobs.set(++id,{at:now+delay,f});return id;},clearTimer:i=>jobs.delete(i),async advance(ms){const end=now+ms;while(true){const next=[...jobs].filter(([,j])=>j.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;jobs.delete(next[0]);await next[1].f();await Promise.resolve();await Promise.resolve();}now=end;},jobs};}
test('fast active updates stay within the server budget; idle and poor connections back off',()=>{
 assert.equal(presenceInterval({moving:true}),1000);assert.equal(presenceInterval({peers:1}),1000);assert.equal(presenceInterval(),4000);
 assert.equal(presenceInterval({moving:true,saveData:true}),4500);assert.equal(presenceInterval({moving:true,rtt:2000}),3600);assert.equal(presenceInterval({failures:5}),30000);
});
test('heartbeats never overlap or accumulate queued positions, and hides transmit immediately',async()=>{
 const c=clock();let visible=true,online=true,calls=0,resolve;const s=createPresenceSync({...c,send:()=>{calls++;return new Promise(r=>resolve=r);},ready:()=>online,sharing:()=>visible,metrics:()=>({moving:true})});
 s.poke();for(let i=0;i<100;i++)s.poke();assert.equal(calls,1);assert.equal(c.jobs.size,0);
 await c.advance(1500);resolve();await Promise.resolve();await Promise.resolve();await c.advance(1200);assert.equal(calls,2);assert.ok(c.jobs.size<=1);
 visible=false;s.poke();resolve();await Promise.resolve();await Promise.resolve();await c.advance(0);assert.equal(calls,3);resolve();await Promise.resolve();await Promise.resolve();await c.advance(30000);assert.equal(calls,3);assert.equal(c.jobs.size,0);
 visible=true;s.poke(); // asynchronous send is intentionally still in flight
 online=false;s.stop();resolve();await Promise.resolve();await Promise.resolve();assert.equal(c.jobs.size,0);
});
test('active, idle and failing loops use bounded cadence and resume after a stop',async()=>{
 const c=clock();let active=true,ready=true,fail=false,calls=0;const s=createPresenceSync({...c,send:async()=>{calls++;if(fail)throw Error('offline');},ready:()=>ready,sharing:()=>true,metrics:()=>({moving:active})});
 await s.poke();await c.advance(10000);assert.equal(calls,11);
 active=false;await c.advance(8000);assert.equal(calls,13);
 fail=true;await c.advance(4000);const before=calls;await c.advance(30000);assert.ok(calls-before<6,'errors do not produce a retry storm');
 ready=false;s.stop();await c.advance(60000);const stopped=calls;ready=true;fail=false;active=true;await s.poke();await c.advance(30000);assert.ok(calls>stopped);assert.ok(c.jobs.size<=1);
});
