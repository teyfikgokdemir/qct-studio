(function () {
  'use strict';
  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  const shell = header.querySelector('.qct-dock-capsule');
  const rail = header.querySelector('.glass-rail');
  const nav = header.querySelector('.desktop-dock-nav');
  const panel = header.querySelector('#glass-services-panel');
  const trigger = header.querySelector('[data-glass-services-toggle]');
  const item = trigger.closest('.glass-services-item');
  const mobile = header.querySelector('#site-navigation');
  const mobileTrigger = header.querySelector('[data-glass-mobile-services]');
  const mobilePanel = header.querySelector('#glass-mobile-service-list');
  const desktop = matchMedia('(min-width:1000px)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let open = false, closeTimer = 0, railTarget = null, suppressUntilLeave = false;
  const anchors = [...nav.querySelectorAll('.qct-dock-links > li')];
  const links = [...panel.querySelectorAll('[data-service-art]')];
  const images = [...panel.querySelectorAll('.glass-art-image')];
  const caption = panel.querySelector('.glass-art-caption');
  function moveRail(target) {
    railTarget = target;
    if (!target || !desktop.matches) { rail.classList.remove('is-active'); return; }
    const parentRect = nav.getBoundingClientRect(), r = target.getBoundingClientRect();
    rail.style.width = r.width + 'px';
    rail.style.transform = 'translateX(' + (r.left - parentRect.left) + 'px)';
    rail.classList.add('is-active');
  }
  function selectArt(index) {
    links.forEach((el, i) => el.classList.toggle('is-active', i === index));
    images.forEach((el, i) => el.classList.toggle('is-active', i === index));
    caption.textContent = links[index].textContent.trim();
  }
  function setOpen(value) {
    clearTimeout(closeTimer);
    if (value && !desktop.matches) return;
    open = value;
    header.classList.toggle('is-mega-open', value);
    panel.inert = !value;
    panel.setAttribute('aria-hidden', String(!value));
    trigger.setAttribute('aria-expanded', String(value));
    if (value) { moveRail(item); selectArt(0); }
    else if (railTarget === item) moveRail(null);
  }
  function delayedClose() { clearTimeout(closeTimer); closeTimer = setTimeout(() => {
    if (!panel.contains(document.activeElement) && !item.contains(document.activeElement)) setOpen(false);
  }, 180); }
  anchors.forEach(li => {
    li.addEventListener('pointerenter', e => {
      if (!desktop.matches || e.pointerType !== 'mouse') return;
      moveRail(li);
      if (li === item && !suppressUntilLeave) setOpen(true);
      else if (li !== item) setOpen(false);
      moveRail(li);
    });
    li.addEventListener('focusin', () => {
      moveRail(li);
      if (li !== item) setOpen(false);
    });
  });
  item.addEventListener('pointerleave', () => { suppressUntilLeave = false; delayedClose(); });
  panel.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  panel.addEventListener('pointerleave', delayedClose);
  nav.addEventListener('pointerleave', () => { if (!open) moveRail(null); });
  panel.addEventListener('focusin', () => clearTimeout(closeTimer));
  header.addEventListener('focusout', () => setTimeout(() => {
    if (!item.contains(document.activeElement) && !panel.contains(document.activeElement)) setOpen(false);
  }, 0));
  trigger.addEventListener('click', () => { suppressUntilLeave = open; setOpen(!open); });
  trigger.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); links[0].focus(); }
  });
  links.forEach((link, i) => {
    link.addEventListener('pointerenter', () => selectArt(i));
    link.addEventListener('focus', () => selectArt(i));
    link.addEventListener('click', () => setOpen(false));
  });
  document.addEventListener('pointerdown', event => {
    if (open && !item.contains(event.target) && !panel.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open) {
      suppressUntilLeave = true; setOpen(false); trigger.focus({ preventScroll: true });
    }
  });
  header.querySelector('.qct-lang-trigger').addEventListener('focus', () => setOpen(false));
  function setMobile(value) {
    mobileTrigger.setAttribute('aria-expanded', String(value));
    mobilePanel.inert = !value;
    mobilePanel.setAttribute('aria-hidden', String(!value));
    mobilePanel.classList.toggle('is-expanded', value);
  }
  mobileTrigger.addEventListener('click', () => setMobile(mobileTrigger.getAttribute('aria-expanded') !== 'true'));
  new MutationObserver(() => {
    const state = mobile.classList.contains('is-open');
    header.classList.toggle('is-mobile-open', state);
    if (!state) setMobile(false);
  }).observe(mobile, { attributes:true, attributeFilter:['class'] });
  desktop.addEventListener('change', () => { setOpen(false); setMobile(false); moveRail(null); });
  window.addEventListener('resize', () => { if (railTarget) moveRail(railTarget); }, { passive:true });

  let last = scrollY, queued = false;
  function scrollState() {
    queued = false;
    const y = scrollY;
    if (y < 35) { header.classList.remove('is-compact'); last = y; }
    else if (Math.abs(y - last) > 12) {
      if (!open && !mobile.classList.contains('is-open')) header.classList.toggle('is-compact', y > last);
      last = y;
    }
  }
  window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(scrollState); } }, { passive:true });
  scrollState();
  let lightFrame = 0, pointer = null;
  shell.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || motion.matches) return;
    pointer = { x:e.clientX, y:e.clientY };
    if (!lightFrame) lightFrame = requestAnimationFrame(() => {
      lightFrame = 0;
      if (!pointer) return;
      const r = shell.getBoundingClientRect();
      shell.style.setProperty('--glass-x', ((pointer.x-r.left)/r.width*100).toFixed(1)+'%');
      shell.style.setProperty('--glass-y', ((pointer.y-r.top)/r.height*100).toFixed(1)+'%');
      shell.classList.add('has-glass-light');
    });
  });
  shell.addEventListener('pointerleave', () => { pointer=null; shell.classList.remove('has-glass-light'); });
})();
