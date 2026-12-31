/* One local WebGL surface for the native, accessible DOM controls. */
(() => {
  'use strict';
  const scriptUrl = document.currentScript?.src || new URL('shared/orb-surfaces.js', document.baseURI).href;
  const moduleUrl = new URL('../pages/paula/js/vendor/three.module.js', scriptUrl).href;
  const outlinesUrl = new URL('assets/permanent-marker-outlines.json?v=2026-12-botanical', scriptUrl).href;
  const nodes = [document.querySelector('.boton_color'), ...document.querySelectorAll('.enlace'), document.querySelector('.red-instagram'), document.querySelector('.escenario')].filter(node=>node&&!node.hidden);
  const spinPhysics=window.JKOrbSpin;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const resources = {geometries: new Set(), materials: new Set(), textures: new Set()};
  const pressed = new Set();
  const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
  let rotationGrab=null;
  const descendants = new Map();
  let THREE, fontGlyphs, renderer, scene, camera, canvas, models = [];
  let latest = window.JKZeroGravity?.snapshot().bodies || [];
  let latestVersion=0,latestMotion=null;
  let loading = null, failed = false, suspended = false, appOpen = false;
  const RETRY_DELAYS=[600,1800];
  let retryTimer=0,retryCount=0,manualStop=false,lastFailure=null;
  function scheduleRecovery(){
    if(manualStop||retryTimer||retryCount>=RETRY_DELAYS.length||!available())return;
    retryTimer=setTimeout(()=>{
      retryTimer=0;if(!available()||manualStop)return;
      retryCount++;failed=false;dirty=true;void initialize();
    },RETRY_DELAYS[retryCount]);
  }
  let organizer=null,organizerRect=null,arrivalFactory=null,arrivals=[],arrivalAge=0;
  let frame = 0, lastFrame = 0, lastPaint = -Infinity, elapsed = 0, dirty = true, renderScale=1, slowFrames=0;
  let rotationSeconds = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rotation-speed')) || 7;
  let pointerX = 0, pointerY = 0, framesRendered = 0;
  let introOpen = Boolean(document.querySelector('.jk-intro'));

  const geometry = item => (resources.geometries.add(item), item);
  const material = item => (resources.materials.add(item), item);
  const texture = item => (resources.textures.add(item), item);
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  function onSphere(x, y, lift = 0) {
    // Cap decorations before the silhouette so letters never face away.
    const z = Math.sqrt(Math.max(0.05, 1 - x * x - y * y));
    return new THREE.Vector3(x, y, z).multiplyScalar(1 + lift);
  }

  function mergeParts(parts, preserveGroups = false) {
    const positions = [], normals = [], buckets = [[],[]], normalBuckets = [[],[]];
    for (const original of parts) {
      const part = original.index ? original.toNonIndexed() : original;
      if(preserveGroups){
        for(const group of part.groups)for(let index=group.start*3;index<(group.start+group.count)*3;index++){
          buckets[group.materialIndex].push(part.attributes.position.array[index]);
          normalBuckets[group.materialIndex].push(part.attributes.normal.array[index]);
        }
      }else{
        for(const value of part.attributes.position.array)positions.push(value);
        for(const value of part.attributes.normal.array)normals.push(value);
      }
      if (part !== original) part.dispose();
      original.dispose();
    }
    const result = new THREE.BufferGeometry();
    if(preserveGroups){
      for(let index=0;index<2;index++){
        result.addGroup(positions.length/3,buckets[index].length/3,index);
        for(const value of buckets[index])positions.push(value);
        for(const value of normalBuckets[index])normals.push(value);
      }
    }
    result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    result.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    return geometry(result);
  }

  function pathsGeometry(paths, thickness, lift = 0.035, smooth = false) {
    const parts = paths.map(path => {
      const points = path.map(([x,y]) => onSphere(x, y, lift));
      const curve = smooth ? new THREE.CatmullRomCurve3(points) : new THREE.CurvePath();
      if (!smooth) for (let index = 1; index < points.length; index++) curve.add(new THREE.LineCurve3(points[index-1], points[index]));
      return new THREE.TubeGeometry(curve, Math.max(8, path.length * 2), thickness, 5, false);
    });
    return mergeParts(parts);
  }

  // Rasterize the original vector outlines at 1024px, then wrap one small
  // curved mesh around the glass. Avoid four copies of extruded glyph geometry.
  function graffitiMesh(lines,mat){
    const image=document.createElement('canvas');image.width=1024;image.height=512;const c=image.getContext('2d');
    lines.forEach((text,row)=>{
      let cursor=0;const path=new Path2D();
      for(const letter of text){const glyph=fontGlyphs[letter];if(!glyph)continue;for(const[op,...p]of glyph.ops){if(op==='M')path.moveTo(cursor+p[0],p[1]);else if(op==='L')path.lineTo(cursor+p[0],p[1]);else if(op==='Q')path.quadraticCurveTo(cursor+p[0],p[1],cursor+p[2],p[3]);else if(op==='C')path.bezierCurveTo(cursor+p[0],p[1],cursor+p[2],p[3],cursor+p[4],p[5]);else if(op==='Z')path.closePath();}cursor+=glyph.advance+.015;}
      const scale=Math.min(940/cursor,lines.length>1?255:430);c.save();c.translate((1024-cursor*scale)/2,(lines.length>1?146+row*220:256)+.36*scale);c.scale(scale,-scale);c.strokeStyle='#112738';c.lineWidth=.025;c.stroke(path);const ink=c.createLinearGradient(0,-.55,0,.60);ink.addColorStop(0,'#aba88d');ink.addColorStop(.45,'#f3edcf');ink.addColorStop(1,'#fff6dd');c.fillStyle=ink;c.fill(path);c.restore();
    });
    c.save();c.globalCompositeOperation='source-atop';
    for(let i=0;i<1300;i++){const x=(i*73.31)%1024,y=(i*41.73)%512;c.fillStyle=i%3?'#ffffff25':'#222c3430';c.fillRect(x,y,2+(i%7),.7+(i%2)*.5);}c.restore();
    const map=texture(new THREE.CanvasTexture(image));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    mat.map=map;mat.emissiveMap=map;mat.bumpMap=map;mat.bumpScale=.018;mat.roughness=.42;mat.metalness=.24;mat.envMapIntensity=.65;mat.transparent=true;mat.alphaTest=.12;mat.depthWrite=true;
    const geo=geometry(new THREE.PlaneGeometry(1.58,.88,14,8)),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){const point=onSphere(p.getX(i),p.getY(i),.023);p.setXYZ(i,point.x,point.y,point.z);}geo.computeVertexNormals();
    const group=new THREE.Group(),face=new THREE.Mesh(geo,mat),edgeMaterial=material(mat.clone());
    edgeMaterial.bumpMap=null;edgeMaterial.emissive.set('#000000');edgeMaterial.emissiveIntensity=0;edgeMaterial.color.set('#293f49');edgeMaterial.roughness=.6;
    const edge=new THREE.Mesh(geo,edgeMaterial);edge.scale.set(1.018,1.045,1);edge.position.z=-.015;face.position.z=.004;group.add(edge,face);return group;
  }

  function brushKanji() {
    // Six pressure-shaped strokes: broad belly, tapered release and swept hook.
    const contours = [
      [[-.10,.76],[.035,.72],[.055,.28],[.02,.09],[-.075,.08],[-.075,.54]],
      [[-.57,.58],[-.43,.55],[-.28,.28],[-.29,.16],[-.39,.24],[-.5,.44]],
      [[.48,.62],[.64,.52],[.48,.34],[.23,.17],[.26,.29],[.41,.51]],
      [[-.68,.09],[-.5,.13],[.39,.14],[.6,.2],[.69,.055],[.46,.03],[-.43,.035],[-.62,-.01]],
      [[-.2,.025],[-.045,.015],[-.12,-.27],[-.28,-.48],[-.51,-.61],[-.73,-.65],[-.5,-.5],[-.3,-.27]],
      [[.16,.04],[.29,.06],[.25,-.38],[.3,-.47],[.53,-.48],[.64,-.28],[.65,-.55],[.54,-.62],[.24,-.6],[.12,-.49]],
    ];
    const shapes = contours.map(points=>{const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x*.72,y*.72):shape.moveTo(x*.72,y*.72));shape.closePath();return shape;});
    const result=new THREE.ExtrudeGeometry(shapes,{depth:.025,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1,steps:1});
    const positions=result.attributes.position;
    for(let i=0;i<positions.count;i++){const p=onSphere(positions.getX(i),positions.getY(i),.035+positions.getZ(i));positions.setXYZ(i,p.x,p.y,p.z);}
    result.computeVertexNormals(); return geometry(result);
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

  function softEdge(shader) {
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 orbLocal;').replace('#include <begin_vertex>','#include <begin_vertex>\norbLocal=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 orbLocal;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\ndiffuseColor.a *= mix(.48,1.0,pow(1.0-abs(normal.z),1.25));').replace('#include <opaque_fragment>','#include <opaque_fragment>\nfloat rim=pow(1.0-abs(normal.z),2.4); gl_FragColor.rgb+=rim*vec3(.12,.22,.24)+.018*(.5+.5*sin(orbLocal.y*9.0+orbLocal.x*3.0))*vec3(.3,.6,.7);');
  }

  function glassMaterial(){
    const result=material(new THREE.MeshStandardMaterial({color:'#bdd7f4',metalness:.22,roughness:.14,envMapIntensity:.8,transparent:true,opacity:.56,depthWrite:false}));
    result.onBeforeCompile=softEdge;
    result.customProgramCacheKey=()=> 'jk-soft-glass-v1';
    return result;
  }

  function instagramMaterial() {
    const result = glassMaterial();
    result.color.set('#ffffff');
    result.onBeforeCompile = shader => {
      softEdge(shader);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBrandPosition;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBrandPosition = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBrandPosition;').replace('#include <color_fragment>', `
        #include <color_fragment>
        float t = clamp((vBrandPosition.x + vBrandPosition.y + 1.7) / 3.4, 0.0, 1.0);
        vec3 brand = mix(vec3(1.,.65,.08),vec3(.94,.05,.38),smoothstep(0.,.6,t));
        brand = mix(brand,vec3(.38,.12,.84),smoothstep(.58,1.,t));
        diffuseColor.rgb *= brand;
      `);
    };
    result.customProgramCacheKey = () => 'jk-instagram-fixed-gradient';
    return result;
  }

  function yinMaterial() {
    const result = material(new THREE.MeshPhysicalMaterial({color:'#ffffff',metalness:.04,roughness:.26,envMapIntensity:.24,clearcoat:.42,clearcoatRoughness:.2,transparent:false,opacity:1,depthWrite:true}));
    result.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrbPosition;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrbPosition = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrbPosition;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'+window.JKYinSphere.glsl);
    };
    result.customProgramCacheKey = () => 'jk-continuous-equal-area-yin-v4';
    return result;
  }

  function buildModels() {
    const sphere = geometry(new THREE.SphereGeometry(1,32,24));
    const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=96;
    const glowContext=glowCanvas.getContext('2d');
    const glow=glowContext.createRadialGradient(48,48,0,48,48,48);
    for(const [offset,alpha] of [[0,.13],[.42,.18],[.6,.55],[.72,.23],[1,0]])glow.addColorStop(offset,`rgba(255,255,255,${alpha})`);
    glowContext.fillStyle=glow;glowContext.fillRect(0,0,96,96);
    const auraTexture=texture(new THREE.CanvasTexture(glowCanvas));
    const ink = material(new THREE.MeshStandardMaterial({color: '#102037', metalness: .45, roughness: .38, envMapIntensity: .35}));
    models = nodes.map((node,index) => {
      const root = new THREE.Group(), sculpture = new THREE.Group();
      const labelText=node.classList.contains('enlace')?(node.querySelector('span')?.textContent.trim()||node.dataset.windowTitle||'').toLocaleUpperCase('es'):'';
      let coreMaterial = index === nodes.length - 1 ? yinMaterial() : node.classList.contains('red-instagram') ? instagramMaterial() : glassMaterial();
      const platinum = material(new THREE.MeshStandardMaterial({color: '#f1f7ff', metalness: .12, roughness: .3, envMapIntensity:.2}));
      const core = new THREE.Mesh(sphere,coreMaterial);
      sculpture.add(core);
      if(node.classList.contains('escenario')){
        sculpture.remove(core);
        const cats=window.JKYinCats.build(THREE,{geometry,material,mergeParts});
        sculpture.add(cats);
        let firstFur,firstMeshMaterial;
        cats.traverse(mesh=>{
          if(!mesh.isMesh)return;
          firstMeshMaterial??=mesh.material;
          if(!firstFur&&/short fur/i.test(mesh.material.name))firstFur=mesh.material;
        });
        coreMaterial=firstFur||firstMeshMaterial||coreMaterial;
      }
      const auraMaterial=material(new THREE.SpriteMaterial({map:auraTexture,color:'#72dbff',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
      const aura=new THREE.Sprite(auraMaterial);aura.position.set(0,0,0);aura.scale.set(2.55,2.55,1);root.add(aura);
      if (node.classList.contains('enlace')) {
        const lines=labelText==='EN CONSTRUCCIÓN'?['EN','CONSTRUCCIÓN']:labelText==='PAULA DANIELA'?['PAULA','DANIELA']:labelText==='DIVINA ESENCIA'?['DIVINA','ESENCIA']:[labelText];
        const caption=graffitiMesh(lines,platinum);const reverse=caption.clone(true);reverse.rotation.y=Math.PI;caption.add(reverse);sculpture.add(caption);
      } else if (index === 0) {
        sculpture.add(new THREE.Mesh(brushKanji(),platinum));
      } else if (node.classList.contains('red-instagram')) {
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
        sculpture.add(new THREE.Mesh(pathsGeometry([cameraOutline,lens,dot],.048,.035,true),platinum));
      }
      root.add(sculpture);
      const halos = [];
      if(node.classList.contains('enlace'))node.dataset.sphereCaption=node.querySelector('span')?.textContent.trim()||'';
      scene.add(root);
      return {root,sculpture,labelText,spin:spinPhysics.create(index),yinPhase:0,coreMaterial,aura,baseOpacity:coreMaterial.opacity,letterMaterial:platinum,halos,neon:new THREE.Color(),white:new THREE.Color(0xffffff),node,hue: null,hover:0,hoverTarget:node.classList.contains('orb-lit')?1:0,flash:0,impact:0,impactX:0,impactY:0};
    });
  }

  // Children reuse the original geometry. Only their small set of materials is
  // copied, so their wall colors and hover lights remain independent.
  function childModel(body) {
    const source=models.find(model=>model.node.dataset.orbId===body.sourceId);
    if(!source)return null;
    const root=source.root.clone(true),ownMaterials=new Map();
    const sculpture=root.children[1],aura=root.children[0];
    if(!body.functional){while(sculpture.children.length>1)sculpture.remove(sculpture.children[1]);root.remove(aura);}
    const copy=original=>{
      if(!ownMaterials.has(original)){const clone=original.clone();clone.onBeforeCompile=original.onBeforeCompile;clone.customProgramCacheKey=original.customProgramCacheKey;ownMaterials.set(original,clone);}
      return ownMaterials.get(original);
    };
    root.traverse(item=>{if(item.material)item.material=Array.isArray(item.material)?item.material.map(copy):copy(item.material);});
    let coreMaterial;sculpture.children[0].traverse(mesh=>{if(!coreMaterial&&mesh.isMesh)coreMaterial=mesh.material;});
    const label=sculpture.children[1];
    const model={...source,root,sculpture,spin:{...spinPhysics.create(),q:[...source.spin.q],w:source.spin.w.map(v=>v*1.15)},coreMaterial,aura:body.functional?aura:null,
      letterMaterial:label?(Array.isArray(label.material)?label.material[0]:label.material):null,
      halos:sculpture.children.slice(2),node:document.querySelector(`[data-orb-id="${body.id}"]`),
      neon:new THREE.Color(),hue:null,hover:0,hoverTarget:0,flash:0,impact:0,
      sourceIndex:models.indexOf(source),ownMaterials};
    scene.add(root);descendants.set(body.id,model);return model;
  }
  function clearChild(id,model){scene?.remove(model.root);model.ownMaterials.forEach(item=>item.dispose());descendants.delete(id);}
  function updateModels(dt) {
    const width = innerWidth, height = innerHeight;
    const activeChildren=new Set(latest.filter(body=>body.generation>0&&!body.broken).map(body=>body.id));
    descendants.forEach((model,id)=>{if(!activeChildren.has(id))clearChild(id,model);});
    latest.forEach((body,bodyIndex) => {
      const model=body.generation>0?(body.broken?null:descendants.get(body.id)||childModel(body)):models[bodyIndex];
      if(!model)return;
      const index=model.sourceIndex??bodyIndex;
      model.hover+=(model.hoverTarget-model.hover)*(reduced.matches?1:1-Math.exp(-dt*10));
      model.root.visible = !body.broken;
      if(model.spin.manualUntil&&performance.now()>model.spin.manualUntil&&!rotationGrab){model.spin.manual=false;model.spin.w=[0,0,0];model.spin.manualUntil=0;}
      const manual = model.spin.manual;
      const held = body.held || pressed.has(model.node);
      // Show at least one painted contact even on a slow first frame.
      if(!reduced.matches&&model.impactPeak){
        model.impactAge=(model.impactAge||0)+dt;
        const rise=clamp(model.impactAge/.085,0,1),fall=clamp((model.impactAge-.085)/.52,0,1);
        model.impact=model.impactPeak*rise*rise*(3-2*rise)*(1-fall*fall*(3-2*fall));
        if(fall===1)model.impactPeak=0;
      }else if(model.impactFresh){
        model.impactFresh=false;
      }else if(!reduced.matches)model.impact = Math.max(0,model.impact-dt*3);
      const depth=body.depth??index*.02,projection=window.JKOrbLife.perspectiveScale(height,depth);
      model.root.position.set((body.x-width/2)/projection,(height/2-body.y)/projection,depth);
      const reform=body.reform??1;
      model.root.scale.setScalar(body.r * reform*reform*(3-2*reform));
      model.sculpture.scale.setScalar(1);
      spinPhysics.step(model.spin,{...body,orbital:!body.detached&&['orbiting','emerging','returning'].includes(latestMotion),held:held&&!manual},dt,reduced.matches);
      model.sculpture.quaternion.fromArray(model.spin.q);
      model.viewDirection??=new THREE.Vector3();model.front??=new THREE.Quaternion();model.facing??=new THREE.Vector3();
      model.viewDirection.subVectors(camera.position,model.root.position).normalize();model.front.setFromUnitVectors(scene.userData.zAxis,model.viewDirection);
      const reading=!held&&!model.spin.manual&&(model.hoverTarget>0||model.node.matches(':focus-visible:not(.orb-pointer)'));
      if(!reduced.matches&&(reading||model.resetSpin)){
        model.sculpture.quaternion.slerp(model.front,1-Math.exp(-dt*1.25));
        model.sculpture.quaternion.toArray(model.spin.q);
        const damping=Math.exp(-dt*1.25);model.spin.w=model.spin.w.map(v=>v*damping);
        if(model.sculpture.quaternion.angleTo(model.front)<.02)model.resetSpin=false;
      }
      if(index===nodes.length-1&&!model.spin.manual){
        if(!reduced.matches)model.yinPhase-=dt*Math.PI*2/rotationSeconds;
        model.idleTilt??=new THREE.Quaternion();model.idleEuler??=new THREE.Euler();model.idleTarget??=new THREE.Quaternion();model.zSpin??=new THREE.Quaternion();
        model.idleTilt.setFromEuler(model.idleEuler.set(reduced.matches?0:Math.sin(elapsed*.35)*.055,reduced.matches?0:Math.cos(elapsed*.29)*.07,0));
        model.idleTarget.copy(model.front).multiply(model.idleTilt);model.zSpin.setFromAxisAngle(scene.userData.zAxis,model.yinPhase);
        model.coreFacing??=new THREE.Quaternion().copy(model.sculpture.quaternion);
        if(model.wasManual)model.coreFacing.copy(model.sculpture.quaternion).multiply(model.zSpin.clone().invert());
        model.coreFacing.slerp(model.idleTarget,reduced.matches?1:1-Math.exp(-dt*2.4));
        model.sculpture.quaternion.copy(model.coreFacing).multiply(model.zSpin);model.sculpture.quaternion.toArray(model.spin.q);
      }
      model.wasManual=model.spin.manual;

      const caption=model.sculpture.children[1];
      if(caption)caption.quaternion.identity();
      model.frontAlignment=model.facing.copy(scene.userData.zAxis).applyQuaternion(model.sculpture.quaternion).dot(model.viewDirection);
      if(caption){model.captionWorld??=new THREE.Quaternion();model.captionWorld.copy(model.sculpture.quaternion).multiply(caption.quaternion);model.captionAlignment=model.facing.copy(scene.userData.zAxis).applyQuaternion(model.captionWorld).dot(model.viewDirection);}
      if(model.node.classList.contains('enlace')){
        const away=body.functional!==false&&Math.abs(model.captionAlignment??1)<.45;
        if(model.captionAway!==away){model.captionAway=away;model.node.classList.toggle('orb-label-away',away);}
      }
      if (model.hue !== body.hue && index !== nodes.length-1 && !model.node.classList.contains('red-instagram')) {
        model.coreMaterial.color.setHSL((body.hue??200)/360,.94,.5);
        model.hue = body.hue;
      }
      const neon = model.neon.setHSL((body.hue??200)/360,1,.48);
      const beat = reduced.matches ? .65 : Math.max(0, (((1 + Math.cos(elapsed * Math.PI * 2 / Math.max(.7, rotationSeconds * .58) + index * 2.399963)) / 2) ** 3 - .15) / .85);
      const focused=model.node.matches(':focus-visible:not(.orb-pointer)');
      if(model.letterMaterial){model.letterMaterial.color.copy(neon).lerp(model.white,.82).multiplyScalar(.78+beat*.12);
      model.letterMaterial.emissive.copy(neon); model.letterMaterial.emissiveIntensity = .10+beat*.38+(focused?.25:0)+model.hover*.6+model.impact*.5;}
      for(const halo of model.halos){halo.material.color.copy(neon);halo.material.opacity=Math.min(1,(beat+(focused?.25:0)+model.hover*1.2+model.impact*.65)*halo.userData.glow);}
      if(model.aura){model.aura.material.color.copy(neon);
      model.aura.material.opacity=Math.max(model.hover,model.impact*.5)*(.20+Math.sin(elapsed*2.4+index)*.025);
      model.aura.visible=model.aura.material.opacity>.005;
      model.aura.scale.setScalar(2.55+model.hover*.12+Math.sin(elapsed*1.7+index)*.035);}
      model.flash = Math.max(0,model.flash-dt*2);
      model.coreMaterial.emissive.setHSL((body.hue??200)/360,.95,.32);
      model.coreMaterial.opacity=Math.min(1,model.baseOpacity+model.hover*.2);
      model.coreMaterial.emissiveIntensity = index===nodes.length-1 ? 0 : (model.node.classList.contains('enlace')||index===0 ? .12 : 0) + model.flash*.35+model.hover*.65+model.impact*.65;
      model.displayedBody={...body,x:body.x,y:body.y,r:model.root.scale.x*projection,worldRadius:model.root.scale.x,baseRadius:body.r,projection};
    });
    scene.environmentRotation.y = Math.sin(elapsed*.09)*.17+pointerX*.07;
  }

  function render(dt=0,wallDt=dt) {
    if (!renderer || !scene || !latest.length || !available()) return;
    try {
      updateModels(dt);
      if(!introOpen){arrivalAge+=Math.min(.45,wallDt);arrivals.forEach((a,i)=>{const u=clamp((arrivalAge-i*.55)/(i?3.0:3.8),0,1);a.set(reduced.matches?1:u*u*u*(10+u*(-15+6*u)));});}
      if(organizer){const box=organizerRect;organizer.position.set(box.x+box.width/2-innerWidth/2,innerHeight/2-box.y-box.height/2+(reduced.matches?0:Math.sin(elapsed*Math.PI*2/4.8)*1.5),0);organizer.scale.setScalar(box.width*.39);organizer.rotation.y=reduced.matches?-.25:Math.sin(elapsed*.35)*.20;organizer.rotation.z=-.12;}
      const core=models.at(-1);if(core)window.JKYinCats.pose(core.sculpture.children[0],performance.now()/1000,reduced.matches);
      const background=window.JKDepthWallpaper?.draw(renderer,wallDt);if(!background){renderer.setClearColor(0,0);renderer.clear();}renderer.autoClear=false;
      if(!introOpen)renderer.render(scene,camera);
      // Start the static pulse hold after the draw completes. A slow shader
      // compilation must not consume its visible lifetime before the first paint.
      if(reduced.matches)for(const model of [...models,...descendants.values()]){
        if(model.impact>0&&!model.impactTimer)model.impactTimer=setTimeout(()=>{model.impact=0;model.flash=0;model.impactTimer=0;dirty=true;schedule();},180);
      }
      for(const model of [...models,...descendants.values()]){const b=model.displayedBody;if(!b)continue;model.node.style.setProperty('--orb-x',`${b.x-b.baseRadius}px`);model.node.style.setProperty('--orb-y',`${b.y-b.baseRadius}px`);model.node.style.setProperty('--orb-visible-scale',b.r/(b.baseRadius||b.r||1));model.node.style.zIndex=String(2000+Math.round(b.depth||0));}
      framesRendered++;window.dispatchEvent(new CustomEvent('jk:orbs-frame',{detail:{version:latestVersion}}));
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
    if(now-lastPaint>=1000/((navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4)?30:60)) {
      const gap=lastFrame?now-lastFrame:0;slowFrames=gap>130?slowFrames+1:Math.max(0,slowFrames-1);
      // Keep cats and lettering sharp; never collapse the whole canvas to 45% resolution.
      slowFrames=Math.min(slowFrames,6);
      const dt = lastFrame ? Math.min(.25,(now-lastFrame)/1000) : 0;
      lastFrame=now;lastPaint=now;
      if(!reduced.matches){elapsed+=dt;}
      render(dt,gap/1000);
    }
    if(renderer&&(!reduced.matches||dirty))frame=requestAnimationFrame(tick);
  }
  function schedule() {
    if(!renderer||!available()||frame||(reduced.matches&&!dirty))return;
    frame=requestAnimationFrame(tick);
  }
  function setResolution(){if(!renderer)return;
    renderer.setPixelRatio(Math.max(1,Math.min(devicePixelRatio||1,(navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4)?1.25:1.75,Math.sqrt(2600000/(innerWidth*innerHeight)))));
    renderer.setSize(innerWidth,innerHeight,false);
  }
  function resize() {
    releaseRotation(true);if(!renderer)return;
    organizerRect=document.querySelector('.pausa-orbitas').getBoundingClientRect();
    setResolution();
    camera.aspect=innerWidth/innerHeight;camera.far=Math.max(5000,innerHeight*6);camera.position.z=window.JKOrbLife.cameraDistance(innerHeight);
    camera.updateProjectionMatrix();dirty=true;schedule();
  }
  function dispose() {
    releaseRotation(true);stop();
    [...models,...descendants.values()].forEach(model=>clearTimeout(model.impactTimer));
    document.body.classList.remove('orb-surfaces-ready');
    document.querySelectorAll('.orb-label-away').forEach(node=>node.classList.remove('orb-label-away'));
    resources.geometries.forEach(item=>item.dispose());
    resources.materials.forEach(item=>item.dispose());
    resources.textures.forEach(item=>item.dispose());
    Object.values(resources).forEach(set=>set.clear());
    descendants.forEach((model,id)=>clearChild(id,model));
    window.JKDepthWallpaper?.dispose();renderer?.dispose();canvas?.remove();
    renderer=scene=camera=canvas=organizer=null;framesRendered=0;models=[];arrivals=[];
  }
  function fallback(error) {
    failed=true;lastFailure=error?.message||'WebGL context lost';dispose();
    window.dispatchEvent(new CustomEvent('jk:orb-surfaces-fallback'));
    scheduleRecovery();
    if(error)console.warn('JK: se conserva el acabado de las esferas mientras se recupera WebGL.',error);
  }
  async function initialize() {
    if(renderer||loading||failed||manualStop||!available())return loading;
    loading=(async()=>{
      try{
        const engineUrl=new URL(moduleUrl);
        if(retryCount)engineUrl.searchParams.set('jk-retry',String(retryCount));
        await Promise.all([
          THREE?Promise.resolve():import(engineUrl.href).then(engine=>{THREE=engine;}),
          fontGlyphs?Promise.resolve():fetch(outlinesUrl).then(response=>{if(!response.ok)throw new Error('Contornos de tipografía no disponibles');return response.json();}).then(font=>{fontGlyphs=font.glyphs;}),
        ]);
        await window.JKYinCats.prepare(THREE);
        arrivalFactory=(await import(new URL('sculpture-arrival.js?v=polished-light-2',scriptUrl))).sculptureArrival;
        if(failed||!available())return;
        renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:(navigator.deviceMemory>4?'high-performance':'default')});
        const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),gpu=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):'';
        if(/swiftshader|llvmpipe|software rasterizer/i.test(gpu))window.JKDepthWallpaper?.setBudget('software');
        await window.JKDepthWallpaper?.prepare(THREE);
        renderer.outputColorSpace=THREE.SRGBColorSpace;
        renderer.toneMapping=THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.05;
        renderer.setClearColor(0x000000,0);
        canvas=renderer.domElement;canvas.className='orb-surfaces-canvas';canvas.hidden=true;
        canvas.setAttribute('aria-hidden','true');canvas.style.display='none';
        canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback(new Error('WebGL context lost'));},{once:true});
        document.body.append(canvas);
        scene=new THREE.Scene();scene.userData.zAxis=new THREE.Vector3(0,0,1);scene.environment=environment();
        camera=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,.1,5000);camera.position.z=window.JKOrbLife.cameraDistance(innerHeight);
        scene.add(new THREE.AmbientLight('#b6cbed',1.25));
        const key=new THREE.DirectionalLight('#e5f3ff',3.2);key.position.set(-400,600,1000);scene.add(key);
        const rim=new THREE.DirectionalLight('#79baff',1.8);rim.position.set(600,-100,700);scene.add(rim);
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        buildModels();
        const flag=document.createElement('canvas');flag.width=32;flag.height=64;const fc=flag.getContext('2d');for(const [y,h,color]of[[0,32,'#f4ce35'],[32,16,'#175db1'],[48,16,'#d43745']]){fc.fillStyle=color;fc.fillRect(0,y,32,h);}const flagMap=texture(new THREE.CanvasTexture(flag));flagMap.colorSpace=THREE.SRGBColorSpace;
        organizer=new THREE.Mesh(geometry(new THREE.SphereGeometry(1,32,24)),material(new THREE.MeshStandardMaterial({map:flagMap,metalness:.32,roughness:.19,envMapIntensity:1.1})));scene.add(organizer);
        const central=models.at(-1);arrivals=[arrivalFactory(THREE,{root:central.sculpture,source:central.sculpture.children[0],count:420,geometry,material}),arrivalFactory(THREE,{root:organizer,source:organizer,count:90,geometry,material})];arrivals.forEach(a=>a.set(reduced.matches?1:0));
        resize();
        if(window.JKDepthWallpaper?.compile)await window.JKDepthWallpaper.compile(renderer);else if(window.JKDepthWallpaper?.backgroundScene)await renderer.compileAsync(window.JKDepthWallpaper.backgroundScene,window.JKDepthWallpaper.backgroundCamera);
        await renderer.compileAsync(scene,camera);
        render();schedule();
      }catch(error){fallback(error);}finally{loading=null;}
    })();
    return loading;
  }

  window.addEventListener('jk:orb-command',event=>{if(event.detail?.action==='home'){releaseRotation(true);for(const m of [...models,...descendants.values()]){m.spin.manual=false;m.resetSpin=true;}}});
  window.addEventListener('jk:orbs-painted',event=>{
    latestMotion=event.detail?.motion;
    let changed=(event.detail?.version||0)>latestVersion;latestVersion=event.detail?.version||0;
    if(Array.isArray(event.detail?.bodies)){
      const next=event.detail.bodies;
      changed=changed||next.length!==latest.length||next.some((body,index)=>{
        const old=latest[index];return !old||Math.abs(body.x-old.x)>.001||Math.abs(body.y-old.y)>.001||body.r!==old.r||body.hue!==old.hue||body.held!==old.held||body.damage!==old.damage||body.reform!==old.reform||body.depth!==old.depth;
      });
      latest=next;
    }
    const seconds=Number.parseFloat(event.detail?.rotationSeconds);
    if(Number.isFinite(seconds)&&seconds>0)rotationSeconds=Math.max(.25,seconds);
    dirty=dirty||changed;if(renderer)schedule();else void initialize();
  });
  window.addEventListener('jk:launch',()=>{introOpen=false;arrivalAge=0;dirty=true;schedule();});
  window.addEventListener('jk:park-dirty',()=>{dirty=true;schedule();});
  window.addEventListener('jk:rotation',event=>{
    const seconds=Number.parseFloat(event.detail?.seconds);if(Number.isFinite(seconds)&&seconds>0)rotationSeconds=Math.max(.25,seconds);
    dirty=true;schedule();
  });
  window.addEventListener('jk:orb-command',()=>{models.forEach(model=>{model.flash=reduced.matches?0:1;});dirty=true;schedule();});
  window.addEventListener('jk:orb-impact',event=>{
    const body=latest.find(b=>b.id===event.detail.id),rotor=body&&(models.find(m=>m.node.dataset.orbId===body.id)||descendants.get(body.id));
    if(rotor&&event.detail.normal&&!reduced.matches)spinPhysics.impact(rotor.spin,body,event.detail.normal);
    const model=rotor;if(!model)return;
    clearTimeout(model.impactTimer);model.impactTimer=0;model.impactFresh=true;
    model.flash=reduced.matches?.12:0;
    if(reduced.matches)model.impact=.18;
    else{model.impactPeak=Math.max(model.impact,.82);model.impactAge=.012;}
    model.impactX=Number(event.detail?.normal?.x)||0;model.impactY=Number(event.detail?.normal?.y)||0;
    dirty=true;schedule();
  });
  window.addEventListener('jk:orb-hover',event=>{
    const model=models.find(m=>m.node===event.detail?.node)||descendants.get(event.detail?.id);if(!model)return;
    model.hoverTarget=event.detail.active?1:0;dirty=true;schedule();
  });
  window.addEventListener('jk:app-focus',event=>{appOpen=Boolean(event.detail?.open);if(appOpen){releaseRotation(true);[...models,...descendants.values()].forEach(m=>m.hoverTarget=0);stop();}else{dirty=true;if(failed)scheduleRecovery();else void initialize();schedule();}});
  document.addEventListener('pointermove',event=>{
    if(rotationGrab&&event.pointerId===rotationGrab.id){
      const g=rotationGrab,m=g.model;
      {
        const samples=event.getCoalescedEvents?.()||[];
        for(const sample of samples.length?samples:[event]){
          spinPhysics.rotate(m.spin,sample.clientX-g.x,sample.clientY-g.y,(sample.timeStamp-g.time)/1000,m.displayedBody.r);
          if(reduced.matches){spinPhysics.step(m.spin,m.displayedBody,Math.max(.008,Math.min(.05,(sample.timeStamp-g.time)/1000)));m.spin.w=[0,0,0];}
          g.x=sample.clientX;g.y=sample.clientY;g.time=sample.timeStamp;
        }
      }
      dirty=true;schedule();
    }
    if(!reduced.matches)for(const node of pressed){
      const m=models.find(item=>item.node===node)||[...descendants.values()].find(item=>item.node===node),p=m?.spin.pointer;
      if(m&&p&&p.id===event.pointerId){
        spinPhysics.drag(m.spin,event.clientX-p.x,event.clientY-p.y,(event.timeStamp-p.time)/1000,m.displayedBody.r,m.displayedBody.mass);
        m.spin.pointer={x:event.clientX,y:event.clientY,time:event.timeStamp,id:event.pointerId};
      }
    }
    pointerX=clamp(event.clientX/innerWidth*2-1,-1,1);pointerY=clamp(event.clientY/innerHeight*2-1,-1,1);},{passive:true});
  document.addEventListener('pointerdown',event=>{
    const node=event.target instanceof Element?event.target.closest('.boton_color,.enlace,.red-instagram,.escenario'):null;
    if(!node||node.inert||node.disabled||window.JKZeroGravity?.snapshot().interactive===false)return;
    if(event.button===2&&event.pointerType==='mouse'&&finePointer.matches&&renderer&&available()&&!introOpen){
      if(rotationGrab||pressed.size)return;
      const model=models.find(m=>m.node===node)||[...descendants.values()].find(m=>m.node===node);
      if(!model?.displayedBody)return;
      event.preventDefault();node.classList.add('orb-rotating','orb-pointer');
      if(node.classList.contains('escenario')){model.sculpture.quaternion.toArray(model.spin.q);model.yinPhase=0;}
      model.resetSpin=false;model.spin.manualUntil=0;model.spin.manual=true;model.spin.w=[0,0,0];
      model.spin.grabX=(event.clientX-model.displayedBody.x)/model.displayedBody.r;
      model.spin.grabY=(event.clientY-model.displayedBody.y)/model.displayedBody.r;
      rotationGrab={model,node,id:event.pointerId,x:event.clientX,y:event.clientY,time:event.timeStamp};
      node.setPointerCapture(event.pointerId);
      window.dispatchEvent(new CustomEvent('jk:orb-spin-lock',{detail:{id:model.displayedBody.id,active:true}}));
      dirty=true;schedule();return;
    }
    if(event.button!==0)return;
    const rotor=models.find(m=>m.node===node)||[...descendants.values()].find(m=>m.node===node);
    const body=rotor?.displayedBody;
    if(body){rotor.spin.grabX=(event.clientX-body.x)/body.r;rotor.spin.grabY=(event.clientY-body.y)/body.r;rotor.resetSpin=false;rotor.spin.pointer={x:event.clientX,y:event.clientY,time:event.timeStamp,id:event.pointerId};}
    pressed.add(node);dirty=true;schedule();
  },true);
  function releaseRotation(cancelled=false){
    const g=rotationGrab;if(!g)return;rotationGrab=null;
    g.node.classList.remove('orb-rotating');
    if(cancelled||reduced.matches){g.model.spin.w=[0,0,0];g.model.spin.manual=false;}
    else g.model.spin.manualUntil=performance.now()+6000;
    if(g.node.hasPointerCapture(g.id))g.node.releasePointerCapture(g.id);
    window.dispatchEvent(new CustomEvent('jk:orb-spin-lock',{detail:{id:g.model.displayedBody.id,active:false}}));
    dirty=true;schedule();
  }
  document.addEventListener('lostpointercapture',event=>{if(rotationGrab?.id===event.pointerId)releaseRotation(true);},true);
  function releasePress(event){if(!event||event.type==='blur'||rotationGrab?.id===event.pointerId)releaseRotation(event?.type!=='pointerup');pressed.clear();dirty=true;schedule();}
  document.addEventListener('pointerup',releasePress,true);document.addEventListener('pointercancel',releasePress,true);
  window.addEventListener('blur',releasePress);
  nodes.forEach((node,index)=>node.addEventListener('click',event=>{if(!event.defaultPrevented&&models[index]){models[index].flash=reduced.matches?0:1;dirty=true;schedule();}},true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseRotation(true);pressed.clear();stop();}else{dirty=true;if(failed)scheduleRecovery();else void initialize();schedule();}});
  window.addEventListener('resize',resize,{passive:true});
  finePointer.addEventListener('change',()=>{if(!finePointer.matches)releaseRotation(true);});
  reduced.addEventListener('change',()=>{stop();dirty=true;schedule();});
  window.addEventListener('pagehide',()=>{suspended=true;releaseRotation(true);clearTimeout(retryTimer);retryTimer=0;pressed.clear();dispose();});
  window.addEventListener('pageshow',event=>{suspended=false;if(event.persisted){failed=false;manualStop=false;retryCount=0;dirty=true;void initialize();}});
  window.JKOrbSurfaces=Object.freeze({get status(){return failed?'fallback':renderer&&framesRendered?'ready':'waiting';},getDisplayedBody:id=>{const model=renderer&&(models.find(m=>m.displayedBody?.id===id)||descendants.get(id));return model?{...model.displayedBody}:null;},snapshot:()=>({status:failed?'fallback':renderer&&framesRendered?'ready':'waiting',models:models.length,labels:models.filter(m=>m.labelText).map(m=>({text:m.labelText,href:m.node.getAttribute('href'),id:m.node.dataset.orbId})),impactLights:models.map(m=>m.impact),retryCount,retryPending:Boolean(retryTimer),lastFailure,descendants:descendants.size,maxLeaves:nodes.length*4,opaqueYin:true,surfaceStyle:'soft-glass',lettering:'woven ink, raised bevel backing and curved PBR relief',kanji:'pressure-shaped brush strokes',kanjiScale:.72,neonPhases:models.map((_,i)=>i*2.399963),hoverLevels:models.map(m=>m.hover),auraLevels:models.map(m=>m.aura.material.opacity),shellLights:models.map(m=>m.coreMaterial.emissiveIntensity),yinMapping:'continuous-equal-area',yinSculpture:'interlocking-sculpted-cats',yinAsset:window.JKYinCats.assetStatus,yinDetail:window.JKYinCats.assetDetail,frontReturnRate:1.25,rightRotation:Boolean(rotationGrab),angularStates:models.map(m=>({id:m.node.dataset.orbId,q:[...m.spin.q],velocity:[...m.spin.w],orientation:m.sculpture.quaternion.toArray(),manual:Boolean(m.spin.manual)})),sphericalInertia:true,rotationSeconds,neonPeriod:Math.max(.7,rotationSeconds*.58),neonLevels:models.map(model=>model.letterMaterial.emissiveIntensity),surfaces:models.map(model=>({opacity:model.coreMaterial.opacity,visible:model.root.visible})),rims:0,glowAnchors:models.map(m=>({id:m.node.dataset.orbId,local:m.aura.position.toArray(),diameter:m.aura.scale.x})),drawCalls:renderer?.info.render.calls||0,triangles:renderer?.info.render.triangles||0,framesRendered,paused:!available()||reduced.matches,cameraType:camera?.type||null,organizer3D:Boolean(organizer),appearance:arrivals.map(a=>a.snapshot()),frontAlignments:models.map(m=>m.frontAlignment),captionAlignments:models.filter(m=>m.labelText).map(m=>m.captionAlignment),renderScale,pixelRatio:renderer?.getPixelRatio()||0}),dispose:()=>{manualStop=true;clearTimeout(retryTimer);retryTimer=0;failed=true;dispose();}});
  void initialize();
})();
