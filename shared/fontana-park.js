// A fixed-seat photographic cinemagraph. All motion closes on the same 40 s loop.
// The uncovered playground is a creative reconstruction, not a site survey.
export const PARK_PERIOD = 40;
export const PARK_ASPECT = 1689 / 931;
const TAU = Math.PI * 2;
export const parkPhase = seconds => ((seconds % PARK_PERIOD) + PARK_PERIOD) % PARK_PERIOD;
export function coverFrame(width, height, focus = .5) {
  const aspect = width / height;
  const x = Math.min(1, aspect / PARK_ASPECT), y = Math.min(1, PARK_ASPECT / aspect);
  return { x, y, left: (1 - x) * focus, top: (1 - y) * .45 };
}
export const PARK_ACTORS = Object.freeze([
  { name: 'family', texture: 'people', row: 0, start: 5, duration: 28, from: -.08, to: 1.1, feet: .579, height: .107, baseline: .90, fps: 5.2 },
  { name: 'walker', texture: 'people', row: 1, start: 29, duration: 29, from: 1.1, to: -.08, feet: .581, height: .105, baseline: .90, fps: 5.4 },
  { name: 'car', texture: 'vehicles', row: 1, start: 11, duration: 7.5, from: -.12, to: 1.12, feet: .584, height: .104, baseline: .86, frame: 0 },
  { name: 'cyclist', texture: 'vehicles', row: 0, start: 27, duration: 11, from: -.12, to: 1.12, feet: .589, height: .077, baseline: .97, fps: 5.8 },
]);
export function actorAt(actor, seconds) {
  const age = parkPhase(seconds - actor.start);
  const step = age * (actor.fps || 0), fraction = step % 1;
  return { visible: age < actor.duration, x: actor.from + (actor.to - actor.from) * age / actor.duration,
    frame: actor.frame ?? Math.floor(step) % 4, blend: actor.fps ? Math.max(0, (fraction - .65) / .35) : 0 };
}

// Load before revealing the canvas; never flash transparent/black partial layers.
export async function loadFontanaPark(THREE) {
  const textures = {}, loader = new THREE.TextureLoader();
  const names = ['sky', 'terrain', 'foreground', 'people', 'vehicles'];
  const results = await Promise.allSettled(names.map(async name => {
    const texture = await loader.loadAsync(new URL(`../img/fondos/fontana/${name}.webp`, import.meta.url).href);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    textures[name] = texture;
  }));
  if (results.some(result => result.status === 'rejected')) {
    Object.values(textures).forEach(texture => texture.dispose());
    throw new Error('Fontana: incomplete photographic layers');
  }
  return { textures: Object.values(textures), create: () => makePark(THREE, textures) };
}

function makePark(THREE, textures) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#859da8');
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 20);
  camera.position.z = 10;
  const quad = new THREE.PlaneGeometry(2, 2);
  const materials = [], actors = [], birds = [];
  let size = { width: 1, height: 1 }, frame = coverFrame(1, 1), nearFrame = frame;
  let pointer = { x: 0, y: 0 }, currentTime = 0;
  const vertexShader = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
  function layer(name, kind, order) {
    const material = new THREE.ShaderMaterial({
      uniforms: { map: { value: textures[name] }, time: { value: 0 }, crop: { value: new THREE.Vector4(1, 1, 0, 0) },
        parallax: { value: new THREE.Vector2() }, kind: { value: kind } },
      transparent: kind !== 0, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader,
      fragmentShader: `
        uniform sampler2D map; uniform float time; uniform float kind;
        uniform vec4 crop; uniform vec2 parallax; varying vec2 vUv;
        void main(){
          vec2 p=vec2(vUv.x,1.0-vUv.y)*crop.xy+crop.zw;
          float phase=time*${(TAU / PARK_PERIOD).toFixed(10)};
          if(kind<0.5){
            // A shallow breathing cloud field: closed harmonics, no hard pan seam.
            p.x+=sin(phase)*.009+sin(phase*2.0+p.y*7.0)*.002;
            p.y+=cos(phase+p.x*5.0)*.003;
          } else if(kind<1.5){
            // Wind affects green grass; architecture, wires and poles remain rigid.
            vec3 sampleColor=texture2D(map,vec2(p.x,1.0-p.y)).rgb;
            float green=smoothstep(.015,.12,sampleColor.g-max(sampleColor.r,sampleColor.b)*.92);
            float grass=smoothstep(.61,.92,p.y)*green;
            p.x+=sin(p.x*92.0+phase*10.0+sin(p.y*28.0))*.00075*grass;
            p.y+=sin(p.x*59.0+phase*8.0)*.00035*grass;
          } else if(kind<2.5){
            // Trunk/roots stay anchored; only the canopy carries the breeze.
            float canopy=1.0-smoothstep(.36,.83,p.y);
            p.x+=sin(phase*7.0+p.y*5.0)*.0016*canopy;
            p.y+=sin(phase*9.0+p.x*17.0)*.00065*canopy;
          }
          p+=parallax;
          vec4 color=texture2D(map,vec2(clamp(p.x,.001,.999),1.0-clamp(p.y,.001,.999)));
          if(kind>2.5){
            // Re-use the exact terrain pixels to let passers-by pass BEHIND the
            // two central trunks and the bin, without a drifting hand-drawn mask.
            float pole=step(.459,p.x)*step(p.x,.473)*step(p.y,.579);
            float palm=step(.374,p.x)*step(p.x,.391)*step(p.y,.578);
            float bin=step(.556,p.x)*step(p.x,.588)*step(.515,p.y)*step(p.y,.578);
            color.a*=max(pole,max(palm,bin));
          }
          gl_FragColor=color;
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(quad, material);
    mesh.renderOrder = order; mesh.frustumCulled = false;
    scene.add(mesh); materials.push(material);
    return material;
  }
  const sky = layer('sky', 0, 0), terrain = layer('terrain', 1, 1);
  const spriteGeometry = new THREE.PlaneGeometry(1, 1);
  for (const definition of PARK_ACTORS) {
    const material = new THREE.ShaderMaterial({
      uniforms: { map: { value: textures[definition.texture] }, cell: { value: new THREE.Vector2(0, definition.row) }, blend: { value: 0 } },
      vertexShader, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: `uniform sampler2D map; uniform vec2 cell; uniform float blend; varying vec2 vUv;
        void main(){
          vec2 p=vec2((cell.x+clamp(vUv.x,.007,.993))/4.0,(1.0-cell.y+clamp(vUv.y,.007,.993))/2.0);
          vec4 c=texture2D(map,p);
          vec4 next=texture2D(map,vec2((mod(cell.x+1.0,4.0)+clamp(vUv.x,.007,.993))/4.0,p.y));
          // Blend premultiplied colors to avoid bright transparent-edge halos.
          float alpha=mix(c.a,next.a,blend);
          c=vec4(mix(c.rgb*c.a,next.rgb*next.a,blend)/max(alpha,.001),alpha);
          c.a*=smoothstep(.06,.3,c.a);
          if(c.a<.015)discard;
          gl_FragColor=c;
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(spriteGeometry, material);
    mesh.renderOrder = 2 + definition.feet; mesh.frustumCulled = false;
    scene.add(mesh); actors.push({ definition, mesh, material });
  }
  layer('terrain', 3, 4);
  // Small silhouettes at real wire scale, with articulated wings and a seated body.
  const birdMaterial = new THREE.MeshBasicMaterial({ color: '#202831', side: THREE.DoubleSide, depthTest: false, toneMapped: false });
  const bodyGeometry = new THREE.SphereGeometry(1, 6, 4);
  const wingGeometry = new THREE.BufferGeometry();
  wingGeometry.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0, -.8,.35,0, -1.7,-.05,0], 3));
  const wires = [{ x: .273, y: .124 }, { x: .298, y: .121 }, { x: .328, y: .117 }];
  for (let i = 0; i < wires.length; i++) {
    const group = new THREE.Group(), body = new THREE.Mesh(bodyGeometry, birdMaterial);
    body.scale.set(.6, .34, .3); group.add(body);
    const left = new THREE.Mesh(wingGeometry, birdMaterial), right = new THREE.Mesh(wingGeometry, birdMaterial);
    right.scale.x = -1; group.add(left, right); group.renderOrder = 5;
    group.traverse(child => { child.renderOrder = 5; child.frustumCulled = false; });
    scene.add(group); birds.push({ group, left, right, perch: wires[i], delay: i * 1.3 });
  }
  const foreground = layer('foreground', 2, 6);
  function setCrop(material, crop) { material.uniforms.crop.value.set(crop.x, crop.y, crop.left, crop.top); }
  function resize(width, height) {
    size = { width, height };
    const portrait = width / height < .9;
    frame = coverFrame(width, height, portrait ? .405 : .5);
    // Independent foreground art direction keeps the close tree in a narrow view.
    nearFrame = coverFrame(width, height, portrait ? .75 : .5);
    for (const material of materials) setCrop(material, material === foreground ? nearFrame : frame);
  }
  function project(x, y) { return { x: ((x - frame.left) / frame.x) * 2 - 1, y: 1 - ((y - frame.top) / frame.y) * 2 }; }
  function animate(seconds, input = {}) {
    currentTime = parkPhase(seconds);
    const dt = Math.max(0, Math.min(input.dt ?? 1 / 30, .1));
    const reduced = Boolean(input.reduced);
    const targetX = !reduced && input.active ? (input.x - .5) * 2 : 0;
    const targetY = !reduced && input.active ? (input.y - .5) * 2 : 0;
    const follow = 1 - Math.exp(-dt * 3);
    pointer.x += (targetX - pointer.x) * follow; pointer.y += (targetY - pointer.y) * follow;
    for (const material of materials) {
      material.uniforms.time.value = reduced ? 0 : currentTime;
      // A few pixels of damped depth; the fixed seat never floats or pans.
      const depth = material === foreground ? .0018 : material === sky ? .00015 : 0;
      material.uniforms.parallax.value.set(pointer.x * depth, pointer.y * depth * .5);
    }
    for (const actor of actors) {
      const state = actorAt(actor.definition, reduced ? 0 : currentTime), d = actor.definition;
      actor.mesh.visible = state.visible;
      if (!state.visible) continue;
      const width = d.height / PARK_ASPECT;
      const position = project(state.x, d.feet - d.height * (d.baseline - .5));
      actor.mesh.position.set(position.x, position.y, 0);
      actor.mesh.scale.set(width * 2 / frame.x, d.height * 2 / frame.y, 1);
      actor.material.uniforms.cell.value.set(state.frame, d.row);
      actor.material.uniforms.blend.value = state.blend;
    }
    for (const bird of birds) {
      const age = parkPhase(currentTime - bird.delay);
      const arriving = age < 3.4, perched = age >= 3.4 && age < 18, departing = age >= 18 && age < 21.5;
      bird.group.visible = !reduced && (arriving || perched || departing);
      let x = bird.perch.x, y = bird.perch.y;
      if (arriving) {
        const k = 1 - age / 3.4;
        x -= k * .46; y -= k * .11 + Math.sin(k * Math.PI) * .09;
      } else if (departing) {
        const k = (age - 18) / 3.5;
        x += k * .8; y -= k * .4 + Math.sin(k * Math.PI) * .025;
      }
      const position = project(x, y - .0015);
      bird.group.position.set(position.x, position.y, 0);
      bird.group.scale.set(.0036 / frame.x, .0064 / frame.y, 1);
      const flap = Math.sin(age * 31 + bird.delay) * .8;
      bird.left.rotation.x = perched ? 1.25 : flap;
      bird.right.rotation.x = perched ? -1.25 : -flap;
      bird.group.rotation.z = perched ? Math.sin(age * 1.7) * .03 : -.08;
    }
  }
  resize(innerWidth, innerHeight); animate(0);
  return { scene, camera, animate, resize,
    snapshot: () => ({ period: PARK_PERIOD, time: currentTime, layers: 3, crop: { ...frame }, foregroundCrop: { ...nearFrame },
      actors: actors.filter(actor => actor.mesh.visible).map(actor => ({ name: actor.definition.name, ...actorAt(actor.definition, currentTime) })),
      birds: birds.filter(bird => bird.group.visible).length, resolution: { ...size }, parallax: { ...pointer } }) };
}
