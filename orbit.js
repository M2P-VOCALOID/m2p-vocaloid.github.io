'use strict';

// Analyse a short, unsmoothed bass window independently of the display FFT.
class KickDetector {
  constructor(sampleRate,fftSize){
    const binHz=sampleRate/fftSize;
    this.start=Math.ceil(35/binHz);
    this.end=Math.floor(150/binHz);
    this.reset();
  }
  reset(){
    this.previous=0;this.floor=0;this.last=-1;this.peak=0;
  }
  sample(db,seconds,dt){
    let power=0;
    for(let i=this.start;i<=this.end;i++)power+=10**(db[i]/10);
    const bass=Math.sqrt(power);
    // A fast attack above the moving floor, with a hold-off for the tail.
    const onset=bass>0.005 && bass>this.previous*1.24
      && bass>this.floor*1.14 && bass-this.previous>this.floor*.19;
    if(onset&&seconds-this.last>.15){
      this.last=seconds;
      this.peak=Math.min(1,.54+5*(bass-this.previous));
    }
    this.floor+=(bass-this.floor)*(1-Math.exp(-dt/.125));
    this.previous=bass;
  }
  bounce(seconds){
    const age=seconds-this.last;
    if(age<0||age>.28)return 0;
    const x=age/.28;
    return this.peak*.648*(1-x)**3*(1+10*x);
  }
}

function drawOrbit(ctx,w,h,t,level,hit,isAudio,lowMotion){
  const {PI,sin,cos}=Math,tau=2*PI;
  const r=Math.min(h*.334,w*.227);
  const speed=lowMotion?.58:1;
  const spin=t*speed,beat=hit*(lowMotion?.54:1);
  const y0=h*.498-r*beat*.21;
  const size=r*(1+beat*.076);
  ctx.save();
  const glow=ctx.createRadialGradient(w/2,y0,0,w/2,y0,r*2.45);
  glow.addColorStop(0,'#282278');glow.addColorStop(.5,'#100d45');glow.addColorStop(1,'#020319');
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  // Stable star positions, independent of frame rate.
  for(let i=1;i<=165;i++){
    const x=(i*.61803399%1)*w, y=(i*i*.465122%1)*h;
    const l=i%7===0?2:1;
    ctx.fillStyle=i%3?'#adcbff':'#f7b6ff';ctx.globalAlpha=.54+.32*sin(i*33+spin*1.6);
    ctx.fillRect(x,y,l,l);
    if(i%19===0){ctx.fillRect(x-3,y,7,1);ctx.fillRect(x,y-4,1,9)}
  }
  ctx.globalAlpha=1;
  // Perspective grid beneath the globe.
  const horizon=h*.764;
  ctx.strokeStyle='#49369c';ctx.lineWidth=1;ctx.beginPath();
  for(let i=-14;i<=14;i++){
    ctx.moveTo(w*.5+i*w*.029,horizon);ctx.lineTo(w*.5+i*w*.104,h);
  }
  for(let i=0;i<=6;i++){
    const y=horizon+h*.236*(i/6)**2;ctx.moveTo(0,y);ctx.lineTo(w,y);
  }
  ctx.stroke();

  // Two banks of LED bars beside the orbit.
  const area=(w-3.24*r)*.5,step=Math.max(5,Math.ceil(area/27));
  const count=Math.floor((area-8)/step);
  for(let i=0;i<count;i++){
    const ratio=i/count;
    const height=level(ratio)*r*.37*(1-.55*ratio);
    ctx.fillStyle='hsl('+(182+91*ratio)+' 95% 71%)';
    for(let d=0;d<height;d+=5){
      const x=7+i*step;
      ctx.fillRect(x,horizon-d-3,step-2,3);ctx.fillRect(w-x-step+2,horizon-d-3,step-2,3);
    }
  }
  ctx.save();ctx.translate(w*.5,y0);ctx.scale(size,size);
  function sparkle(x,y,s,color){
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=9;
    ctx.beginPath();ctx.moveTo(0,-1);
    ctx.quadraticCurveTo(.07,-.08,.78,0);ctx.quadraticCurveTo(.07,.08,0,1);
    ctx.quadraticCurveTo(-.07,.08,-.78,0);ctx.quadraticCurveTo(-.07,-.08,0,-1);
    ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(-.14,-.14,.28,.28);ctx.restore();
  }

  // Split each tilted ring into a far and near pass for real occlusion.
  function ring(front,sign){
    const tilt=sign*(.38+.15*sin(spin*.68+sign)),a=sign>0?1.8:1.95,b=.34+.16*cos(spin*.79+sign);
    const color=sign>0?'#ff7fcc':'#64faff';
    ctx.save();ctx.rotate(tilt);ctx.strokeStyle=color;
    ctx.globalAlpha=front?1:.61;
    ctx.shadowColor=color;ctx.shadowBlur=front?7:0;
    for(let j=0;j<2;j++){
      ctx.lineWidth=(j?.8:1.9)/size;ctx.beginPath();
      ctx.ellipse(0,0,a+j*.044,b+j*.046,0,front?0:PI,front?PI:tau);ctx.stroke();
    }
    const angle=spin*sign*(sign>0?1.35:1.07)+sign*.81;
    for(let j=0;j<2;j++){
      const theta=angle+j*PI;
      if((sin(theta)>=0)===front){
        sparkle(cos(theta)*a,sin(theta)*b,j?.085:.163,color);
      }
    }
    ctx.restore();
  }
  ring(false,1);ring(false,-1);
  const sphere=ctx.createRadialGradient(-.26,-.35,.12,0,0,1);
  sphere.addColorStop(0,'#222880');sphere.addColorStop(.8,'#090f53');sphere.addColorStop(1,'#2538a2');
  ctx.fillStyle=sphere;ctx.beginPath();ctx.arc(0,0,1,0,tau);ctx.fill();
  ctx.save();
  ctx.rotate(-.28+.15*sin(spin*.51));
  const pitch=.32*sin(spin*.65+.6),u=cos(pitch),v=sin(pitch),turn=spin*.81;
  // Project the front hemisphere of a latitude / longitude mesh.
  ctx.beginPath();
  function arc(latitude,fixed){
    let visible=false;
    for(let i=0;i<=64;i++){
      const lat=latitude?fixed:PI*(i/64-.5),lng=latitude?tau*i/64:fixed;
      const y=sin(lat),z=cos(lat)*cos(lng);
      if(y*v+z*u<0){visible=false;continue}
      const px=cos(lat)*sin(lng),py=y*u-z*v;
      if(visible)ctx.lineTo(px,py);else ctx.moveTo(px,py);
      visible=true;
    }
  }
  for(let j=-6;j<=6;j++)arc(true,PI*j/14);
  for(let j=0;j<24;j++)arc(false,tau*j/24+turn);
  ctx.lineWidth=1.06/size;ctx.strokeStyle='#629cff';ctx.stroke();
  ctx.strokeStyle='#b5fbff';ctx.lineWidth=1.8/size;ctx.shadowColor='#4590ff';ctx.shadowBlur=12;
  ctx.beginPath();ctx.arc(0,0,1,0,tau);ctx.stroke();ctx.restore();
  ring(true,-1);ring(true,1);
  sparkle(-.78,-.77,.165,'#edffff');sparkle(.89,.68,.105,'#fce4ff');
  ctx.restore();

  // Flat, readable wordmark above the moving mesh.
  ctx.save();ctx.translate(w*.5,y0);
  ctx.font='900 '+(size*.79)+'px "Helvetica Neue",Helvetica,Arial,sans-serif';
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.lineJoin='round';
  const logo='M2P';
  ctx.lineWidth=size*.096;ctx.strokeStyle='#080626';ctx.strokeText(logo,0,0);
  ctx.fillStyle='#ff4fad';ctx.fillText(logo,size*.028,size*.025);
  ctx.fillStyle='#3ff8ff';ctx.fillText(logo,-size*.026,-size*.014);
  ctx.fillStyle='#fff';ctx.fillText(logo,0,0);ctx.restore();

  const font=Math.round(Math.min(17,Math.max(12,h*.046)));
  ctx.font='bold '+font+'px "Courier New",monospace';
  ctx.textBaseline='middle';ctx.fillStyle='#adcdff';
  if(isAudio){
    ctx.fillText('KICK',font*2.05,font*1.52);
    ctx.fillStyle=hit>.18?'#96ffff':'#364575';ctx.fillRect(font,font*1.16,font*.69,font*.69);
  }
  ctx.textAlign='right';ctx.fillStyle='#adcdff';
  ctx.fillText('M2P  /  ORBIT',w-font,font*1.52);
  ctx.restore();
}
