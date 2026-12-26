(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lenis = null;

  /* Mobile menu. Works even if the CDN scripts fail. */
  const toggle = $('.toggle'), main = $('main');
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    main.inert = open;
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  toggle.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); toggle.focus(); }
  });
  $$('.panel a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  matchMedia('(min-width:900px)').addEventListener('change', () => setMenu(false));

  if (still || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* Smooth scroll */
  if (window.Lenis) {
    lenis = new Lenis({ lerp: .11 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]:not(.skip)').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      lenis.scrollTo(a.hash === '#main' ? 0 : a.hash);
    }));
  }

  /* Scroll parallax: each layer leaves at its own speed */
  const scrub = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.word', { yPercent: 34, ease: 'none', scrollTrigger: scrub });
  gsap.to('.dish', { y: -90, rotationZ: 38, ease: 'none', scrollTrigger: { ...scrub } });
  $$('.ing').forEach(el => gsap.to(el, { y: -el.dataset.rise, ease: 'none', scrollTrigger: { ...scrub } }));

  /* Mouse tilt, only where there is a real pointer */
  const tilt = $('.dish-tilt');
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const o = { duration: 1.1, ease: 'power3' };
    const rx = gsap.quickTo(tilt, 'rotationX', o), ry = gsap.quickTo(tilt, 'rotationY', o);
    const items = $$('.ing').map(el => {
      const m = $('.ing-m', el);
      return { d: +el.dataset.depth, x: gsap.quickTo(m, 'x', o), y: gsap.quickTo(m, 'y', o) };
    });
    const wx = gsap.quickTo('.word-mask', 'x', o);
    addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth * 2 - 1, ny = e.clientY / innerHeight * 2 - 1;
      rx(-ny * 13); ry(nx * 17); wx(-nx * 10);
      items.forEach(i => { i.x(nx * i.d); i.y(ny * i.d * .7); });
    }, { passive: true });
  } else {
    /* Phones: the plate rocks slowly on its own */
    gsap.fromTo(tilt, { rotationY: -9, rotationX: 4 }, { rotationY: 9, rotationX: -5, duration: 5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  /* Marquee: base speed plus a push from scrolling */
  const track = $('.track');
  track.classList.add('js');
  const run = gsap.to(track, { xPercent: -50, duration: 48, ease: 'none', repeat: -1 });
  const speed = gsap.quickTo(run, 'timeScale', { duration: .6, ease: 'power2' });
  let hover = false;
  const rest = gsap.delayedCall(.12, () => speed(hover ? 0 : 1)).pause();
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => {
    speed(1 + Math.min(Math.abs(s.getVelocity()) / 350, 6)); rest.restart(true);
  }});
  if (matchMedia('(hover:hover)').matches) {
    track.addEventListener('pointerenter', () => { hover = true; speed(0); });
    track.addEventListener('pointerleave', () => { hover = false; speed(1); });
  }

  /* ---------- Day to night ---------- */
  var d2n = document.querySelector('.d2n');
  d2n.classList.add('pinned');
  var clock = d2n.querySelector('[data-clock]'), nightClock = d2n.querySelector('.d2n-night .d2n-clock');
  var time = { m: 660 };
  var fmt = function () { var m = Math.round(time.m); return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2); };
  gsap.set('.d2n-night .d2n-in', { opacity: 0, y: 32 });
  gsap.timeline({ scrollTrigger: { trigger: d2n, start: 'top top', end: '+=180%', pin: true, scrub: true, invalidateOnRefresh: true } })
    .to(time, { m: 1080, duration: 1, ease: 'none', onUpdate: function () { clock.textContent = nightClock.textContent = fmt(); } }, 0)
    .to('.d2n-day .d2n-in', { opacity: 0, y: -32, duration: .2 }, .35)
    .to('.d2n-night', { opacity: 1, duration: .25 }, .45)
    .to('.d2n-night .d2n-in', { opacity: 1, y: 0, duration: .2 }, .65)
    .to({}, { duration: .25 }, 1);

  /* ---------- Signature dishes: sideways on wide screens, turning cards on small ---------- */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (min-height: 600px)', function () {
    var sig = document.querySelector('.sig'), track = sig.querySelector('.sig-track');
    sig.classList.add('sideways');
    var shift = function () { return Math.max(0, track.offsetWidth - sig.querySelector('.sig-head').offsetWidth); };
    var slide = gsap.to(track, { x: function () { return -shift(); }, ease: 'none',
      scrollTrigger: { trigger: sig, start: 'top top', end: function () { return '+=' + shift(); }, pin: true, scrub: true, invalidateOnRefresh: true } });
    $$('.sig-item').slice(2).forEach(function (el, i) {
      gsap.from(el, { rotation: i % 2 ? -4 : 4, scale: .9, ease: 'none',
        scrollTrigger: { trigger: el, containerAnimation: slide, start: 'left 100%', end: 'left 60%', scrub: true } });
    });
    return function () { sig.classList.remove('sideways'); };
  });
  mm.add('(max-width: 899px), (max-height: 599px)', function () {
    $$('.sig-item').forEach(function (el, i) {
      gsap.from(el, { y: 32, rotation: i % 2 ? -3 : 3, scale: .94, opacity: 0, duration: .7, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
  });

  /* ---------- Menu leaders draw in ---------- */
  $$('.carte .lead i').forEach(function (line) {
    gsap.from(line, { scaleX: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: line, start: 'top 92%', once: true } });
  });

  /* ---------- Story, word by word ---------- */
  var words = [];
  $$('[data-words]').forEach(function (p) {
    var parts = p.textContent.trim().split(' ');
    p.textContent = '';
    parts.forEach(function (t) {
      var span = document.createElement('span');
      span.className = 'w'; span.textContent = t;
      p.appendChild(span); p.appendChild(document.createTextNode(' '));
      words.push(span);
    });
  });
  gsap.fromTo(words, { opacity: .25 }, { opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '.story-text', start: 'top 80%', end: 'bottom 55%', scrub: true } });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

})();
