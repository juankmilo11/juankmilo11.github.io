/* Chrome contact feedback. The physics controller exclusively owns position. */
(() => {
  'use strict';
  const selector = '.boton_color, .enlace, .red-instagram, .escenario';
  const nodes = [...document.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const presses = new Map();
  const lights = new Map();
  const animations = new Set();
  const surfaceAnimations = new Map();
  const packets = [];
  const maxPackets = 16;
  let serial = 0, lastCommand = -Infinity, suspended = false;

  if (!nodes.length) return;
  const layer = document.createElement('div');
  layer.className = 'orb-feedback-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  for (const node of nodes) {
    const light = document.createElement('i');
    light.className = 'orb-pressure-light';
    light.setAttribute('aria-hidden', 'true');
    node.append(light);
    lights.set(node, light);
  }

  function enabled(node) {
    return node && node.matches(selector)&&!node.classList.contains('orb-decorative') && !node.disabled && !node.closest('[inert]') && node.getAttribute('aria-disabled') !== 'true';
  }
  function available() { return !document.hidden && !suspended; }
  function target(event) { return event.target instanceof Element ? event.target.closest(selector) : null; }
  function track(element, frames, options) {
    const animation = element.animate(frames, options);
    animations.add(animation);
    animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
    return animation;
  }
  function clearSurface(node) {
    surfaceAnimations.get(node)?.forEach(animation => animation.cancel());
    surfaceAnimations.delete(node);
  }
  function releasePointer(pointerId) {
    const node = presses.get(pointerId);
    if (!node) return;
    presses.delete(pointerId);
    if (![...presses.values()].includes(node)) node.classList.remove('orb-feedback-pressed');
  }
  function pointerDown(event) {
    const node = target(event);
    if (!available() || event.button !== 0 || !enabled(node)) return;
    const bounds = node.getBoundingClientRect();
    node.style.setProperty('--press-x', `${Math.max(10, Math.min(90, (event.clientX - bounds.left) / bounds.width * 100))}%`);
    node.style.setProperty('--press-y', `${Math.max(10, Math.min(90, (event.clientY - bounds.top) / bounds.height * 100))}%`);
    clearSurface(node);
    presses.set(event.pointerId, node);
    node.classList.add('orb-feedback-pressed');
  }

  function packetForUse() {
    let packet = packets.find(item => !item.active);
    if (!packet && packets.length < maxPackets) {
      const element = document.createElement('div');
      element.className = 'orb-feedback-packet';
      element.hidden = true;
      const children = [];
      for (let index = 0; index < 8; index++) {
        const child = document.createElement('i');
        child.className = index < 2 ? 'orb-feedback-ring' : 'orb-feedback-spark';
        element.append(child);
        children.push(child);
      }
      layer.append(element);
      packet = {element, children, active: false, animations: [], serial: 0};
      packets.push(packet);
    }
    packet ||= packets.reduce((oldest, item) => item.serial < oldest.serial ? item : oldest);
    packet.animations.forEach(animation => animation.cancel());
    packet.animations = [];
    packet.active = true;
    packet.serial = ++serial;
    packet.element.hidden = false;
    return packet;
  }

  function pulse(node, kind = 'click', delay = 0) {
    if (!available()) return;
    const bounds = node.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const packet = packetForUse();
    const generation = packet.serial;
    const hue = Number.parseFloat(getComputedStyle(node).getPropertyValue('--orb-hue')) || 200;
    const diameter = Math.max(bounds.width, bounds.height);
    const isCommand = kind !== 'click';
    const duration = reduced.matches ? 180 : kind === 'home' ? 880 : isCommand ? 740 : 610;
    packet.element.dataset.kind = kind;
    packet.element.style.left = `${bounds.left + bounds.width / 2}px`;
    packet.element.style.top = `${bounds.top + bounds.height / 2}px`;
    packet.element.style.setProperty('--feedback-hue', hue);
    packet.element.style.setProperty('--feedback-size', `${diameter}px`);
    packet.children.forEach((child, index) => {
      let keyframes;
      if (index < 2) {
        const tilt = index ? 58 : 0;
        const rotate = kind === 'home' ? (index ? -32 : 28) : index ? 24 : -12;
        const startScale = kind === 'brake' ? 1.32 : index ? 0.72 : 0.84;
        const endScale = kind === 'brake' ? 0.92 : kind === 'home' ? 1.62 : 1.48;
        keyframes = reduced.matches
          ? [{opacity: 0.58, transform: 'translate(-50%, -50%) scale(1.03)'}, {opacity: 0, transform: 'translate(-50%, -50%) scale(1.03)'}]
          : [
            {opacity: 0, transform: `translate(-50%, -50%) rotate(${rotate}deg) rotateX(${tilt}deg) scale(${startScale})`, offset: 0},
            {opacity: index ? 0.7 : 0.85, offset: 0.12},
            {opacity: 0, transform: `translate(-50%, -50%) rotate(${-rotate}deg) rotateX(${tilt}deg) scale(${endScale})`, offset: 1},
          ];
      } else {
        const angle = (index - 2) / 6 * Math.PI * 2 + (kind === 'home' ? Math.PI / 6 : 0);
        const startRadius = diameter * (kind === 'brake' ? 0.7 : 0.36);
        const endRadius = diameter * (kind === 'brake' ? 0.5 : 0.8);
        const startX = Math.cos(angle) * startRadius, startY = Math.sin(angle) * startRadius;
        const endX = Math.cos(angle + (kind === 'home' ? 0.5 : 0.13)) * endRadius;
        const endY = Math.sin(angle + (kind === 'home' ? 0.5 : 0.13)) * endRadius;
        child.style.setProperty('--spark-hue', (hue + (index % 2 ? 52 : -35)) % 360);
        keyframes = reduced.matches ? [{opacity: 0}, {opacity: 0}] : [
          {opacity: 0, transform: `translate(${startX}px, ${startY}px) scale(0.35)`},
          {opacity: 0.9, offset: 0.14},
          {opacity: 0, transform: `translate(${endX}px, ${endY}px) scale(0.05)`},
        ];
      }
      packet.animations.push(track(child, keyframes, {duration, delay: reduced.matches ? 0 : delay, easing: 'cubic-bezier(.18,.65,.24,1)', fill: 'none'}));
    });
    Promise.allSettled(packet.animations.map(animation => animation.finished)).then(() => {
      if (packet.serial !== generation) return;
      packet.active = false;
      packet.element.hidden = true;
      packet.animations = [];
    });
  }

  function illuminate(node, kind = 'click', delay = 0) {
    if(!lights.has(node))return;
    clearSurface(node);
    const own = [];
    const duration = reduced.matches ? 170 : kind === 'home' ? 760 : 520;
    own.push(track(lights.get(node), [{opacity: 0}, {opacity: kind === 'click' ? 0.8 : 1, offset: 0.16}, {opacity: 0}], {
      duration, delay: reduced.matches ? 0 : delay, easing: 'ease-out', fill: 'none',
    }));
    if (!reduced.matches && kind === 'click') own.push(track(node, [{scale: 0.99}, {scale: 1.015, offset: 0.38}, {scale: 1}], {duration: 330, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'none'}));
    surfaceAnimations.set(node, own);
    Promise.allSettled(own.map(animation => animation.finished)).then(() => {
      if (surfaceAnimations.get(node) === own) surfaceAnimations.delete(node);
    });
  }

  // Registered on each orb after zero-gravity's capture listener. Suppressed
  // drags never reach this listener; app launch happens later without a delay.
  function click(event) {
    const node = target(event);
    if (!available() || event.defaultPrevented || !enabled(node)) return;
    if (node.classList.contains('escenario') && performance.now() - lastCommand < 80) return;
    illuminate(node);
    pulse(node);
  }
  for(const node of nodes)node.addEventListener('click',click,true);
  window.addEventListener('jk:orb-created',event=>{const node=event.detail.node;const light=node.querySelector('.orb-pressure-light');if(light)lights.set(node,light);node.addEventListener('click',click,true);});
  for(const type of ['pointerover','pointerout'])document.addEventListener(type,event=>{
    const node=target(event);if(!node||node.contains(event.relatedTarget)||event.pointerType!=='mouse')return;
    const active=type==='pointerover'&&available()&&enabled(node)&&!node.classList.contains('orb-broken');
    node.classList.toggle('orb-lit',active);
    const bounds=node.getBoundingClientRect(),hue=Number.parseFloat(getComputedStyle(node).getPropertyValue('--orb-hue'))||200;
    window.dispatchEvent(new CustomEvent('jk:orb-hover',{detail:{node,id:node.dataset.orbId,active,x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2,r:bounds.width/2,hue}}));
  });

  function command(event) {
    const action = event.detail?.action;
    if (!available() || !['brake', 'home', 'march'].includes(action)) return;
    for(const [node] of lights)if(!node.isConnected){lights.delete(node);surfaceAnimations.delete(node);}
    lastCommand = performance.now();
    const yin = nodes.find(node => node.classList.contains('escenario'));
    const center = yin?.getBoundingClientRect();
    for (const node of lights.keys()) {
      if (node.classList.contains('orb-broken')) continue;
      const bounds = node.getBoundingClientRect();
      const distance = center ? Math.hypot(bounds.left + bounds.width / 2 - center.left - center.width / 2, bounds.top + bounds.height / 2 - center.top - center.height / 2) : 0;
      const delay = Math.min(180, distance * 0.3);
      illuminate(node, action, delay);
      pulse(node, action, delay);
    }
  }

  function cleanup(removePackets = false) {
    presses.clear();
    nodes.forEach(node => node.classList.remove('orb-feedback-pressed'));
    document.querySelectorAll(selector).forEach(node=>{node.classList.remove('orb-lit');window.dispatchEvent(new CustomEvent('jk:orb-hover',{detail:{node,id:node.dataset.orbId,active:false}}));});
    animations.forEach(animation => animation.cancel());
    animations.clear();
    surfaceAnimations.clear();
    packets.forEach(packet => {
      packet.serial = ++serial;
      packet.active = false;
      packet.animations = [];
      packet.element.hidden = true;
      if (removePackets) packet.element.remove();
    });
    if (removePackets) packets.length = 0;
  }
  document.addEventListener('pointerdown', pointerDown, true);
  document.addEventListener('pointerup', event => releasePointer(event.pointerId), true);
  document.addEventListener('pointercancel', event => releasePointer(event.pointerId), true);
  document.addEventListener('lostpointercapture', event => releasePointer(event.pointerId), true);
  window.addEventListener('jk:orb-command', command);
  window.addEventListener('blur', () => cleanup());
  document.addEventListener('visibilitychange', () => { if (document.hidden) cleanup(); });
  window.addEventListener('pagehide', () => { suspended = true; cleanup(true); });
  window.addEventListener('pageshow', () => { suspended = false; });
  reduced.addEventListener('change', () => cleanup());

  window.JKOrbFeedback = Object.freeze({
    snapshot: () => ({poolSize: packets.length, activePackets: packets.filter(packet => packet.active).length, activeAnimations: animations.size, pressed: presses.size, maxPackets}),
  });
})();
