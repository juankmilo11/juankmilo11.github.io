// One GPU material, 288 individually authored textile panels. Stable private
// choices avoid changing any architecture/vegetation random sequence.
export const CURTAIN_COLUMNS=16,CURTAIN_ROWS=18;
export function curtainDesign(id){
 const n=((id%288)+288)%288;
 return {id:n,style:n%8,hue:(n*137.508)%360,saturation:18+(n*7)%25,lightness:37+(n*11)%32,openness:.17+(n%7)*.045,accent:(n*53.17+38)%360};
}
export function makeCurtainAtlas(T,canvasTexture){
 const cw=64,ch=96,cols=CURTAIN_COLUMNS,rows=CURTAIN_ROWS;
 const map=canvasTexture(cols*cw,rows*ch,(c,w,h)=>{
  c.fillStyle='#293a39';c.fillRect(0,0,w,h);
  for(let id=0;id<cols*rows;id++){
   const d=curtainDesign(id),x=id%cols*cw,y=Math.floor(id/cols)*ch;
   c.save();c.translate(x,y);c.beginPath();c.rect(2,2,cw-4,ch-4);c.clip();c.fillStyle='#283737';c.fillRect(0,0,cw,ch);
   const cloth=`hsl(${d.hue} ${d.saturation}% ${d.lightness}%)`,light=`hsl(${d.hue} ${d.saturation*.7}% ${Math.min(86,d.lightness+19)}%)`,shade=`hsl(${d.hue} ${d.saturation}% ${Math.max(18,d.lightness-22)}%)`;
   if(d.style<4){
    const gap=cw*d.openness,left=(cw-gap)/2;
    for(const side of[-1,1]){const a=side<0?0:cw-left;c.fillStyle=cloth;c.fillRect(a,0,left,ch);
     for(let px=0;px<left;px+=4){const g=c.createLinearGradient(a+px,0,a+px+4,0);g.addColorStop(0,shade);g.addColorStop(.5,light);g.addColorStop(1,cloth);c.fillStyle=g;c.fillRect(a+px,0,4,ch);}
     c.save();c.beginPath();c.rect(a,0,left,ch);c.clip();
     if(d.style===1){c.strokeStyle=`hsla(${d.accent} 24% 81%/.60)`;c.lineWidth=1;for(let yy=7;yy<ch;yy+=12){c.beginPath();c.moveTo(a,yy);c.lineTo(a+left,yy);c.stroke();}}
     if(d.style===2){for(let yy=8;yy<ch;yy+=16)for(let xx=a+4;xx<a+left;xx+=11){c.strokeStyle=`hsla(${d.accent} 26% 81%/.6)`;c.lineWidth=.8;c.beginPath();c.ellipse(xx,yy,2,3,.6,0,Math.PI*2);c.ellipse(xx+2,yy+3,2,3,-.6,0,Math.PI*2);c.stroke();}}
     if(d.style===3){c.fillStyle='#e6e2cd66';for(let yy=2;yy<ch;yy+=7)for(let xx=a+1;xx<a+left;xx+=5)if((xx+yy+id)%3)c.fillRect(xx,yy,1,2);}
     c.restore();
    }
   }else if(d.style===4||d.style===5){
    const drop=ch*(.61+(id%5)*.065);c.fillStyle=shade;c.fillRect(0,0,cw,drop);
    for(let yy=2;yy<drop;yy+=d.style===4?6:9){const g=c.createLinearGradient(0,yy,0,yy+5);g.addColorStop(0,light);g.addColorStop(.65,cloth);g.addColorStop(1,shade);c.fillStyle=g;c.fillRect(2,yy,cw-4,4);}
    c.strokeStyle='#cbc9b49a';c.lineWidth=.5;for(const xx of[12,cw-12]){c.beginPath();c.moveTo(xx,0);c.lineTo(xx,drop+2);c.stroke();}
   }else{
    const drop=ch*(.45+(id%6)*.07);c.fillStyle=cloth;c.fillRect(0,0,cw,drop);
    if(d.style===7){c.fillStyle=light;for(let yy=3;yy<drop;yy+=8)for(let xx=2;xx<cw;xx+=8)if((Math.floor(xx/8)+Math.floor(yy/8))%2)c.fillRect(xx,yy,5,5);}
    c.fillStyle=shade;c.fillRect(0,drop,cw,2);c.fillStyle='#e8e1d8aa';c.fillRect(cw-5,drop-3,1,ch-drop-8);
   }
   // Fine woven grain and a restrained sky reflection retain depth, rather
   // than turning all the glass into the same opaque colour rectangle.
   c.fillStyle='#eee5d51b';for(let yy=1;yy<ch;yy+=3)c.fillRect(0,yy,cw,.4);
   const reflection=c.createLinearGradient(0,0,cw,ch);reflection.addColorStop(0,'#d9ebef55');reflection.addColorStop(.4,'#afc9cc12');reflection.addColorStop(1,'#27463918');c.fillStyle=reflection;c.fillRect(0,0,cw,ch);
   c.fillStyle='#e4f0ed27';c.beginPath();c.moveTo(4,0);c.lineTo(8,0);c.lineTo(46,ch);c.lineTo(41,ch);c.fill();c.restore();
  }
 });
 const material=new T.MeshStandardMaterial({map,color:'#d5d9d3',roughness:.24,metalness:.10,envMapIntensity:.65});material.name='unique woven curtain atlas';
 function uv(geometry,id){const a=geometry.attributes.uv,col=id%cols,row=Math.floor(id/cols)%rows;for(let i=0;i<a.count;i++)a.setXY(i,(col+(2+a.getX(i)*(cw-4))/cw)/cols,1-(row+(2+(1-a.getY(i))*(ch-4))/ch)/rows);return geometry;}
 return {map,material,uv,capacity:cols*rows};
}
