/* Native vector details stay crisp independently of the bounded effects canvas.
   The existing Verlet controller owns their pose and animation clock. */
(() => {
  'use strict';
  const NS='http://www.w3.org/2000/svg',groups=new Map();
  const svg=document.createElementNS(NS,'svg');
  svg.classList.add('balloon-details');svg.setAttribute('aria-hidden','true');
  svg.setAttribute('focusable','false');
  Object.assign(svg.style,{position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:'3',pointerEvents:'none',overflow:'hidden'});
  document.body.append(svg);
  let serial=0,updates=0;
  const value=n=>Number(n.toFixed(2));
  function attr(node,key,next){const text=String(next);if(node.getAttribute(key)!==text)node.setAttribute(key,text);}
  function create(id){
    const g=document.createElementNS(NS,'g'),prefix=`balloon-detail-${++serial}`;
    g.dataset.balloonId=id;
    g.innerHTML=`<defs>
      <linearGradient id="${prefix}-latex" x1="0" y1="0" x2="1" y2=".18">
        <stop offset="0" stop-color="hsl(var(--latex-hue) 53% 32%)"/>
        <stop offset=".28" stop-color="hsl(var(--latex-hue) 66% 69%)"/>
        <stop offset=".45" stop-color="hsl(var(--latex-hue) 64% 87%)"/>
        <stop offset=".64" stop-color="hsl(var(--latex-hue) 63% 57%)"/>
        <stop offset="1" stop-color="hsl(var(--latex-hue) 49% 27%)"/>
      </linearGradient>
      <linearGradient id="${prefix}-fold" x1="0" y1="0" x2=".9" y2="1">
        <stop stop-color="hsl(var(--latex-hue) 53% 79%)"/>
        <stop offset=".38" stop-color="hsl(var(--latex-hue) 58% 57%)"/>
        <stop offset=".68" stop-color="hsl(var(--latex-hue) 62% 73%)"/>
        <stop offset="1" stop-color="hsl(var(--latex-hue) 48% 35%)"/>
      </linearGradient>
      <linearGradient id="${prefix}-lip" x1="0" y1="0" x2=".1" y2="1">
        <stop stop-color="hsl(var(--latex-hue) 60% 89%)"/>
        <stop offset=".43" stop-color="hsl(var(--latex-hue) 62% 61%)"/>
        <stop offset="1" stop-color="hsl(var(--latex-hue) 48% 28%)"/>
      </linearGradient>
      <path id="${prefix}-cord"/>
    </defs>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <use class="cord-shadow" href="#${prefix}-cord" stroke="#020d1d" stroke-opacity=".44" stroke-width="1.65" transform="translate(.35 .45)"/>
      <use class="cord-core" href="#${prefix}-cord" stroke="#c9d2d2" stroke-opacity=".88" stroke-width="1.02"/>
      <use class="cord-sheen" href="#${prefix}-cord" stroke="#fff5e2" stroke-opacity=".7" stroke-width=".32" transform="translate(-.2 -.12)"/>
      <use href="#${prefix}-cord" stroke="#ffffff" stroke-opacity=".23" stroke-width=".65" stroke-dasharray=".75 4.2"/>
    </g>
    <g class="balloon-knot">
      <ellipse cx="0" cy="-.36" rx=".76" ry=".2" fill="#01101f" opacity=".2"/>
      <path d="M-.72-.62C-.56-.27-.33.1-.39.43C-.55.71-.46.91-.17.96L.29.91C.54.78.48.57.36.35C.29.04.57-.3.65-.57C.24-.45-.28-.44-.72-.62Z" fill="url(#${prefix}-latex)"/>
      <path d="M-.56-.38C-.33.06-.28.31-.32.52M.45-.35C.21.08.23.3.3.51" fill="none" stroke="#09202c" stroke-opacity=".24" stroke-width=".075"/>
      <path d="M-.23.89C-.31 1.2-.77 1.44-.87 1.83C-.56 2.1.4 2.14.94 1.78C.63 1.53.43 1.17.25.87Z" fill="url(#${prefix}-fold)"/>
      <path d="M-.08 1.06C-.27 1.34-.52 1.55-.5 1.86M.19 1.12C.17 1.43.43 1.64.44 1.9" fill="none" stroke="#112032" stroke-opacity=".25" stroke-width=".075"/>
      <path d="M-.11 1.1C-.14 1.41-.33 1.61-.29 1.91" fill="none" stroke="#fff5ee" stroke-opacity=".46" stroke-width=".06"/>
      <path d="M-.88 1.82C-.37 1.94.35 1.93.94 1.78C.88 2.06-.36 2.24-.88 1.96C-.96 1.92-.96 1.85-.88 1.82Z" fill="url(#${prefix}-lip)"/>
      <path d="M-.71 1.88C-.24 2 .36 1.97.74 1.86" fill="none" stroke="#fff7e9" stroke-opacity=".64" stroke-width=".055"/>
      <path d="M-.39.43C-.61.52-.65.76-.4.89C-.18 1.04.39.94.51.77C.64.58.22.46-.01.53C-.15.61-.2.75-.1.83C-.36.85-.5.7-.39.43Z" fill="url(#${prefix}-latex)"/>
      <path d="M-.44.58C-.32.5-.17.52-.09.57M.03.82C.21.9.41.77.42.69" fill="none" stroke="#fff9eb" stroke-opacity=".52" stroke-width=".065"/>
      <g fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke">
        <path d="M-.48.66C-.35.9.26.98.51.69" stroke="#071727" stroke-opacity=".55" stroke-width=".19"/>
        <path d="M-.46.62C-.27.86.29.87.48.65" stroke="#cbd4d2" stroke-width=".13"/>
        <path d="M-.46.6C-.2.78.2.78.46.62" stroke="#fff6e2" stroke-opacity=".9" stroke-width=".055"/>
        <path d="M.37.76C.16.93-.12.92-.21.79" stroke="#dde1d8" stroke-width=".08"/>
      </g>
    </g>`;
    svg.append(g);
    const model={g,knot:g.querySelector('.balloon-knot'),path:g.querySelector('defs path'),hue:null};
    groups.set(id,model);return model;
  }
  function paint(id,{x,y,size,angle,hue,opacity,points}){
    const model=groups.get(id)||create(id);
    if(model.hue!==hue){model.g.style.setProperty('--latex-hue',String(value(hue)));model.hue=hue;}
    attr(model.g,'opacity',value(opacity));
    attr(model.knot,'transform',`translate(${value(x)} ${value(y)}) rotate(${value(angle*180/Math.PI)}) scale(${value(size)}) translate(0 -.76)`);
    let path=`M${value(points[0].x)} ${value(points[0].y)}`;
    for(let i=1;i<points.length-1;i++){
      const a=points[i],b=points[i+1];path+=`Q${value(a.x)} ${value(a.y)} ${value((a.x+b.x)/2)} ${value((a.y+b.y)/2)}`;
    }
    const tip=points.at(-1);path+=`L${value(tip.x)} ${value(tip.y)}`;
    attr(model.path,'d',path);updates++;
  }
  function sync(ids){for(const [id,model]of groups)if(!ids.has(id)){model.g.remove();groups.delete(id);}}
  function resize(){attr(svg,'viewBox',`0 0 ${innerWidth} ${innerHeight}`);}
  resize();window.addEventListener('resize',resize);
  window.JKBalloonDetails=Object.freeze({paint,sync,snapshot:()=>({renderer:'native-svg',finish:'folded-latex-pearl-cord',groups:groups.size,updates,filters:0,ownAnimationLoop:false})});
})();
