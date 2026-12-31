/* Particles are sampled from the actual graffiti and loading bar, not a video. */
(()=>{'use strict';
 window.JKIntroDissolve={start({image,bar,reduced=false}){
  if(reduced){image.style.opacity='0';bar.style.opacity='0';return Promise.resolve();}
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),ratio=Math.min(devicePixelRatio||1,1.5);canvas.className='intro-particles';canvas.setAttribute('aria-hidden','true');canvas.width=innerWidth*ratio;canvas.height=innerHeight*ratio;Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9002'});document.body.append(canvas);ctx.scale(ratio,ratio);
  const box=image.getBoundingClientRect(),scale=Math.min(box.width/image.naturalWidth,box.height/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale,x0=box.x+(box.width-w)/2,y0=box.y+(box.height-h)/2;
  const sample=document.createElement('canvas');sample.width=Math.max(1,Math.round(w));sample.height=Math.max(1,Math.round(h));const c=sample.getContext('2d');c.drawImage(image,0,0,sample.width,sample.height);const bytes=c.getImageData(0,0,sample.width,sample.height).data,particles=[];
  for(let y=0;y<h;y+=5)for(let x=0;x<w;x+=5){const i=(y*sample.width+x)*4|0;if(bytes[i+3]>100)particles.push({x:x0+x,y:y0+y,delay:x/w*.55,vx:35+Math.random()*100,vy:-25-Math.random()*65,size:1+Math.random()*2,color:`rgb(${bytes[i]},${bytes[i+1]},${bytes[i+2]})`});}
  const r=bar.getBoundingClientRect();for(let i=0;i<100;i++)particles.push({x:r.x+i/100*r.width,y:r.y+r.height/2,delay:.32+i/100*.30,vx:25+Math.random()*80,vy:-10-Math.random()*40,size:1.5,color:'#edcf82'});
  const started=performance.now();let previous=started,elapsed=0;
  return new Promise(resolve=>{function paint(now){if(document.hidden){previous=now;requestAnimationFrame(paint);return;}elapsed+=Math.min(1000,now-previous);previous=now;const q=elapsed/2300;ctx.clearRect(0,0,innerWidth,innerHeight);image.style.clipPath=`inset(0 0 0 ${Math.min(100,q/.65*100)}%)`;bar.style.opacity=String(Math.max(0,1-q/.7));
    for(const p of particles){const age=q-p.delay;if(age<0||age>.7)continue;const t=age/.7;ctx.globalAlpha=(1-t)**1.7;ctx.fillStyle=p.color;ctx.fillRect(p.x+p.vx*t+Math.sin(t*8+p.y)*8*t,p.y+p.vy*t-18*t*t,p.size*(1-t*.5),p.size*(1-t*.5));}
    ctx.globalAlpha=1;if(q>=1){canvas.remove();resolve();}else requestAnimationFrame(paint);
   }requestAnimationFrame(paint);});
 }};
})();
