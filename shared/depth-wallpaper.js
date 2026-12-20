/* Fontana: original 3D reconstruction, bounded animation and rendered media fallback. */
(() => {
  "use strict";

  const scriptUrl = document.currentScript?.src || new URL("shared/depth-wallpaper.js", document.baseURI).href;
  const threeUrl = new URL("../pages/paula/js/vendor/three.module.js", scriptUrl).href;
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sceneNames = ["fontana-park"];
  const parkUrl = new URL("fontana-park.js?v=2026-12-22-depth", scriptUrl).href;
  let parkFactory = null, parkScene = null, loadStage='idle';
  let preferVideo=false,qualityReason=null,qualityScale=1,slowFrames=0,frameInterval=33;
  let THREE, renderer, canvas, scene, camera, animateScene;
  let sceneIndex = null, requestedIndex = null, colorMode = true;
  let frame = 0, previousTime = 0, elapsed = 0, lastRendered = 0;
  let appOpen = false, pageSuspended = false, failed = false, loading = null;
  let introOpen = Boolean(document.querySelector('.jk-intro'));
  let motionChanges=0,resumptions=0,motionTimer=0;
  const RETRY_DELAYS=[700,2000];
  let retryCount=0,retryTimer=0,lastFailure=null;
  function scheduleRecovery(){
    if(preferVideo||retryTimer||retryCount>=RETRY_DELAYS.length||colorMode||pageSuspended||appOpen||document.hidden)return;
    retryTimer=setTimeout(()=>{
      retryTimer=0;if(colorMode||pageSuspended||appOpen||document.hidden)return;
      retryCount++;failed=false;void ensureRenderer();
    },RETRY_DELAYS[retryCount]);
  }
  let resourceTextures = [];
  let renderTarget, waterScene, waterCamera, waterMaterial, waterGeometry;
  const mediaUrls={desktop:new URL('../img/fondos/fontana/fontana-park.mp4?v=2026-12-22-depth',scriptUrl).href,mobile:new URL('../img/fondos/fontana/fontana-park-mobile.mp4?v=2026-12-22-depth',scriptUrl).href};
  let posterUrl=new URL('../img/fondos/fontana/'+(innerWidth/innerHeight<.9?'poster-mobile.webp?v=2026-12-22-depth':'poster.webp?v=2026-12-22-depth'),scriptUrl).href;
  let fallbackLayer,fallbackVideo,fallbackCanvas,fallbackContext,playingPromise=null;
  let fallbackStartTimer=0,fallbackAllowed=false;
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
    if(latestPointer.active&&!renderer&&!loading&&!failed&&requestedIndex!==null)void ensureRenderer();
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
    if(!renderer&&!loading&&!failed&&requestedIndex!==null)void ensureRenderer();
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
          float warmth = 0.0;
          for (int i = 0; i < ${WATER_SOURCES}; i++) {
            vec4 source = sources[i];
            float life = clamp(1.0 - source.z / ${WATER_LIFE.toFixed(2)}, 0.0, 1.0);
            vec2 delta = pixel - vec2(source.x, 1.0 - source.y) * resolution;
            float distance = length(delta);
            float band = distance - (${(18*WATER_RADIUS_SCALE).toFixed(6)} + source.z * ${(155*WATER_RADIUS_SCALE).toFixed(6)});
            float envelope = exp(-band * band / ${(1250*WATER_RADIUS_SCALE**2).toFixed(1)}) * life * life * source.w;
            float wave = sin(band * 0.085) * envelope;
            shimmer += abs(wave) * .055;
            warmth += exp(-distance*distance/6500.0)*life*life*source.w*.16;
            offset += delta / max(distance, 1.0) * wave * 8.0;
          }
          offset *= min(1.0, ${WATER_PIXELS.toFixed(1)} / max(length(offset), 0.001));
          vec2 sampleUv = clamp(screenUv + offset / resolution, vec2(0.001), vec2(0.999));
          vec3 refracted = texture2D(sceneTexture, sampleUv).rgb;
          gl_FragColor = vec4(refracted + vec3(1.0,.78,.26) * (min(shimmer,.08)+min(warmth,.12)), 1.0);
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
    Object.assign(fallbackLayer.style,{position:'absolute',inset:'0',pointerEvents:'none',display:'none',backgroundPosition:'50% 45%',backgroundSize:'cover'});
    fallbackVideo=document.createElement('video');fallbackVideo.className='depth-background-video';
    fallbackVideo.muted=true;fallbackVideo.defaultMuted=true;fallbackVideo.loop=true;fallbackVideo.playsInline=true;fallbackVideo.preload='auto';
    fallbackVideo.setAttribute('playsinline','');fallbackVideo.setAttribute('disablepictureinpicture','');fallbackVideo.setAttribute('aria-hidden','true');
    Object.assign(fallbackVideo.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'cover',objectPosition:'50% 45%'});
    fallbackCanvas=document.createElement('canvas');fallbackCanvas.className='depth-water-canvas';fallbackCanvas.setAttribute('aria-hidden','true');
    Object.assign(fallbackCanvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
    fallbackContext=fallbackCanvas.getContext('2d',{alpha:true});resizeFallbackWater();
    const shade=document.createElement('div');Object.assign(shade.style,{position:'absolute',inset:'0',background:'linear-gradient(#05122525,#02081645)',pointerEvents:'none'});
    const media=fallbackVideo;
    fallbackVideo.addEventListener('timeupdate',()=>{
      if(media.getAttribute('src')&&(motionPreference.matches||navigator.connection?.saveData))resume();
    });
    fallbackVideo.addEventListener('error',()=>{
      if(fallbackVideo!==media||!media.getAttribute('src'))return;
      videoFailed=true;fallbackVideo.pause();playingPromise=null;fallbackVideo.style.display='none';shade.style.display='none';
      fallbackLayer.style.backgroundImage=`linear-gradient(#05122525,#02081645),url("${posterUrl}")`;clearFallbackWater();
    });
    fallbackLayer.append(fallbackVideo,fallbackCanvas,shade);host.prepend(fallbackLayer);
    document.body.classList.add('depth-managed');
  }
  function showFallback() {
    ensureFallbackLayer();if(!fallbackLayer)return;
    const visible=!colorMode&&!renderer;
    fallbackLayer.style.display=visible?'block':'none';
    if(!visible){releaseFallbackMedia();fallbackLayer.style.backgroundImage='none';return;}
    if(motionPreference.matches||navigator.connection?.saveData){
      releaseFallbackMedia();fallbackVideo.style.display='none';fallbackLayer.lastElementChild.style.display='none';
      fallbackLayer.style.backgroundImage=`linear-gradient(#05122525,#02081645),url("${posterUrl}")`;return;
    }
    if(requestedIndex===null||appOpen||document.hidden||pageSuspended)return;
    const mediaUrl=viewport.width/viewport.height<.9?mediaUrls.mobile:mediaUrls.desktop,mediaKey=requestedIndex+':'+mediaUrl;
    if(videoFailed&&fallbackVideoIndex===mediaKey){
      fallbackLayer.style.backgroundImage=`linear-gradient(#05122525,#02081645),url("${posterUrl}")`;return;
    }
    if(!failed&&!fallbackAllowed){
      fallbackVideo.style.display='none';fallbackLayer.lastElementChild.style.display='none';
      fallbackLayer.style.backgroundImage=`linear-gradient(#05122525,#02081645),url("${posterUrl}")`;
      if(!fallbackStartTimer)fallbackStartTimer=setTimeout(()=>{fallbackStartTimer=0;fallbackAllowed=true;if(!renderer)showFallback();},1500);
      return;
    }
    if(fallbackVideoIndex!==mediaKey){
      fallbackVideoIndex=mediaKey;videoFailed=false;playingPromise=null;sourceFrame=-1;fallbackVideo.style.display='block';
      fallbackLayer.lastElementChild.style.display='block';
      fallbackLayer.style.backgroundImage=`url("${posterUrl}")`;fallbackVideo.poster=posterUrl;fallbackVideo.src=mediaUrl;fallbackVideo.load();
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
        ctx.drawImage(fallbackSource,(viewport.width-w)*.5,(viewport.height-h)*.45,w,h);ctx.restore();fallbackCopies++;
      }
      const light=ctx.createRadialGradient(x,y,0,x,y,110*WATER_RADIUS_SCALE+35);light.addColorStop(0,'rgba(255,220,105,.65)');light.addColorStop(.45,'rgba(255,209,65,.24)');light.addColorStop(1,'rgba(255,178,40,0)');ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=fade*.38;ctx.fillStyle=light;ctx.fillRect(x-110,y-110,220,220);ctx.restore();
      ctx.globalAlpha=fade*.10;ctx.strokeStyle='#ffe1a1';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=fade*.045;ctx.strokeStyle='#d9a64b';ctx.beginPath();ctx.arc(x,y,radius+12*WATER_RADIUS_SCALE,0,Math.PI*2);ctx.stroke();
    }
    ctx.globalAlpha=1;waterRenderCount++;
  }

  // The texture set is owned by this scene and released with its context.
  function releaseScene() {
    if (!scene) return;
    const geometries = new Set(), materials = new Set();
    scene.traverse(object => {
      object.shadow?.dispose();
      if (object.geometry) geometries.add(object.geometry);
      const ownMaterials = Array.isArray(object.material) ? object.material : [object.material];
      ownMaterials.filter(Boolean).forEach(material => materials.add(material));
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    resourceTextures.forEach(texture => texture.dispose());
    resourceTextures = [];
    parkFactory = parkScene = null;
    scene = null;
    camera = null;
    animateScene = null;
    sceneIndex = null;
  }

  function stop() {
    clearTimeout(motionTimer);motionTimer=0;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(fallbackStartTimer);fallbackStartTimer=0;
    previousTime = 0;
    frameInterval=33;slowFrames=0;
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

  function fallback(error, intentional=false) {
    failed = true;lastFailure=error?.message||'WebGL context lost';
    if(!scene && parkFactory){parkFactory.textures.forEach(texture=>texture.dispose());parkFactory=null;}
    disposeRenderer();
    showFallback();
    resume();scheduleRecovery();
    // The static park poster remains available through engine and media errors.
    window.dispatchEvent(new CustomEvent("jk:wallpaper-fallback", {detail: {index: requestedIndex}}));
    if (error&&!intentional) console.warn("JK: escena del parque no disponible; se conserva el vídeo o el póster.", error);
  }

  const constructors = [() => {
    const next = parkFactory.create();
    resourceTextures = parkFactory.textures;
    parkScene = next;
    return next;
  }];

  function render(time = performance.now()) {
    if (colorMode || pageSuspended || document.hidden || appOpen) return;
    updateWater(time);
    if (!renderer || !scene || !camera) { showFallback(); renderFallbackWater(); return; }
    try {
      animateScene?.(elapsed, { x: latestPointer.x, y: latestPointer.y,
        active: latestPointer.active, reduced: motionPreference.matches, dt: 1 / 30 });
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
    if ((!renderer && !fallbackLayer) || introOpen || colorMode || document.hidden || appOpen || pageSuspended) return;
    if(motionPreference.matches){resume();return;}
    if (!previousTime) previousTime = time;
    if (time - lastRendered >= 1000 / 30) {
      if(renderer&&lastRendered){
        frameInterval=frameInterval*.85+Math.min(500,time-lastRendered)*.15;
        slowFrames=frameInterval>100?slowFrames+1:Math.max(0,slowFrames-1);
        if(slowFrames>=10){
          if(qualityScale===1){qualityScale=.7;qualityReason='reduced-resolution';slowFrames=0;frameInterval=33;resize(false);}
          else {preferVideo=true;qualityReason='frame-budget';fallback(new Error('Background frame budget exceeded'),true);return;}
        }
      }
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

  // Some suspended compositors delay MediaQueryList change notifications. A
  // sleeping poster checks only that preference, without rendering or fetching.
  function watchMotionPreference(){
    if(motionTimer||colorMode||document.hidden||appOpen||pageSuspended||requestedIndex===null||!motionPreference.matches)return;
    motionTimer=setTimeout(()=>{motionTimer=0;if(!motionPreference.matches)resume();else watchMotionPreference();},2000);
  }
  function resume() {
    resumptions++;
    stop();
    if (colorMode || document.hidden || appOpen || pageSuspended) return;
    if (motionPreference.matches) {resetWater();watchMotionPreference();}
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

  function resize(draw = true) {
    const width = Math.max(1, window.innerWidth), height = Math.max(1, window.innerHeight);
    viewport.width = width; viewport.height = height;resizeFallbackWater();
    posterUrl=new URL('../img/fondos/fontana/'+(width/height<.9?'poster-mobile.webp?v=2026-12-22-depth':'poster.webp?v=2026-12-22-depth'),scriptUrl).href;
    if(fallbackVideo)fallbackVideo.style.objectPosition='50% 45%';
    if(fallbackLayer)fallbackLayer.style.backgroundPosition='50% 45%';
    if (!renderer) { if (draw && !document.hidden && !appOpen) render(); return; }
    const ratio = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(1200000 / (width * height))) * qualityScale;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const targetScale = Math.min(1, Math.sqrt(1200000 / (width * height * ratio * ratio)));
    renderTarget.setSize(Math.max(1, Math.round(width * ratio * targetScale)), Math.max(1, Math.round(height * ratio * targetScale)));
    waterMaterial.uniforms.resolution.value.set(width, height);
    parkScene?.resize(width,height);
    if (draw && !document.hidden && !appOpen) render();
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
    next.configureRenderer?.(renderer);
    sceneIndex = index;
    // Resize once, then let resume perform the single first draw. Repeating
    // three full warm-up draws is particularly expensive on software GPUs.
    resize(false);
    resume();
  }

  async function ensureRenderer() {
    if (renderer || loading || failed || colorMode || pageSuspended || appOpen || document.hidden || motionPreference.matches || navigator.connection?.saveData) return loading;
    loading = (async () => {
      try {
        // Always yield once, including cached-module restores, so the outer
        // loading assignment precedes finally clearing that pending promise.
        const engineUrl=new URL(threeUrl);if(retryCount)engineUrl.searchParams.set('jk-retry',String(retryCount));
        loadStage='engine';THREE = await (THREE || import(engineUrl.href));
        if (colorMode || pageSuspended || failed || appOpen || document.hidden) return;
        const parkModuleUrl=new URL(parkUrl);if(retryCount)parkModuleUrl.searchParams.set('jk-retry',String(retryCount));
        loadStage='park-code';const parkModule = await import(parkModuleUrl.href);
        loadStage='materials';parkFactory = await parkModule.loadFontanaPark(THREE);loadStage='renderer';
        if (colorMode || pageSuspended || appOpen || document.hidden || motionPreference.matches) {
          parkFactory.textures.forEach(texture=>texture.dispose());parkFactory=null;return;
        }
        const host = document.querySelector(".fondo-pantalla");
        if (!host) {parkFactory.textures.forEach(texture=>texture.dispose());parkFactory=null;return;}
        renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, powerPreference: "low-power"});
        const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
        const gpu=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):'';
        if(/swiftshader|llvmpipe|software rasterizer/i.test(gpu)){
          preferVideo=true;qualityReason='software-renderer';loadStage='video-selected';
          fallback(new Error('Software GPU: prefer the pre-rendered 3D loop'),true);return;
        }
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
        select(requestedIndex);loadStage='ready';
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
  motionPreference.addEventListener("change",()=>{motionChanges++;resume();});
  window.addEventListener("focus",resume);
  window.addEventListener("load",()=>{if(!colorMode&&requestedIndex!==null&&!renderer&&!loading)resume();},{once:true});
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
    get park(){return parkScene?.snapshot() ?? null;},
    get recovery(){return {retryCount,retryPending:Boolean(retryTimer),lastFailure,loadStage,loading:Boolean(loading),appOpen,introOpen,pageSuspended,requestedIndex,reduced:motionPreference.matches,motionChanges,resumptions};},
    get sceneIndex() { return sceneIndex; },
    get sceneName() { return sceneNames[sceneIndex??requestedIndex]??null; },
    get quality(){return {mode:colorMode?"color":motionPreference.matches||navigator.connection?.saveData?"poster":renderer?"3d":fallbackVideo?.getAttribute('src')&&!videoFailed?"video":"poster",reason:qualityReason,scale:qualityScale};},
    get status() { return colorMode?'color':motionPreference.matches||navigator.connection?.saveData?'poster':failed?'fallback':renderer?'ready':'waiting'; },
    get paused() { return introOpen || document.hidden || appOpen || pageSuspended || motionPreference.matches || Boolean(navigator.connection?.saveData) || colorMode || (!renderer&&(!fallbackVideo||fallbackVideo.paused)); },
    get drawCalls() { return renderer ? sceneDrawCalls + (ripples.some(source=>source.age<WATER_LIFE&&source.strength>0)?1:0) : 0; },
    get pointCount() { return scenePointCount; },
    get water() { return {
      enabled: !introOpen && !colorMode && !document.hidden && !appOpen && !pageSuspended && !motionPreference.matches,
      backend: renderer && renderTarget ? 'webgl' : fallbackLayer && !colorMode ? 'canvas' : 'none',
      activeRipples: ripples.filter(source => source.age < WATER_LIFE && source.strength > 0).length,
      fallbackPixels:fallbackCanvas?fallbackCanvas.width*fallbackCanvas.height:0,fallbackCopies,sourceCopies,
      media:!colorMode&&fallbackVideo?.getAttribute('src')?{format:videoFailed?'poster':'mp4',src:fallbackVideo.src,paused:fallbackVideo.paused,readyState:fallbackVideo.readyState}:null,
      radiusScale:WATER_RADIUS_SCALE,maxRadius:(18+WATER_LIFE*155)*WATER_RADIUS_SCALE,maxSources: WATER_SOURCES, maxAmplitude: WATER_PIXELS, renderCount: waterRenderCount, tapRipples,
      targetSize: renderTarget ? { width: renderTarget.width, height: renderTarget.height } : null,
      pointer: { x: waterPointer.x, y: waterPointer.y, active: latestPointer.active },
      sources: ripples.map(source => ({ ...source })),
    }; },
    dispose() { colorMode = true;clearTimeout(retryTimer);retryTimer=0; disposeRenderer(); resetWater(); if (fallbackLayer) { fallbackLayer.style.display = 'none'; fallbackLayer.style.backgroundImage = 'none';releaseFallbackMedia(); } },
  });
})();
