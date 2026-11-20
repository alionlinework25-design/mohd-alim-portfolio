/* ==========================================================
   Portfolio dashboard
   - edits data/content.json through generated forms
   - live preview (draft is stored in localStorage, site reads it with ?preview)
   - publishes straight to GitHub via the REST API -> Netlify redeploys
   Your GitHub token stays in this browser and is only ever sent to api.github.com.
   ========================================================== */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const DRAFT_KEY = 'ma-draft';
  const SETTINGS_KEY = 'ma-gh-settings';
  const TOKEN_KEY = 'ma-gh-token';

  /* ---------------- schema: drives every form ---------------- */
  const SCHEMA = [
    { group: 'Identity' },
    { key: 'profile', label: 'Profile', kind: 'object', hint: 'Your name, contact details and resume file.', fields: [
      ['firstName', 'First name'], ['lastName', 'Last name'], ['role', 'Role / title'], ['since', 'Designing since (year)'],
      ['location', 'Location'], ['email', 'Email', 'email'], ['phone', 'Phone'], ['behance', 'Portfolio link (Behance)', 'url'],
      ['resume', 'Resume PDF path'], ['availability', 'Availability line (contact section)']
    ] },
    { key: 'meta', label: 'SEO', kind: 'object', hint: 'What Google and link previews show.', fields: [
      ['title', 'Page title'], ['description', 'Meta description', 'textarea'], ['url', 'Site URL', 'url']
    ] },
    { group: 'Page sections' },
    { key: 'hero', label: 'Hero', kind: 'object', hint: 'The first screen. The 2nd headline line is shown in gold italics.', fields: [
      ['eyebrow', 'Small line above headline'], ['lines', 'Headline (one line per row)', 'lines'], ['sub', 'Intro paragraph', 'textarea']
    ] },
    { key: 'marquee', label: 'Brand marquee', kind: 'lines', hint: 'Scrolling names under the hero. One per row.' },
    { key: 'manifesto', label: 'Manifesto', kind: 'text', hint: 'The big paragraph that lights up word by word as you scroll.' },
    { key: 'stats', label: 'Stats', kind: 'list', hint: 'Animated counters.', title: i => `${i.value ?? ''}${i.suffix || ''} — ${i.label || ''}`, fields: [
      ['value', 'Number', 'number'], ['suffix', 'Suffix (e.g. +)'], ['label', 'Label']
    ] },
    { key: 'experience', label: 'Experience', kind: 'list', hint: 'Horizontal-scroll job cards. Newest first.', title: i => `${i.role || 'Role'} — ${i.company || ''}`, fields: [
      ['role', 'Role'], ['company', 'Company'], ['location', 'Location'], ['start', 'Start'], ['end', 'End'], ['points', 'Highlights (one per row)', 'lines']
    ] },
    { key: 'projects', label: 'Projects', kind: 'list', hint: 'Shown as a stack of premium visiting cards. Each card links to its website. Pick a dark card colour.', title: i => i.name || 'Project', swatch: i => i.color, fields: [
      ['name', 'Name'], ['type', 'Type / one-liner'], ['url', 'Website', 'url'], ['dates', 'Dates'], ['color', 'Card colour', 'color'], ['tags', 'Tags (one per row)', 'lines']
    ] },
    { key: 'reels', label: 'Reels', kind: 'list', hint: 'Vertical videos shown in phone frames. Put the .mp4 (and a .jpg poster) in assets/video/ in the repo, then enter the paths. Keep each clip short (~12s, under 2 MB).', title: i => `${i.title || 'Reel'} — ${i.brand || ''}`, fields: [
      ['title', 'Title'], ['brand', 'Brand / client'], ['src', 'Video path (e.g. assets/video/clip.mp4)'], ['poster', 'Poster image path (.jpg)']
    ] },
    { key: 'workCategories', label: 'Portfolio categories', kind: 'list', hint: 'Filter tabs above the portfolio grid. The id must match the "Category id" used by items.', title: i => `${i.label || 'Category'} (${i.id || 'id'})`, fields: [
      ['id', 'Category id (e.g. statics)'], ['label', 'Tab label']
    ] },
    { key: 'work', label: 'Portfolio items', kind: 'list', hint: 'Every piece in the portfolio grid, in display order. Kind: image, page (long website page that scrolls) or video. Add files to assets/work/<category>/ in the repo first. Thumbnails ~760px wide WebP; videos ~10s MP4 under 1.5 MB.', title: i => `[${i.cat || '?'}] ${i.title || 'Item'}`, fields: [
      ['cat', 'Category id'], ['title', 'Title'], ['note', 'Short note'], ['kind', 'Kind: image / page / video'],
      ['thumb', 'Thumbnail path (.webp)'], ['full', 'Full image path (image/page)'], ['src', 'Video path (.mp4, video only)'],
      ['frame', 'Page frame: mobile (leave blank for desktop)'], ['w', 'Thumb width (px)', 'number'], ['h', 'Thumb height (px)', 'number']
    ] },
    { key: 'skills', label: 'Skills', kind: 'lines', hint: 'One skill per row.' },
    { key: 'aiSkills', label: 'AI skills', kind: 'lines', hint: 'One per row. Shown beside the AI orbit.' },
    { key: 'tools', label: 'Tools', kind: 'object', hint: 'Design tools scroll in a strip; AI tools orbit.', fields: [
      ['design', 'Design tools (one per row)', 'lines'], ['ai', 'AI tools (one per row)', 'lines']
    ] },
    { key: 'education', label: 'Education', kind: 'list', title: i => i.title || 'Qualification', fields: [
      ['title', 'Qualification'], ['place', 'Institute'], ['year', 'Year(s)']
    ] },
    { key: 'certifications', label: 'Certifications', kind: 'list', title: i => i.title || 'Certificate', fields: [
      ['title', 'Certificate'], ['issuer', 'Issuer']
    ] },
    { key: 'contact', label: 'Contact', kind: 'object', hint: 'The 2nd headline line is shown in gold italics.', fields: [
      ['lines', 'Headline (one line per row)', 'lines'], ['sub', 'Paragraph', 'textarea']
    ] },
    { group: 'Publishing' },
    { key: '_publish', label: 'GitHub & publish' },
    { key: '_json', label: 'Raw JSON' }
  ];

  /* ---------------- state ---------------- */
  let content = null;          // working copy
  let liveSnapshot = '';       // last published / loaded JSON string
  let view = 'overview';
  let settings = { owner: '', repo: '', branch: 'main', path: 'data/content.json' };
  let token = '';
  try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) {}
  token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';

  /* ---------------- utils ---------------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const getAt = (obj, path) => path.reduce((o, k) => (o == null ? undefined : o[k]), obj);
  const setAt = (obj, path, val) => { let o = obj; path.slice(0, -1).forEach((k, i) => { if (o[k] == null) o[k] = typeof path[i + 1] === 'number' ? [] : {}; o = o[k]; }); o[path[path.length - 1]] = val; };
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const toB64 = bytes => { let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(bin); };
  const fromB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
  const pretty = o => JSON.stringify(o, null, 2) + '\n';

  function toast(msg, err) {
    const t = $('#toast'); t.textContent = msg; t.classList.toggle('err', !!err); t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), err ? 6000 : 3200);
  }

  function markDirty() {
    const dirty = pretty(content) !== liveSnapshot;
    $('#dirtyBadge').hidden = !dirty;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(content)); } catch (e) {}
    refreshPreviewSoon();
  }

  /* ---------------- GitHub ---------------- */
  const connected = () => !!(token && settings.owner && settings.repo);
  const repoPath = p => p.split('/').map(encodeURIComponent).join('/');
  async function gh(url, opts = {}) {
    const res = await fetch('https://api.github.com' + url, {
      ...opts,
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: 'Bearer ' + token, ...(opts.headers || {}) }
    });
    if (!res.ok) {
      let m = res.status + ''; try { m += ' ' + (await res.json()).message; } catch (e) {}
      throw new Error('GitHub: ' + m);
    }
    return res.status === 204 ? null : res.json();
  }
  const getFile = path => gh(`/repos/${settings.owner}/${settings.repo}/contents/${repoPath(path)}?ref=${encodeURIComponent(settings.branch)}`);
  async function putFile(path, b64, message) {
    let sha;
    try { sha = (await getFile(path)).sha; } catch (e) { if (!/404/.test(e.message)) throw e; }
    return gh(`/repos/${settings.owner}/${settings.repo}/contents/${repoPath(path)}`, {
      method: 'PUT', body: JSON.stringify({ message, content: b64, branch: settings.branch, ...(sha ? { sha } : {}) })
    });
  }

  function updateConn() {
    const s = $('#connState');
    s.textContent = connected() ? `${settings.owner}/${settings.repo}` : 'offline';
    s.classList.toggle('ok', connected());
  }

  async function publish() {
    if (!connected()) { go('_publish'); toast('Connect GitHub first.', true); return; }
    const msgEl = $('#commitMsg');
    const message = (msgEl && msgEl.value.trim()) || 'Update portfolio content';
    const btn = $('#publishBtn'); btn.disabled = true; btn.textContent = 'publishing…';
    try {
      const json = pretty(content);
      const r = await putFile(settings.path, toB64(new TextEncoder().encode(json)), message);
      liveSnapshot = json; markDirty();
      toast('Published ✓ Netlify will redeploy in about a minute.');
      if (view === 'overview' || view === '_publish') renderView();
      return r;
    } catch (e) { toast(e.message, true); }
    finally { btn.disabled = false; btn.textContent = 'publish'; }
  }

  async function pullFromGitHub() {
    const f = await getFile(settings.path);
    const json = fromB64(f.content);
    content = JSON.parse(json); liveSnapshot = pretty(content); markDirty();
  }

  /* ---------------- preview ---------------- */
  const frame = () => $('#frame');
  function reloadPreview() { if (!$('#preview').hidden) frame().src = '../?preview=1&t=' + Date.now(); }
  const refreshPreviewSoon = debounce(reloadPreview, 900);

  /* ---------------- form builders ---------------- */
  function field(path, label, type = 'text') {
    const v = getAt(content, path);
    const id = 'f_' + path.join('_');
    let input;
    if (type === 'textarea') input = `<textarea id="${id}" data-path='${JSON.stringify(path)}' data-type="text">${esc(v)}</textarea>`;
    else if (type === 'lines') input = `<textarea id="${id}" data-path='${JSON.stringify(path)}' data-type="lines" rows="${Math.max(3, (v || []).length + 1)}">${esc((v || []).join('\n'))}</textarea>`;
    else if (type === 'color') input = `<input id="${id}" type="color" data-path='${JSON.stringify(path)}' data-type="text" value="${esc(v || '#222222')}">`;
    else if (type === 'number') input = `<input id="${id}" type="number" data-path='${JSON.stringify(path)}' data-type="number" value="${esc(v)}">`;
    else input = `<input id="${id}" type="${type === 'email' ? 'email' : type === 'url' ? 'url' : 'text'}" data-path='${JSON.stringify(path)}' data-type="text" value="${esc(v)}">`;
    return `<label class="field" for="${id}"><span>${esc(label)}</span>${input}</label>`;
  }

  function objectForm(sec) {
    const wide = f => ['textarea', 'lines'].includes(f[2]);
    const short = sec.fields.filter(f => !wide(f)), long = sec.fields.filter(wide);
    return `<div class="grid2">${short.map(f => field([sec.key, f[0]], f[1], f[2])).join('')}</div>${long.map(f => field([sec.key, f[0]], f[1], f[2])).join('')}`;
  }

  function listForm(sec) {
    const items = getAt(content, [sec.key]) || [];
    return items.map((it, i) => `
      <div class="item ${i === 0 && items.length < 3 ? '' : 'closed'}" data-i="${i}">
        <div class="item-head" data-toggle>
          <span class="num">${String(i + 1).padStart(2, '0')}</span>
          ${sec.swatch ? `<span class="swatch" style="background:${esc(sec.swatch(it))}"></span>` : ''}
          <b>${esc(sec.title(it))}</b>
          <button class="icon-btn" data-move="-1" data-i="${i}" title="Move up">↑</button>
          <button class="icon-btn" data-move="1" data-i="${i}" title="Move down">↓</button>
          <button class="icon-btn" data-del="${i}" title="Delete">✕</button>
        </div>
        <div class="item-body">
          <div class="grid2">${sec.fields.filter(f => f[2] !== 'lines').map(f => field([sec.key, i, f[0]], f[1], f[2])).join('')}</div>
          ${sec.fields.filter(f => f[2] === 'lines').map(f => field([sec.key, i, f[0]], f[1], f[2])).join('')}
        </div>
      </div>`).join('') + `<button class="btn btn-ghost" data-add>+ add ${esc(sec.label.toLowerCase().replace(/s$/, ''))}</button>`;
  }

  /* ---------------- views ---------------- */
  function overview() {
    const c = content;
    const tiles = [
      ['experience', 'roles', (c.experience || []).length],
      ['projects', 'projects', (c.projects || []).length],
      ['skills', 'skills', (c.skills || []).length + (c.aiSkills || []).length],
      ['tools', 'tools', ((c.tools || {}).design || []).length + ((c.tools || {}).ai || []).length]
    ];
    return `
      <div class="tiles">${tiles.map(t => `<div class="tile" data-go="${t[0]}"><b>${t[2]}</b><span>${t[1]}</span></div>`).join('')}</div>
      <div class="card">
        <h2>Status</h2>
        <p class="hint">Edits save automatically as a draft in this browser. Publishing commits them to GitHub, and Netlify rebuilds the live site.</p>
        <div class="row">
          <span class="status ${connected() ? 'ok' : 'bad'}">${connected() ? `connected to ${esc(settings.owner)}/${esc(settings.repo)} · ${esc(settings.branch)}` : 'GitHub not connected'}</span>
          <span class="status ${pretty(content) === liveSnapshot ? 'ok' : ''}">${pretty(content) === liveSnapshot ? 'draft matches published' : 'draft has unpublished changes'}</span>
        </div>
        <div class="row" style="margin-top:18px">
          ${connected() ? '' : '<button class="btn btn-primary" data-go="_publish">connect GitHub</button>'}
          <button class="btn btn-ghost" data-act="preview">open preview</button>
          <a class="btn btn-ghost" style="display:inline-flex;align-items:center" href="../" target="_blank" rel="noopener">view live site ↗</a>
        </div>
      </div>
      <div class="card">
        <h2>Recent publishes</h2>
        <p class="hint">Latest commits that changed <code>${esc(settings.path)}</code>.</p>
        <ul class="commits" id="commits">${connected() ? '<li>loading…</li>' : '<li>connect GitHub to see history</li>'}</ul>
      </div>`;
  }

  async function loadCommits() {
    const ul = $('#commits'); if (!ul || !connected()) return;
    try {
      const list = await gh(`/repos/${settings.owner}/${settings.repo}/commits?path=${encodeURIComponent(settings.path)}&sha=${encodeURIComponent(settings.branch)}&per_page=6`);
      ul.innerHTML = list.length ? list.map(c => `<li><b>${esc(c.commit.message.split('\n')[0])}</b><span>${new Date(c.commit.author.date).toLocaleString()}</span></li>`).join('') : '<li>no commits yet</li>';
    } catch (e) { ul.innerHTML = `<li>${esc(e.message)}</li>`; }
  }

  function publishView() {
    return `
      <div class="card">
        <h2>Connect GitHub</h2>
        <p class="hint">Create a <b>fine-grained personal access token</b> on GitHub with access to only this repository and <b>Contents: Read and write</b>. The token stays in this browser and is only sent to api.github.com.</p>
        <div class="grid2">
          <label class="field"><span>GitHub username / org</span><input id="s_owner" value="${esc(settings.owner)}" placeholder="your-username"></label>
          <label class="field"><span>Repository</span><input id="s_repo" value="${esc(settings.repo)}" placeholder="mohd-alim-portfolio"></label>
          <label class="field"><span>Branch</span><input id="s_branch" value="${esc(settings.branch)}"></label>
          <label class="field"><span>Content file path</span><input id="s_path" value="${esc(settings.path)}"></label>
        </div>
        <label class="field"><span>Access token</span><input id="s_token" type="password" value="${esc(token)}" placeholder="github_pat_…" autocomplete="off"></label>
        <label class="row" style="margin-bottom:16px;color:var(--dim)"><input type="checkbox" id="s_remember" ${localStorage.getItem(TOKEN_KEY) ? 'checked' : ''}> remember token on this device</label>
        <div class="row">
          <button class="btn btn-primary" data-act="connect">save &amp; test</button>
          <button class="btn btn-ghost" data-act="pull" ${connected() ? '' : 'disabled'}>load latest from GitHub</button>
          <button class="btn btn-danger" data-act="disconnect">forget token</button>
        </div>
      </div>
      <div class="card">
        <h2>Publish</h2>
        <p class="hint">Commits your draft to <code>${esc(settings.path)}</code>.</p>
        <label class="field"><span>Commit message</span><input id="commitMsg" placeholder="Update portfolio content"></label>
        <button class="btn btn-primary" data-act="publish">publish now</button>
      </div>
      <div class="card">
        <h2>Replace resume PDF</h2>
        <p class="hint">Uploads a new PDF to <code>${esc((content.profile || {}).resume || 'assets/resume.pdf')}</code> (path set in Profile).</p>
        <div class="row"><input type="file" id="pdfFile" accept="application/pdf"><button class="btn btn-ghost" data-act="pdf">upload PDF</button></div>
      </div>
      <div class="card">
        <h2>Backup</h2>
        <p class="hint">Works without GitHub too. Download, then replace <code>data/content.json</code> in the repo by hand.</p>
        <div class="row">
          <button class="btn btn-ghost" data-act="download">download content.json</button>
          <label class="btn btn-ghost" style="display:inline-flex;align-items:center">import JSON<input type="file" id="importFile" accept="application/json" hidden></label>
          <button class="btn btn-danger" data-act="reset">discard draft</button>
        </div>
      </div>`;
  }

  function jsonView() {
    return `<div class="card"><h2>Raw JSON</h2><p class="hint">Advanced. Changes apply when you click “apply”.</p>
      <textarea class="json" id="jsonBox" spellcheck="false">${esc(pretty(content))}</textarea>
      <div class="row" style="margin-top:12px"><button class="btn btn-primary" data-act="applyJson">apply</button></div></div>`;
  }

  function renderNav() {
    $('#sideNav').innerHTML = `<button data-go="overview" class="${view === 'overview' ? 'on' : ''}">Overview</button>` +
      SCHEMA.map(s => s.group ? `<div class="grp">${esc(s.group)}</div>` :
        `<button data-go="${s.key}" class="${view === s.key ? 'on' : ''}">${esc(s.label)}${s.kind === 'list' ? `<span>${(content[s.key] || []).length}</span>` : ''}</button>`).join('');
  }

  function renderView() {
    const sec = SCHEMA.find(s => s.key === view);
    $('#viewTitle').textContent = view === 'overview' ? 'Overview' : sec.label;
    let html;
    if (view === 'overview') html = overview();
    else if (view === '_publish') html = publishView();
    else if (view === '_json') html = jsonView();
    else {
      const body = sec.kind === 'object' ? objectForm(sec)
        : sec.kind === 'list' ? listForm(sec)
        : sec.kind === 'lines' ? field([sec.key], sec.label + ' (one per row)', 'lines')
        : field([sec.key], sec.label, 'textarea');
      html = `<div class="card"><h2>${esc(sec.label)}</h2>${sec.hint ? `<p class="hint">${esc(sec.hint)}</p>` : ''}${body}</div>`;
    }
    $('#editor').innerHTML = html;
    renderNav();
    if (view === 'overview') loadCommits();
  }

  function go(v) { view = v; renderView(); $('.side').classList.remove('open'); scrollTo(0, 0); try { sessionStorage.setItem('ma-view', v); } catch (e) {} }

  /* ---------------- events ---------------- */
  document.addEventListener('input', e => {
    const el = e.target; if (!el.dataset.path) return;
    const path = JSON.parse(el.dataset.path);
    let v = el.value;
    if (el.dataset.type === 'lines') v = v.split('\n').map(s => s.trim()).filter(Boolean);
    if (el.dataset.type === 'number') v = v === '' ? '' : Number(v);
    setAt(content, path, v);
    // live-update item titles in lists
    const item = el.closest('.item');
    if (item) {
      const sec = SCHEMA.find(s => s.key === view);
      const it = content[sec.key][+item.dataset.i];
      $('.item-head b', item).textContent = sec.title(it);
      const sw = $('.swatch', item); if (sw && sec.swatch) sw.style.background = sec.swatch(it);
    }
    markDirty();
  });

  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-go],[data-act],[data-add],[data-del],[data-move],[data-toggle]');
    if (!t) return;
    if (t.dataset.go) return go(t.dataset.go);
    const sec = SCHEMA.find(s => s.key === view);

    if (t.dataset.move !== undefined) {
      e.stopPropagation();
      const arr = content[sec.key], i = +t.dataset.i, j = i + +t.dataset.move;
      if (j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]]; markDirty(); renderView(); return;
    }
    if (t.dataset.del !== undefined) {
      e.stopPropagation();
      const it = content[sec.key][+t.dataset.del];
      if (!confirm(`Delete “${sec.title(it)}”?`)) return;
      content[sec.key].splice(+t.dataset.del, 1); markDirty(); renderView(); return;
    }
    if (t.dataset.add !== undefined) {
      const blank = Object.fromEntries(sec.fields.map(f => [f[0], f[2] === 'lines' ? [] : f[2] === 'number' ? 0 : f[2] === 'color' ? '#2a2440' : '']));
      (content[sec.key] = content[sec.key] || []).push(blank); markDirty(); renderView();
      const items = $$('.item'); items.forEach(x => x.classList.add('closed')); items[items.length - 1].classList.remove('closed');
      return;
    }
    if (t.dataset.toggle !== undefined) { t.parentElement.classList.toggle('closed'); return; }

    const act = t.dataset.act;
    if (act === 'preview') openPreview();
    if (act === 'publish') publish();
    if (act === 'connect') {
      settings = { owner: $('#s_owner').value.trim(), repo: $('#s_repo').value.trim(), branch: $('#s_branch').value.trim() || 'main', path: $('#s_path').value.trim() || 'data/content.json' };
      token = $('#s_token').value.trim();
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY);
      ($('#s_remember').checked ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
      updateConn();
      try { await getFile(settings.path); toast('Connected ✓'); } catch (err) { toast(err.message, true); }
      renderView();
    }
    if (act === 'disconnect') { token = ''; localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); updateConn(); renderView(); toast('Token removed from this browser.'); }
    if (act === 'pull') {
      if (pretty(content) !== liveSnapshot && !confirm('Replace your unpublished draft with the version on GitHub?')) return;
      try { await pullFromGitHub(); renderView(); toast('Loaded latest from GitHub.'); } catch (err) { toast(err.message, true); }
    }
    if (act === 'pdf') {
      const f = $('#pdfFile').files[0];
      if (!f) return toast('Choose a PDF first.', true);
      if (!connected()) return toast('Connect GitHub first.', true);
      if (f.size > 20 * 1024 * 1024) return toast('PDF is over 20 MB.', true);
      try {
        t.disabled = true; t.textContent = 'uploading…';
        const b64 = toB64(new Uint8Array(await f.arrayBuffer()));
        await putFile((content.profile || {}).resume || 'assets/resume.pdf', b64, 'Update resume PDF');
        toast('Resume uploaded ✓');
      } catch (err) { toast(err.message, true); }
      finally { t.disabled = false; t.textContent = 'upload PDF'; }
    }
    if (act === 'download') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([pretty(content)], { type: 'application/json' }));
      a.download = 'content.json'; a.click(); URL.revokeObjectURL(a.href);
    }
    if (act === 'reset') {
      if (!confirm('Discard all unpublished changes in this browser?')) return;
      localStorage.removeItem(DRAFT_KEY); content = JSON.parse(liveSnapshot); markDirty(); renderView(); toast('Draft discarded.');
    }
    if (act === 'applyJson') {
      try { content = JSON.parse($('#jsonBox').value); markDirty(); toast('JSON applied.'); renderNav(); }
      catch (err) { toast('Invalid JSON: ' + err.message, true); }
    }
  });

  document.addEventListener('change', async e => {
    if (e.target.id !== 'importFile') return;
    const f = e.target.files[0]; if (!f) return;
    try { content = JSON.parse(await f.text()); markDirty(); renderView(); toast('Imported.'); }
    catch (err) { toast('Invalid JSON file.', true); }
  });

  function openPreview() { $('#preview').hidden = false; reloadPreview(); }
  $('#previewBtn').addEventListener('click', () => { $('#preview').hidden ? openPreview() : ($('#preview').hidden = true); });
  $('#closePreview').addEventListener('click', () => { $('#preview').hidden = true; });
  $('#reloadPreview').addEventListener('click', reloadPreview);
  $('#publishBtn').addEventListener('click', publish);
  $('#menuBtn').addEventListener('click', () => $('.side').classList.toggle('open'));
  $('#deviceSeg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#deviceSeg button').forEach(x => x.classList.toggle('on', x === b));
    frame().style.width = b.dataset.w;
  });
  addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); publish(); } });
  addEventListener('beforeunload', e => { if (pretty(content || {}) !== liveSnapshot) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------- boot ---------------- */
  (async function boot() {
    updateConn();
    try {
      const res = await fetch('../data/content.json', { cache: 'no-store' });
      const live = await res.json();
      liveSnapshot = pretty(live);
      const draft = localStorage.getItem(DRAFT_KEY);
      content = draft ? JSON.parse(draft) : live;
    } catch (e) {
      content = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}');
      toast('Could not load ../data/content.json — serve the site over http.', true);
    }
    view = sessionStorage.getItem('ma-view') || 'overview';
    if (view !== 'overview' && !SCHEMA.some(s => s.key === view)) view = 'overview';
    renderView();
    $('#dirtyBadge').hidden = pretty(content) === liveSnapshot;
  })();
})();
