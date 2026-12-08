/* One local WebGL surface for the seven native, accessible DOM controls. */
(() => {
  'use strict';
  const scriptUrl = document.currentScript?.src || new URL('shared/orb-surfaces.js', document.baseURI).href;
  const moduleUrl = new URL('../pages/paula/js/vendor/three.module.js', scriptUrl).href;
  const nodes = [document.querySelector('.boton_color'), ...document.querySelectorAll('.enlace'), document.querySelector('.red-instagram'), document.querySelector('.escenario')].filter(Boolean);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const resources = {geometries: new Set(), materials: new Set(), textures: new Set()};
  const pressed = new Set();
  let THREE, renderer, scene, camera, canvas, models = [];
  let latest = window.JKZeroGravity?.snapshot().bodies || [];
  let loading = null, failed = false, suspended = false, appOpen = false;
  let frame = 0, lastFrame = 0, lastPaint = -Infinity, elapsed = 0, angle = 0, dirty = true;
  let rotationSeconds = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rotation-speed')) || 7;
  let pointerX = 0, pointerY = 0, framesRendered = 0;

  const geometry = item => (resources.geometries.add(item), item);
  const material = item => (resources.materials.add(item), item);
  const texture = item => (resources.textures.add(item), item);
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  // Vector strokes become solid, bevelled metal tubes lying on the sphere.
  // They remain geometry at every size; no flat text planes or icon PNGs.
  const glyphs = {
    A: [[[0,0],[.5,1],[1,0]],[[.22,.42],[.78,.42]]],
    B: [[[0,0],[0,1],[.62,1],[.93,.85],[.93,.65],[.62,.51],[0,.51]],[[.62,.51],[1,.35],[1,.16],[.65,0],[0,0]]],
    C: [[[1,.84],[.76,1],[.24,1],[0,.77],[0,.22],[.24,0],[.76,0],[1,.17]]],
    D: [[[0,0],[0,1],[.56,1],[1,.73],[1,.27],[.56,0],[0,0]]],
    E: [[[1,1],[0,1],[0,0],[1,0]],[[0,.51],[.8,.51]]],
    F: [[[0,0],[0,1],[1,1]],[[0,.53],[.82,.53]]],
    G: [[[1,.83],[.77,1],[.23,1],[0,.76],[0,.24],[.23,0],[.8,0],[1,.2],[1,.49],[.58,.49]]],
    J: [[[0,1],[1,1],[1,.23],[.77,0],[.23,0],[0,.23],[0,.36]]],
    K: [[[0,0],[0,1]],[[1,1],[0,.44],[1,0]]],
    L: [[[0,1],[0,0],[1,0]]],
    O: [[[.23,0],[0,.23],[0,.77],[.23,1],[.77,1],[1,.77],[1,.23],[.77,0],[.23,0]]],
    P: [[[0,0],[0,1],[.7,1],[1,.8],[1,.61],[.7,.43],[0,.43]]],
    R: [[[0,0],[0,1],[.7,1],[1,.8],[1,.64],[.7,.47],[0,.47]],[[.55,.47],[1,0]]],
    S: [[[1,.83],[.77,1],[.23,1],[0,.79],[.07,.59],[.88,.4],[1,.2],[.77,0],[.23,0],[0,.17]]],
    T: [[[0,1],[1,1]],[[.5,1],[.5,0]]],
    U: [[[0,1],[0,.24],[.24,0],[.76,0],[1,.24],[1,1]]],
  };

  function onSphere(x, y, lift = 0) {
    // Cap decorations before the silhouette so letters never face away.
    const z = Math.sqrt(Math.max(0.05, 1 - x * x - y * y));
    return new THREE.Vector3(x, y, z).multiplyScalar(1 + lift);
  }

  function mergeParts(parts) {
    const positions = [], normals = [];
    for (const original of parts) {
      const part = original.index ? original.toNonIndexed() : original;
      positions.push(...part.attributes.position.array);
      normals.push(...part.attributes.normal.array);
      if (part !== original) part.dispose();
      original.dispose();
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    result.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    return geometry(result);
  }

  function pathsGeometry(paths, thickness, lift = 0.035, smooth = false) {
    const parts = paths.map(path => {
      const points = path.map(([x,y]) => onSphere(x, y, lift));
      const curve = smooth ? new THREE.CatmullRomCurve3(points) : new THREE.CurvePath();
      if (!smooth) for (let index = 1; index < points.length; index++) curve.add(new THREE.LineCurve3(points[index-1], points[index]));
      return new THREE.TubeGeometry(curve, Math.max(12, path.length * 5), thickness, 6, false);
    });
    return mergeParts(parts);
  }

  function textPaths(text, width, height, centerY) {
    const characterWidth = width / (text.length * 1.28 - 0.28);
    const paths = [];
    [...text].forEach((letter, index) => {
      for (const path of glyphs[letter] || []) paths.push(path.map(([x,y]) => [
        -width / 2 + characterWidth * (index * 1.28 + x), centerY + (y - 0.5) * height,
      ]));
    });
    return paths;
  }

  function raisedPaths(group, paths, thickness, top, shadow, smooth = false) {
    const inset = new THREE.Mesh(pathsGeometry(paths, thickness * 1.5, 0.018, smooth), shadow);
    const lettering = new THREE.Mesh(pathsGeometry(paths, thickness, 0.05, smooth), top);
    group.add(inset, lettering);
  }

  function swirlRibbon(rotation) {
    const positions = [], indices = [], samples = 54, sides = 8;
    for (let index = 0; index <= samples; index++) {
      const t = index / samples;
      const phi = rotation + t * Math.PI * 1.35;
      const radius = 0.9 - Math.sin(t * Math.PI) * 0.23;
      const center = onSphere(Math.cos(phi) * radius, Math.sin(phi) * radius, 0.016);
      const radial = center.clone().normalize();
      const tangent = new THREE.Vector3(-Math.sin(phi), Math.cos(phi), 0).normalize();
      const lateral = new THREE.Vector3().crossVectors(tangent, radial).normalize();
      const width = 0.005 + Math.sin(t * Math.PI) ** 0.85 * 0.102;
      for (let side = 0; side < sides; side++) {
        const theta = side / sides * Math.PI * 2;
        const vertex = center.clone().addScaledVector(lateral, Math.cos(theta) * width).addScaledVector(radial, Math.sin(theta) * 0.025);
        positions.push(vertex.x, vertex.y, vertex.z);
      }
      if (index < samples) for (let side = 0; side < sides; side++) {
        const a = index * sides + side, b = index * sides + (side + 1) % sides;
        const c = a + sides, d = b + sides;
        indices.push(a,b,c,b,d,c);
      }
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    result.setIndex(indices);
    result.computeVertexNormals();
    return result;
  }

  function environment() {
    const faces = Array.from({length: 6}, (_, face) => {
      const image = document.createElement('canvas');
      image.width = image.height = 128;
      const context = image.getContext('2d');
      const gradient = context.createLinearGradient(0,0,128,128);
      gradient.addColorStop(0, '#263b66');
      gradient.addColorStop(.38, face % 2 ? '#e9f3ff' : '#8baddc');
      gradient.addColorStop(.53, '#283c65');
      gradient.addColorStop(1, '#080d21');
      context.fillStyle = gradient; context.fillRect(0,0,128,128);
      context.fillStyle = '#f0f8ff'; context.fillRect(13 + face * 3, 8, 8, 79);
      context.fillStyle = '#c4daff'; context.fillRect(5, 102, 118, 5);
      context.fillStyle = '#5f85b6'; context.fillRect(92, 20, 4, 58);
      return image;
    });
    const result = texture(new THREE.CubeTexture(faces));
    result.colorSpace = THREE.SRGBColorSpace;
    result.needsUpdate = true;
    return result;
  }

  function shadowTexture() {
    const image = document.createElement('canvas'); image.width = image.height = 64;
    const context = image.getContext('2d');
    const gradient = context.createRadialGradient(32,32,5,32,32,32);
    gradient.addColorStop(0,'rgba(0,5,18,.75)'); gradient.addColorStop(.6,'rgba(0,5,18,.24)'); gradient.addColorStop(1,'rgba(0,5,18,0)');
    context.fillStyle = gradient; context.fillRect(0,0,64,64);
    return texture(new THREE.CanvasTexture(image));
  }

  function yinMaterial() {
    const result = material(new THREE.MeshPhysicalMaterial({color: '#d9eaff', metalness: 0.65, roughness: 0.21, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.8}));
    result.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrbPosition;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrbPosition = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrbPosition;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 p = normalize(vOrbPosition).xy;
        float aa = max(fwidth(p.x), fwidth(p.y)) * 1.2;
        float dark = smoothstep(-aa, aa, p.x);
        float upper = 1.0 - smoothstep(.5-aa,.5+aa,length(p-vec2(0.,.5)));
        float lower = 1.0 - smoothstep(.5-aa,.5+aa,length(p-vec2(0.,-.5)));
        dark = mix(dark,0.0,upper);
        dark = mix(dark,1.0,lower);
        dark = mix(dark,1.0,1.0-smoothstep(.145-aa,.145+aa,length(p-vec2(0.,.5))));
        dark = mix(dark,0.0,1.0-smoothstep(.145-aa,.145+aa,length(p-vec2(0.,-.5))));
        diffuseColor.rgb *= mix(vec3(.91,.95,1.),vec3(.008,.017,.035),dark);
      `);
    };
    result.customProgramCacheKey = () => 'jk-spherical-yin-v1';
    return result;
  }

  function buildModels() {
    const sphere = geometry(new THREE.SphereGeometry(1,48,32));
    const rim = geometry(new THREE.TorusGeometry(0.995,0.012,6,96));
    const ribbons = mergeParts([0,Math.PI*2/3,Math.PI*4/3].map(swirlRibbon));
    const platinum = material(new THREE.MeshPhysicalMaterial({color: '#e7f0ff', metalness: 0.72, roughness: 0.24, clearcoat: 1, envMapIntensity: .72}));
    const ink = material(new THREE.MeshStandardMaterial({color: '#081428', metalness: .5, roughness: .4, envMapIntensity: .26}));
    const rimMaterial = material(new THREE.MeshStandardMaterial({color: '#afc5e8', metalness: 1, roughness: .12}));
    const shadowMaterial = material(new THREE.MeshBasicMaterial({map: shadowTexture(), transparent: true, opacity: .55, depthWrite: false}));
    const shadowGeometry = geometry(new THREE.PlaneGeometry(2.7,2.7));
    models = nodes.map((node,index) => {
      const root = new THREE.Group(), sculpture = new THREE.Group();
      const coreMaterial = index === nodes.length - 1 ? yinMaterial() : material(new THREE.MeshPhysicalMaterial({
        color: '#87a9df', metalness: .82, roughness: .2, clearcoat: 1, clearcoatRoughness: .13, envMapIntensity: 1.05,
      }));
      const core = new THREE.Mesh(sphere,coreMaterial);
      sculpture.add(core);
      const bevel = new THREE.Mesh(rim,rimMaterial); bevel.position.z = 0.09; sculpture.add(bevel);
      if (index >= 1 && index <= 4) {
        const flowing = new THREE.Mesh(ribbons,platinum);
        sculpture.add(flowing);
        if (index === 1) {
          raisedPaths(sculpture,textPaths('LBD',.92,.39,.2),.025,platinum,ink);
          raisedPaths(sculpture,textPaths('SEGUROS',1.43,.28,-.28),.016,platinum,ink);
        } else {
          const word = ['', '', 'PACA','FCT','JK'][index];
          raisedPaths(sculpture,textPaths(word,1.3,index === 4 ? .65 : .46,0),.032,platinum,ink);
        }
      } else if (index === 0) {
        // 光: six solid calligraphic strokes, following the curved shell.
        const kanji = [
          [[0,.68],[0,.12]], [[-.47,.51],[-.25,.23]], [[.48,.53],[.23,.25]],
          [[-.6,.08],[.6,.08]], [[-.2,.05],[-.27,-.28],[-.53,-.58]],
          [[.2,.05],[.2,-.45],[.3,-.56],[.57,-.56],[.63,-.33]],
        ];
        raisedPaths(sculpture,kanji,.046,platinum,ink);
      } else if (index === 5) {
        const cameraOutline = [];
        for (let corner = 0; corner < 4; corner++) {
          const [centerX,centerY] = [[.35,.35],[-.35,.35],[-.35,-.35],[.35,-.35]][corner];
          const start = corner*Math.PI/2;
          for (let step = 0; step <= 8; step++) {
            const phi = start + step/8*Math.PI/2;
            cameraOutline.push([centerX+Math.cos(phi)*.17,centerY+Math.sin(phi)*.17]);
          }
        }
        cameraOutline.push(cameraOutline[0]);
        const lens = Array.from({length:33},(_,point)=>[Math.cos(point/32*Math.PI*2)*.235,Math.sin(point/32*Math.PI*2)*.235]);
        const dot = Array.from({length:17},(_,point)=>[.29+Math.cos(point/16*Math.PI*2)*.035,.29+Math.sin(point/16*Math.PI*2)*.035]);
        raisedPaths(sculpture,[cameraOutline,lens,dot],.042,platinum,ink,true);
      } else {
        const seam = [];
        for (let point=0;point<=80;point++) {
          const y = -0.99+point/80*1.98;
          seam.push([(y>=0?1:-1)*Math.sqrt(Math.max(0,.25-(Math.abs(y)-.5)**2)),y]);
        }
        sculpture.add(new THREE.Mesh(pathsGeometry([seam],.008,.006),rimMaterial));
      }
      const shadow = new THREE.Mesh(shadowGeometry,shadowMaterial);
      shadow.position.set(.13,-.17,-1.15);
      root.add(shadow,sculpture);
      scene.add(root);
      return {root,sculpture,coreMaterial,node,hue: null,flash:0,impact:0,impactX:0,impactY:0};
    });
  }

  function updateModels(dt) {
    const width = innerWidth, height = innerHeight;
    models.forEach((model,index) => {
      const body = latest[index]; if (!body) return;
      const held = body.held || pressed.has(model.node);
      model.impact = Math.max(0,model.impact-dt*3);
      model.root.position.set(body.x-width/2,height/2-body.y,index*.02);
      model.root.scale.setScalar(body.r);
      model.sculpture.scale.set((held?1.012:1)-Math.abs(model.impactX)*model.impact*.018,(held?.976:1)-Math.abs(model.impactY)*model.impact*.018,held?1.018:1);
      model.sculpture.rotation.y = index === nodes.length-1 ? 0 : Math.sin(elapsed*.22+index)*.055+pointerX*.045;
      model.sculpture.rotation.x = index === nodes.length-1 ? 0 : Math.cos(elapsed*.18+index)*.035-pointerY*.035;
      if (index === nodes.length-1) model.sculpture.rotation.z = angle;
      if (model.hue !== body.hue && index !== nodes.length-1) {
        model.coreMaterial.color.setHSL((body.hue??200)/360,.39,.46);
        model.hue = body.hue;
      }
      model.flash = Math.max(0,model.flash-dt*2);
      model.coreMaterial.emissive.setHSL((body.hue??200)/360,.65,.1);
      model.coreMaterial.emissiveIntensity = model.flash*.8;
    });
    scene.environmentRotation.y = Math.sin(elapsed*.09)*.17+pointerX*.07;
  }

  function render(dt=0) {
    if (!renderer || !scene || !latest.length || !available()) return;
    try {
      updateModels(dt);
      renderer.render(scene,camera);
      framesRendered++;
      canvas.hidden = false;
      canvas.style.display = 'block';
      document.body.classList.add('orb-surfaces-ready');
      dirty = false;
    } catch(error) { fallback(error); }
  }
  function available() { return !document.hidden && !suspended && !appOpen; }
  function stop() { if(frame)cancelAnimationFrame(frame);frame=0;lastFrame=0; }
  function tick(now) {
    frame=0;
    if(!renderer||!available())return;
    if(now-lastPaint>=1000/30) {
      const dt = lastFrame ? Math.min(.1,(now-lastFrame)/1000) : 0;
      lastFrame=now;lastPaint=now;
      if(!reduced.matches){elapsed+=dt;angle-=dt*Math.PI*2/rotationSeconds;}
      render(dt);
    }
    if(renderer&&(!reduced.matches||dirty))frame=requestAnimationFrame(tick);
  }
  function schedule() {
    if(!renderer||!available()||frame||(reduced.matches&&!dirty))return;
    frame=requestAnimationFrame(tick);
  }
  function resize() {
    if(!renderer)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));
    renderer.setSize(innerWidth,innerHeight,false);
    camera.left=-innerWidth/2;camera.right=innerWidth/2;camera.top=innerHeight/2;camera.bottom=-innerHeight/2;
    camera.updateProjectionMatrix();dirty=true;schedule();
  }
  function dispose() {
    stop();
    document.body.classList.remove('orb-surfaces-ready');
    resources.geometries.forEach(item=>item.dispose());
    resources.materials.forEach(item=>item.dispose());
    resources.textures.forEach(item=>item.dispose());
    Object.values(resources).forEach(set=>set.clear());
    renderer?.dispose();canvas?.remove();
    renderer=scene=camera=canvas=null;models=[];
  }
  function fallback(error) {
    failed=true;dispose();
    window.dispatchEvent(new CustomEvent('jk:orb-surfaces-fallback'));
    if(error)console.warn('JK: se conservan los controles originales sin WebGL.',error);
  }
  async function initialize() {
    if(renderer||loading||failed||!available())return loading;
    loading=(async()=>{
      try{
        THREE ||= await import(moduleUrl);
        if(failed||!available())return;
        renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
        renderer.outputColorSpace=THREE.SRGBColorSpace;
        renderer.toneMapping=THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.05;
        renderer.setClearColor(0x000000,0);
        canvas=renderer.domElement;canvas.className='orb-surfaces-canvas';canvas.hidden=true;
        canvas.setAttribute('aria-hidden','true');canvas.style.display='none';
        canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback();},{once:true});
        document.body.append(canvas);
        scene=new THREE.Scene();scene.environment=environment();
        camera=new THREE.OrthographicCamera(-innerWidth/2,innerWidth/2,innerHeight/2,-innerHeight/2,.1,4000);camera.position.z=1000;
        scene.add(new THREE.AmbientLight('#b6cbed',1.25));
        const key=new THREE.DirectionalLight('#e5f3ff',3.2);key.position.set(-400,600,1000);scene.add(key);
        const rim=new THREE.DirectionalLight('#79baff',1.8);rim.position.set(600,-100,700);scene.add(rim);
        buildModels();resize();render();schedule();
      }catch(error){fallback(error);}finally{loading=null;}
    })();
    return loading;
  }

  window.addEventListener('jk:orbs-painted',event=>{
    let changed=false;
    if(Array.isArray(event.detail?.bodies)){
      const next=event.detail.bodies;
      changed=next.length!==latest.length||next.some((body,index)=>{
        const old=latest[index];return !old||Math.abs(body.x-old.x)>.001||Math.abs(body.y-old.y)>.001||body.r!==old.r||body.hue!==old.hue||body.held!==old.held;
      });
      latest=next;
    }
    const seconds=Number.parseFloat(event.detail?.rotationSeconds);
    if(Number.isFinite(seconds)&&seconds>0)rotationSeconds=Math.max(.25,seconds);
    dirty=dirty||changed;if(renderer)schedule();else void initialize();
  });
  window.addEventListener('jk:rotation',event=>{
    const seconds=Number.parseFloat(event.detail?.seconds);if(Number.isFinite(seconds)&&seconds>0)rotationSeconds=Math.max(.25,seconds);
    dirty=true;schedule();
  });
  window.addEventListener('jk:orb-command',()=>{models.forEach(model=>{model.flash=reduced.matches?0:1;});dirty=true;schedule();});
  window.addEventListener('jk:orb-impact',event=>{
    const index=latest.findIndex(body=>body.id===event.detail?.id);
    const model=models[index];if(!model)return;
    model.flash=reduced.matches?0:.55;model.impact=reduced.matches?0:1;
    model.impactX=Number(event.detail?.normal?.x)||0;model.impactY=Number(event.detail?.normal?.y)||0;
    dirty=true;schedule();
  });
  window.addEventListener('jk:app-focus',event=>{appOpen=Boolean(event.detail?.open);if(appOpen)stop();else{dirty=true;void initialize();schedule();}});
  document.addEventListener('pointermove',event=>{pointerX=clamp(event.clientX/innerWidth*2-1,-1,1);pointerY=clamp(event.clientY/innerHeight*2-1,-1,1);},{passive:true});
  document.addEventListener('pointerdown',event=>{
    const node=event.target instanceof Element?event.target.closest('.boton_color,.enlace,.red-instagram,.escenario'):null;
    if(!nodes.includes(node)||event.button!==0||node.disabled)return;
    pressed.add(node);dirty=true;schedule();
  },true);
  function releasePress(){pressed.clear();dirty=true;schedule();}
  document.addEventListener('pointerup',releasePress,true);document.addEventListener('pointercancel',releasePress,true);
  window.addEventListener('blur',releasePress);
  nodes.forEach((node,index)=>node.addEventListener('click',event=>{if(!event.defaultPrevented&&models[index]){models[index].flash=reduced.matches?0:1;dirty=true;schedule();}},true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pressed.clear();stop();}else{dirty=true;void initialize();schedule();}});
  window.addEventListener('resize',resize,{passive:true});
  reduced.addEventListener('change',()=>{stop();dirty=true;schedule();});
  window.addEventListener('pagehide',()=>{suspended=true;pressed.clear();dispose();});
  window.addEventListener('pageshow',event=>{suspended=false;if(event.persisted){failed=false;dirty=true;void initialize();}});
  window.JKOrbSurfaces=Object.freeze({get status(){return failed?'fallback':renderer?'ready':'waiting';},snapshot:()=>({status:failed?'fallback':renderer?'ready':'waiting',models:models.length,drawCalls:renderer?.info.render.calls||0,triangles:renderer?.info.render.triangles||0,framesRendered,paused:!available()||reduced.matches,pixelRatio:renderer?.getPixelRatio()||0}),dispose:()=>{failed=true;dispose();}});
  void initialize();
})();
