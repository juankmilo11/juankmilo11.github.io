/* Seamless spherical Taijitu. Opposite meridians carry complementary ink. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JKYinSphere=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 // At every latitude half the circumference is dark. Paired geodesic eyes
 // exchange equal areas of ink, preserving exactly half of the sphere.
 const glsl=`
 vec3 n = normalize(vOrbPosition);
 float latitude = abs(n.y);
 float twist = sign(n.y) * asin(sqrt(latitude / (1.0 + latitude)));
 float boundary = n.x * cos(twist) - n.z * sin(twist);
 float aa = max(fwidth(boundary), .0002);
 float dark = smoothstep(-aa, aa, boundary);
 float eye = n.y * (n.y >= 0.0 ? .5 : -.5) + abs(n.z) * .866025403784;
 float eyeAA = max(fwidth(eye), .00005);
 float mask = smoothstep(.989431655 - eyeAA, .989431655 + eyeAA, eye);
 float eyeInk = step(0.0, n.y * n.z);
 dark = mix(dark, eyeInk, mask);
 diffuseColor.rgb *= mix(vec3(.94,.96,.98), vec3(.006,.008,.012), dark);
 `;
 function ink(x,y,z){const length=Math.hypot(x,y,z);x/=length;y/=length;z/=length;
  const a=Math.abs(y),twist=Math.sign(y)*Math.asin(Math.sqrt(a/(1+a)));
  const eye=Math.abs(y)*.5+Math.abs(z)*Math.sqrt(.75);
  if(eye>.989431655)return y*z>=0?1:0;
  return x*Math.cos(twist)-z*Math.sin(twist)>=0?1:0;
 }
 return{glsl,ink};
});
