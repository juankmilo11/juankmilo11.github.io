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
  }

  function disposeRenderer() {
    stop();
    releaseScene();
    document.body.classList.remove("depth-ready");
    if (renderer) renderer.dispose();
    if (canvas) canvas.remove();
    renderer = canvas = null;
  }

  function fallback(error) {
    failed = true;
    disposeRenderer();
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
    const seedPositions = new Float32Array(positions.array);
    result.animate = time => {
      for (let i = 0; i < positions.count; i++) {
        const x = seedPositions[i * 3], z = seedPositions[i * 3 + 2];
        const wave = Math.sin(x * 1.15 + time * 0.32) * Math.cos(z * 0.83 - time * 0.23);
        positions.setY(i, wave * 0.64 + Math.sin(x * 0.46 + z * 0.7 + time * 0.18) * 0.75);
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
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

  function render() {
    if (!renderer || !scene || !camera || colorMode || pageSuspended) return;
    try {
      animateScene?.(elapsed);
      renderer.render(scene, camera);
      canvas.hidden = false;
      canvas.style.display = "block";
      document.body.classList.add("depth-ready");
    } catch (error) { fallback(error); }
  }

  function tick(time) {
    frame = 0;
    if (!renderer || colorMode || document.hidden || appOpen || pageSuspended || motionPreference.matches) return;
    if (!previousTime) previousTime = time;
    if (time - lastRendered >= 1000 / 30) {
      elapsed += Math.min((time - previousTime) / 1000, 0.1);
      previousTime = time;
      lastRendered = time;
      render();
    }
    if (renderer) frame = requestAnimationFrame(tick);
  }

  function resume() {
    stop();
    if (colorMode || document.hidden || appOpen || pageSuspended) return;
    if (!renderer) {
      if (requestedIndex !== null) void ensureRenderer();
      return;
    }
    if (requestedIndex !== sceneIndex) { select(requestedIndex); return; }
    render();
    if (!motionPreference.matches) frame = requestAnimationFrame(tick);
  }

  function resize() {
    if (!renderer) return;
    const width = Math.max(1, window.innerWidth), height = Math.max(1, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(width, height, false);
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
        THREE ||= await import(threeUrl);
        if (colorMode || pageSuspended || failed || appOpen || document.hidden) return;
        const host = document.querySelector(".fondo-pantalla");
        if (!host) return;
        renderer = new THREE.WebGLRenderer({antialias: false, alpha: false, powerPreference: "low-power"});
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
    if (appOpen || document.hidden) return;
    if (renderer) select(index);
    else void ensureRenderer();
  });

  window.addEventListener("jk:wallpaper-color", () => {
    colorMode = true;
    stop();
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
  window.addEventListener("pagehide", () => { pageSuspended = true; disposeRenderer(); });
  window.addEventListener("pageshow", event => {
    pageSuspended = false;
    if (event.persisted && requestedIndex !== null && !colorMode) {
      failed = false;
      void ensureRenderer();
    }
  });

  window.JKDepthWallpaper = Object.freeze({
    get sceneIndex() { return sceneIndex; },
    get sceneName() { return sceneIndex === null ? null : sceneNames[sceneIndex]; },
    get status() { return failed ? "fallback" : colorMode ? "color" : renderer ? "ready" : "waiting"; },
    get paused() { return !renderer || document.hidden || appOpen || pageSuspended || motionPreference.matches || colorMode; },
    get drawCalls() { return renderer?.info.render.calls || 0; },
    get pointCount() { return renderer?.info.render.points || 0; },
    dispose() { colorMode = true; disposeRenderer(); },
  });
})();
