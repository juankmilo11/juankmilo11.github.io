(function(root,factory){
  const controls=factory();
  if(typeof module==='object'&&module.exports)module.exports=controls;
  else root.JKShipControls=controls;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  'use strict';
  function unlocked(seconds){return Number.isFinite(seconds)&&seconds>0&&seconds<=.5;}
  function joystick(dx,dy){
    const distance=Math.hypot(dx,dy),deadzone=8,reach=28;
    const power=Math.min(1,Math.max(0,(distance-deadzone)/(reach-deadzone)));
    return {x:distance?dx/distance*power:0,y:distance?dy/distance*power:0,power};
  }
  function phase(progress,target){return progress===0&&!target?'clock':progress===1&&target?'flight':target?'deploying':'folding';}
  return {unlocked,joystick,phase};
});
