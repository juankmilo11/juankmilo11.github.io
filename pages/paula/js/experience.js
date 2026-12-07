window.PacaMotion.mount(signal => {
  'use strict';
  const root = document.documentElement;
  const masthead = document.querySelector('.masthead');
  let frame = 0;
  let scrollRange = 0;
  let scrolled = false;
  let previousY = Math.max(0, scrollY);
  let headerOffset = 0;
  let headerTravel = 1;
  const links = [...masthead.querySelectorAll('nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  function updateActive() {
    const edge = masthead.getBoundingClientRect().bottom + 100;
    let active = null;
    sections.forEach((section, index) => {
      const box = section.getBoundingClientRect();
      if (box.top <= edge && box.bottom > edge) active = links[index];
    });
    links.forEach(link => {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function updateScroll() {
    frame = 0;
    root.style.setProperty('--reading-progress', scrollRange > 0 ? Math.min(1, scrollY / scrollRange) : 0);
    const y = Math.max(0, Math.min(scrollRange, scrollY));
    const keyboardFocus = masthead.querySelector(':focus-visible');
    headerOffset = y <= 12 || keyboardFocus ? 0 : Math.max(0, Math.min(headerTravel, headerOffset + y - previousY));
    previousY = y;
    masthead.style.setProperty('--masthead-offset', headerOffset + 'px');
    masthead.style.setProperty('--masthead-opacity', 1 - headerOffset / headerTravel);
    masthead.classList.toggle('is-scroll-hidden', headerOffset >= headerTravel);
    updateActive();
    const next = scrollY > 12;
    if (next !== scrolled) {
      scrolled = next;
      masthead.classList.toggle('is-scrolled', next);
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(updateScroll);
  }
  function measure() {
    const height = masthead.offsetHeight;
    root.style.setProperty('--masthead-height', height + 'px');
    headerTravel = height + 24;
    scrollRange = Math.max(0, root.scrollHeight - innerHeight);
    schedule();
  }
  // Measure when content changes; scrolling only updates a transform.
  const resize = 'ResizeObserver' in window ? new ResizeObserver(measure) : null;
  resize?.observe(document.body);
  resize?.observe(masthead);
  masthead.addEventListener('focusin', () => {
    headerOffset = 0;
    schedule();
  }, { signal });
  addEventListener('scroll', schedule, { passive: true, signal });
  addEventListener('resize', measure, { signal });
  measure();
  // Align section starts precisely; the fixed header overlays the target instead of exposing the hero above it.
  document.querySelectorAll('a[href^="#"]').forEach(link=>{
    const target=document.getElementById(link.hash.slice(1));
    if(!target||!target.matches('main>section,#inicio,.paca-story'))return;
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      if(location.hash!==link.hash)history.pushState(null,'',link.hash);
      scrollTo({top:target.getBoundingClientRect().top+scrollY,behavior:window.PacaMotion.reduced.matches?'instant':'smooth'});
    },{signal});
  });

  const floating=document.querySelector('.floating-book');
  let heroVisible=true,footerVisible=false;
  const context=new IntersectionObserver(records=>{
    records.forEach(record=>{if(record.target.id==='inicio')heroVisible=record.isIntersecting;else footerVisible=record.isIntersecting;});
    const hidden=heroVisible||footerVisible;
    floating.classList.toggle('is-hidden',hidden);
    if(hidden)floating.setAttribute('tabindex','-1');else floating.removeAttribute('tabindex');
  });
  context.observe(document.querySelector('#inicio'));context.observe(document.querySelector('.footer'));
  return ()=>{resize?.disconnect();context.disconnect();cancelAnimationFrame(frame);floating.classList.remove('is-hidden');floating.removeAttribute('tabindex');masthead.style.removeProperty('--masthead-offset');masthead.style.removeProperty('--masthead-opacity');masthead.classList.remove('is-scroll-hidden');};
});
