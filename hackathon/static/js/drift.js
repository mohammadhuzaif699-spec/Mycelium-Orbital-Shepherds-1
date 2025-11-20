// drift.js
// Subtle parallax/drift effect applied via CSS transform. Tied to mouse move and slow drift loop.

export default function DriftModule(opts){
  const {targetSelector, strength=2, period=9000} = opts || {};
  const target = document.querySelector(targetSelector);
  if(!target) return {start:()=>{}, stop:()=>{}, resize:()=>{}};
  let running = true; let lastX=0,lastY=0; let raf=0; let start=performance.now();

  function onMove(e){ const nx = (e.clientX - window.innerWidth/2)/window.innerWidth; const ny = (e.clientY - window.innerHeight/2)/window.innerHeight; lastX = nx; lastY = ny; }

  function step(now){ if(!running) return; const t = (now - start)/period; const driftX = Math.sin(t*2*Math.PI)*0.5; const driftY = Math.cos(t*2*Math.PI)*0.35; const px = (driftX + lastX)*strength; const py = (driftY + lastY)*strength; target.style.transform = `translate3d(${px}px, ${py}px, 0)`; raf = requestAnimationFrame(step); }

  function startModule(){ window.addEventListener('mousemove', onMove); running=true; start=performance.now(); raf = requestAnimationFrame(step); }
  function stopModule(){ window.removeEventListener('mousemove', onMove); running=false; if(raf) cancelAnimationFrame(raf); }
  function resize(){ /* noop for now */ }
  startModule();
  return {start:startModule, stop:stopModule, resize};
}
