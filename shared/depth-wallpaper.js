/* Procedural, local-only counterparts of the five original JK GIF wallpapers. */
(() => {
  "use strict";

  const scriptUrl = document.currentScript?.src || new URL("shared/depth-wallpaper.js", document.baseURI).href;
  const threeUrl = new URL("../pages/paula/js/vendor/three.module.js", scriptUrl).href;
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sceneNames = ["violet-bonsai", "spiral-galaxy", "night-drive", "liquid-chrome", "neon-crystals"];
  let THREE, renderer, canvas, scene, camera, animateScene;
  let sceneIndex = null, requestedIndex = null, colorMode = true;
  let frame = 0, previousTime = 0, elapsed = 0, lastRendered = 0;
  let appOpen = false, pageSuspended = false, failed = false, loading = null;
  let resourceTextures = [];
  let renderTarget, waterScene, waterCamera, waterMaterial, waterGeometry;
  let fallbackLayer, fallbackSvg, fallbackImage, fallbackDisplacement;
  let sceneDrawCalls = 0, scenePointCount = 0, waterRenderCount = 0;
  const WATER_SOURCES = 4, WATER_LIFE = 1.05, WATER_PIXELS = 7;
  const viewport = { width: Math.max(1, innerWidth), height: Math.max(1, innerHeight) };
  const latestPointer = { x: .5, y: .5, active: false, sequence: 0 };
  const waterPointer = { x: .5, y: .5, tracking: false, sequence: 0 };
  const ripples = Array.from({ length: WATER_SOURCES }, () => ({ x: .5, y: .5, age: WATER_LIFE + 1, strength: 0 }));
  let waterPreviousTime = 0, waterClock = 0, nextRipple = 0, lastRippleTime = -1;
  let lastRippleX = .5, lastRippleY = .5;

  // Input publishes the latest point and wakes a sleeping GIF fallback.
  // Smoothing, emission and drawing stay in the bounded 30 Hz render loop.
  window.addEventListener('pointermove', event => {
    latestPointer.x = Math.max(0, Math.min(1, event.clientX / viewport.width));
    latestPointer.y = Math.max(0, Math.min(1, event.clientY / viewport.height));
    latestPointer.active = !colorMode && !appOpen && !document.hidden && !pageSuspended && !motionPreference.matches;
    latestPointer.sequence++;
    if (latestPointer.active && !renderer && fallbackLayer && !frame) frame = requestAnimationFrame(tick);
  }, { passive: true });
  window.addEventListener('pointerout', event => {
    if (!event.relatedTarget) { latestPointer.active = false; latestPointer.sequence++; }
  }, { passive: true });
  window.addEventListener('pointercancel', () => { latestPointer.active = false; latestPointer.sequence++; }, { passive: true });

  function resetWater() {
    for (const ripple of ripples) { ripple.age = WATER_LIFE + 1; ripple.strength = 0; }
    waterPreviousTime = 0;
    waterPointer.tracking = false;
    waterPointer.sequence = latestPointer.sequence;
    latestPointer.active = false;
    if (fallbackLayer) fallbackLayer.style.filter = 'none';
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
      if ((!waterPointer.tracking || distance >= 9) && waterClock - lastRippleTime >= .075) {
        const ripple = ripples[nextRipple];
        ripple.x = waterPointer.x; ripple.y = waterPointer.y; ripple.age = 0;
        ripple.strength = Math.max(.55, Math.min(1, distance / 30));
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
      depthBuffer: true, stencilBuffer: false,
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
          for (int i = 0; i < ${WATER_SOURCES}; i++) {
            vec4 source = sources[i];
            float life = clamp(1.0 - source.z / ${WATER_LIFE.toFixed(2)}, 0.0, 1.0);
            vec2 delta = pixel - vec2(source.x, 1.0 - source.y) * resolution;
            float distance = length(delta);
            float band = distance - (18.0 + source.z * 155.0);
            float envelope = exp(-band * band / 440.0) * life * life * source.w;
            float wave = sin(band * 0.16) * envelope;
            offset += delta / max(distance, 1.0) * wave * 6.0;
          }
          offset *= min(1.0, ${WATER_PIXELS.toFixed(1)} / max(length(offset), 0.001));
          vec2 sampleUv = clamp(screenUv + offset / resolution, vec2(0.001), vec2(0.999));
          gl_FragColor = vec4(texture2D(sceneTexture, sampleUv).rgb, 1.0);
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

  function ensureFallbackLayer() {
    if (fallbackLayer) return;
    const host = document.querySelector('.fondo-pantalla');
    if (!host) return;
    fallbackLayer = document.createElement('div');
    fallbackLayer.className = 'depth-gif-water';
    fallbackLayer.setAttribute('aria-hidden', 'true');
    Object.assign(fallbackLayer.style, { position: 'absolute', inset: '-8px', pointerEvents: 'none', display: 'none', backgroundImage: 'none', backgroundPosition: 'center', backgroundSize: 'cover' });
    host.prepend(fallbackLayer);
    const ns = 'http://www.w3.org/2000/svg';
    const node = (tag, attributes) => {
      const element = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attributes || {})) element.setAttribute(key, value);
      return element;
    };
    fallbackSvg = node('svg', { width: '0', height: '0', 'aria-hidden': 'true' });
    Object.assign(fallbackSvg.style, { position: 'absolute', pointerEvents: 'none', overflow: 'hidden' });
    const defs = node('defs');
    const filter = node('filter', { id: 'jk-background-water', x: '-2%', y: '-2%', width: '104%', height: '104%', 'color-interpolation-filters': 'sRGB' });
    filter.append(node('feTurbulence', { type: 'fractalNoise', baseFrequency: '.012', numOctaves: '1', seed: '17', result: 'noise' }));
    fallbackImage = node('feImage', { preserveAspectRatio: 'none', result: 'mask' });
    filter.append(fallbackImage);
    filter.append(node('feComposite', { in: 'noise', in2: 'mask', operator: 'in', result: 'localNoise' }));
    filter.append(node('feFlood', { 'flood-color': '#808080', result: 'neutral' }));
    filter.append(node('feComposite', { in: 'localNoise', in2: 'neutral', operator: 'over', result: 'water' }));
    fallbackDisplacement = node('feDisplacementMap', { in: 'SourceGraphic', in2: 'water', scale: String(WATER_PIXELS * 2), xChannelSelector: 'R', yChannelSelector: 'G' });
    filter.append(fallbackDisplacement); defs.append(filter); fallbackSvg.append(defs); host.prepend(fallbackSvg);
  }

  function showFallback() {
    ensureFallbackLayer();
    if (fallbackLayer) {
      const visible = !colorMode && !renderer;
      fallbackLayer.style.display = visible ? 'block' : 'none';
      fallbackLayer.style.backgroundImage = visible ? 'linear-gradient(#05122545, #02081670), var(--gif-fondo)' : 'none';
      if (!visible) fallbackLayer.style.filter = 'none';
    }
  }

  function renderFallbackWater() {
    if (!fallbackLayer || !fallbackImage) return;
    const active = ripples.filter(ripple => ripple.age < WATER_LIFE && ripple.strength > 0);
    if (!active.length || motionPreference.matches) { fallbackLayer.style.filter = 'none'; return; }
    let definitions = '', circles = '';
    active.forEach((ripple, index) => {
      const radius = 18 + ripple.age * 155, extent = radius + 24;
      const fade = (1 - ripple.age / WATER_LIFE) ** 2 * ripple.strength;
      const stop = value => Math.max(0, Math.min(1, value / extent)).toFixed(3);
      definitions += `<radialGradient id="r${index}"><stop offset="${stop(radius - 24)}" stop-color="white" stop-opacity="0"/><stop offset="${stop(radius)}" stop-color="white" stop-opacity="${fade.toFixed(3)}"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>`;
      circles += `<circle cx="${(ripple.x * viewport.width).toFixed(1)}" cy="${(ripple.y * viewport.height).toFixed(1)}" r="${extent.toFixed(1)}" fill="url(#r${index})"/>`;
    });
    const image = `<svg xmlns="http://www.w3.org/2000/svg" width="${viewport.width}" height="${viewport.height}" viewBox="0 0 ${viewport.width} ${viewport.height}"><defs>${definitions}</defs>${circles}</svg>`;
    fallbackImage.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(image)}`);
    fallbackLayer.style.filter = 'url(#jk-background-water)';
    waterRenderCount++;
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
    if (fallbackLayer) fallbackLayer.style.filter = 'none';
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
    failed = true;
    disposeRenderer();
    showFallback();
    resume();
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

  function makeBonsai() {
    const result = baseScene("#060626", 44);
    const {scene: world, camera: view} = result;
    world.fog = new THREE.FogExp2("#08042b", 0.038);
    world.add(new THREE.AmbientLight("#7b38f0", 2.1));
    const key = new THREE.DirectionalLight("#91a2ff", 4);
    key.position.set(-5, 9, 5);
    world.add(key);
    const rim = new THREE.PointLight("#e336ff", 95, 24, 2);
    rim.position.set(3, 4, -3);
    world.add(rim);
    const tree = new THREE.Group();
    const bark = standard("#35205f", {metalness: 0.58, roughness: 0.42});
    const leafMaterials = ["#5938c7", "#9345ec", "#b05af9", "#7564ef"].map(color =>
      standard(color, {emissive: color, emissiveIntensity: 0.38, metalness: 0.16, roughness: 0.8}));
    const leaves = new THREE.IcosahedronGeometry(1, 1);
    const random = randomGenerator(305);
    const tips = [];
    function branch(start, direction, length, radius, depth) {
      const end = start.clone().add(direction.clone().multiplyScalar(length));
      const piece = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius, length, 7), bark);
      piece.position.copy(start).add(end).multiplyScalar(0.5);
      piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      tree.add(piece);
      if (depth === 0) { tips.push(end); return; }
      const branches = depth === 3 ? 3 : 2;
      for (let i = 0; i < branches; i++) {
        const angle = i / branches * Math.PI * 2 + random() * 1.1;
        const nextDirection = new THREE.Vector3(
          direction.x * 0.25 + Math.cos(angle) * 0.8,
          0.25 + random() * 0.5,
          direction.z * 0.25 + Math.sin(angle) * 0.8,
        ).normalize();
        branch(end, nextDirection, length * (0.62 + random() * 0.15), radius * 0.55, depth - 1);
      }
    }
    branch(new THREE.Vector3(0, -3.5, 0), new THREE.Vector3(-0.18, 1, 0.08).normalize(), 3.5, 0.38, 3);
    const needles = [];
    tips.forEach((tip, index) => {
      for (let j = 0; j < 3; j++) {
        const foliage = new THREE.Mesh(leaves, leafMaterials[(index + j) % leafMaterials.length]);
        foliage.position.copy(tip).add(new THREE.Vector3((random() - 0.5) * 1.1, random() * 0.4, (random() - 0.5) * 1.1));
        foliage.scale.set(0.65 + random() * 0.55, 0.22 + random() * 0.15, 0.55 + random() * 0.55);
        foliage.rotation.set(random(), random() * Math.PI, random() * 0.3);
        tree.add(foliage);
        for (let needle = 0; needle < 24; needle++) {
          const angle = random() * Math.PI * 2;
          const radius = random() * 0.65;
          const x = foliage.position.x + Math.cos(angle) * radius;
          const z = foliage.position.z + Math.sin(angle) * radius;
          const y = foliage.position.y + 0.08;
          needles.push(x, y, z, x + Math.cos(angle) * 0.25, y + 0.22 + random() * 0.25, z + Math.sin(angle) * 0.25);
        }
      }
    });
    const needleGeometry = new THREE.BufferGeometry();
    needleGeometry.setAttribute("position", new THREE.Float32BufferAttribute(needles, 3));
    tree.add(new THREE.LineSegments(needleGeometry, new THREE.LineBasicMaterial({color: "#bd7bff", transparent: true, opacity: 0.53})));
    world.add(tree);
    const positions = [], colors = [];
    for (let i = 0; i < 160; i++) {
      positions.push((random() - 0.5) * 20, (random() - 0.5) * 13, (random() - 0.5) * 15);
      colors.push(0.4 + random() * 0.4, 0.12 + random() * 0.3, 1);
    }
    const spores = pointCloud(positions, colors, 0.11, 0.65);
    world.add(spores);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(25, 32), standard("#080923", {metalness: 0.85, roughness: 0.2}));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -3.55;
    world.add(ground);
    result.animate = time => {
      view.position.set(Math.sin(time * 0.075) * 3.2, 1.4 + Math.sin(time * 0.11) * 0.35, 15.3);
      view.lookAt(0, 0.5, 0);
      tree.rotation.y = Math.sin(time * 0.09) * 0.11;
      spores.rotation.y = time * 0.018;
      spores.position.y = Math.sin(time * 0.3) * 0.22;
    };
    return result;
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
    for (let i = 0; i < 35; i++) {
      stars.push((random() - 0.5) * 45, (random() - 0.5) * 24, (random() - 0.5) * 35);
      starColors.push(0.2, 0.45, 0.8);
    }
    world.add(pointCloud(stars, starColors, 0.1, 0.7));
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
      view.position.set(Math.sin(time * 0.18) * 0.14, 1.75 + Math.sin(time * 1.3) * 0.02, 8);
      view.lookAt(Math.sin(time * 0.1) * 0.5, 2.0, -45);
    };
    return result;
  }

  function makeLiquid() {
    const result = baseScene("#0b0218", 45);
    const {scene: world, camera: view} = result;
    world.environment = studioEnvironment();
    world.fog = new THREE.FogExp2("#11041f", 0.045);
    world.add(new THREE.AmbientLight("#381c5a", 1.3));
    const lights = [["#e531ff", -7, 5, 1, 280], ["#7159ff", 5, 5, -5, 320], ["#ffe1ff", 2, 7, 4, 190]];
    lights.forEach(([color, x, y, z, intensity]) => {
      const light = new THREE.PointLight(color, intensity, 35, 2);
      light.position.set(x, y, z);
      world.add(light);
    });
    const geometry = new THREE.PlaneGeometry(28, 25, 52, 46);
    geometry.rotateX(-Math.PI / 2);
    const chrome = new THREE.Mesh(geometry, standard("#b49cc8", {metalness: 0.92, roughness: 0.16, envMapIntensity: 1.25}));
    world.add(chrome);
    const positions = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const seedPositions = new Float32Array(positions.array);
    result.animate = time => {
      for (let i = 0; i < positions.count; i++) {
        const x = seedPositions[i * 3], z = seedPositions[i * 3 + 2];
        const a = x * 1.15 + time * .32, b = z * .83 - time * .23, c = x * .46 + z * .7 + time * .18;
        const sinA = Math.sin(a), cosA = Math.cos(a), sinB = Math.sin(b), cosB = Math.cos(b), cosC = Math.cos(c);
        positions.setY(i, sinA * cosB * .64 + Math.sin(c) * .75);
        const dx = cosA * 1.15 * cosB * .64 + cosC * .46 * .75;
        const dz = -sinA * sinB * .83 * .64 + cosC * .7 * .75;
        const inverse = 1 / Math.hypot(dx, 1, dz);
        normals.setXYZ(i, -dx * inverse, inverse, -dz * inverse);
      }
      positions.needsUpdate = true;
      normals.needsUpdate = true;
      view.position.set(Math.sin(time * 0.08) * 2, 7.5, 9);
      view.lookAt(0, -0.3, -4);
    };
    return result;
  }

  function makeCrystals() {
    const result = baseScene("#030527", 48);
    const {scene: world, camera: view} = result;
    world.environment = studioEnvironment();
    world.fog = new THREE.FogExp2("#07072d", 0.025);
    world.add(new THREE.AmbientLight("#41469b", 2));
    [["#0bfff5", -7, 5, 6], ["#ff27ee", 7, 3, -1], ["#ffda4b", 0, -4, 6]].forEach(([color, x, y, z]) => {
      const light = new THREE.PointLight(color, 180, 40, 2);
      light.position.set(x, y, z);
      world.add(light);
    });
    const field = new THREE.Group();
    const random = randomGenerator(909);
    const geometry = new THREE.OctahedronGeometry(1, 0);
    const edgeGeometry = new THREE.EdgesGeometry(geometry);
    const palette = ["#1584af", "#393bce", "#9f229f", "#b8a649", "#21647c"];
    const materials = palette.map(color => standard(color, {metalness: 0.87, roughness: 0.16, emissive: color, emissiveIntensity: 0.12, envMapIntensity: 1.2}));
    const edges = palette.map(color => new THREE.LineBasicMaterial({color, transparent: true, opacity: 0.62}));
    for (let i = 0; i < 35; i++) {
      const shard = new THREE.Mesh(geometry, materials[i % materials.length]);
      shard.position.set((random() - 0.5) * 24, (random() - 0.5) * 13, (random() - 0.5) * 18);
      shard.scale.set(0.35 + random() * 0.9, 1.8 + random() * 3.5, 0.3 + random() * 0.65);
      shard.rotation.set(random() * 1.3, random() * Math.PI, (random() - 0.5) * 2);
      shard.add(new THREE.LineSegments(edgeGeometry, edges[i % edges.length]));
      field.add(shard);
    }
    world.add(field);
    const positions = [], colors = [];
    for (let i = 0; i < 90; i++) {
      positions.push((random() - 0.5) * 35, (random() - 0.5) * 25, (random() - 0.5) * 35);
      colors.push(0.15, 0.25 + random() * 0.3, 1);
    }
    world.add(pointCloud(positions, colors, 0.08, 0.7));
    result.animate = time => {
      field.rotation.y = Math.sin(time * 0.08) * 0.22;
      field.rotation.z = Math.sin(time * 0.07) * 0.05;
      view.position.set(Math.sin(time * 0.065) * 2.5, Math.cos(time * 0.09) * 0.65, 19);
      view.lookAt(0, 0, 0);
    };
    return result;
  }

  const constructors = [makeBonsai, makeGalaxy, makeRoad, makeLiquid, makeCrystals];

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
      renderer.setRenderTarget(renderTarget);
      renderer.render(scene, camera);
      sceneDrawCalls = renderer.info.render.calls;
      scenePointCount = renderer.info.render.points;
      renderer.setRenderTarget(null);
      renderer.render(waterScene, waterCamera);
      waterRenderCount++;
      canvas.hidden = false;
      canvas.style.display = "block";
      if (fallbackLayer) { fallbackLayer.style.display = 'none'; fallbackLayer.style.backgroundImage = 'none'; fallbackLayer.style.filter = 'none'; }
      document.body.classList.add("depth-ready");
    } catch (error) { fallback(error); }
  }

  function tick(time) {
    frame = 0;
    if ((!renderer && !fallbackLayer) || colorMode || document.hidden || appOpen || pageSuspended || motionPreference.matches) return;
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
    viewport.width = width; viewport.height = height;
    if (!renderer) { if (!document.hidden && !appOpen) render(); return; }
    const ratio = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(1200000 / (width * height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const targetScale = Math.min(.85, Math.sqrt(640000 / (width * height * ratio * ratio)));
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
    resetWater();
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
        THREE = await (THREE || import(threeUrl));
        if (colorMode || pageSuspended || failed || appOpen || document.hidden) return;
        const host = document.querySelector(".fondo-pantalla");
        if (!host) return;
        renderer = new THREE.WebGLRenderer({antialias: false, alpha: false, powerPreference: "low-power"});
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
          fallback();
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
    colorMode = true;
    stop();
    resetWater();
    if (fallbackLayer) { fallbackLayer.style.display = 'none'; fallbackLayer.style.backgroundImage = 'none'; }
    if (canvas) { canvas.hidden = true; canvas.style.display = "none"; }
    document.body.classList.remove("depth-ready");
  });

  window.addEventListener("jk:app-focus", event => {
    appOpen = Boolean(event.detail?.open);
    if (appOpen) stop();
    else resume();
  });
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : resume());
  window.addEventListener("resize", resize, {passive: true});
  motionPreference.addEventListener("change", resume);
  window.addEventListener("pagehide", () => {
    pageSuspended = true; disposeRenderer(); resetWater();
    fallbackLayer?.remove(); fallbackSvg?.remove();
    fallbackLayer = fallbackSvg = fallbackImage = fallbackDisplacement = null;
  });
  window.addEventListener("pageshow", event => {
    pageSuspended = false;
    if (event.persisted && requestedIndex !== null && !colorMode) {
      failed = false;
      resume();
    }
  });

  window.JKDepthWallpaper = Object.freeze({
    get sceneIndex() { return sceneIndex; },
    get sceneName() { return sceneIndex === null ? null : sceneNames[sceneIndex]; },
    get status() { return failed ? "fallback" : colorMode ? "color" : renderer ? "ready" : "waiting"; },
    get paused() { return !renderer || document.hidden || appOpen || pageSuspended || motionPreference.matches || colorMode; },
    get drawCalls() { return renderer ? sceneDrawCalls + (renderer.info.render.calls || 0) : 0; },
    get pointCount() { return scenePointCount; },
    get water() { return {
      enabled: !colorMode && !document.hidden && !appOpen && !pageSuspended && !motionPreference.matches,
      backend: renderer && renderTarget ? 'webgl' : fallbackLayer && !colorMode ? 'svg' : 'none',
      activeRipples: ripples.filter(source => source.age < WATER_LIFE && source.strength > 0).length,
      maxSources: WATER_SOURCES, maxAmplitude: WATER_PIXELS, renderCount: waterRenderCount,
      targetSize: renderTarget ? { width: renderTarget.width, height: renderTarget.height } : null,
      pointer: { x: waterPointer.x, y: waterPointer.y, active: latestPointer.active },
      sources: ripples.map(source => ({ ...source })),
    }; },
    dispose() { colorMode = true; disposeRenderer(); resetWater(); if (fallbackLayer) { fallbackLayer.style.display = 'none'; fallbackLayer.style.backgroundImage = 'none'; } },
  });
})();
