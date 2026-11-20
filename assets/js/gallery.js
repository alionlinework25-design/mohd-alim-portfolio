/* ==========================================================
   Portfolio gallery
   - filter tabs by category, 12 pieces at a time ("show more")
   - only small thumbnails load in the grid; full files load on open
   - lightbox: images, long website pages (scroll inside), videos
   window.Gallery.render(content)
   ========================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const PAGE = 12;

  let items = [], cats = [], filter = 'all', shown = PAGE, list = [], current = -1, lastFocus = null;

  const filtered = () => (filter === 'all' ? items : items.filter(i => i.cat === filter));

  function badge(it) {
    if (it.kind === 'video') return '<span class="wk-badge">▶ play</span>';
    if (it.kind === 'page') return '<span class="wk-badge">↕ full page</span>';
    return '';
  }

  function card(it, idx) {
    const cat = cats.find(c => c.id === it.cat);
    return `
      <button class="wk-card wk-${esc(it.kind)}" data-idx="${idx}" aria-label="Open ${esc(it.title)}" data-cursor="${it.kind === 'video' ? 'play' : 'view'}">
        <span class="wk-media" style="aspect-ratio:${it.w || 4}/${it.h || 5}">
          <img src="${esc(it.thumb)}" alt="${esc(it.title)}" width="${it.w || ''}" height="${it.h || ''}" loading="lazy" decoding="async">
          ${it.kind === 'video' && it.src ? `<video muted loop playsinline preload="none" data-src="${esc(it.src)}"></video>` : ''}
          ${badge(it)}
        </span>
        <span class="wk-cap">
          <small>${esc(cat ? cat.label : it.cat)}</small>
          <b>${esc(it.title)}</b>
          ${it.note ? `<em>${esc(it.note)}</em>` : ''}
        </span>
      </button>`;
  }

  function renderFilters() {
    const counts = c => (c === 'all' ? items.length : items.filter(i => i.cat === c).length);
    $('#workFilters').innerHTML = [{ id: 'all', label: 'All work' }, ...cats]
      .filter(c => counts(c.id))
      .map(c => `<button role="tab" aria-selected="${c.id === filter}" class="${c.id === filter ? 'on' : ''}" data-filter="${esc(c.id)}">${esc(c.label)}<sup>${counts(c.id)}</sup></button>`)
      .join('');
  }

  // "All work": one block per category (heading, count, first few pieces, "view all")
  const PER_GROUP = 6;
  function renderGrouped() {
    const grid = $('#workGrid');
    grid.classList.add('is-grouped');
    list = [];
    const blocks = cats.map(cat => {
      const all = items.filter(i => i.cat === cat.id);
      if (!all.length) return '';
      const start = list.length;
      const some = all.slice(0, PER_GROUP);
      list.push(...some);
      return `
        <div class="wk-group">
          <div class="wk-group-head">
            <h3>${esc(cat.label)}<sup>${all.length}</sup></h3>
            ${all.length > some.length ? `<button class="wk-viewall" data-filter="${esc(cat.id)}">view all ${all.length} →</button>` : ''}
          </div>
          <div class="work-grid">${some.map((it, i) => card(it, start + i)).join('')}</div>
        </div>`;
    }).join('');
    grid.innerHTML = blocks;
    const cards = $$('.wk-card', grid);
    wireCards(cards);
    $('#workMore').hidden = true;
    $('#workCount').textContent = `${items.length} pieces · ${cats.filter(c => items.some(i => i.cat === c.id)).length} categories`;
    if (!reduce) cards.forEach(c => gsap.fromTo(c, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: c, start: 'top 92%' } }));
    if (window.ScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  function renderGrid(append) {
    if (filter === 'all') return renderGrouped();
    $('#workGrid').classList.remove('is-grouped');
    list = filtered();
    const grid = $('#workGrid');
    const from = append ? grid.children.length : 0;
    const slice = list.slice(from, shown);
    const html = slice.map((it, i) => card(it, from + i)).join('');
    if (append) grid.insertAdjacentHTML('beforeend', html); else grid.innerHTML = html;
    const fresh = [...grid.children].slice(from);
    wireCards(fresh);
    const more = $('#workMore');
    more.hidden = shown >= list.length;
    $('#workCount').textContent = `${Math.min(shown, list.length)} of ${list.length}`;
    if (!reduce) gsap.fromTo(fresh, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.05, clearProps: 'transform' });
    if (window.ScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  // video cards preview on hover (desktop) — the file only loads when needed
  function wireCards(cards) {
    cards.forEach(c => {
      const v = $('video', c);
      if (!v || !fine || reduce) return;
      c.addEventListener('pointerenter', () => { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); c.classList.add('is-playing'); });
      c.addEventListener('pointerleave', () => { v.pause(); c.classList.remove('is-playing'); });
    });
  }

  /* ---------------- lightbox ---------------- */
  let closing = null; // pending close animation — cancelled if the viewer reopens straight away
  function open(idx) {
    current = idx; lastFocus = document.activeElement;
    const lb = $('#lightbox');
    if (closing) { closing.kill(); closing = null; }
    lb.hidden = false; document.documentElement.classList.add('lb-open');
    window.__lenis && window.__lenis.stop();
    show();
    if (!reduce) gsap.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' });
    $('.lb-close', lb).focus();
  }

  function close() {
    const lb = $('#lightbox');
    if (lb.hidden || closing) return;
    const done = () => {
      closing = null;
      lb.hidden = true; $('.lb-stage', lb).innerHTML = '';
      document.documentElement.classList.remove('lb-open');
      window.__lenis && window.__lenis.start();
      lastFocus && lastFocus.focus && lastFocus.focus();
    };
    if (reduce) done(); else closing = gsap.to(lb, { opacity: 0, duration: 0.25, onComplete: done });
  }

  function step(d) { current = (current + d + list.length) % list.length; show(d); }

  function show(dir = 0) {
    const it = list[current]; if (!it) return;
    const lb = $('#lightbox'), stage = $('.lb-stage', lb);
    let html;
    if (it.kind === 'video') {
      html = `<video class="lb-video" src="${esc(it.src)}" poster="${esc(it.thumb)}" controls autoplay muted loop playsinline></video>`;
    } else if (it.kind === 'page') {
      html = `<div class="lb-scroll${it.frame === 'mobile' ? ' is-mobile' : ''}" data-lenis-prevent tabindex="0" aria-label="Scroll to see the full page"><img src="${esc(it.full)}" alt="${esc(it.title)}"></div>`;
    } else {
      html = `<img class="lb-img" src="${esc(it.full)}" alt="${esc(it.title)}">`;
    }
    stage.innerHTML = `<div class="lb-loading"></div>${html}`;
    const media = stage.lastElementChild;
    const loaded = () => stage.classList.add('is-loaded');
    stage.classList.remove('is-loaded');
    const img = media.tagName === 'IMG' ? media : $('img', media);
    if (img) { img.complete ? loaded() : img.addEventListener('load', loaded, { once: true }); }
    else loaded();
    if (!reduce && dir) gsap.fromTo(media, { x: dir * 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });

    const cat = cats.find(c => c.id === it.cat);
    $('.lb-count', lb).textContent = `${String(current + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')} · ${cat ? cat.label : ''}`;
    $('.lb-title', lb).textContent = it.title;
    $('.lb-note', lb).textContent = it.kind === 'page' ? `${it.note || ''} · scroll to see the whole page` : (it.note || '');

    // warm up the next image so arrows feel instant
    const nx = list[(current + 1) % list.length];
    if (nx && nx.kind !== 'video' && nx.full) { const p = new Image(); p.src = nx.full; }
  }

  function wire() {
    $('#workFilters').addEventListener('click', e => {
      const b = e.target.closest('[data-filter]'); if (!b || b.dataset.filter === filter) return;
      filter = b.dataset.filter; shown = PAGE; renderFilters(); renderGrid(false);
    });
    $('#workMore').addEventListener('click', () => { shown += PAGE; renderGrid(true); });
    $('#workGrid').addEventListener('click', e => {
      const v = e.target.closest('.wk-viewall');
      if (v) {
        filter = v.dataset.filter; shown = PAGE; renderFilters(); renderGrid(false);
        const top = $('#workFilters');
        window.__lenis ? window.__lenis.scrollTo(top, { offset: -110, duration: 1.2 }) : top.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const c = e.target.closest('.wk-card'); if (c) open(+c.dataset.idx);
    });
    const lb = $('#lightbox');
    $('.lb-close', lb).addEventListener('click', close);
    $('.lb-prev', lb).addEventListener('click', () => step(-1));
    $('.lb-next', lb).addEventListener('click', () => step(1));
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-stage')) close(); });
    addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    let sx = 0, sy = 0;
    lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  window.Gallery = {
    render(c) {
      items = (c.work || []).filter(i => i && i.thumb);
      cats = c.workCategories || [];
      const sec = $('#portfolio');
      if (!sec) return;
      sec.hidden = !items.length;
      if (!items.length) return;
      if (!sec.dataset.wired) { wire(); sec.dataset.wired = '1'; }
      renderFilters(); renderGrid(false);
    }
  };
})();
