(function () {
  const cfg = window.POPFOLD_SITE || { repo: 'acboer/popfold', donate: [] };
  const I = window.PopIcons;
  const $ = s => document.querySelector(s);

  /* ---------- Text ---------- */
  const T = { opened: 'Opened {app}', added: '{app} popped into {folder}', free: 'Free · 64-bit · open source', ver: 'v{v} · 64-bit · free & open source', folders: ['Work', 'Games', 'Create'] };
  let version = null;

  /* ---------- Download: latest installer from GitHub ---------- */
  function updateVersionText() {
    document.querySelectorAll('[data-version]').forEach(el => {
      el.textContent = version ? T.ver.replace('{v}', version) : T.free;
    });
  }
  fetch('https://api.github.com/repos/' + cfg.repo + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(rel => {
      const exe = (rel.assets || []).find(a => /\.exe$/i.test(a.name));
      if (exe) document.querySelectorAll('[data-download]').forEach(a => { a.href = exe.browser_download_url; });
      version = (rel.tag_name || '').replace(/^v/, '') || null;
      updateVersionText();
    })
    .catch(() => { /* keep the link to the releases page */ });

  /* ---------- Donations ---------- */
  if (cfg.donate && cfg.donate.length) {
    const box = $('#support-links');
    cfg.donate.forEach(d => {
      const a = document.createElement('a');
      a.href = d.url; a.textContent = d.label; a.rel = 'noopener'; a.target = '_blank';
      box.appendChild(a);
    });
    $('#support').hidden = false;
  }

  /* ---------- Live desktop demo ---------- */
  const folders = [
    { apps: ['code', 'mail', 'notes', 'calendar', 'files', 'terminal'] },
    { apps: ['game', 'rocket', 'dice', 'star', 'cards', 'puzzle'] },
    { apps: ['paint', 'photos', 'music', 'video'] },
  ];
  const loose = ['chat', 'globe', 'weather'];
  const desk = $('#desk'), panel = $('#panel'), grid = $('#panel-grid'), toast = $('#toast');
  let openIdx = -1, fromTaskbar = false, toastTimer = 0;

  function preview(names) { return names.slice(0, 4).map(I.icon).join(''); }

  function renderDesk() {
    const wrap = $('#desk-icons');
    wrap.innerHTML = '';
    folders.forEach((f, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dfolder'; b.dataset.idx = i;
      b.innerHTML = '<span class="box">' + preview(f.apps) + '</span><span>' + T.folders[i] + '</span>';
      b.addEventListener('click', e => { e.stopPropagation(); toggle(i, false); });
      b.addEventListener('dragover', e => { e.preventDefault(); b.classList.add('drop'); });
      b.addEventListener('dragleave', () => b.classList.remove('drop'));
      b.addEventListener('drop', e => { e.preventDefault(); b.classList.remove('drop'); addTo(i, e.dataTransfer.getData('text/plain')); });
      wrap.appendChild(b);
    });
    loose.forEach(name => {
      const d = document.createElement('div');
      d.className = 'dicon'; d.draggable = true; d.dataset.app = name; d.title = 'Drag me onto a folder';
      d.innerHTML = '<span class="ico">' + I.icon(name) + '</span><span>' + I.label(name) + '</span>';
      d.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', name));
      wrap.appendChild(d);
    });
    $('#tb-folder').innerHTML = preview(folders[1].apps);
    if (openIdx >= 0) fill(openIdx);
  }

  function addTo(i, name) {
    if (!name || !loose.includes(name)) return;
    loose.splice(loose.indexOf(name), 1);
    folders[i].apps.unshift(name);
    renderDesk();
    flash(T.added.replace('{app}', I.label(name)).replace('{folder}', T.folders[i]));
  }

  function fill(i) {
    $('#panel-title').textContent = T.folders[i];
    grid.innerHTML = '';
    folders[i].apps.forEach((name, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'papp'; b.style.animationDelay = (k * 28) + 'ms';
      b.innerHTML = I.icon(name) + '<span>' + I.label(name) + '</span>';
      b.addEventListener('click', e => {
        e.stopPropagation();
        b.classList.add('launch');
        flash(T.opened.replace('{app}', I.label(name)));
        setTimeout(close, 380);
      });
      grid.appendChild(b);
    });
  }

  function toggle(i, tb) {
    if (openIdx === i && fromTaskbar === tb) { close(); return; }
    openIdx = i; fromTaskbar = tb;
    fill(i);
    document.querySelectorAll('.dfolder').forEach(f => f.classList.toggle('open', !tb && +f.dataset.idx === i));
    $('#tb-folder').classList.toggle('open', tb);
    const W = 330, rows = Math.ceil(folders[i].apps.length / 3), H = 58 + rows * 92;
    let x, y, ox, oy;
    if (tb) {
      const t = $('#tb-folder');
      const cx = t.offsetLeft + t.offsetWidth / 2;
      x = Math.max(10, Math.min(640 - W - 10, cx - W / 2)); y = 430 - 46 - 10 - H;
      ox = (cx - x) + 'px'; oy = '100%';
    } else {
      const f = document.querySelector('.dfolder[data-idx="' + i + '"]');
      const fx = f.offsetLeft + 18 + f.offsetWidth / 2, fy = f.offsetTop + 16 + 38;
      x = Math.max(10, Math.min(640 - W - 10, fx - W / 2)); y = Math.min(fy + 62,430 - 46 - 10 - H);
      ox = (fx - x) + 'px'; oy = (fy - y) + 'px';
    }
    panel.style.left = x + 'px'; panel.style.top = y + 'px';
    panel.style.setProperty('--ox', ox); panel.style.setProperty('--oy', oy);
    panel.hidden = false;
    panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = '';
  }

  function close() {
    if (openIdx < 0) return;
    openIdx = -1;
    panel.hidden = true;
    document.querySelectorAll('.dfolder').forEach(f => f.classList.remove('open'));
    $('#tb-folder').classList.remove('open');
  }

  function flash(msg) {
    toast.textContent = msg; toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 1600);
  }

  $('#tb-folder').addEventListener('click', e => { e.stopPropagation(); toggle(1, true); });
  panel.addEventListener('click', e => e.stopPropagation());
  desk.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.querySelectorAll('[data-style-btn]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    desk.dataset.style = b.dataset.styleBtn;
    document.querySelectorAll('[data-style-btn]').forEach(x => x.classList.toggle('on', x === b));
  }));

  // Scale the 640×430 desktop to fit its frame.
  const frame = $('#desk-frame');
  new ResizeObserver(() => {
    desk.style.transform = 'scale(' + ((frame.clientWidth - 20) / 640) + ')';
  }).observe(frame);

  /* ---------- Before / after ---------- */
  const all = I.names;
  $('#ba-messy').innerHTML = Array.from({ length: 30 }, (_, k) => I.icon(all[(k * 7) % all.length])).join('');
  $('#ba-tidy').innerHTML = folders.map(f => '<span class="mini-folder">' + preview(f.apps) + '</span>').join('');

  renderDesk();
})();
