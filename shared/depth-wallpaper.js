/* Procedural, local-only counterparts of the two selected JK GIF wallpapers. */
(() => {
  "use strict";

  const scriptUrl = document.currentScript?.src || new URL("shared/depth-wallpaper.js", document.baseURI).href;
  const threeUrl = new URL("../pages/paula/js/vendor/three.module.js", scriptUrl).href;
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sceneNames = ["night-drive", "spiral-galaxy"];
  let THREE, renderer, canvas, scene, camera, animateScene;
  let sceneIndex = null, requestedIndex = null, colorMode = true;
  let frame = 0, previousTime = 0, elapsed = 0, lastRendered = 0;
  let appOpen = false, pageSuspended = false, failed = false, loading = null;
  let introOpen = Boolean(document.querySelector('.jk-intro'));
  const RETRY_DELAYS=[700,2000];
  let retryCount=0,retryTimer=0,lastFailure=null;
  function scheduleRecovery(){
    if(retryTimer||retryCount>=RETRY_DELAYS.length||colorMode||pageSuspended||appOpen||document.hidden)return;
    retryTimer=setTimeout(()=>{
      retryTimer=0;if(colorMode||pageSuspended||appOpen||document.hidden)return;
      retryCount++;failed=false;void ensureRenderer();
    },RETRY_DELAYS[retryCount]);
  }
  let resourceTextures = [];
  let renderTarget, waterScene, waterCamera, waterMaterial, waterGeometry;
  const mediaUrls=['night-drive.mp4','spiral-galaxy.mp4'].map(name=>new URL('../img/fondos/'+name,scriptUrl).href);
  let fallbackLayer,fallbackVideo,fallbackCanvas,fallbackContext,playingPromise=null;
  let fallbackVideoIndex=null,videoFailed=false,fallbackRatio=1,fallbackCopies=0;
  let fallbackSource,fallbackSourceContext,sourceFrame=-1,sourceCopies=0;
  let sceneDrawCalls = 0, scenePointCount = 0, waterRenderCount = 0;
  const WATER_SOURCES = 4, WATER_LIFE = 1.8, WATER_PIXELS = 9;
  const WATER_RADIUS_SCALE = .5; // Compact footprint: half the radius / quarter of the original area.
  const viewport = { width: Math.max(1, innerWidth), height: Math.max(1, innerHeight) };
  const latestPointer = { x: .5, y: .5, active: false, sequence: 0 };
  let pendingTap = null, tapRipples = 0;
  const waterPointer = { x: .5, y: .5, tracking: false, sequence: 0 };
  const ripples = Array.from({ length: WATER_SOURCES }, () => ({ x: .5, y: .5, age: WATER_LIFE + 1, strength: 0 }));
  let waterPreviousTime = 0, waterClock = 0, nextRipple = 0, lastRippleTime = -1;
  let lastRippleX = .5, lastRippleY = .5;

  // Input publishes the latest point and wakes a sleeping GIF fallback.
  // Smoothing, emission and drawing stay in the bounded 30 Hz render loop.
  window.addEventListener('pointermove', event => {
    latestPointer.x = Math.max(0, Math.min(1, event.clientX / viewport.width));
    latestPointer.y = Math.max(0, Math.min(1, event.clientY / viewport.height));
    latestPointer.active = !introOpen && !colorMode && !appOpen && !document.hidden && !pageSuspended && !motionPreference.matches;
    latestPointer.sequence++;
    if (latestPointer.active && !renderer && fallbackLayer && !frame) frame = requestAnimationFrame(tick);
  }, { passive: true });
  window.addEventListener('pointerout', event => {
    if (!event.relatedTarget) { latestPointer.active = false; latestPointer.sequence++; }
  }, { passive: true });
  window.addEventListener('pointercancel', () => { latestPointer.active = false; latestPointer.sequence++; }, { passive: true });
  window.addEventListener('pointerdown', event => {
    if (event.button !== 0 || introOpen || colorMode || appOpen || document.hidden || pageSuspended || motionPreference.matches || event.target.closest('button,a,input,textarea,select,iframe,.ventana,.titulo,[role=dialog]')) return;
    latestPointer.x = Math.max(0, Math.min(1, event.clientX / viewport.width));
    latestPointer.y = Math.max(0, Math.min(1, event.clientY / viewport.height));
    latestPointer.active = true; latestPointer.sequence++;
    pendingTap = { x: latestPointer.x, y: latestPointer.y };
    if (!renderer && fallbackLayer && !frame) frame = requestAnimationFrame(tick);
  }, { passive: true });

  function resetWater(preservePointer = false) {
    for (const ripple of ripples) { ripple.age = WATER_LIFE + 1; ripple.strength = 0; }
    waterPreviousTime = 0;
    pendingTap = null;
    lastRippleTime = -1;
    waterPointer.tracking = false;
    waterPointer.sequence = latestPointer.sequence;
    if (!preservePointer) latestPointer.active = false;
    clearFallbackWater();
  }

  function updateWater(time) {
    const dt = waterPreviousTime ? Math.max(0, Math.min((time - waterPreviousTime) / 1000, .25)) : 0;
    waterPreviousTime = time;
    waterClock += dt;
    for (const ripple of ripples) ripple.age = Math.min(WATER_LIFE + 1, ripple.age + dt);
    if (motionPreference.matches) { resetWater(); return; }
    const fresh = latestPointer.active;
    if (fresh) {
      if (!waterPointer.tracking) {
        waterPointer.x = latestPointer.x; waterPointer.y = latestPointer.y;
        lastRippleX = waterPointer.x; lastRippleY = waterPointer.y;
      } else {
        const follow = 1 - Math.exp(-dt * 18);
        waterPointer.x += (latestPointer.x - waterPointer.x) * follow;
        waterPointer.y += (latestPointer.y - waterPointer.y) * follow;
      }
      const distance = Math.hypot((waterPointer.x - lastRippleX) * viewport.width, (waterPointer.y - lastRippleY) * viewport.height);
      if (pendingTap || ((!waterPointer.tracking || distance >= 16) && waterClock - lastRippleTime >= .13)) {
        const ripple = ripples[nextRipple];
        ripple.x = pendingTap?.x ?? waterPointer.x; ripple.y = pendingTap?.y ?? waterPointer.y; ripple.age = 0;
        ripple.strength = pendingTap ? .72 : Math.max(.28, Math.min(.55, distance / 65));
        if (pendingTap) tapRipples++;
        pendingTap = null;
        nextRipple = (nextRipple + 1) % WATER_SOURCES;
        lastRippleTime = waterClock; lastRippleX = ripple.x; lastRippleY = ripple.y;
      }
      waterPointer.tracking = true;
    } else if (!latestPointer.active) waterPointer.tracking = false;
    waterPointer.sequence = latestPointer.sequence;
  }

  function createWaterPass() {
    // One target and one full-screen draw share the scene's existing context.
    renderTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      depthBuffer: true, stencilBuffer: false, samples: 2,
    });
    renderTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
    renderTarget.texture.generateMipmaps = false;
    waterMaterial = new THREE.ShaderMaterial({
      uniforms: {
        sceneTexture: { value: renderTarget.texture },
        resolution: { value: new THREE.Vector2(viewport.width, viewport.height) },
        sources: { value: ripples.map(() => new THREE.Vector4(.5, .5, WATER_LIFE + 1, 0)) },
      },
      depthTest: false, depthWrite: false, toneMapped: true,
      vertexShader: 'varying vec2 screenUv; void main() { screenUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D sceneTexture;
        uniform vec2 resolution;
        uniform vec4 sources[${WATER_SOURCES}];
        varying vec2 screenUv;
        void main() {
          vec2 pixel = screenUv * resolution;
          vec2 offset = vec2(0.0);
          float shimmer = 0.0;
          for (int i = 0; i < ${WATER_SOURCES}; i++) {
            vec4 source = sources[i];
            float life = clamp(1.0 - source.z / ${WATER_LIFE.toFixed(2)}, 0.0, 1.0);
            vec2 delta = pixel - vec2(source.x, 1.0 - source.y) * resolution;
            float distance = length(delta);
            float band = distance - (${(18*WATER_RADIUS_SCALE).toFixed(6)} + source.z * ${(155*WATER_RADIUS_SCALE).toFixed(6)});
            float envelope = exp(-band * band / ${(1250*WATER_RADIUS_SCALE**2).toFixed(1)}) * life * life * source.w;
            float wave = sin(band * 0.085) * envelope;
            shimmer += abs(wave) * .055;
            offset += delta / max(distance, 1.0) * wave * 8.0;
          }
          offset *= min(1.0, ${WATER_PIXELS.toFixed(1)} / max(length(offset), 0.001));
          vec2 sampleUv = clamp(screenUv + offset / resolution, vec2(0.001), vec2(0.999));
          vec3 refracted = texture2D(sceneTexture, sampleUv).rgb;
          gl_FragColor = vec4(refracted + vec3(.32,.65,.95) * min(shimmer,.08), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    waterGeometry = new THREE.BufferGeometry();
    waterGeometry.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3));
    waterGeometry.setAttribute('uv', new THREE.Float32BufferAttribute([0,0, 2,0, 0,2], 2));
    waterScene = new THREE.Scene(); waterCamera = new THREE.Camera();
    const triangle = new THREE.Mesh(waterGeometry, waterMaterial);
    triangle.frustumCulled = false;
    waterScene.add(triangle);
  }

  function releaseWaterPass() {
    renderTarget?.dispose(); waterMaterial?.dispose(); waterGeometry?.dispose();
    renderTarget = waterMaterial = waterGeometry = waterScene = waterCamera = null;
  }

  function resizeFallbackWater(){
    if(!fallbackCanvas)return;
    fallbackRatio=Math.min(1,Math.sqrt(550000/(viewport.width*viewport.height)));
    fallbackCanvas.width=Math.max(1,Math.floor(viewport.width*fallbackRatio));
    fallbackCanvas.height=Math.max(1,Math.floor(viewport.height*fallbackRatio));
    fallbackContext?.setTransform(fallbackRatio,0,0,fallbackRatio,0,0);
  }
  function clearFallbackWater(){fallbackContext?.clearRect(0,0,viewport.width,viewport.height);fallbackCopies=sourceCopies=0;}
  function releaseFallbackMedia(){
    if(!fallbackVideo)return;
    fallbackVideo.pause();playingPromise=null;
    if(fallbackVideo.getAttribute('src')){fallbackVideo.removeAttribute('src');fallbackVideo.load();}
    fallbackVideoIndex=null;fallbackSource=fallbackSourceContext=null;sourceFrame=-1;clearFallbackWater();
  }
  function ensureFallbackLayer() {
    if(fallbackLayer)return;
    const host=document.querySelector('.fondo-pantalla');if(!host)return;
    fallbackLayer=document.createElement('div');fallbackLayer.className='depth-gif-water';fallbackLayer.setAttribute('aria-hidden','true');
    Object.assign(fallbackLayer.style,{position:'absolute',inset:'0',pointerEvents:'none',display:'none',backgroundPosition:'center',backgroundSize:'cover'});
    fallbackVideo=document.createElement('video');fallbackVideo.className='depth-background-video';
    fallbackVideo.muted=true;fallbackVideo.defaultMuted=true;fallbackVideo.loop=true;fallbackVideo.playsInline=true;fallbackVideo.preload='auto';
    fallbackVideo.setAttribute('playsinline','');fallbackVideo.setAttribute('disablepictureinpicture','');fallbackVideo.setAttribute('aria-hidden','true');
    Object.assign(fallbackVideo.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'cover'});
    fallbackCanvas=document.createElement('canvas');fallbackCanvas.className='depth-water-canvas';fallbackCanvas.setAttribute('aria-hidden','true');
    Object.assign(fallbackCanvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
    fallbackContext=fallbackCanvas.getContext('2d',{alpha:true});resizeFallbackWater();
    const shade=document.createElement('div');Object.assign(shade.style,{position:'absolute',inset:'0',background:'linear-gradient(#05122545,#02081670)',pointerEvents:'none'});
    const media=fallbackVideo;
    fallbackVideo.addEventListener('error',()=>{
      if(fallbackVideo!==media||!media.getAttribute('src'))return;
      videoFailed=true;fallbackVideo.style.display='none';shade.style.display='none';
      fallbackLayer.style.backgroundImage='linear-gradient(#05122545,#02081670), var(--gif-fondo)';clearFallbackWater();
    });
    fallbackLayer.append(fallbackVideo,fallbackCanvas,shade);host.prepend(fallbackLayer);
    document.body.classList.add('depth-managed');
  }
  function showFallback() {
    ensureFallbackLayer();if(!fallbackLayer)return;
    const visible=!colorMode&&!renderer;
    fallbackLayer.style.display=visible?'block':'none';
    if(!visible){releaseFallbackMedia();fallbackLayer.style.backgroundImage='none';return;}
    if(requestedIndex===null||appOpen||document.hidden||pageSuspended)return;
    if(fallbackVideoIndex!==requestedIndex){
      fallbackVideoIndex=requestedIndex;videoFailed=false;playingPromise=null;sourceFrame=-1;fallbackVideo.style.display='block';
      fallbackLayer.lastElementChild.style.display='block';
      fallbackLayer.style.backgroundImage='none';fallbackVideo.src=mediaUrls[requestedIndex];fallbackVideo.load();
    }
    if(introOpen||motionPreference.matches){fallbackVideo.pause();return;}
    if(!videoFailed&&fallbackVideo.paused&&!playingPromise){
      const pending=fallbackVideo.play();playingPromise=pending;
      pending?.then(()=>{if(playingPromise===pending)playingPromise=null;},()=>{if(playingPromise===pending)playingPromise=null;});
    }
  }
  function renderFallbackWater() {
    if(!fallbackContext)return;
    clearFallbackWater();
    if(motionPreference.matches)return;
    const active=ripples.filter(r=>r.age<WATER_LIFE&&r.strength>0);if(!active.length)return;
    const ctx=fallbackContext,videoReady=!videoFailed&&fallbackVideo.readyState>=2;
    const scale=videoReady?Math.max(viewport.width/fallbackVideo.videoWidth,viewport.height/fallbackVideo.videoHeight):1;
    const w=videoReady?fallbackVideo.videoWidth*scale:0,h=videoReady?fallbackVideo.videoHeight*scale:0;
    if(videoReady){
      if(!fallbackSource||fallbackSource.width!==fallbackVideo.videoWidth||fallbackSource.height!==fallbackVideo.videoHeight){fallbackSource=document.createElement('canvas');fallbackSource.width=fallbackVideo.videoWidth;fallbackSource.height=fallbackVideo.videoHeight;fallbackSourceContext=fallbackSource.getContext('2d',{alpha:false});}
      const nextFrame=fallbackVideo.getVideoPlaybackQuality?.().totalVideoFrames??Math.floor(fallbackVideo.currentTime*24);
      if(nextFrame!==sourceFrame){fallbackSourceContext.drawImage(fallbackVideo,0,0);sourceFrame=nextFrame;sourceCopies=1;}
    }
    for(const ripple of active){
      const x=ripple.x*viewport.width,y=ripple.y*viewport.height,radius=(18+ripple.age*155)*WATER_RADIUS_SCALE;
      const fade=(1-ripple.age/WATER_LIFE)**2*ripple.strength;
      if(videoReady){
        // Refract only a narrow annulus; no full-screen turbulence or SVG reparsing.
        ctx.save();ctx.beginPath();ctx.arc(x,y,radius+9*WATER_RADIUS_SCALE,0,Math.PI*2);ctx.arc(x,y,Math.max(0,radius-9*WATER_RADIUS_SCALE),0,Math.PI*2,true);ctx.clip('evenodd');
        ctx.globalAlpha=fade*.28;ctx.translate(x,y);ctx.scale(1.018,1.018);ctx.translate(-x,-y);
        ctx.drawImage(fallbackSource,(viewport.width-w)/2,(viewport.height-h)/2,w,h);ctx.restore();fallbackCopies++;
      }
      ctx.globalAlpha=fade*.10;ctx.strokeStyle='#a5e1ff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=fade*.045;ctx.strokeStyle='#6f9fff';ctx.beginPath();ctx.arc(x,y,radius+12*WATER_RADIUS_SCALE,0,Math.PI*2);ctx.stroke();
    }
    ctx.globalAlpha=1;waterRenderCount++;
  }

  // A deterministic seed keeps a wallpaper recognizable when selected again.
  function randomGenerator(seed) {
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function releaseScene() {
    if (!scene) return;
    const geometries = new Set(), materials = new Set();
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      const ownMaterials = Array.isArray(object.material) ? object.material : [object.material];
      ownMaterials.filter(Boolean).forEach(material => materials.add(material));
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    resourceTextures.forEach(texture => texture.dispose());
    resourceTextures = [];
    scene = null;
    camera = null;
    animateScene = null;
    sceneIndex = null;
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    waterPreviousTime = 0;
    fallbackVideo?.pause();playingPromise=null;clearFallbackWater();
  }

  function disposeRenderer() {
    stop();
    releaseScene();
    releaseWaterPass();
    document.body.classList.remove("depth-ready");
    if (renderer) renderer.dispose();
    if (canvas) canvas.remove();
    renderer = canvas = null;
    sceneDrawCalls = scenePointCount = 0;
  }

  function fallback(error) {
    failed = true;lastFailure=error?.message||'WebGL context lost';
    disposeRenderer();
    showFallback();
    resume();scheduleRecovery();
    // The original GIF remains the CSS background throughout, including errors.
    window.dispatchEvent(new CustomEvent("jk:wallpaper-fallback", {detail: {index: requestedIndex}}));
    if (error) console.warn("JK: fondo 3D no disponible; se conserva el GIF original.", error);
  }

  function glowTexture() {
    const image = document.createElement("canvas");
    image.width = image.height = 48;
    const context = image.getContext("2d");
    const gradient = context.createRadialGradient(24, 24, 0, 24, 24, 24);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.14, "rgba(255,255,255,.85)");
    gradient.addColorStop(0.4, "rgba(255,255,255,.19)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 48, 48);
    const texture = new THREE.CanvasTexture(image);
    resourceTextures.push(texture);
    return texture;
  }

  function pointCloud(positions, colors, size, opacity = 0.9) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size, vertexColors: true, map: glowTexture(), transparent: true,
      opacity, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    return new THREE.Points(geometry, material);
  }

  function standard(color, options = {}) {
    return new THREE.MeshStandardMaterial({color, roughness: 0.38, metalness: 0.45, ...options});
  }

  // Small generated light panels give metal real reflected shapes, rather than
  // painting highlights on a flat image or loading an HDR environment.
  function studioEnvironment() {
    const faces = Array.from({length: 6}, (_, face) => {
      const image = document.createElement("canvas");
      image.width = image.height = 64;
      const context = image.getContext("2d");
      const gradient = context.createLinearGradient(0, 0, 64, 64);
      gradient.addColorStop(0, "#38245d");
      gradient.addColorStop(0.5, face % 2 ? "#9182b9" : "#b078bf");
      gradient.addColorStop(1, "#201741");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 64, 64);
      context.fillStyle = face % 2 ? "#c1baff" : "#ffe2ff";
      context.fillRect(8 + face * 3, 6, 7, 46);
      context.fillStyle = "#794ed0";
      context.fillRect(0, 49, 64, 6);
      return image;
    });
    const texture = new THREE.CubeTexture(faces);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    resourceTextures.push(texture);
    return texture;
  }

  function baseScene(background, fieldOfView = 48) {
    const nextScene = new THREE.Scene();
    nextScene.background = new THREE.Color(background);
    const nextCamera = new THREE.PerspectiveCamera(fieldOfView, 1, 0.1, 150);
    return {scene: nextScene, camera: nextCamera};
  }

  function makeGalaxy() {
    const result = baseScene("#01030c", 49);
    const {scene: world, camera: view} = result;
    const random = randomGenerator(409), positions = [], colors = [];
    for (let i = 0; i < 350; i++) {
      const radius = Math.pow(random(), 0.64) * 10;
      const angle = i % 4 * Math.PI / 2 + radius * 0.9 + (random() - 0.5) * 0.45;
      positions.push(Math.cos(angle) * radius, (random() - 0.5) * (0.15 + radius * 0.11), Math.sin(angle) * radius);
      const color = new THREE.Color().setHSL(0.58 + (1 - radius / 10) * 0.2, 0.9, 0.48 + random() * 0.2);
      colors.push(color.r, color.g, color.b);
    }
    const galaxy = pointCloud(positions, colors, 0.88, 1);
    world.add(galaxy);
    for (let arm = 0; arm < 4; arm++) {
      const path = [];
      for (let sample = 1; sample <= 90; sample++) {
        const radius = sample / 90 * 9.8;
        const angle = arm * Math.PI / 2 + radius * 0.9;
        path.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
      }
      const filament = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 90, 0.035, 4, false),
        new THREE.MeshBasicMaterial({color: arm % 2 ? "#3950ff" : "#9b2fdc", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending}),
      );
      galaxy.add(filament);
    }
    const haze = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({
      color: "#164dff", map: glowTexture(), transparent: true, opacity: 0.6,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    haze.rotation.x = -Math.PI / 2;
    haze.position.y = -0.15;
    world.add(haze);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), new THREE.MeshBasicMaterial({color: "#f8cbff"}));
    world.add(core);
    const rings = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.3 + i * 1.55, 0.025 + i * 0.007, 4, 100),
        new THREE.MeshBasicMaterial({color: i < 2 ? "#be46ed" : "#0756c7", transparent: true, opacity: 0.16 - i * 0.015, depthWrite: false, blending: THREE.AdditiveBlending}),
      );
      ring.rotation.x = Math.PI / 2;
      ring.scale.x = 1 + i * 0.025;
      rings.add(ring);
    }
    world.add(rings);
    const stars = [], starColors = [];
    for (let i = 0; i < 75; i++) {
      stars.push((random() - 0.5) * 45, (random() - 0.5) * 24, (random() - 0.5) * 35);
      starColors.push(0.2, 0.45, 0.8);
    }
    world.add(pointCloud(stars, starColors, 0.18, 0.8));
    result.animate = time => {
      galaxy.rotation.y = time * 0.045;
      rings.rotation.y = time * 0.025;
      core.scale.setScalar(1 + Math.sin(time * 0.8) * 0.1);
      view.position.set(Math.sin(time * 0.07) * 2, 10 + Math.sin(time * 0.12), 18.5);
      view.lookAt(0, 0, 0);
    };
    return result;
  }

  function makeRoad() {
    const result = baseScene("#03050b", 60);
    const {scene: world, camera: view} = result;
    world.environment = studioEnvironment();
    world.fog = new THREE.FogExp2("#05060d", 0.033);
    world.add(new THREE.AmbientLight("#65718a", 0.8));
    const moon = new THREE.DirectionalLight("#8fa7ca", 0.5);
    moon.position.set(5, 15, 0);
    world.add(moon);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 150), standard("#111722", {metalness: 0.94, roughness: 0.21}));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, -0.05, -48);
    world.add(road);
    const lanes = new THREE.Group(), posts = new THREE.Group();
    const lineMaterial = new THREE.MeshBasicMaterial({color: "#d0c262"});
    const railMaterial = standard("#5e697b", {metalness: 0.82});
    for (let i = 0; i < 17; i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 2), lineMaterial);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0, -i * 7);
      lanes.add(dash);
    }
    world.add(lanes);
    const lampTexture = glowTexture();
    const lampGlow = new THREE.SpriteMaterial({map: lampTexture, color: "#ffefc9", transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending});
    [-1, 1].forEach(side => {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 145), railMaterial);
      edge.position.set(side * 4.5, 0.1, -48);
      world.add(edge);
      const whiteLine = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 145), new THREE.MeshBasicMaterial({color: "#747983"}));
      whiteLine.rotation.x = -Math.PI / 2;
      whiteLine.position.set(side * 3.95, 0.006, -48);
      world.add(whiteLine);
      for (let i = 0; i < 7; i++) {
        const lamp = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 7, 5), railMaterial);
        pole.position.set(side * 5.3, 3.5, 0);
        lamp.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 0.1), railMaterial);
        arm.position.set(side * 4.85, 6.95, 0);
        lamp.add(arm);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.035, 0.25), new THREE.MeshBasicMaterial({color: i % 3 ? "#efdb9e" : "#c0c8dd"}));
        bulb.position.set(side * 4.5, 6.86, 0);
        lamp.add(bulb);
        const halo = new THREE.Sprite(lampGlow);
        halo.position.copy(bulb.position);
        halo.scale.set(1.6, 1.6, 1);
        lamp.add(halo);
        // Long translucent pools suggest wet asphalt reflections without render targets.
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 7), new THREE.MeshBasicMaterial({color: "#c1aa70", map: lampTexture, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending}));
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(side * 3.7, 0.015, 2.5);
        lamp.add(pool);
        lamp.position.z = -i * 18;
        posts.add(lamp);
      }
    });
    world.add(posts);
    const headlights = new THREE.PointLight("#e6e7ff", 40, 24, 2);
    headlights.position.set(0, 1, 3);
    world.add(headlights);
    result.animate = time => {
      lanes.position.z = (time * 7) % 7;
      posts.position.z = (time * 7) % 18;
      view.position.set(Math.sin(time * 0.18) * 0.42, 1.45 + Math.sin(time * 1.3) * 0.02, 8);
      view.lookAt(Math.sin(time * 0.1) * 0.5, 2.0, -45);
    };
    return result;
  }

  const constructors = [makeRoad, makeGalaxy];

  function render(time = performance.now()) {
    if (colorMode || pageSuspended || document.hidden || appOpen) return;
    updateWater(time);
    if (!renderer || !scene || !camera) { showFallback(); renderFallbackWater(); return; }
    try {
      animateScene?.(elapsed);
      for (let index = 0; index < WATER_SOURCES; index++) {
        const source = ripples[index];
        waterMaterial.uniforms.sources.value[index].set(source.x, source.y, source.age, source.strength);
      }
      const waterActive=ripples.some(source=>source.age<WATER_LIFE&&source.strength>0);
      // Preserve the full drawing resolution; skip the extra pass when water is still.
      renderer.setRenderTarget(waterActive?renderTarget:null);
      renderer.render(scene, camera);
      sceneDrawCalls = renderer.info.render.calls;
      scenePointCount = renderer.info.render.points;
      if(waterActive){renderer.setRenderTarget(null);renderer.render(waterScene,waterCamera);waterRenderCount++;}
      canvas.hidden = false;
      canvas.style.display = "block";
      if(fallbackLayer&&fallbackLayer.style.display!=='none'){fallbackLayer.style.display='none';fallbackLayer.style.backgroundImage='none';releaseFallbackMedia();}
      document.body.classList.add("depth-ready");
    } catch (error) { fallback(error); }
  }

  function tick(time) {
    frame = 0;
    if ((!renderer && !fallbackLayer) || introOpen || colorMode || document.hidden || appOpen || pageSuspended || motionPreference.matches) return;
    if (!previousTime) previousTime = time;
    if (time - lastRendered >= 1000 / 30) {
      elapsed += Math.min((time - previousTime) / 1000, 0.1);
      previousTime = time;
      lastRendered = time;
      render(time);
    }
    const liveRipples = ripples.some(source => source.age < WATER_LIFE && source.strength > 0);
    const pendingPointer = latestPointer.active && (waterPointer.sequence !== latestPointer.sequence || Math.hypot((latestPointer.x - waterPointer.x) * viewport.width, (latestPointer.y - waterPointer.y) * viewport.height) > 1);
    if (renderer || liveRipples || pendingPointer) frame = requestAnimationFrame(tick);
    else { previousTime = 0; waterPreviousTime = 0; }
  }

  function resume() {
    stop();
    if (colorMode || document.hidden || appOpen || pageSuspended) return;
    if (motionPreference.matches) resetWater();
    if (!renderer) {
      if(failed)scheduleRecovery();
      showFallback();
      if (!failed && requestedIndex !== null) void ensureRenderer();
      render();
      if (!motionPreference.matches && fallbackLayer) frame = requestAnimationFrame(tick);
      return;
    }
    if (requestedIndex !== sceneIndex) { select(requestedIndex); return; }
    render();
    if (!motionPreference.matches) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const width = Math.max(1, window.innerWidth), height = Math.max(1, window.innerHeight);
    viewport.width = width; viewport.height = height;resizeFallbackWater();
    if (!renderer) { if (!document.hidden && !appOpen) render(); return; }
    const ratio = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(1200000 / (width * height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const targetScale = Math.min(1, Math.sqrt(1200000 / (width * height * ratio * ratio)));
    renderTarget.setSize(Math.max(1, Math.round(width * ratio * targetScale)), Math.max(1, Math.round(height * ratio * targetScale)));
    waterMaterial.uniforms.resolution.value.set(width, height);
    if (camera) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    if (!document.hidden && !appOpen) render();
  }

  function select(index) {
    if (!renderer || index === sceneIndex) { resume(); return; }
    stop();
    releaseScene();
    resetWater(true);
    elapsed = 0;
    lastRendered = 0;
    const next = constructors[index]();
    scene = next.scene;
    camera = next.camera;
    animateScene = next.animate;
    sceneIndex = index;
    resize();
    render();
    resume();
  }

  async function ensureRenderer() {
    if (renderer || loading || failed || colorMode || pageSuspended || appOpen || document.hidden) return loading;
    loading = (async () => {
      try {
        // Always yield once, including cached-module restores, so the outer
        // loading assignment precedes finally clearing that pending promise.
        const engineUrl=new URL(threeUrl);if(retryCount)engineUrl.searchParams.set('jk-retry',String(retryCount));
        THREE = await (THREE || import(engineUrl.href));
        if (colorMode || pageSuspended || failed || appOpen || document.hidden) return;
        const host = document.querySelector(".fondo-pantalla");
        if (!host) return;
        renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, powerPreference: "low-power"});
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        createWaterPass();
        canvas = renderer.domElement;
        canvas.className = "depth-wallpaper";
        canvas.setAttribute("aria-hidden", "true");
        canvas.hidden = true;
        Object.assign(canvas.style, {position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", display: "none"});
        canvas.addEventListener("webglcontextlost", event => {
          event.preventDefault();
          fallback(new Error('WebGL context lost'));
        }, {once: true});
        host.prepend(canvas);
        select(requestedIndex);
      } catch (error) { fallback(error); }
      finally { loading = null; }
    })();
    return loading;
  }

  window.addEventListener("jk:wallpaper", event => {
    const index = Number(event.detail?.index);
    if (!Number.isInteger(index) || index < 0 || index >= constructors.length) return;
    requestedIndex = index;
    colorMode = false;
    showFallback();
    if (appOpen || document.hidden) return;
    if (renderer) select(index);
    else { resume(); void ensureRenderer(); }
  });

  window.addEventListener("jk:wallpaper-color", () => {
    colorMode = true;clearTimeout(retryTimer);retryTimer=0;
    stop();
    resetWater();
    if (fallbackLayer) { fallbackLayer.style.display = 'none'; fallbackLayer.style.backgroundImage = 'none';releaseFallbackMedia(); }
    if (canvas) { canvas.hidden = true; canvas.style.display = "none"; }
    document.body.classList.remove("depth-ready");
  });

  window.addEventListener("jk:app-focus", event => {
    appOpen = Boolean(event.detail?.open);
    if (appOpen) stop();
    else resume();
  });
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : resume());
  window.addEventListener('jk:launch',()=>{introOpen=false;resume();});
  window.addEventListener("resize", resize, {passive: true});
  motionPreference.addEventListener("change", resume);
  window.addEventListener("pagehide", () => {
    pageSuspended = true;clearTimeout(retryTimer);retryTimer=0; disposeRenderer(); resetWater();
    releaseFallbackMedia();fallbackLayer?.remove();
    fallbackLayer=fallbackVideo=fallbackCanvas=fallbackContext=null;
  });
  window.addEventListener("pageshow", event => {
    pageSuspended = false;
    if (event.persisted && requestedIndex !== null && !colorMode) {
      failed = false;retryCount=0;
      resume();
    }
  });

  document.body.classList.add('depth-managed');
  window.JKDepthWallpaper = Object.freeze({
    get recovery(){return {retryCount,retryPending:Boolean(retryTimer),lastFailure};},
    get sceneIndex() { return sceneIndex; },
    get sceneName() { return sceneIndex === null ? null : sceneNames[sceneIndex]; },
    get status() { return failed ? "fallback" : colorMode ? "color" : renderer ? "ready" : "waiting"; },
    get paused() { return document.hidden || appOpen || pageSuspended || motionPreference.matches || colorMode || (!renderer&&(!fallbackVideo||fallbackVideo.paused)); },
    get drawCalls() { return renderer ? sceneDrawCalls + (renderer.info.render.calls || 0) : 0; },
    get pointCount() { return scenePointCount; },
    get water() { return {
      enabled: !colorMode && !document.hidden && !appOpen && !pageSuspended && !motionPreference.matches,
      backend: renderer && renderTarget ? 'webgl' : fallbackLayer && !colorMode ? 'canvas' : 'none',
      activeRipples: ripples.filter(source => source.age < WATER_LIFE && source.strength > 0).length,
      fallbackPixels:fallbackCanvas?fallbackCanvas.width*fallbackCanvas.height:0,fallbackCopies,sourceCopies,
      media:!colorMode&&fallbackVideo?.getAttribute('src')?{format:videoFailed?'gif':'mp4',src:fallbackVideo.src,paused:fallbackVideo.paused,readyState:fallbackVideo.readyState}:null,
      radiusScale:WATER_RADIUS_SCALE,maxRadius:(18+WATER_LIFE*155)*WATER_RADIUS_SCALE,maxSources: WATER_SOURCES, maxAmplitude: WATER_PIXELS, renderCount: waterRenderCount, tapRipples,
      targetSize: renderTarget ? { width: renderTarget.width, height: renderTarget.height } : null,
      pointer: { x: waterPointer.x, y: waterPointer.y, active: latestPointer.active },
      sources: ripples.map(source => ({ ...source })),
    }; },
    dispose() { colorMode = true;clearTimeout(retryTimer);retryTimer=0; disposeRenderer(); resetWater(); if (fallbackLayer) { fallbackLayer.style.display = 'none'; fallbackLayer.style.backgroundImage = 'none';releaseFallbackMedia(); } },
  });
})();
