/* ==========================================================
   Mohd Alim — portfolio
   1. load content (data/content.json, or a dashboard draft in ?preview mode)
   2. render components
   3. run motion (GSAP + ScrollTrigger + Lenis)
   ========================================================== */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const params = new URLSearchParams(location.search);
  const isPreview = params.has('preview');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  document.documentElement.classList.add(reduce ? 'no-motion' : 'js');
  if (!reduce && !isPreview) document.body.classList.add('is-loading');

  /* ---------------- helpers ---------------- */
  // letters are wrapped per word so words never break mid-way
  const chars = t => String(t).split(/(\s+)/).map(part => /^\s+$/.test(part) ? ' '
    : part ? `<span class="wd">${[...part].map(c => `<span class="ch">${esc(c)}</span>`).join('')}</span>` : '').join('');
  const words = t => String(t).split(/\s+/).filter(Boolean).map(w => `<span class="w">${esc(w)}</span>`).join(' ');
  const lines = arr => (arr || []).map(l => `<span class="line"><span>${chars(l)}</span></span>`).join('');
  const prettyUrl = u => String(u || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/(index\.(php|html))?$/, '');
  const fullUrl = u => (/^https?:\/\//.test(u) ? u : 'https://' + u);
  const safeColor = c => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#1d1d21');

  async function loadContent() {
    if (isPreview) {
      try { const d = localStorage.getItem('ma-draft'); if (d) return JSON.parse(d); } catch (e) { /* fall through */ }
    }
    const res = await fetch('data/content.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('content.json ' + res.status);
    return res.json();
  }

  /* ---------------- components ---------------- */
  // Premium visiting card: inset gold frame, foil monogram, serif name, small-caps details
  const VisitingCard = ({ mono, meta, name, sub, left, right, color, href, leftClass = '' }) => `
    <div class="vcard" style="--c:${safeColor(color)}" ${href ? `data-href="${esc(href)}" data-cursor="visit"` : ''}>
      <div class="vc-frame"></div>
      <div class="vc-top"><span class="vc-mono foil">${esc(mono)}</span><span class="vc-meta">${esc(meta)}</span></div>
      <div class="vc-main"><h3 class="vc-name">${esc(name)}</h3>${sub ? `<p class="vc-sub">${esc(sub)}</p>` : ''}</div>
      <div class="vc-rule"></div>
      <div class="vc-bottom"><span class="${leftClass}">${esc(left)}</span><span>${esc(right)}</span></div>
    </div>`;
  // reverse side of the card: just the monogram
  const CardBack = ({ mono, tag, color }) => `
    <div class="vcard vcard-back" style="--c:${safeColor(color)}">
      <div class="vc-frame"></div>
      <span class="vc-big foil">${esc(mono)}</span>
      <span class="vc-tag">${esc(tag)}</span>
    </div>`;

  function render(c) {
    const p = c.profile || {};
    const name = `${p.firstName || ''} ${p.lastName || ''}`.trim();

    // meta
    if (c.meta) {
      document.title = c.meta.title || document.title;
      const d = $('meta[name="description"]'); if (d && c.meta.description) d.content = c.meta.description;
    }

    // resume links
    $$('#navResume, #heroResume, #workCv, #workCvView').forEach(a => { a.href = p.resume || '#'; });

    // hero
    const h = c.hero || {};
    $('#heroEyebrow').textContent = h.eyebrow || '';
    $('#heroTitle').innerHTML = lines(h.lines);
    $('#heroTitle').setAttribute('aria-label', (h.lines || []).join(' '));
    $('#heroSub').textContent = h.sub || '';
    const mono = ((p.firstName || '')[0] || '') + ((p.lastName || '')[0] || '');
    $('#cardStack').innerHTML =
      CardBack({ mono: mono.toLowerCase(), tag: p.since ? `est. ${p.since}` : '', color: '#1b1a17' }) +
      CardBack({ mono: mono.toLowerCase(), tag: p.role || '', color: '#201e1a' }) +
      VisitingCard({
        mono: mono.toLowerCase(), meta: p.since ? `est. ${p.since}` : '',
        name, sub: p.role, left: p.email, right: (p.location || '').split(',')[0], color: '#171614'
      });

    // marquee (duplicated for a seamless loop)
    const mq = (c.marquee || []).map(m => `<span>${esc(m)}</span>`).join('');
    $('#marquee').innerHTML = mq + mq;

    // manifesto
    $('#manifestoText').innerHTML = words(c.manifesto || '');

    // stats
    $('#stats').innerHTML = (c.stats || []).map(s => `
      <div class="stat" data-reveal>
        <div class="stat-num"><span class="count" data-to="${Number(s.value) || 0}">${reduce ? Number(s.value) || 0 : 0}</span>${s.suffix ? `<sup>${esc(s.suffix)}</sup>` : ''}</div>
        <p class="stat-label">${esc(s.label)}</p>
      </div>`).join('');

    // experience
    const exp = c.experience || [];
    $('#expTrack').innerHTML = exp.map((e, i) => `
      <article class="exp-card">
        <div class="exp-index">0${i + 1} / 0${exp.length}</div>
        <div class="exp-years">${esc(e.start)}<i>—</i><small>${esc(e.end)}</small></div>
        <h3 class="exp-role">${esc(e.role)}</h3>
        <div class="exp-company">${esc(e.company)}${e.location ? ` · ${esc(e.location)}` : ''}</div>
        <ul class="exp-points">${(e.points || []).map(pt => `<li>${esc(pt)}</li>`).join('')}</ul>
      </article>`).join('');

    // projects
    const pr = c.projects || [];
    $('#projectStack').innerHTML = pr.map((x, i) => VisitingCard({
      mono: `N°${String(i + 1).padStart(2, '0')}`, meta: x.dates,
      name: x.name, sub: x.type,
      left: (x.tags || []).join(' · '), leftClass: 'vc-tags',
      right: x.url ? `${prettyUrl(x.url)} ↗` : '',
      color: x.color, href: x.url ? fullUrl(x.url) : ''
    })).join('');
    $('#projectsIndex').innerHTML = pr.map((x, i) => `
      <li class="${i === 0 ? 'is-active' : ''}"><span>${esc(x.name)}</span>${x.url ? `<a href="${esc(fullUrl(x.url))}" target="_blank" rel="noopener">visit ↗</a>` : ''}</li>`).join('');

    // reels (phone component)
    const reels = c.reels || [];
    const rMid = (reels.length - 1) / 2;
    $('#reels').hidden = !reels.length;
    $('#reelFan').innerHTML = reels.map((r, i) => `
      <figure class="phone" style="--fx:${(i - rMid) * 210}px;--fy:${Math.abs(i - rMid) * 40}px;--fr:${(i - rMid) * 6}deg">
        <div class="phone-screen"><video muted loop playsinline preload="none" poster="${esc(r.poster)}" src="${esc(r.src)}" aria-label="${esc(r.title)}"></video></div>
        <figcaption><b>${esc(r.title)}</b>${esc(r.brand)}</figcaption>
      </figure>`).join('');
    // videos only play while the section is on screen (and never for reduced motion)
    if (!reduce && 'IntersectionObserver' in window) {
      const vids = $$('#reelFan video');
      new IntersectionObserver(([e]) => vids.forEach(v => e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.15 }).observe($('#reels'));
    }

    // portfolio gallery (assets/js/gallery.js)
    window.Gallery && window.Gallery.render(c);

    // skills
    $('#skillList').innerHTML = (c.skills || []).map((s, i) => `<li data-reveal><small>${String(i + 1).padStart(2, '0')}</small>${esc(s)}</li>`).join('');

    // AI
    $('#aiSkills').innerHTML = (c.aiSkills || []).map(s => `<li data-reveal>${esc(s)}</li>`).join('');
    const ai = (c.tools && c.tools.ai) || [];
    const half = Math.ceil(ai.length / 2);
    const chip = (t, ring, i, n) => `<div class="orbit-chip" data-ring="${ring}" data-a="${(Math.PI * 2 / n) * i + (ring === 2 ? 0.5 : 0)}"><b>${esc(t)}</b></div>`;
    $('#orbit').innerHTML = `<div class="orbit-core">ai<br>arsenal</div><div class="orbit-ring r1"></div><div class="orbit-ring r2"></div>` +
      ai.slice(0, half).map((t, i) => chip(t, 1, i, half)).join('') +
      ai.slice(half).map((t, i) => chip(t, 2, i, ai.length - half)).join('');
    sizeOrbit();

    // tools
    const tl = ((c.tools && c.tools.design) || []).map(t => `<span>${esc(t)}</span>`).join('');
    $('#toolRow').innerHTML = tl + tl + tl;

    // education + certs
    $('#eduList').innerHTML =
      (c.education || []).map(e => `
        <div class="edu-row" data-reveal><h3>${esc(e.title)}</h3><span class="edu-year">${esc(e.year)}</span><p>${esc(e.place)}</p></div>`).join('') +
      (c.certifications || []).map(e => `
        <div class="edu-row" data-reveal><h3><span class="edu-tag">certified</span><br>${esc(e.title)}</h3><span class="edu-year"></span><p>${esc(e.issuer)}</p></div>`).join('');

    // contact
    const ct = c.contact || {};
    $('#availability').textContent = p.availability || '';
    $('#contactTitle').innerHTML = lines(ct.lines);
    $('#contactSub').textContent = ct.sub || '';
    const mail = $('#contactEmail');
    mail.textContent = p.email || '';
    mail.href = 'mailto:' + (p.email || '');
    $('#contactLinks').innerHTML = [
      p.behance && `<a href="${esc(fullUrl(p.behance))}" target="_blank" rel="noopener" data-scramble>behance ↗</a>`,
      p.phone && `<a href="tel:${esc(p.phone.replace(/\s/g, ''))}" data-scramble>${esc(p.phone)}</a>`,
      p.resume && `<a href="${esc(p.resume)}" download data-scramble>resume (pdf) ↓</a>`,
      p.location && `<span>${esc(p.location)}</span>`
    ].filter(Boolean).join('');

    $('#footerName').textContent = `© ${name}`;
    $('#year').textContent = new Date().getFullYear();

    // project cards open their site
    $$('#projectStack .vcard').forEach(card => card.addEventListener('click', () => {
      if (card.dataset.href) window.open(card.dataset.href, '_blank', 'noopener');
    }));
  }

  // AI orbit: chips travel round two circles and always stay upright
  let orbitT = 0;
  function sizeOrbit() {
    const o = $('#orbit'); if (!o) return;
    const R = o.offsetWidth / 2;
    $$('.orbit-chip', o).forEach(c => {
      const ring = +c.dataset.ring;
      const r = ring === 1 ? R * 0.64 : R;
      const a = +c.dataset.a + orbitT * (ring === 1 ? 1 : -0.62);
      c.style.transform = `translate(${R + r * Math.cos(a)}px, ${R + r * Math.sin(a)}px)`;
    });
  }
  addEventListener('resize', sizeOrbit);

  /* ---------------- motion ---------------- */
  function motion() {
    const cine = window.HeroCinema && $('#heroCinema') ? window.HeroCinema($('#heroCinema')) : null;
    if (reduce) { $$('.count').forEach(el => { el.textContent = el.dataset.to; }); cine && cine.frame(); return; }
    gsap.registerPlugin(ScrollTrigger);

    // hero cinema: the doorway of light opens as you scroll, pauses off-screen
    if (cine) {
      cine.setOpen(0); cine.frame(); cine.start();
      ScrollTrigger.create({
        trigger: '.hero', start: 'top top', end: 'bottom top',
        onUpdate: s => cine.setOpen(0.3 + s.progress * 0.7),
        onToggle: s => (s.isActive ? cine.start() : cine.stop())
      });
      $('.hero').addEventListener('pointermove', e => cine.setPointer(e.clientX / innerWidth - 0.5));
    }

    // smooth scroll
    let lenis = null;
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      if (document.body.classList.contains('is-loading')) lenis.stop();
      window.__lenis = lenis; // handy for debugging in the console
    }

    // orbit spins only while it is on screen
    let orbitOn = false;
    ScrollTrigger.create({ trigger: '#orbit', start: 'top bottom', end: 'bottom top', onToggle: s => { orbitOn = s.isActive; } });
    gsap.ticker.add((t, dt) => { if (orbitOn) { orbitT += dt / 6000; sizeOrbit(); } });
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const t = a.getAttribute('href') === '#top' ? 0 : $(a.getAttribute('href'));
      if (t === null) return;
      e.preventDefault();
      lenis ? lenis.scrollTo(t, { duration: 1.6 }) : scrollTo({ top: t ? t.offsetTop : 0, behavior: 'smooth' });
    }));

    // nav hide / show
    let lastY = 0;
    const nav = $('.nav');
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: self => {
        const y = self.scroll();
        nav.classList.toggle('is-solid', y > 40);
        nav.classList.toggle('is-hidden', y > lastY && y > 300);
        lastY = y;
      }
    });

    // hero cards: explicit 3D resting positions (GSAP owns the transforms from here)
    $$('#cardStack .vcard').forEach((c, i) => {
      const d = 2 - i;
      // fanned like a small deck of visiting cards
      gsap.set(c, { z: -d * 50, y: -d * 20, x: d * 26, rotationZ: d * 4, filter: `brightness(${1 - d * 0.18})` });
    });

    // intro
    const intro = gsap.timeline({ paused: true });
    intro
      .from('.hero-title .ch', { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.022 })
      .from('.hero-fade', { y: 26, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.08 }, '-=.8')
      .from('#cardStack .vcard', { y: 160, rotateX: -50, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12 }, '-=1.1');

    if (document.body.classList.contains('is-loading')) {
      const n = { v: 0 };
      gsap.timeline()
        .to(n, { v: 100, duration: 1.4, ease: 'power2.inOut', onUpdate: () => { $('.loader-num').textContent = Math.round(n.v); } })
        .to('.loader', { yPercent: -100, duration: 1, ease: 'expo.inOut', onComplete: () => {
          $('.loader').remove(); document.body.classList.remove('is-loading'); lenis && lenis.start();
        } })
        .add(() => intro.play(), '-=.45');
    } else {
      const l = $('.loader'); l && l.remove();
      intro.play();
    }

    // hero: cards tilt with pointer and drift on scroll
    const stack = $('#cardStack');
    if (fine && stack) {
      const rx = gsap.quickTo(stack, 'rotationX', { duration: 0.8, ease: 'power3' });
      const ry = gsap.quickTo(stack, 'rotationY', { duration: 0.8, ease: 'power3' });
      gsap.set(stack, { rotationX: 22, rotationY: -14, rotationZ: -4 });
      $('.hero').addEventListener('pointermove', e => {
        const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
        rx(22 - y * 18); ry(-14 + x * 26);
      });
    }
    gsap.to('.hero-visual', { yPercent: 30, rotate: -8, scale: 0.9, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-copy', { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    // marquee skews with scroll velocity
    const skew = gsap.quickTo('.marquee-track', 'skewX', { duration: 0.5, ease: 'power3' });
    ScrollTrigger.create({ onUpdate: s => skew(gsap.utils.clamp(-12, 12, s.getVelocity() / -250)) });

    // section titles: split into chars + rise
    $$('.sec-title').forEach(t => {
      t.innerHTML = t.innerHTML.split(/<br\s*\/?>/i).map(part => {
        const tmp = document.createElement('div'); tmp.innerHTML = part;
        const html = [...tmp.childNodes].map(n => n.nodeType === 3 ? chars(n.textContent) : `<em>${chars(n.textContent)}</em>`).join('');
        return `<span class="line"><span>${html}</span></span>`;
      }).join('');
      gsap.from($$('.ch', t), { yPercent: 115, duration: 1, ease: 'expo.out', stagger: 0.015, scrollTrigger: { trigger: t, start: 'top 85%' } });
    });

    // generic reveals
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.07, overwrite: true })
    });

    // manifesto: pinned, word-by-word light up
    const mWords = $$('#manifestoText .w');
    gsap.to(mWords, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: '.manifesto', start: 'top top', end: '+=140%', scrub: 0.6, pin: true }
    });

    // stats count up
    $$('.count').forEach(el => {
      const o = { v: 0 };
      gsap.to(o, { v: +el.dataset.to, duration: 2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' }, onUpdate: () => { el.textContent = Math.round(o.v); } });
    });

    const mm = gsap.matchMedia();

    // experience: horizontal scroll on desktop
    mm.add('(min-width: 900px)', () => {
      const track = $('#expTrack');
      const dist = () => track.scrollWidth - innerWidth;
      gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.experience', start: 'top top', end: () => '+=' + dist(), scrub: 0.8, pin: true, invalidateOnRefresh: true }
      });
    });
    mm.add('(max-width: 899px)', () => {
      $$('.exp-card').forEach(c => gsap.from(c, { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 88%' } }));
    });

    // projects: pinned card stack, each card flies off to reveal the next
    const cards = $$('#projectStack .vcard');
    const idx = $$('#projectsIndex li');
    if (cards.length) {
      const place = (c, d) => ({ y: -d * 22, z: -d * 70, scale: 1 - d * 0.05, filter: `brightness(${1 - d * 0.18})` });
      cards.forEach((c, i) => gsap.set(c, { ...place(c, i), zIndex: cards.length - i }));
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '.projects', start: 'top top', end: () => '+=' + cards.length * 75 + '%', scrub: 0.8, pin: true,
          onUpdate: s => {
            const a = Math.min(cards.length - 1, Math.floor(s.progress * cards.length));
            idx.forEach((li, i) => li.classList.toggle('is-active', i === a));
          }
        }
      });
      cards.slice(0, -1).forEach((c, i) => {
        tl.to(c, { yPercent: -140, rotate: -14, rotateX: 35, opacity: 0, duration: 1, ease: 'power2.in' }, i);
        cards.slice(i + 1).forEach((n, j) => tl.to(n, { ...place(n, j), duration: 1, ease: 'power2.inOut' }, i));
      });
      tl.to({}, { duration: 0.6 }); // hold the last card
    }

    // reels: phones start stacked, then fan out as you scroll (desktop)
    mm.add('(min-width: 900px)', () => {
      const phones = $$('#reelFan .phone');
      if (!phones.length) return;
      const mid = (phones.length - 1) / 2;
      gsap.set(phones, { xPercent: -50, yPercent: -50, x: 0, y: 80, rotation: i => (i - mid) * 2, z: i => -Math.abs(i - mid) * 30, scale: 0.86 });
      gsap.timeline({ scrollTrigger: { trigger: '.reel-stage', start: 'top top', end: '+=120%', scrub: 0.8, pin: true } })
        .to(phones, {
          x: i => (i - mid) * Math.min(230, innerWidth * 0.17),
          y: i => Math.abs(i - mid) * 46,
          rotation: i => (i - mid) * 7,
          rotationY: i => (i - mid) * -12,
          z: i => -Math.abs(i - mid) * 90,
          scale: 1, ease: 'power2.out'
        })
        .fromTo($$('#reelFan figcaption'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.04, duration: 0.3 }, '-=0.3')
        .to({}, { duration: 0.25 });
    });

    // contact title scales in
    gsap.from('.contact-title .ch', { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.015, scrollTrigger: { trigger: '.contact-title', start: 'top 80%' } });
    gsap.from('.contact-title', { scale: 0.86, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'center center', scrub: true } });

    // cursor
    if (fine) {
      const cur = $('.cursor'), label = $('.cursor-label');
      const cx = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
      const cy = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
      addEventListener('pointermove', e => { cx(e.clientX); cy(e.clientY); });
      document.addEventListener('pointerover', e => {
        const l = e.target.closest('[data-cursor]');
        const a = e.target.closest('a, button, .skill-list li, .orbit-chip b');
        cur.classList.toggle('has-label', !!l);
        cur.classList.toggle('is-hover', !l && !!a);
        label.textContent = l ? l.dataset.cursor : '';
      });
    }

    // magnetic buttons
    if (fine) $$('[data-magnetic]').forEach(el => {
      const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, .4)' });
      const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, .4)' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.35); my((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });

    // text scramble on hover
    const glyphs = 'abcdefghijklmnopqrstuvwxyz!<>-_/[]{}=+*^?#';
    $$('[data-scramble]').forEach(el => {
      const orig = el.textContent; let raf;
      el.addEventListener('pointerenter', () => {
        let f = 0; cancelAnimationFrame(raf);
        const tick = () => {
          el.textContent = [...orig].map((ch, i) => (i < f / 2 || ch === ' ') ? ch : glyphs[(Math.random() * glyphs.length) | 0]).join('');
          if (f++ < orig.length * 2) raf = requestAnimationFrame(tick); else el.textContent = orig;
        };
        tick();
      });
    });

    document.fonts && document.fonts.ready.then(() => { sizeOrbit(); ScrollTrigger.refresh(); });
    addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* ---------------- boot ---------------- */
  loadContent()
    .then(c => { render(c); motion(); })
    .catch(err => {
      console.error(err);
      document.body.classList.remove('is-loading');
      const l = $('.loader'); l && l.remove();
      $('#heroTitle').textContent = 'Could not load content.';
      $('#heroSub').textContent = 'Serve this folder over http (not file://) so data/content.json can load.';
    });
})();
