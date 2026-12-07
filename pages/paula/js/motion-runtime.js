(() => {
  'use strict';
  const factories = [], cleanups = [], failedAssets = new Set();
  let mounted = true, paused = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function mount(factory) {
    factories.push(factory);
    if (mounted) start(factory);
  }
  function start(factory) {
    const controller = new AbortController();
    try {
      const dispose = factory(controller.signal);
      cleanups.push(() => { controller.abort(); dispose?.(); });
    } catch (error) { controller.abort(); console.error('PACA motion:', error); }
  }
  // One on-demand animation clock per section. No hidden-tab or offscreen loops.
  function section(node, paint, signal, threshold = 0) {
    let frame = 0, last = 0, visible = false;
    const cancel = () => { cancelAnimationFrame(frame); frame = 0; last = 0; node.dataset.motionRunning = 'false'; };
    function request() {
      if (signal.aborted || document.hidden || !visible || frame) return;
      frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      frame = 0;
      const dt = last ? Math.min(100, now - last) : 16.67;
      last = now;
      node.dataset.motionRunning = 'true';
      const again = paint(now, dt, reduced.matches || paused);
      if (again && !reduced.matches && !paused) request();
      else { last = 0; node.dataset.motionRunning = 'false'; }
    }
    function sync() {
      cancel();
      if (reduced.matches || paused) paint(performance.now(), 0, true);
      request();
    }
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting && entries[0].intersectionRatio >= threshold; sync(); }, {threshold});
    observer.observe(node);
    document.addEventListener('visibilitychange', sync, {signal});
    reduced.addEventListener('change', sync, {signal});
    document.addEventListener('paca:motion-preference', sync, {signal});
    signal.addEventListener('abort', () => { cancel(); observer.disconnect(); }, {once:true});
    return {request, get visible() { return visible; }};
  }
  function reportAsset(url) {
    if(failedAssets.has(url))return;
    failedAssets.add(url);
    console.error('PACA asset failed: ' + url);
    document.dispatchEvent(new CustomEvent('paca:asset-error', {detail:{url}}));
    const message = document.createElement('p');
    message.className = 'asset-error'; message.setAttribute('role','status');
    message.textContent = (document.documentElement.lang === 'es' ? 'No se pudo cargar: ' : 'Could not load: ') + url;
    document.querySelector('main').append(message);
  }
  addEventListener('pagehide', () => { mounted = false; cleanups.splice(0).reverse().forEach(dispose => dispose()); });
  addEventListener('pageshow', event => { if (event.persisted && !mounted) { mounted = true; factories.forEach(start); } });
  function cycle(node, interval, advance, signal, blocked = () => false) {
    let timer = 0, visible = false;
    const stop = () => { clearTimeout(timer); timer = 0; };
    function reset() {
      stop();
      if (signal.aborted || !visible || document.hidden || reduced.matches || paused) return;
      timer = setTimeout(() => {
        timer = 0;
        if (!blocked() && !document.querySelector('dialog[open]') && !document.documentElement.classList.contains('paca-intro-active')) advance();
        reset();
      }, interval);
    }
    const observer = new IntersectionObserver(records => { visible = records[0].isIntersecting; reset(); }, {threshold:0});
    observer.observe(node);
    for (const event of ['pointerdown','pointerup','pointercancel','click','keydown']) node.addEventListener(event, reset, {passive:true,signal});
    node.addEventListener('wheel', event => { if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) reset(); }, {passive:true,signal});
    document.addEventListener('visibilitychange', reset, {signal});
    document.addEventListener('paca:motion-preference', reset, {signal});
    reduced.addEventListener('change', reset, {signal});
    signal.addEventListener('abort', () => { stop(); observer.disconnect(); }, {once:true});
    return {reset};
  }
  function toggleControl(parent, signal) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'motion-toggle';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause-symbol" d="M8 6v12M16 6v12"/><path class="play-symbol" d="m9 6 9 6-9 6Z"/></svg>';
    function labels() {
      button.setAttribute('aria-label', window.PacaI18n.t(paused ? 'motionResume' : 'motionPause'));
      button.setAttribute('aria-pressed', String(paused));
    }
    button.addEventListener('click', () => {
      paused = !paused; document.documentElement.classList.toggle('motion-paused', paused);
      document.dispatchEvent(new Event('paca:motion-preference'));
    }, {signal});
    document.addEventListener('paca:motion-preference', labels, {signal});
    document.addEventListener('paca:language', labels, {signal});
    labels(); parent.append(button);
    signal.addEventListener('abort', () => button.remove(), {once:true});
    return button;
  }
  window.PacaMotion = {mount, section, cycle, toggleControl, reduced, reportAsset, get paused() { return paused; }};
  mount(signal=>{
    document.addEventListener('error',event=>{
      if(event.target instanceof HTMLImageElement)reportAsset(event.target.currentSrc||event.target.src);
    },{capture:true,signal});
  });
})();
