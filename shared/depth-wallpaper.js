/* Fontana: original 3D reconstruction, bounded animation and rendered media fallback. */
(() => {
  "use strict";

  const scriptUrl = document.currentScript?.src || new URL("shared/depth-wallpaper.js", document.baseURI).href;
  const threeUrl = new URL("../pages/paula/js/vendor/three.module.js", scriptUrl).href;
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sceneNames = ["fontana-park"];
  const parkUrl = new URL("fontana-park.js?v=2026-12-calm", scriptUrl).href;
  let parkFactory = null, parkScene = null, loadStage='idle';
  let preferVideo=Boolean(navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4||navigator.connection?.saveData),qualityReason=null,qualityScale=1,slowFrames=0,frameInterval=33;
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
  const mediaUrls={desktop:new URL('../img/fondos/fontana/fontana-park.mp4?v=2026-12-calm',scriptUrl).href,mobile:new URL('../img/fondos/fontana/fontana-park-mobile.mp4?v=2026-12-calm',scriptUrl).href};
  let posterUrl=new URL('../img/fondos/fontana/'+(innerWidth/innerHeight<.9?'poster-mobile.webp?v=2026-12-calm':'poster.webp?v=2026-12-calm'),scriptUrl).href;
  let fallbackLayer,fallbackVideo,playingPromise=null;
  let fallbackStartTimer=0,fallbackAllowed=false;
  let fallbackVideoIndex=null,videoFailed=false;
  let sceneDrawCalls=0,scenePointCount=0;
  const viewport={width:Math.max(1,innerWidth),height:Math.max(1,innerHeight)};
  // Input can wake delayed preference recovery, but never changes the image.
  window.addEventListener('pointermove',()=>{
    if(!introOpen&&!colorMode&&!appOpen&&!document.hidden&&!pageSuspended&&!motionPreference.matches&&!renderer&&!loading&&!failed&&requestedIndex!==null)void ensureRenderer();
  },{passive:true});
  // A blocked autoplay must still recover inside a real user gesture, without
  // allocating a pointer effect or restarting the scene.
  function retryAmbientVideo(event){
    if(!event.isTrusted||(event.type==='pointerdown'&&event.button!==0)||renderer||introOpen||colorMode||appOpen||document.hidden||pageSuspended||motionPreference.matches||navigator.connection?.saveData||videoFailed)return;
    if(fallbackVideo?.paused&&fallbackVideo.getAttribute('src'))showFallback();
  }
  window.addEventListener('pointerdown',retryAmbientVideo,{passive:true});
  window.addEventListener('keydown',retryAmbientVideo);

  function releaseFallbackMedia(){
    if(!fallbackVideo)return;
    fallbackVideo.pause();playingPromise=null;
    if(fallbackVideo.getAttribute('src')){fallbackVideo.removeAttribute('src');fallbackVideo.load();}
    fallbackVideoIndex=null;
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
    const shade=document.createElement('div');Object.assign(shade.style,{position:'absolute',inset:'0',background:'linear-gradient(#05122525,#02081645)',pointerEvents:'none'});
    const media=fallbackVideo;
    fallbackVideo.addEventListener('timeupdate',()=>{
      if(media.getAttribute('src')&&(motionPreference.matches||navigator.connection?.saveData))resume();
    });
    fallbackVideo.addEventListener('error',()=>{
      if(fallbackVideo!==media||!media.getAttribute('src'))return;
      videoFailed=true;fallbackVideo.pause();playingPromise=null;fallbackVideo.style.display='none';shade.style.display='none';
      fallbackLayer.style.backgroundImage=`linear-gradient(#05122525,#02081645),url("${posterUrl}")`;
    });
    fallbackLayer.append(fallbackVideo,shade);host.prepend(fallbackLayer);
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
      fallbackVideoIndex=mediaKey;videoFailed=false;playingPromise=null;fallbackVideo.style.display='block';
      fallbackLayer.lastElementChild.style.display='block';
      fallbackLayer.style.backgroundImage=`url("${posterUrl}")`;fallbackVideo.poster=posterUrl;fallbackVideo.src=mediaUrl;fallbackVideo.load();
    }
    if(introOpen||motionPreference.matches){fallbackVideo.pause();return;}
    if(!videoFailed&&fallbackVideo.paused&&!playingPromise){
      const pending=fallbackVideo.play();playingPromise=pending;
      pending?.then(()=>{if(playingPromise===pending)playingPromise=null;},()=>{if(playingPromise===pending)playingPromise=null;});
    }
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
    fallbackVideo?.pause();playingPromise=null;
  }

  function disposeRenderer() {
    stop();
    releaseScene();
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
    if (!renderer || !scene || !camera) { showFallback(); return; }
    try {
      animateScene?.(elapsed,{reduced:motionPreference.matches,dt:1/30});
      renderer.render(scene,camera);
      sceneDrawCalls=renderer.info.render.calls;scenePointCount=renderer.info.render.points;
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
    if(renderer)frame=requestAnimationFrame(tick);
    else previousTime=0;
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
    if (motionPreference.matches) {watchMotionPreference();}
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
    viewport.width = width; viewport.height = height;
    posterUrl=new URL('../img/fondos/fontana/'+(width/height<.9?'poster-mobile.webp?v=2026-12-calm':'poster.webp?v=2026-12-calm'),scriptUrl).href;
    if(fallbackVideo)fallbackVideo.style.objectPosition='50% 45%';
    if(fallbackLayer)fallbackLayer.style.backgroundPosition='50% 45%';
    if (!renderer) { if (draw && !document.hidden && !appOpen) render(); return; }
    const ratio = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(1200000 / (width * height))) * qualityScale;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    parkScene?.resize(width,height);
    if (draw && !document.hidden && !appOpen) render();
  }

  function select(index) {
    if (!renderer || index === sceneIndex) { resume(); return; }
    stop();
    releaseScene();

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
    if(preferVideo){qualityReason=qualityReason||"device-budget";loadStage="video-selected";fallback(new Error("Prefer the pre-rendered park on this device"),true);return;}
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
  window.addEventListener('jk:launch',()=>{introOpen=false;elapsed=0;previousTime=lastRendered=0;if(fallbackVideo?.readyState>=2)fallbackVideo.currentTime=0;resume();});
  window.addEventListener("resize", resize, {passive: true});
  motionPreference.addEventListener("change",()=>{motionChanges++;resume();});
  window.addEventListener("focus",resume);
  window.addEventListener("load",()=>{if(!colorMode&&requestedIndex!==null&&!renderer&&!loading)resume();},{once:true});
  window.addEventListener("pagehide", () => {
    pageSuspended = true;clearTimeout(retryTimer);retryTimer=0; disposeRenderer();
    releaseFallbackMedia();fallbackLayer?.remove();
    fallbackLayer=fallbackVideo=null;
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
    get drawCalls(){return renderer?sceneDrawCalls:0;},
    get pointCount(){return scenePointCount;},
    get water(){return {enabled:false,backend:'none',activeRipples:0,renderCount:0,tapRipples:0,targetSize:null,fallbackPixels:0,fallbackCopies:0,sourceCopies:0,
      media:!colorMode&&fallbackVideo?.getAttribute('src')?{format:videoFailed?'poster':'mp4',src:fallbackVideo.src,paused:fallbackVideo.paused,readyState:fallbackVideo.readyState}:null};},
    dispose() { colorMode = true;clearTimeout(retryTimer);retryTimer=0; disposeRenderer();  if (fallbackLayer) { fallbackLayer.style.display = 'none'; fallbackLayer.style.backgroundImage = 'none';releaseFallbackMedia(); } },
  });
})();
