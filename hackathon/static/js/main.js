/*
  main.js
  Canvas-driven background with layered stars, meteoroids, and a black hole.
  Configuration variables at top allow quick demo tweaks.
  - Object pooling for performance
  - requestAnimationFrame loop
  - Respects prefers-reduced-motion

  Copilot notes: expand with real sensor hooks, WebSocket integration, and control effects.
*/

// ----------------- Configuration (tweak for demo) -----------------
const CONFIG = {
  STAR_LAYERS: 3,
  STARS_PER_LAYER: [160, 80, 40],
  STAR_BASE_SIZE: [0.4, 0.9, 1.6],
  STAR_TWINKLE: [0.002, 0.007, 0.02],
  METEOROID_POOL: 40,
  METEOROID_SPAWN_RATE: 0.02, // chance per frame
  BH: { // black hole settings
    xFactor: 0.78, // relative to width
    yFactor: 0.48,
    radius: 42,
    influenceRadius: 320,
    strength: 1800
  },
  MAX_PARTICLES: 220
};

// ----------------- Basic state -----------------
const state = {
  width: 0, height: 0, dpr: 1,
  stars: [], meteoroids: [], bursts: [],
  running: true,
  lastFrame: 0
};

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReducedMotion) CONFIG.METEOROID_SPAWN_RATE = 0; // reduce motion

// ----------------- Canvas setup -----------------
const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');

function resize(){
  const ratio = window.devicePixelRatio || 1;
  state.dpr = ratio;
  state.width = canvas.clientWidth = window.innerWidth;
  state.height = canvas.clientHeight = window.innerHeight;
  canvas.width = Math.floor(state.width * ratio);
  canvas.height = Math.floor(state.height * ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
}

// ----------------- Object pooling helpers -----------------
function poolCreate(pool, factory, size){
  pool.length = 0;
  for(let i=0;i<size;i++) pool.push(factory());
}

function rand(min,max){return Math.random()*(max-min)+min}

// Stars
function createStar(layer){
  return {x:Math.random()*state.width,y:Math.random()*state.height,layer:layer,baseSize:CONFIG.STAR_BASE_SIZE[layer],twinkle:Math.random()*CONFIG.STAR_TWINKLE[layer],phase:Math.random()*Math.PI*2,alive:true};
}

// Meteoroid
function createMeteoroid(){
  const size = rand(1,3.8);
  const fromTop = Math.random()<0.5;
  const x = fromTop ? rand(0,state.width) : -20;
  const y = fromTop ? -20 : rand(0,state.height/2);
  const angle = rand(-0.6,0.2);
  return {x,y,vx:Math.cos(angle)*rand(1.6,5.6),vy:Math.sin(angle)*rand(0.6,2.2),size,glow:rand(0.7,1.6),alive:false};
}

// Burst particle for black hole swallow effect
function createBurst(){
  return {x:0,y:0,vx:0,vy:0,size:0,life:0,alpha:1,alive:false};
}

// ----------------- Initialize pools -----------------
function initPools(){
  state.stars = [];
  for(let l=0;l<CONFIG.STAR_LAYERS;l++){
    for(let i=0;i<CONFIG.STARS_PER_LAYER[l];i++) state.stars.push(createStar(l));
  }

  state.meteoroids = [];
  poolCreate(state.meteoroids, createMeteoroid, CONFIG.METEOROID_POOL);

  state.bursts = [];
  poolCreate(state.bursts, createBurst, CONFIG.MAX_PARTICLES);
}

// ----------------- Black hole math -----------------
function bhPosition(){
  return {x: state.width*CONFIG.BH.xFactor, y: state.height*CONFIG.BH.yFactor};
}

function applyBlackHole(obj, dt){
  const bh = bhPosition();
  const dx = bh.x - obj.x; const dy = bh.y - obj.y;
  const dist = Math.sqrt(dx*dx+dy*dy);
  if(dist < CONFIG.BH.influenceRadius){
    const accel = CONFIG.BH.strength/(dist*dist+30);
    obj.vx = (obj.vx || 0) + (dx/dist)*accel*dt;
    obj.vy = (obj.vy || 0) + (dy/dist)*accel*dt;
  }
  // event horizon
  if(dist < CONFIG.BH.radius){
    // create burst particles
    for(let i=0;i<6;i++){
      const p = state.bursts.find(b=>!b.alive);
      if(!p) break;
      p.alive = true; p.x = obj.x; p.y = obj.y; p.life = rand(30,80); p.size = rand(0.8,3.6);
      const ang = Math.random()*Math.PI*2; const sp = rand(1,4);
      p.vx = Math.cos(ang)*sp; p.vy = Math.sin(ang)*sp; p.alpha = 1;
    }
    obj.alive = false; // remove swallowed object
    pushLog(`Object swallowed by black hole at (${Math.round(obj.x)},${Math.round(obj.y)})`);
  }
}

// ----------------- Drawing -----------------
function drawBackground(){
  // subtle gradient overlay to give depth
  const g = ctx.createLinearGradient(0,0,0,state.height);
  g.addColorStop(0,'rgba(2,6,18,0.2)');
  g.addColorStop(1,'rgba(0,0,0,0.6)');
  ctx.fillStyle = g; ctx.fillRect(0,0,state.width,state.height);
}

function drawStars(now){
  for(const s of state.stars){
    s.phase += s.twinkle*2;
    const t = (1+Math.sin(s.phase))/2;
    const size = s.baseSize * (0.6 + t*0.9);
    ctx.beginPath(); ctx.fillStyle = `rgba(255,255,255,${0.6*t})`;
    ctx.fillRect(s.x, s.y, size, size);
  }
}

function drawMeteoroids(dt){
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for(const m of state.meteoroids){
    if(!m.alive) continue;
    m.x += m.vx*dt*60; m.y += m.vy*dt*60;
    // gravity influence
    applyBlackHole(m, dt);
    // glow trail
    const grad = ctx.createLinearGradient(m.x-m.vx*3,m.y-m.vy*3,m.x,m.y);
    grad.addColorStop(0,'rgba(255,220,160,0)');
    grad.addColorStop(1,'rgba(255,220,160,0.9)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.ellipse(m.x,m.y,m.size*2,m.size,0,0,Math.PI*2); ctx.fill();
    if(m.x>state.width+60 || m.y>state.height+60) m.alive=false;
  }
  ctx.restore();
}

function drawBursts(dt){
  for(const p of state.bursts){
    if(!p.alive) continue;
    p.x += p.vx*dt*60; p.y += p.vy*dt*60; p.life -= 1*dt*60; p.alpha = Math.max(0, p.life/80);
    ctx.fillStyle = `rgba(255,200,120,${p.alpha})`; ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill();
    if(p.life<=0) p.alive=false;
  }
}

function drawBlackHole(now){
  const bh = bhPosition();
  // event horizon pulsing
  const pulse = 1 + Math.sin(now/400)*0.06;
  // shadow/core
  const grd = ctx.createRadialGradient(bh.x,bh.y,1,bh.x,bh.y,CONFIG.BH.influenceRadius*0.9);
  grd.addColorStop(0,'rgba(2,18,25,0.0)');
  grd.addColorStop(0.6,'rgba(2,8,12,0.22)');
  grd.addColorStop(1,'rgba(0,0,0,0.75)');
  ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(bh.x,bh.y,CONFIG.BH.influenceRadius*0.9,0,Math.PI*2); ctx.fill();

  ctx.beginPath(); ctx.fillStyle = '#05050a'; ctx.arc(bh.x,bh.y,CONFIG.BH.radius*pulse,0,Math.PI*2); ctx.fill();
  // accretion ring
  ctx.strokeStyle = 'rgba(255,160,60,0.06)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(bh.x,bh.y,CONFIG.BH.radius*2.6,0,Math.PI*2); ctx.stroke();
}

// ----------------- Spawn logic -----------------
function maybeSpawnMeteoroid(){
  if(Math.random() < CONFIG.METEOROID_SPAWN_RATE){
    const m = state.meteoroids.find(x=>!x.alive);
    if(m){
      const n = createMeteoroid(); Object.assign(m,n); m.alive = true;
    }
  }
}

// ----------------- Logging & UI updates -----------------
const logEl = document.getElementById('log-lines');
function pushLog(msg){
  const time = new Date().toLocaleTimeString();
  const line = document.createElement('div'); line.textContent = `[${time}] ${msg}`; logEl.prepend(line);
  // limit
  while(logEl.children.length>80) logEl.removeChild(logEl.lastChild);
}

// update telemetry UI from /api/sim
async function updateTelemetry(){
  try{
    const res = await fetch('/api/sim');
    if(!res.ok) throw new Error('api error');
    const data = await res.json();
    document.getElementById('tel-alt').textContent = `${data.altitude_km.toFixed(1)} km`;
    document.getElementById('tel-inc').textContent = `${data.inclination_deg.toFixed(2)}°`;
    document.getElementById('tel-debris').textContent = `${data.debris_count}`;
    document.getElementById('tel-spores').textContent = `${data.spore_units}`;
    // progress rings
    const fuelPct = Math.max(0,Math.min(100,Math.round(data.fuel_pct)));
    const massPct = Math.max(0,Math.min(100,Math.round(data.mass_pct)));
    document.getElementById('fuel-pct').textContent = `${fuelPct}%`;
    document.getElementById('mass-pct').textContent = `${massPct}%`;
    document.querySelector('.progress-ring.fuel .circle').setAttribute('stroke-dasharray', `${fuelPct},100`);
    document.querySelector('.progress-ring.mass .circle').setAttribute('stroke-dasharray', `${massPct},100`);
  }catch(e){
    pushLog('Telemetry fetch failed');
  }
}

// ----------------- Animation loop -----------------
function frame(now){
  if(!state.running){ state.lastFrame = now; requestAnimationFrame(frame); return; }
  const dt = Math.min(0.033, (now - state.lastFrame)/1000);
  state.lastFrame = now;

  // clear
  ctx.clearRect(0,0,state.width,state.height);
  drawBackground();
  drawStars(now);
  maybeSpawnMeteoroid();
  drawMeteoroids(dt);
  drawBursts(dt);
  drawBlackHole(now);

  requestAnimationFrame(frame);
}

// ----------------- Controls -----------------
document.getElementById('toggle-anims').addEventListener('click', ()=>{
  state.running = !state.running;
  document.getElementById('toggle-anims').textContent = state.running ? 'Pause Animations' : 'Resume Animations';
});

document.getElementById('deploy-btn').addEventListener('click', ()=>{
  const intensity = +document.getElementById('spore-slider').value;
  pushLog(`Deploy command: intensity=${intensity}`);
  // visually spawn a few meteoroids as 'spore clouds' for demo
  for(let i=0;i<Math.ceil(intensity/30);i++){
    const m = state.meteoroids.find(x=>!x.alive);
    if(m){ Object.assign(m, createMeteoroid()); m.alive=true; }
  }
});

document.getElementById('launch-btn').addEventListener('click', ()=>{
  pushLog('Launch sequence initiated');
  // sample visual: burst
  for(let i=0;i<20;i++){ const p = state.bursts.find(b=>!b.alive); if(!p) break; p.alive=true; p.x=state.width*0.5; p.y=state.height*0.4; p.vx=rand(-6,6); p.vy=rand(-3,-8); p.life=rand(30,90); p.size=rand(0.6,2.6);} 
});

// ----------------- Init -----------------
function start(){
  resize(); initPools(); state.lastFrame = performance.now();
  requestAnimationFrame(frame);
  // telemetry poll
  updateTelemetry(); setInterval(updateTelemetry, 2500);
  pushLog('Dashboard initialized');
}

// ----------------- Intro cinematic (meteor -> fire) -----------------
const introOverlay = document.getElementById('intro-overlay');
const introCanvas = document.getElementById('intro-canvas');
let ictx = introCanvas ? introCanvas.getContext('2d') : null;
let introState = {w:0,h:0,dpr:1, phase:'idle', startTime:0};

function resizeIntro(){
  if(!introCanvas) return;
  const ratio = window.devicePixelRatio || 1;
  introState.dpr = ratio;
  introCanvas.width = Math.floor(window.innerWidth * ratio);
  introCanvas.height = Math.floor(window.innerHeight * ratio);
  introCanvas.style.width = window.innerWidth + 'px';
  introCanvas.style.height = window.innerHeight + 'px';
  if(ictx) ictx.setTransform(ratio,0,0,ratio,0,0);
  introState.w = window.innerWidth; introState.h = window.innerHeight;
}

function boot(){
  // hide intro overlay if still visible
  if(introOverlay) introOverlay.classList.add('hidden');
  // start the main systems
  start();
  createSolarSystem();
}

function playIntro(){
  if(!introCanvas || !ictx || prefersReducedMotion){ boot(); return; }
  introOverlay.classList.remove('hidden');
  resizeIntro();
  introState.phase = 'fall'; introState.startTime = performance.now();

  // meteor trajectory
  const meteor = {
    startX: introState.w + 120, startY: -80,
    endX: -180, endY: introState.h + 140,
    size: Math.max(30, Math.min(120, Math.floor(introState.w/12)))
  };

  const fallDuration = 1400; // ms
  const fireDuration = 5000; // ms
  let fireStart = 0;
  const fireParticles = [];

  function spawnFire(centerX, centerY){
    for(let i=0;i<220;i++){
      fireParticles.push({
        x:centerX + (Math.random()-0.5)*40,
        y:centerY + (Math.random()-0.5)*20,
        vx:(Math.random()-0.5)*6, vy: -Math.random()*6-1,
        life: Math.random()*1200 + 600,
        size: Math.random()*18+6,
        color: ['#ffb36b','#ff6a3d','#ffdd66'][Math.floor(Math.random()*3)]
      });
    }
  }

  function introLoop(now){
    const t = now - introState.startTime;
    ictx.clearRect(0,0,introState.w,introState.h);

    // slight vignette
    const g = ictx.createLinearGradient(0,0,0,introState.h);
    g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,0.35)');
    ictx.fillStyle = g; ictx.fillRect(0,0,introState.w,introState.h);

    if(introState.phase === 'fall'){
      const p = Math.min(1, t / fallDuration);
      // ease out cubic
      const ease = 1 - Math.pow(1-p,3);
      const x = meteor.startX + (meteor.endX - meteor.startX) * ease;
      const y = meteor.startY + (meteor.endY - meteor.startY) * ease;

      // trail
      const trailLen = meteor.size*6;
      const grd = ictx.createLinearGradient(x+trailLen*0.3,y+trailLen*0.3,x-trailLen,y-trailLen);
      grd.addColorStop(0,'rgba(255,220,150,0.0)');
      grd.addColorStop(0.6,'rgba(255,160,60,0.12)');
      grd.addColorStop(1,'rgba(255,120,40,0.85)');
      ictx.fillStyle = grd; ictx.beginPath(); ictx.ellipse(x, y, meteor.size*2.6, meteor.size*0.9, Math.atan2((meteor.endY-meteor.startY),(meteor.endX-meteor.startX)), 0, Math.PI*2); ictx.fill();

      // head
      const rg = ictx.createRadialGradient(x, y, 0, x, y, meteor.size*1.6);
      rg.addColorStop(0,'rgba(255,255,255,1)'); rg.addColorStop(0.25,'rgba(255,200,120,0.95)'); rg.addColorStop(1,'rgba(255,100,30,0.9)');
      ictx.fillStyle = rg; ictx.beginPath(); ictx.arc(x,y,meteor.size,0,Math.PI*2); ictx.fill();

      if(p >= 1){
        introState.phase = 'fire'; fireStart = now; spawnFire(x,y); pushLog('Intro meteor impact');
      }
    } else if(introState.phase === 'fire'){
      const elapsed = now - fireStart;
      // draw expanding glow
      const centerX = introState.w*0.45; const centerY = introState.h*0.55;
      const maxR = Math.max(introState.w, introState.h) * 1.2;
      const glow = ictx.createRadialGradient(centerX, centerY, 0, centerX, centerY, maxR);
      glow.addColorStop(0, 'rgba(255,160,50,0.45)');
      glow.addColorStop(0.35, 'rgba(255,60,20,0.25)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ictx.fillStyle = glow; ictx.fillRect(0,0,introState.w,introState.h);

      // fire particles
      for(let i=fireParticles.length-1;i>=0;i--){
        const fp = fireParticles[i];
        fp.x += fp.vx; fp.y += fp.vy; fp.life -= 16;
        ictx.fillStyle = fp.color; ictx.globalAlpha = Math.max(0, Math.min(1, fp.life/1400));
        ictx.beginPath(); ictx.arc(fp.x, fp.y, fp.size*(Math.random()*0.6+0.6), 0, Math.PI*2); ictx.fill();
        if(fp.life <= 0) fireParticles.splice(i,1);
      }
      ictx.globalAlpha = 1;

      // maintain for fireDuration then finish
      if(elapsed >= fireDuration){
        introState.phase = 'done';
        // fade overlay then boot
        introOverlay.classList.add('hidden');
        setTimeout(()=>{ boot(); }, 700);
        return;
      }
    }

    requestAnimationFrame(introLoop);
  }

  requestAnimationFrame(introLoop);
}

// load premium modules and wire everything together
window.addEventListener('resize', ()=>{ resize(); resizeIntro(); if(window._GLOBEMOD) window._GLOBEMOD.onResize(); if(window._TRAILSMOD) window._TRAILSMOD.resize(); });

window.addEventListener('load', async ()=>{
  if(prefersReducedMotion){ boot(); }
  else { playIntro(); }

  // dynamic module setup
  try{
    // load globe (requires THREE from CDN)
    const Globe = await import('./globe.js');
    const Trails = await import('./trails.js');
    const Ripple = await import('./ripple.js');
    const Drift = await import('./drift.js');
    const Weather = await import('./weather.js');

    // instantiate modules
    const globeCanvas = document.getElementById('globe');
    const globeMod = Globe.default({ canvas: globeCanvas, getSim: ()=>window._LATEST_SIM, paused: ()=>!state.running });
    window._GLOBEMOD = globeMod;

    const trailsCanvas = document.getElementById('trails-canvas');
    const trailsMod = Trails.default({ canvas: trailsCanvas, paused: ()=>!state.running, getDebrisPositions: ()=>[] });
    window._TRAILSMOD = trailsMod; trailsMod.start();

    const rippleCanvas = document.getElementById('ripple-canvas');
    const rippleMod = Ripple.default({ canvas: rippleCanvas, paused: ()=>!state.running });
    window._RIPPLE = rippleMod;

    // drift applies to background container (body) and topbar
    const driftMod = Drift.default({ targetSelector: 'body', strength:1.6, period:9000 });
    window._DRIFT = driftMod;

    const weatherRoot = document.getElementById('weather-root');
    const weatherMod = Weather.default({ root: weatherRoot, getSim: ()=>window._LATEST_SIM || {debris_count:1500, spore_units:15000} });
    weatherMod.start(); window._WEATHER = weatherMod;

    // wire deploy to ripple
    document.getElementById('deploy-btn').addEventListener('click', ()=>{
      const rect = document.getElementById('debris-hero').getBoundingClientRect();
      const cx = rect.left + rect.width*0.6; const cy = rect.top + rect.height*0.4;
      rippleMod.createRipple(cx, cy);
    });

    // globe toggle
    document.getElementById('toggle-globe').addEventListener('click', ()=>{
      const panel = document.getElementById('globe-panel'); panel.classList.toggle('hidden');
      if(panel.classList.contains('hidden')) globeMod && globeMod.dispose && globeMod.dispose(); else globeMod && globeMod.init && globeMod.init();
    });

    // Sketchfab embed toggle (user supplied embed snippet will be injected)
    const sketchBtn = document.getElementById('load-sketchfab');
    let sketchLoaded = false;
  const sketchHtml = (autospin=false) => `<div class="sketchfab-embed-wrapper"> <iframe id="sketch-iframe" title="Earth Globe 🌍" frameborder="0" allowfullscreen mozallowfullscreen="true" webkitallowfullscreen="true" allow="autoplay; fullscreen; xr-spatial-tracking" xr-spatial-tracking execution-while-out-of-viewport execution-while-not-rendered web-share src="https://sketchfab.com/models/98d2b04d46474bafb4250cc75dc583b3/embed${autospin ? '?autostart=1' : ''}"> </iframe> <p style="font-size: 13px; font-weight: normal; margin: 5px; color: #e6eef6;"> <a href="https://sketchfab.com/3d-models/earth-globe-98d2b04d46474bafb4250cc75dc583b3?utm_medium=embed&utm_campaign=share-popup&utm_content=98d2b04d46474bafb4250cc75dc583b3" target="_blank" rel="nofollow" style="font-weight: bold; color: #2ad6c9;"> Earth Globe 🌍 </a> by <a href="https://sketchfab.com/matousekfoto?utm_medium=embed&utm_campaign=share-popup&utm_content=98d2b04d46474bafb4250cc75dc583b3" target="_blank" rel="nofollow" style="font-weight: bold; color: #2ad6c9;"> matousekfoto </a> on <a href="https://sketchfab.com?utm_medium=embed&utm_campaign=share-popup&utm_content=98d2b04d46474bafb4250cc75dc583b3" target="_blank" rel="nofollow" style="font-weight: bold; color: #2ad6c9;">Sketchfab</a></p></div>`;

    // restore/load state from localStorage
    const userPref = localStorage.getItem('myc.globe.mode');
    const autoSpinPref = localStorage.getItem('myc.globe.autospin') === '1';
    const sketchControls = document.getElementById('sketch-controls');
    const sketchAutochk = document.getElementById('sketch-autospin');
    if(sketchControls){ sketchControls.style.display = 'inline-flex'; if(sketchAutochk) sketchAutochk.checked = autoSpinPref; }

    if(userPref === 'sketchfab'){
      // auto-load sketchfab if user preference
      sketchBtn.click();
    }

    sketchBtn.addEventListener('click', ()=>{
      const panel = document.getElementById('globe-panel');
      if(!sketchLoaded){
        // dispose local globe
        globeMod && globeMod.dispose && globeMod.dispose();
        // inject embed (respect autospin checkbox state)
        const auto = document.getElementById('sketch-autospin') && document.getElementById('sketch-autospin').checked;
        panel.innerHTML = sketchHtml(auto);
        sketchBtn.textContent = 'Unload Sketchfab'; sketchLoaded = true;
        localStorage.setItem('myc.globe.mode','sketchfab');
        localStorage.setItem('myc.globe.autospin', auto ? '1' : '0');
      } else {
        // remove embed and restore canvas
        panel.innerHTML = `<canvas id="globe" aria-hidden="true"></canvas>`;
        const newCanvas = document.getElementById('globe');
        // re-init globe module on new canvas
        if(window._GLOBEMOD && typeof window._GLOBEMOD.init === 'function'){
          try{ window._GLOBEMOD.dispose && window._GLOBEMOD.dispose(); }catch(e){}
        }
        // recreate globe module instance if possible
        import('./globe.js').then(G=>{
          const Globe = G.default;
          const globeMod2 = Globe({ canvas: newCanvas, getSim: ()=>window._LATEST_SIM, paused: ()=>!state.running });
          window._GLOBEMOD = globeMod2; globeMod2.init();
        }).catch(()=>{});
        sketchBtn.textContent = 'Load Sketchfab Globe'; sketchLoaded = false;
        localStorage.setItem('myc.globe.mode','threejs');
      }
    });

    // toggle auto-spin handler
    if(sketchAutochk){
      sketchAutochk.addEventListener('change', (e)=>{
        localStorage.setItem('myc.globe.autospin', e.target.checked ? '1' : '0');
        if(sketchLoaded){
          // reload iframe with autostart param
          const panel = document.getElementById('globe-panel');
          panel.innerHTML = sketchHtml(e.target.checked);
        }
      });
    }

    // update sim cache globally for modules
    setInterval(()=>{
      // fetch and cache latest
      fetch('/api/sim').then(r=>r.json()).then(j=>{ window._LATEST_SIM = j; }).catch(()=>{});
    }, 2600);

    // init globe after modules loaded
    if(!document.getElementById('globe-panel').classList.contains('hidden')) globeMod.init();

  }catch(e){ console.warn('Premium modules failed to load', e); }
});

// expose for debugging/tweaks
window._MYC = {CONFIG, state, pushLog, playIntro, boot};

/* ----------------- Solar system generator -----------------
   Creates DOM-based orbits and planets so hover interactions are easy.
   Planets revolve (orbit) by rotating their parent `.orbit` element; each planet
   element has a child label that becomes visible on hover.
   Configuration is near the top of this file for easy tweaks.
*/
const SOLAR_CFG = [
  {key:'mercury', name:'Mercury', radius:48, size:10, orbitSec:6, rotateSec:8, tilt:10},
  {key:'venus', name:'Venus', radius:84, size:14, orbitSec:9, rotateSec:20, tilt:2},
  {key:'earth', name:'Earth', radius:120, size:16, orbitSec:12, rotateSec:16, tilt:23, hasAtmos:true},
  {key:'mars', name:'Mars', radius:158, size:13, orbitSec:17, rotateSec:22, tilt:25},
  {key:'jupiter', name:'Jupiter', radius:210, size:36, orbitSec:36, rotateSec:6, tilt:3},
  {key:'saturn', name:'Saturn', radius:270, size:32, orbitSec:46, rotateSec:10, tilt:27, rings:true},
  {key:'uranus', name:'Uranus', radius:318, size:22, orbitSec:64, rotateSec:12, tilt:98},
  {key:'neptune', name:'Neptune', radius:370, size:22, orbitSec:80, rotateSec:14, tilt:28}
];

function createSolarSystem(){
  const container = document.getElementById('solar-scene');
  if(!container) return;
  // clear
  container.innerHTML = '';
  container.style.position = 'relative';

  for(const p of SOLAR_CFG){
    const orbit = document.createElement('div');
    orbit.className = 'orbit';
    orbit.style.setProperty('--radius', `${p.radius}px`);
    orbit.style.width = '0'; orbit.style.height = '0';
    // spin animation on the orbit (revolution)
    orbit.style.animation = `spin ${p.orbitSec}s linear infinite`;

    const orbiter = document.createElement('div'); orbiter.className='orbiter';
    orbiter.style.setProperty('--radius', `${p.radius}px`);

    const planet = document.createElement('div'); planet.className = 'planet';
    planet.setAttribute('role','button'); planet.setAttribute('tabindex','0');
    planet.setAttribute('aria-label', p.name);
    planet.style.setProperty('--size', `${p.size}px`);
    planet.style.width = `${p.size}px`; planet.style.height = `${p.size}px`;
    planet.classList.add(p.key);
    // outer tilt container -> inner core will spin
    const core = document.createElement('div'); core.className = 'planet-core';
    core.style.width = '100%'; core.style.height = '100%';
    core.style.animation = `spin ${p.rotateSec}s linear infinite`;
    // set tilt via transform on outer planet
    planet.style.transform = `rotate(${p.tilt || 0}deg)`;

    // add inner label
    const label = document.createElement('div'); label.className='label'; label.textContent = p.name;
    planet.appendChild(core);
    planet.appendChild(label);

    // optionally add rings
    if(p.rings){
      const ring = document.createElement('div'); ring.className='ring'; ring.style.width = `${p.size*3}px`; ring.style.height = `${p.size*3}px`;
      ring.setAttribute('aria-hidden','true'); planet.appendChild(ring);
    }

  orbiter.appendChild(planet);
    orbit.appendChild(orbiter);
    container.appendChild(orbit);

    // keyboard accessibility: show label on focus
    planet.addEventListener('focus', ()=> planet.classList.add('focused'));
    planet.addEventListener('blur', ()=> planet.classList.remove('focused'));
  }

  // center scene and ensure orbits animate relative to center
  container.querySelectorAll('.orbit').forEach(o=>{
    o.style.left = '50%'; o.style.top='50%';
  });
}

// init solar system after page load
window.addEventListener('load', ()=>{ createSolarSystem(); });

