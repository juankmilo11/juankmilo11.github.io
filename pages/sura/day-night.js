// Colombia is UTC−5 throughout the year. No browser locale or device timezone is used.
const smooth=v=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x);};
export function colombiaLighting(date=new Date()){
 const hour=(date.getUTCHours()+19)%24+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
 const night=hour<5.25?1:hour<7?1-smooth((hour-5.25)/1.75):hour<17.4?0:hour<19?smooth((hour-17.4)/1.6):1;
 return {hour,night,darkness:night*.43,phase:night===0?'day':night===1?'night':hour<12?'dawn':'dusk'};
}
let halo=null;
function lightHalo(){if(halo)return halo;halo=document.createElement('canvas');halo.width=96;halo.height=96;const g=halo.getContext('2d');for(let y=0;y<96;y+=4)for(let x=0;x<96;x+=4){const d=Math.hypot(x+2-48,y+2-48)/48;if(d>=1)continue;g.fillStyle=`rgba(255,215,129,${(1-d)**2*.29})`;g.fillRect(x,y,4,4);}return halo;}
export function drawNightLighting(g,lighting,buildings,fixtures,camera){if(lighting.night<.001)return;const n=lighting.night,h=lightHalo(),glow=(x,y,size=60)=>{g.drawImage(h,Math.round(x-size/2),Math.round(y-size/2),size,size);};g.save();g.fillStyle=`rgba(10,23,49,${lighting.darkness})`;g.fillRect(camera.x-1,camera.y-1,camera.w+2,camera.h+2);g.globalAlpha=n;
 // Each little pool of light is a cached, stepped pixel halo, not a blur/filter pass.
 g.globalCompositeOperation='screen';for(const p of fixtures){if(p.type!=='lamp'||p.x<camera.x-65||p.x>camera.x+camera.w+65||p.y<camera.y-20||p.y>camera.y+camera.h+90)continue;glow(p.x,p.y-52,68);glow(p.x,p.y-6,42);g.fillStyle='#ffe4a4';g.fillRect(p.x-4,p.y-57,8,8);g.fillStyle='#fff4cf';g.fillRect(p.x-2,p.y-56,3,5);}
 for(const b of buildings){if(b.x+b.w<camera.x-55||b.x>camera.x+camera.w+55||b.y+b.h<camera.y-20||b.y>camera.y+camera.h+90)continue;if(b.id==='park'){for(const x of[b.x+10,b.x+b.w-11])glow(x,b.y+110,52);continue;}const ww=b.w<105?17:22,wy=b.y+b.h-37;for(const x of[b.x+15,b.x+b.w-ww-21]){glow(x+ww/2,wy+10,58);g.fillStyle='#e9bd70';g.fillRect(x+1,wy+1,ww-3,9);g.fillRect(x+1,wy+13,ww-3,6);g.fillStyle='#fff0b1';g.fillRect(x+3,wy+2,ww/2-5,6);g.fillStyle='#9a7f4c';g.fillRect(x+ww/2,wy,2,20);}for(const x of[b.x+8,b.x+b.w-10]){glow(x,b.y+b.h-29,39);g.fillStyle='#ffdc8f';g.fillRect(x-2,b.y+b.h-32,4,8);}g.fillStyle='#f1c983';g.fillRect(b.x+b.w/2-5,b.y+b.h-24,4,7);}
 g.restore();}
