/* WAGFA website — site-wide behaviour (no dependencies). */
(() => {
  'use strict';
  const doc = document.documentElement;
  const desktop = window.matchMedia('(min-width: 1080px)');

  /* Footer copyright: always the current year (the build also writes it, for no-JS visitors). */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  /* Header: solid background once the page scrolls. */
  const header = document.querySelector('[data-header]');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Dropdown menus (desktop) and accordions (mobile panel). */
  const menuButtons = [...document.querySelectorAll('.has-menu > .nav-link')];
  const closeMenus = (except) => menuButtons.forEach((b) => { if (b !== except) b.setAttribute('aria-expanded', 'false'); });
  menuButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      if (desktop.matches) closeMenus(btn);
      btn.setAttribute('aria-expanded', String(!open));
    });
    btn.parentElement.addEventListener('focusout', (e) => {
      if (desktop.matches && !btn.parentElement.contains(e.relatedTarget)) btn.setAttribute('aria-expanded', 'false');
    });
  });
  document.addEventListener('click', (e) => { if (desktop.matches && !e.target.closest('.has-menu')) closeMenus(); });

  /* Mobile off-canvas navigation. */
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('primary-nav');
  const closeBtn = nav && nav.querySelector('.menu-close');
  let lastFocus = null;
  const openNav = () => {
    lastFocus = document.activeElement;
    doc.classList.add('nav-open');
    toggle.setAttribute('aria-expanded', 'true');
    setTimeout(() => closeBtn && closeBtn.focus(), 50);
  };
  const closeNav = () => {
    doc.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (lastFocus) lastFocus.focus();
  };
  if (toggle && nav) {
    toggle.addEventListener('click', () => (doc.classList.contains('nav-open') ? closeNav() : openNav()));
    closeBtn && closeBtn.addEventListener('click', closeNav);
    nav.addEventListener('click', (e) => { if (e.target === nav) closeNav(); });
    nav.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !doc.classList.contains('nav-open')) return;
      const items = [...nav.querySelectorAll('a[href], button')].filter((el) => el.offsetParent !== null);
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    nav.querySelectorAll('.mega a, .primary-nav__extra a').forEach((a) => a.addEventListener('click', () => { if (!desktop.matches) doc.classList.remove('nav-open'); }));
    desktop.addEventListener('change', () => { doc.classList.remove('nav-open'); closeMenus(); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (doc.classList.contains('nav-open')) closeNav();
    const open = menuButtons.find((b) => b.getAttribute('aria-expanded') === 'true');
    if (open && desktop.matches) { closeMenus(); open.focus(); }
  });

  /* Club directory: filter by region. */
  const chips = document.querySelectorAll('.chip[data-region]');
  const clubs = document.querySelectorAll('.club-card[data-region]');
  const clubCount = document.querySelector('[data-club-count]');
  chips.forEach((chip) => chip.addEventListener('click', () => {
    const region = chip.dataset.region;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    let shown = 0;
    clubs.forEach((card) => { card.hidden = region !== 'all' && card.dataset.region !== region; if (!card.hidden) shown++; });
    if (clubCount) clubCount.textContent = region === 'all' ? `Showing all ${shown} clubs` : `Showing ${shown} club${shown === 1 ? '' : 's'} in ${region}`;
  }));

  /* Upcoming events: drop anything that has finished since the site was last built. */
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const ended = (el) => { const [y, m, d] = el.dataset.end.split('-').map(Number); return new Date(y, m - 1, d) < today; };
  document.querySelectorAll('[data-events="upcoming"] > [data-end], .menu-events > [data-end]').forEach((el) => { if (ended(el)) el.remove(); });
  document.querySelectorAll('[data-events="upcoming"]').forEach((list) => {
    if (!list.children.length) list.insertAdjacentHTML('afterend', '<p class="empty-note">No upcoming events are listed right now. Check with your club for local events.</p>');
  });

  /* Count-up animation for statistics. */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const counters = document.querySelectorAll('[data-count]');
  if (!reduceMotion && 'IntersectionObserver' in window && counters.length) {
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      const el = entry.target, target = Number(el.dataset.count), start = performance.now(), dur = 1300;
      const tick = (t) => {
        const p = Math.min(1, (t - start) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString('en-AU');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.5 });
    counters.forEach((c) => io.observe(c));
  }

  /* Record spotlight slider (dots + gentle auto-advance; pauses on hover/focus, respects reduced motion). */
  document.querySelectorAll('[data-slider]').forEach((slider) => {
    const slides = [...slider.querySelectorAll('.spotlight__slide')];
    const dots = [...slider.querySelectorAll('.spotlight__dot')];
    if (slides.length < 2) return;
    let index = 0, timer = null, paused = false;
    const show = (i) => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => { s.hidden = n !== index; });
      dots.forEach((d, n) => d.setAttribute('aria-current', String(n === index)));
    };
    dots.forEach((d, n) => d.addEventListener('click', () => { show(n); restart(); }));
    const restart = () => { clearInterval(timer); if (!reduceMotion) timer = setInterval(() => { if (!paused) show(index + 1); }, 7000); };
    slider.addEventListener('mouseenter', () => { paused = true; });
    slider.addEventListener('mouseleave', () => { paused = false; });
    slider.addEventListener('focusin', () => { paused = true; });
    slider.addEventListener('focusout', () => { paused = false; });
    restart();
  });

  /* Tournament carousel: swipe or scroll natively; arrows, dots and arrow keys page through the cards.
     Auto-scrolls every 6s (loops back to the start); pauses on hover, focus, off-screen or a hidden tab,
     stops for good once a visitor swipes or uses a control, has a pause/play button, and never runs with reduced motion. */
  document.querySelectorAll('[data-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('[data-carousel-track]');
    const controls = carousel.querySelector('.carousel__controls');
    const prev = carousel.querySelector('[data-carousel-prev]');
    const next = carousel.querySelector('[data-carousel-next]');
    const dotsBox = carousel.querySelector('[data-carousel-dots]');
    const count = carousel.querySelector('[data-carousel-count]');
    if (!track) return;
    let cards = [], perView = 1, pages = 1, page = 0;
    const smooth = reduceMotion ? 'auto' : 'smooth';
    const goTo = (p) => {
      page = Math.max(0, Math.min(pages - 1, p));
      const card = cards[Math.min(page * perView, cards.length - 1)];
      track.scrollTo({ left: page === pages - 1 ? track.scrollWidth : card.offsetLeft - track.offsetLeft - 6, behavior: smooth });
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
      page = track.scrollLeft >= max - 4 ? pages - 1 : Math.round(track.scrollLeft / (step * perView));
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= max - 4;
      [...dotsBox.children].forEach((d, n) => d.setAttribute('aria-current', String(n === page)));
      const first = Math.min(page * perView, cards.length - 1) + 1, last = Math.min(first + perView - 1, cards.length);
      count.textContent = first === last ? `${first} of ${cards.length}` : `${first}–${last} of ${cards.length}`;
    };
    const setup = () => {
      cards = [...track.children];
      if (!cards.length) { controls.hidden = true; return; }
      perView = Math.max(1, Math.round(track.clientWidth / cards[0].getBoundingClientRect().width));
      pages = Math.ceil(cards.length / perView);
      cards.forEach((c, n) => { c.setAttribute('role', 'group'); c.setAttribute('aria-roledescription', 'slide'); c.setAttribute('aria-label', `${n + 1} of ${cards.length}`); });
      controls.hidden = cards.length <= perView;
      dotsBox.innerHTML = '';
      for (let n = 0; n < pages; n++) {
        const dot = document.createElement('button');
        dot.type = 'button'; dot.className = 'carousel__dot';
        dot.setAttribute('aria-label', `Show tournaments, page ${n + 1} of ${pages}`);
        dot.addEventListener('click', () => goTo(n));
        dotsBox.appendChild(dot);
      }
      update();
    };
    const playBtn = carousel.querySelector('[data-carousel-play]');
    let autoTimer = null, stopped = reduceMotion, hovering = false, focused = false, onScreen = true;
    const setPlayState = () => {
      if (!playBtn) return;
      playBtn.setAttribute('aria-pressed', String(stopped));
      playBtn.setAttribute('aria-label', stopped ? 'Start automatic scrolling' : 'Pause automatic scrolling');
    };
    const tickAuto = () => {
      if (stopped || hovering || focused || !onScreen || document.hidden || pages < 2) return;
      goTo(page >= pages - 1 ? 0 : page + 1);
    };
    const startAuto = () => { clearInterval(autoTimer); if (!stopped) autoTimer = setInterval(tickAuto, 6000); setPlayState(); };
    const stopAuto = () => { stopped = true; clearInterval(autoTimer); setPlayState(); };
    if (playBtn) {
      playBtn.hidden = reduceMotion;
      playBtn.addEventListener('click', () => { if (stopped) { stopped = false; startAuto(); } else stopAuto(); });
    }
    carousel.addEventListener('mouseenter', () => { hovering = true; });
    carousel.addEventListener('mouseleave', () => { hovering = false; });
    carousel.addEventListener('focusin', (e) => { focused = e.target !== playBtn; });
    carousel.addEventListener('focusout', () => { focused = false; });
    track.addEventListener('pointerdown', stopAuto);
    track.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stopAuto(); }, { passive: true });
    [prev, next, dotsBox].forEach((el) => el.addEventListener('click', stopAuto));
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { threshold: 0.3 }).observe(carousel);
    prev.addEventListener('click', () => goTo(page - 1));
    next.addEventListener('click', () => goTo(page + 1));
    track.addEventListener('keydown', (e) => {
      if (e.target !== track) return;
      if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) stopAuto();
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(page + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(page - 1); }
      else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
      else if (e.key === 'End') { e.preventDefault(); goTo(pages - 1); }
    });
    let ticking = false;
    track.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); } }, { passive: true });
    let resizeTimer;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(setup, 150); });
    setup();
    startAuto();
  });

  /* Contact form: compose an email in the visitor's mail app. */
  const form = document.querySelector('[data-mailto-form]');
  if (form) {
    const topic = form.querySelector('[name="topic"]');
    const preset = new URLSearchParams(location.search).get('topic');
    if (preset && [...topic.options].some((o) => o.value === preset)) topic.value = preset;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const option = topic.options[topic.selectedIndex];
      const subject = `[WAGFA website] ${option.textContent}`;
      const body = `${data.get('message')}\n\n--\n${data.get('name')} <${data.get('email')}>${data.get('club') ? `\nClub: ${data.get('club')}` : ''}`;
      window.location.href = `mailto:${option.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const note = form.querySelector('[data-form-note]');
      if (note) note.hidden = false;
    });
  }
})();
