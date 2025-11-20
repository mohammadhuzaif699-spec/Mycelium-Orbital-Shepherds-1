// trails.js
// Canvas overlay trails with pooling and velocity-color mapping

export default function TrailsModule(opts){
  const {canvas, paused, getDebrisPositions} = opts;
  const ctx = canvas.getContext('2d');
  let w=0,h=0,dpr=1,raf=0;
  const pool = [];

  function resize(){
    dpr = window.devicePixelRatio||1; w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.floor(w*dpr); canvas.height = Math.floor(h*dpr); ctx.setTransform(dpr,0,0,dpr,0,0);
  }

  function spawnTrail(x,y,vx,vy,size,life,fast){
    let t = pool.find(p=>!p.alive);
    if(!t){ t = {alive:false}; pool.push(t); }
    t.x=x; t.y=y; t.vx=vx; t.vy=vy; t.size=size; t.life=life; t.alive=true; t.fast=fast;
  }

  function step(){
    if(paused && paused()) { raf = requestAnimationFrame(step); return; }
    // fade slightly to black for cinematic look
    ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation = 'lighter';
    for(const p of pool){
      if(!p.alive) continue;
      p.x += p.vx; p.y += p.vy; p.life -= 1;
      const t = Math.max(0, p.life/100);
      const col = p.fast ? `rgba(212,175,55,${t})` : `rgba(42,214,201,${t})`;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x,p.y,p.size*t,0,Math.PI*2); ctx.fill();
      if(p.life<=0) p.alive=false;
    }
    ctx.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(step);
  }

  function feed(positions){
    // positions: [{x,y,vx,vy}] in canvas coords
    if(!positions) return;
    for(const obj of positions){ spawnTrail(obj.x, obj.y, obj.vx*0.6, obj.vy*0.6, Math.max(1, Math.abs(obj.vx)+Math.abs(obj.vy))*2, 80, Math.hypot(obj.vx,obj.vy)>2); }
  }

  function start(){ resize(); raf = requestAnimationFrame(step); }
  function stop(){ if(raf) cancelAnimationFrame(raf); }

  return {start, stop, resize, feed};
}
