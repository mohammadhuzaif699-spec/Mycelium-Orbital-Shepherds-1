// weather.js
// Lightweight space weather forecast widget module

export default function WeatherModule(opts){
  const {root, getSim} = opts;
  if(!root) return {start:()=>{}, stop:()=>{}};

  function formatPct(v){ return Math.max(0, Math.min(100, Math.round(v))) + '%'; }

  // build DOM
  root.innerHTML = `
    <div class="weather-item"><div>Solar Flux</div><div id="solar-flux" class="muted">--</div></div>
    <div class="weather-item"><div>Magnetosphere Pressure</div><div style="width:100px"><div class="bar"><i id="mag-bar"></i></div></div></div>
    <div class="weather-item"><div>Micro-debris Storm</div><div class="radial" id="micro-gauge"><strong id="micro-pct">--</strong></div></div>
    <div class="weather-item"><div>Next 2-hour</div><div id="hazard-text" class="muted">Stable</div></div>
  `;

  function update(){
    const sim = getSim ? getSim() : null;
    if(!sim) return;
    const flux = Math.round(70 + (sim.debris_count % 50));
    root.querySelector('#solar-flux').textContent = flux;
    // magnetosphere: map debris_count to 0-100
    const mag = Math.max(0, Math.min(100, Math.round((sim.debris_count-1000)/10)));
    root.querySelector('#mag-bar').style.width = mag + '%';
    // micro debris probability from spore units for demo
    const prob = Math.max(2, Math.min(98, Math.round((sim.spore_units%10000)/100)));
    root.querySelector('#micro-pct').textContent = prob + '%';
    root.querySelector('#micro-gauge').style.background = `conic-gradient(var(--accent-teal) 0 ${prob}%, rgba(255,255,255,0.03) ${prob}% 100%)`;
    // hazard text
    const hazard = prob>70 ? 'High micro-debris risk' : prob>35 ? 'Moderate risk' : 'Low risk';
    root.querySelector('#hazard-text').textContent = hazard;
    // breathing glow
    root.querySelector('#micro-gauge').style.boxShadow = `0 8px 30px rgba(42,214,201,${Math.min(0.35, prob/300)})`;
  }

  let id = null;
  function start(){ update(); id = setInterval(update, 2700); }
  function stop(){ if(id) clearInterval(id); }

  return {start, stop, update};
}
