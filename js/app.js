/* Studio wiring: fields -> canvases -> PNG. */
(function () {
  const PC = window.PC;
  const $ = (sel) => document.querySelector(sel);

  const state = {
    theme: 'woodsmoke',
    grain: 0.05,
    img: null,
    artName: (window.PC_HERO && window.PC_HERO.name) || '',
    enabled: new Set(PC.TEMPLATES.map((t) => t.id)),
    d: {
      eyebrow: 'SONG',
      title: 'CARE',
      subtitle: 'Haywood D, Simon Barjona',
      cta: 'LISTEN ON',
      platform: 'SPOTIFY',
      lyric: 'Every green thing you kept alive\nwas practice for keeping me.',
      elapsed: '1:24',
      duration: '3:47',
    },
  };

  const cards = new Map(); // id -> { canvas, tpl }

  /* ---------- rendering ---------- */

  function renderOne(tpl) {
    const entry = cards.get(tpl.id);
    if (!entry) return;
    const ctx = entry.canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tpl.w, tpl.h);
    ctx.save();
    tpl.draw(ctx, {
      d: state.d,
      t: PC.THEMES[state.theme],
      img: state.img,
      grain: state.grain,
    });
    ctx.restore();
  }

  function renderAll() {
    for (const tpl of PC.TEMPLATES) if (state.enabled.has(tpl.id)) renderOne(tpl);
  }

  /* ---------- card shells ---------- */

  function buildGrid() {
    const grid = $('#grid');
    grid.innerHTML = '';
    cards.clear();

    const visible = PC.TEMPLATES.filter((t) => state.enabled.has(t.id));
    $('#empty').hidden = visible.length > 0;

    for (const tpl of visible) {
      const fig = document.createElement('figure');
      fig.className = 'card';
      fig.dataset.ratio = (tpl.w / tpl.h).toFixed(2);
      if (tpl.w / tpl.h < 0.8) fig.classList.add('is-tall');
      if (tpl.w / tpl.h > 2.4) fig.classList.add('is-wide');

      const head = document.createElement('figcaption');
      head.className = 'card-head';
      head.innerHTML =
        '<div><b>' + tpl.label + '</b><span>' + tpl.w + ' × ' + tpl.h + ' · ' + tpl.note + '</span></div>';

      const btns = document.createElement('div');
      btns.className = 'card-btns';
      const dl = document.createElement('button');
      dl.className = 'btn btn-sm';
      dl.textContent = 'PNG';
      dl.onclick = () => download(tpl);
      const cp = document.createElement('button');
      cp.className = 'btn btn-sm btn-ghost';
      cp.textContent = 'Copy';
      cp.onclick = () => copy(tpl, cp);
      btns.append(dl, cp);
      head.append(btns);

      const shell = document.createElement('div');
      shell.className = 'card-shell';
      const canvas = document.createElement('canvas');
      canvas.width = tpl.w;
      canvas.height = tpl.h;
      shell.append(canvas);

      fig.append(head, shell);
      grid.append(fig);
      cards.set(tpl.id, { canvas: canvas, tpl: tpl });
    }
    renderAll();
  }

  /* ---------- export ---------- */

  const slug = (s) =>
    String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'card';

  function fileName(tpl) {
    return slug(state.d.title) + '_' + tpl.id + '_' + tpl.w + 'x' + tpl.h + '.png';
  }

  function toBlob(tpl) {
    return new Promise((resolve, reject) => {
      const entry = cards.get(tpl.id);
      if (!entry) return reject(new Error('not rendered'));
      entry.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png');
    });
  }

  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function download(tpl) {
    try {
      saveBlob(await toBlob(tpl), fileName(tpl));
      toast('Saved ' + fileName(tpl));
    } catch (err) {
      toast('Export failed: ' + err.message, true);
    }
  }

  async function downloadAll() {
    const visible = PC.TEMPLATES.filter((t) => state.enabled.has(t.id));
    for (const tpl of visible) {
      try {
        saveBlob(await toBlob(tpl), fileName(tpl));
        await new Promise((r) => setTimeout(r, 220)); // let the browser queue each save
      } catch (err) {
        toast('Export failed: ' + err.message, true);
        return;
      }
    }
    toast('Saved ' + visible.length + ' PNG' + (visible.length === 1 ? '' : 's'));
  }

  async function copy(tpl, btn) {
    try {
      const blob = await toBlob(tpl);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      btn.textContent = 'Copied';
      setTimeout(() => (btn.textContent = 'Copy'), 1400);
    } catch (err) {
      toast('Clipboard blocked: ' + err.message, true);
    }
  }

  let toastTimer;
  function toast(msg, bad) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.toggle('bad', !!bad);
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
  }

  /* ---------- artwork ---------- */

  function loadArt(uri, name) {
    const img = new Image();
    img.onload = () => {
      state.img = img;
      state.artName = name;
      $('#art-name').textContent = name;
      renderAll();
    };
    img.onerror = () => toast('Could not read that image', true);
    img.src = uri;
  }

  function takeFile(file) {
    if (!file || !/^image\//.test(file.type)) return toast('Drop an image file', true);
    const fr = new FileReader();
    fr.onload = () => loadArt(fr.result, file.name.replace(/\.[^.]+$/, ''));
    fr.readAsDataURL(file);
  }

  /* ---------- controls ---------- */

  function bindFields() {
    document.querySelectorAll('[data-field]').forEach((el) => {
      const key = el.dataset.field;
      el.value = state.d[key];
      el.addEventListener('input', () => {
        state.d[key] = el.value;
        renderAll();
      });
    });
  }

  function buildThemes() {
    const wrap = $('#themes');
    Object.entries(PC.THEMES).forEach(([id, th]) => {
      const b = document.createElement('button');
      b.className = 'swatch' + (id === state.theme ? ' on' : '');
      b.title = th.label;
      b.dataset.theme = id;
      b.innerHTML = th.swatch.map((c) => '<i style="background:' + c + '"></i>').join('');
      b.append(Object.assign(document.createElement('span'), { textContent: th.label }));
      b.onclick = () => {
        state.theme = id;
        wrap.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('on', s.dataset.theme === id));
        renderAll();
      };
      wrap.append(b);
    });
  }

  function buildTemplateToggles() {
    const wrap = $('#formats');
    PC.TEMPLATES.forEach((tpl) => {
      const id = 'fmt-' + tpl.id;
      const row = document.createElement('label');
      row.className = 'check';
      row.innerHTML =
        '<input type="checkbox" id="' + id + '" checked>' +
        '<span><b>' + tpl.label + '</b><em>' + tpl.w + '×' + tpl.h + '</em></span>';
      row.querySelector('input').addEventListener('change', (e) => {
        if (e.target.checked) state.enabled.add(tpl.id);
        else state.enabled.delete(tpl.id);
        buildGrid();
      });
      wrap.append(row);
    });
  }

  function bindArtwork() {
    const zone = $('#drop');
    const input = $('#file');
    zone.addEventListener('click', () => input.click());
    input.addEventListener('change', () => takeFile(input.files[0]));
    ['dragenter', 'dragover'].forEach((ev) =>
      zone.addEventListener(ev, (e) => {
        e.preventDefault();
        zone.classList.add('over');
      })
    );
    ['dragleave', 'drop'].forEach((ev) =>
      zone.addEventListener(ev, (e) => {
        e.preventDefault();
        zone.classList.remove('over');
      })
    );
    zone.addEventListener('drop', (e) => takeFile(e.dataTransfer.files[0]));
  }

  /* ---------- boot ---------- */

  async function boot() {
    bindFields();
    buildThemes();
    buildTemplateToggles();
    bindArtwork();

    $('#grain').addEventListener('input', (e) => {
      state.grain = Number(e.target.value) / 1000;
      $('#grain-val').textContent = e.target.value === '0' ? 'off' : e.target.value;
      renderAll();
    });
    $('#download-all').addEventListener('click', downloadAll);

    // Canvas measures text with whatever font is loaded at draw time, so wait.
    if (document.fonts && document.fonts.load) {
      try {
        await Promise.all([
          document.fonts.load('900 100px Archivo'),
          document.fonts.load('800 40px Archivo'),
          document.fonts.load('700 40px Archivo'),
          document.fonts.load('600 40px Archivo'),
        ]);
      } catch (e) { /* fall back to the system stack */ }
    }

    buildGrid();

    if (window.PC_HERO) {
      $('#art-name').textContent = window.PC_HERO.name;
      loadArt(window.PC_HERO.uri, window.PC_HERO.name);
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
