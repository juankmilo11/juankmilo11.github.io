// Fit the playable board and its capture banks in the space left by the HUD.
// Keeping pitch constant avoids a sudden portrait/landscape camera jump.
export function tacticsCameraProfile(width,height){
  const aspect=Math.max(.25,Math.min(8,(Number(width)||1)/Math.max(1,Number(height)||1)));
  const fov=36,targetY=.4,pitch=Math.atan2(8.4,11.5),sin=Math.sin(pitch),cos=Math.cos(pitch);
  const vertical=Math.tan(fov*Math.PI/360),horizontal=vertical*aspect;
  let distance=Math.hypot(11.5,8.4);
  const fit=(x,y,z,margin)=>{
    const up=y-targetY,depth=up*sin+z*cos,screenY=up*cos-z*sin;
    distance=Math.max(distance,depth+Math.abs(x)/(horizontal*margin),depth+Math.abs(screenY)/(vertical*margin));
  };
  for(const x of [-4.25,4.25])for(const y of [0,2.7])for(const z of [-4.25,4.25])fit(x,y,z,.88);
  // Captured figures may use two columns. Give them a smaller outer margin
  // without allowing those decorative banks to push the board out of view.
  for(const x of [-6,6])for(const z of [-4.2,4.2])fit(x,1.2,z,.98);
  return {aspect,fov,targetY,distance,radius:distance*cos,height:targetY+distance*sin};
}
