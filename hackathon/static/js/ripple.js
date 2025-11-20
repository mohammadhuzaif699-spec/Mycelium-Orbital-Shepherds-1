// ripple.js
// Non-blocking ripple effect on a canvas. Trigger ripple(x,y)

export default function RippleModule(opts){
  const {canvas, paused} = opts;
  const ctx = canvas.getContext('2d');
  let w=0,h=0,dpr=1,anim=0;

  function resize(){ dpr=window.devicePixelRatio||1; w=canvas.clientWidth; h=canvas.clientHeight; canvas.width=Math.floor(w*dpr); canvas.height=Math.floor(h*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); }

  const ripples = [];
  function createRipple(x,y){ ripples.push({x,y,r:0,life:0,ttl:1600}); if(!anim) step(); }

  function step(){ if(paused && paused()) { anim = requestAnimationFrame(step); return; } ctx.clearRect(0,0,w,h); for(let i=ripples.length-1;i>=0;i--){ const r=ripples[i]; r.life+=16; r.r = (r.life/16)*2.2; const alpha = Math.max(0,1 - r.life/r.ttl); const grd = ctx.createRadialGradient(r.x,r.y, r.r*0.2, r.x,r.y,r.r); grd.addColorStop(0, `rgba(212,175,55,${0.22*alpha})`); grd.addColorStop(1, `rgba(42,214,201,${0.02*alpha})`); ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(r.x,r.y,r.r,0,Math.PI*2); ctx.fill(); if(r.life>r.ttl) ripples.splice(i,1); }
    if(ripples.length>0) anim = requestAnimationFrame(step); else { anim = 0; }
  }

  return {resize, createRipple};
}
