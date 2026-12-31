(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width:760px)');
  const clamp = v => Math.max(0,Math.min(1,v));
  const smooth = v => { v=clamp(v); return v*v*(3-2*v); };
  const TAU = Math.PI*2;
  // Upper and lower folds and the gold ridge, sampled along the original ribbon.
  const upper = [54,64,62,52,41,31,24,20,19,17,14,12,11,13,17,22,28,34,37,37,33,28,22,18,15,14];
  const lower = [82,83,84,85,86,84,77,67,55,43,32,25,28,32,36,41,47,52,58,62,64,62,57,49,40,32];
  const gold  = [97,92,76,66,59,52,44,36,27,16,4,2,5,12,19,23,28,34,40,48,55,63,71,78,86,95];
  function curve(a,u) {
    const j=Math.min(24,Math.floor(u*25)), t=u*25-j;
    const q=a[Math.max(0,j-1)], b=a[j], c=a[j+1], d=a[Math.min(25,j+2)];
    return (b+.5*t*(c-q+t*(2*q-5*b+4*c-d+t*(3*(b-c)+d-q))))*.01;
  }
  // Pre-render soft circular grains at device resolution.
  const palette=['#155684','#246ca6','#287ec0','#438cc6','#74b3e1','#9bcaec',
                 '#c77718','#db8515','#ee9c23','#f3b432','#ffc854','#ffe191','#fff5d0'];
  const dots=palette.map(c=>{
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=16;
    const p=sprite.getContext('2d');
    p.beginPath(); p.arc(8,8,7.3,0,TAU);p.fillStyle=c;p.fill();
    return sprite;
  });
  function mountRibbon(container, dispersing) {
    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d', {alpha:true});
    if (!ctx) return;
    let W,H,mobile,zoom,N,box,age=0,time=0,last=0,frame=0,active=true;
    let u,v,phase,seed,depth,rx,ry,weight,dx,dy,vx,vy,delay,rows;
    let first,span,base,height,step=0;
    const pointer={x:-9999,y:-9999,down:false,id:null,inRange:false,until:0};
    let rng=11;
    function rand(){rng=(1664525*rng+1013904223)>>>0;return rng/4294967296}
    const slices=1400, a=new Float32Array(slices), b=new Float32Array(slices), g=new Float32Array(slices);
    const noise=new Float32Array(slices);
    function reset(){
      box=canvas.getBoundingClientRect();
      if(!box.width||!box.height) return;
      W=box.width;H=box.height;mobile=phone.matches;
      const ratio=Math.min(window.devicePixelRatio||1,mobile?2.6:2,2900/W);
      canvas.width=Math.round(W*ratio); canvas.height=Math.round(H*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      // The visible portion is cropped in the same way as the desktop and mobile container.
      const compactHero=mobile && !dispersing;
      first=compactHero ? 0.075 : 0;
      span=compactHero ? 0.85 : .795;
      zoom=mobile?Math.max(.85,Math.min(1.27,W/390)):Math.min(1.85,Math.max(1.24,W/680));
      base=H*(compactHero ? 0.08:.135);height=H*(compactHero ? 0.86:.84);
      for(let j=0;j<slices;j++){
        const s=first+span*j/(slices-1);
        a[j]=base+height*curve(upper,s);
        b[j]=base+height*curve(lower,s);
        g[j]=curve(gold,s);
      }
      rows=dispersing ? (mobile?46:62) : (mobile?68:104);
      const cols=mobile?Math.round(Math.min(174, W/3.2)):Math.round(Math.min(255,W/3.65));
      N=rows*cols;
      [u,v,phase,seed,depth,rx,ry,weight,dx,dy,vx,vy,delay]=Array.from({length:13},()=>new Float32Array(N));
      rng=24691;
      for(let k=0;k<rows;k++){
        const f=k/(rows-1), origin=rand();
        for(let j=0;j<cols;j++){
          const i=k*cols+j, drift=rand();
          const loose=drift<.045;
          u[i]=(j+origin+(rand()-.5)*.8)/cols;
          v[i]=f+(rand()-.5)*(loose ? 0.54:.010);
          seed[i]=rand();phase[i]=TAU*rand();
          depth[i]=loose ? 0.5*rand():.34+.66*rand();
          weight[i]=(loose ? 0.64:1)*(.79+1.24*rand()**3);
          rx[i]=(rand()-.5)*W*.99;
          ry[i]=(rand()-.5)*H*1.3;
          delay[i]=.55*rand()+.37*clamp(u[i])+.13*(1-depth[i]);
        }
      }
      pointer.inRange=false;last=0;
    }
    function draw(dt) {
      if(!N)return;
      time+=dt;age+=dt;
      const t=time, reach=mobile?Math.min(59,W*.135):Math.min(116,W*.14);
      const show=dispersing ? !reduced.matches : age<3.45, radius2=reach*reach;
      const damp=Math.exp(-dt*8.35);
      const drift=mobile?0.017:0.013;
      const wind=height*.032;
      // Keep a recognizable curve beside the signature on narrow screens.
      const scatter=dispersing && mobile ? .42 : 1;
      for(let j=0;j<slices;j++){
        const f=j/slices;
        noise[j]=wind*(Math.sin(f*TAU*1.5-t*1.22)+.32*Math.sin(f*TAU*2.4+t*.91));
      }
      ctx.clearRect(0,0,W,H);
      for(let i=0;i<N;i++){
        const z=depth[i], r=v[i], p=phase[i];
        let x=u[i]+dt*drift*(.7+.65*r+.15*z);
        if(x>=1)x-=1;
        if(x<0)x+=1;
        u[i]=x;
        const j=Math.min(slices-1,(x*slices)|0), spread=b[j]-a[j];
        const fold=Math.sin(r*6.28+t*.81+x*7.4);
        let px=x*W;
        let py=a[j]+spread*r+noise[j]+fold*height*.018+Math.cos(t*1.6+p)*zoom*.65;
        const distance=Math.abs(g[j]-r+.055*fold);
        const warm=distance<.174+.14*seed[i]+.018*Math.sin(t*1.3+p);
        const shimmer=(.5+.5*Math.cos(t*1.78+p+x*14))**6;
        const glint=seed[i]>.964 && shimmer>.6;
        const shade=Math.min(5,Math.floor((1-z)*3+2.45*seed[i]+1.32*shimmer));
        let alpha=(.36+.5*z+.14*shimmer)*(.68+.32*clamp(spread/(height*.31)));
        let size=weight[i]*zoom*(.92+.28*z+.26*shimmer);
        const idx=glint?12:(warm?6:0)+shade;
        if(show){
          // The closing ribbon unravels from the leading edge, leaving a soft trail.
          const out = dispersing
            ? smooth((age-.45-1.8*(1-u[i])-delay[i])/(1.65+seed[i])) * scatter * (.08+.92*smooth(u[i]))
            : 1-smooth((age-delay[i])/(1.17+.83*seed[i]));
          const s=out*(1-out);
          px+=out*(rx[i]-.24*ry[i]*Math.sin(t+p))+s*height*.26*Math.sin(p+t);
          py+=out*(ry[i]+.11*rx[i]*Math.sin(t+p))+s*height*.22*Math.cos(p+t);
          alpha*=1-.64*out;
          size*=1+.6*out;
        }
        if(pointer.inRange||time<pointer.until){
          const xx=px-pointer.x, yy=py-pointer.y, sq=xx*xx+yy*yy;
          if(sq<radius2){
            const len=Math.sqrt(sq+.001),f=1-len/reach;
            const impulse=(pointer.down?1.48:1.14)*reach*f*f*(.48+z*.69)*dt*133/len;
            const twist=.36*Math.sin(p)+.24;
            vx[i]+=(xx-yy*twist)*impulse;
            vy[i]+=(yy+xx*twist)*impulse;
          }
        }
        if(dx[i]||dy[i]||vx[i]||vy[i]){
          const spring=dt*48;
          vx[i]=(vx[i]-dx[i]*spring)*damp;
          vy[i]=(vy[i]-dy[i]*spring)*damp;
          dx[i]+=vx[i]*dt;dy[i]+=vy[i]*dt;
          if(Math.abs(dx[i])+Math.abs(dy[i])+Math.abs(vx[i])+Math.abs(vy[i])<.08)dx[i]=dy[i]=vx[i]=vy[i]=0;
          px+=dx[i];py+=dy[i];
        }
        if(py<-4||py>H+4||px<-4||px>W+4)continue;
        ctx.globalAlpha=alpha;
        ctx.drawImage(dots[idx],px-size*.5,py-size*.5,size,size);
      }
      ctx.globalAlpha=1;
    }
    function tick(now){
      frame=0;
      if(!active||document.hidden)return;
      const delta=last?now-last:16.667;
      if(delta>=15){
        last=now;
        draw(Math.min(.05,delta/1000));
      }
      const moving = dispersing
        ? !reduced.matches && age<6
        : !reduced.matches || age<3.6 || pointer.inRange || time-step<1.7;
      if(moving)frame=requestAnimationFrame(tick);
    }
    function start(){if(!frame && active && !document.hidden)frame=requestAnimationFrame(tick)}
    function release(){
      pointer.id=null;pointer.down=false;pointer.inRange=false;step=time;
    }
    function place(e){
      if(pointer.id!==null&&pointer.id!==e.pointerId)return;
      if(e.pointerType!=='mouse' && pointer.id===null)return;
      const rect=canvas.getBoundingClientRect();
      pointer.x=e.clientX-rect.left;pointer.y=e.clientY-rect.top;
      pointer.inRange=pointer.x>=0&&pointer.x<=W&&pointer.y>=0&&pointer.y<=H;
      if(pointer.inRange){step=time;start()}
    }
    if(!dispersing){
      container.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.target.closest('a,button')||e.pointerType==='mouse')return;
        pointer.id=e.pointerId;
        place(e);
        if(!pointer.inRange){release();return}
        pointer.down=true;
        pointer.until=time+.115;
        container.setPointerCapture(e.pointerId);
      });
      container.addEventListener('pointermove',place,{passive:true});
      container.addEventListener('pointerleave',release);
      container.addEventListener('lostpointercapture',e=>{if(e.pointerId===pointer.id)release()});
      window.addEventListener('blur',release);
    }
    reset();
    if(reduced.matches && !dispersing){age=4;step=-2;}
    draw(0);container.classList.add('has-particles');
    if('ResizeObserver' in window){
      new ResizeObserver(()=>{
        if(canvas.clientWidth===Math.round(W)&&canvas.clientHeight===Math.round(H))return;
        reset();draw(0);start();
      }).observe(canvas);
    }else window.addEventListener('resize',()=>{reset();draw(0);start()});
    if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
      const entry=entries[0];
      active=entry.isIntersecting && (!dispersing || entry.intersectionRatio>=.2);
      if(active){last=0;start()}else release();
    }, {threshold:dispersing ? .2 : 0}).observe(container);
    document.addEventListener('visibilitychange',()=>{last=0;start()});
    start();
  }

  mountRibbon(document.querySelector('.hero'),false);
  const outro=document.querySelector('.outro-art');
  if(!outro)return;
  if('IntersectionObserver' in window){
    // Allocate the second canvas only when the reader approaches the closing section.
    const prepare=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      prepare.disconnect();
      mountRibbon(outro,true);
    },{rootMargin:'100px'});
    prepare.observe(outro);
  }else mountRibbon(outro,true);
})();
