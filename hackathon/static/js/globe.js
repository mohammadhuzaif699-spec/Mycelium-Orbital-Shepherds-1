// globe.js
// Minimal Three.js globe with orbiting debris shells.
// Loads via CDN script tag in index.html; this module expects THREE to be available.

export default function GlobeModule(opts){
  const {canvas, getSim, paused} = opts;
  let renderer, scene, camera, earth, shells = [], particles = [];
  let width=0,height=0; let animId = null;

  function showDebug(msg){
    try{
      const el = document.getElementById('debug-overlay');
      if(el){ el.hidden = false; el.textContent = msg; }
    }catch(e){ /* ignore */ }
    console.warn('GlobeModule:', msg);
  }

  function init(){
    if(typeof THREE === 'undefined'){
      showDebug('Three.js not found; globe disabled. If you are offline or CDN is blocked, consider bundling a local copy of three.min.js into /static/lib/ and updating index.html.');
      return;
    }
    renderer = new THREE.WebGLRenderer({canvas:canvas, antialias:true, alpha:true});
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40,1,0.1,2000);
    camera.position.set(0,0,420);

    // lights
    const amb = new THREE.AmbientLight(0xffffff, 0.6); scene.add(amb);
    const dir = new THREE.DirectionalLight(0xffffff, 0.6); dir.position.set(5,3,5); scene.add(dir);

    // earth (try to load photo-realistic textures if available)
    const geo = new THREE.SphereGeometry(120, 64, 64);
    const loader = new THREE.TextureLoader();
    const texBase = '/static/img/globe/earth_diffuse.jpg';
    const texNormal = '/static/img/globe/earth_normal.jpg';
    const texSpec = '/static/img/globe/earth_specular.jpg';
    const texClouds = '/static/img/globe/earth_clouds.png';

    // helper to load a texture if it exists, else null
    function tryLoad(url){
      return new Promise((resolve)=>{
        loader.load(url,
          tex => resolve(tex),
          undefined,
          () => resolve(null)
        );
      });
    }

    // Try to load real textures; if missing, use embedded placeholder SVG
    const placeholder = '/static/img/globe/earth_placeholder.svg';
    Promise.all([tryLoad(texBase), tryLoad(texNormal), tryLoad(texSpec), tryLoad(texClouds), tryLoad(placeholder)])
      .then(([base, normal, spec, clouds, placeholderTex])=>{
        // debug
        // console.log('globe textures loaded', {base, normal, spec, clouds, placeholderTex});
        if(base){
          const matOptions = {map: base, metalness:0.2, roughness:0.9};
          if(normal) matOptions.normalMap = normal;
          if(spec) matOptions.roughnessMap = spec;
          const matTx = new THREE.MeshStandardMaterial(matOptions);
          earth = new THREE.Mesh(geo, matTx); scene.add(earth);

          // clouds layer
          if(clouds){
            const cloudGeo = new THREE.SphereGeometry(121.5,64,64);
            const cloudMat = new THREE.MeshLambertMaterial({map:clouds, transparent:true, opacity:0.85, depthWrite:false});
            const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat); scene.add(cloudMesh);
          }
        } else {
          // fallback: use placeholder SVG texture if available, else stylized metallic Earth
          if(placeholderTex){
            const matTx = new THREE.MeshStandardMaterial({map: placeholderTex, metalness:0.15, roughness:0.78});
            earth = new THREE.Mesh(geo, matTx); scene.add(earth);
          } else {
            const mat = new THREE.MeshStandardMaterial({color:0x0b2230, metalness:0.6, roughness:0.45});
            earth = new THREE.Mesh(geo, mat); scene.add(earth);
            const atmMat = new THREE.MeshBasicMaterial({color:0x2ad6c9, transparent:true, opacity:0.06});
            const atm = new THREE.Mesh(new THREE.SphereGeometry(122,64,64), atmMat); scene.add(atm);
          }
          // If no photo textures found, inform the debug overlay so users know why visuals are simplified
          if(!base) showDebug('Photo-realistic globe textures not found — using placeholder/stylized material.');
        }
      })
      .catch(()=>{
        const mat = new THREE.MeshStandardMaterial({color:0x0b2230, metalness:0.6, roughness:0.45});
        earth = new THREE.Mesh(geo, mat); scene.add(earth);
        const atmMat = new THREE.MeshBasicMaterial({color:0x2ad6c9, transparent:true, opacity:0.06});
        const atm = new THREE.Mesh(new THREE.SphereGeometry(122,64,64), atmMat); scene.add(atm);
        showDebug('Error loading globe textures; using stylized fallback.');
      });

    // shells of debris
    for(let s=0;s<3;s++){
      const shell = new THREE.Group(); shell.userData.radius = 160 + s*40; shell.userData.speed = 0.002 + s*0.0015; scene.add(shell); shells.push(shell);
      // add particles
      const count = 60 - s*12;
      for(let i=0;i<count;i++){
        const pgeom = new THREE.SphereGeometry(1.6,6,6);
        const pm = new THREE.MeshBasicMaterial({color:0xffdca0});
        const p = new THREE.Mesh(pgeom, pm);
        const ang = Math.random()*Math.PI*2; const elev = (Math.random()-0.5)*0.6;
        p.position.set(Math.cos(ang)*shell.userData.radius, Math.sin(elev)*20, Math.sin(ang)*shell.userData.radius);
        shell.add(p); particles.push(p);
      }
    }
    onResize();
    animate();
  }

  function onResize(){
    if(!canvas) return;
    width = canvas.clientWidth; height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width/height; camera.updateProjectionMatrix();
  }

  function animate(now){
    if(!renderer) return; // guard
    if(paused && paused()) { animId = requestAnimationFrame(animate); return; }
    // earth may not be ready yet if textures are still loading; guard access
    try{
      if(earth) earth.rotation.y += 0.0007;
    }catch(err){
      showDebug('Globe animation error: '+(err && err.message));
      cancelAnimationFrame(animId); return;
    }
    shells.forEach((shell, idx)=>{
      shell.rotation.y += shell.userData.speed * (1 + Math.sin(now*0.0001 + idx));
      // slowly wobble
      shell.rotation.x = Math.sin(now*0.0002 + idx)*0.02;
    });

    // integrate sim: if system cleans debris, pull particles in
    const sim = getSim ? getSim() : null;
    if(sim && sim.debris_count < 600){
      // pull inward
      particles.forEach(p=>{ p.position.multiplyScalar(0.995); p.material.color.setHex(0x2ad6c9); });
    } else {
      particles.forEach(p=>{ p.material.color.setHex(0xffdca0); });
    }

    renderer.render(scene, camera);
    animId = requestAnimationFrame(animate);
  }

  function dispose(){
    if(animId) cancelAnimationFrame(animId);
    if(renderer) renderer.dispose();
  }

  return {init, onResize, dispose};
}
