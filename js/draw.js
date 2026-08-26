/* Canvas drawing primitives shared by every card template.
   Preview and export run the same code path, so what you see is what saves. */
(function () {
  const PC = (window.PC = window.PC || {});

  const STACK = "Archivo, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
  const font = (weight, size) => weight + ' ' + size + 'px ' + STACK;

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* Letter-spaced text, drawn glyph by glyph so tracking is identical
     everywhere. Returns the width painted. Set font + fillStyle first. */
  function trackedWidth(ctx, text, sp) {
    let w = 0;
    for (const ch of text) w += ctx.measureText(ch).width + sp;
    return Math.max(0, w - sp);
  }

  function tracked(ctx, text, x, y, sp, align) {
    const w = trackedWidth(ctx, text, sp);
    let cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    const prev = ctx.textAlign;
    ctx.textAlign = 'left';
    for (const ch of text) {
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + sp;
    }
    ctx.textAlign = prev;
    return w;
  }

  /* Cover-crop an image into a box; falls back to a labelled placeholder.
     `focus` is the vertical anchor of the crop: 0 keeps the top of the
     artwork (where cover wordmarks live), 0.5 centres, 1 keeps the bottom. */
  function cover(ctx, img, x, y, w, h, r, theme, focus) {
    ctx.save();
    rr(ctx, x, y, w, h, r || 0);
    ctx.clip();
    if (img && img.width) {
      const fy = focus == null ? 0.5 : focus;
      const s = Math.max(w / img.width, h / img.height);
      const dw = img.width * s, dh = img.height * s;
      ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) * fy, dw, dh);
    } else {
      ctx.fillStyle = theme ? theme.panel : '#2A2D2B';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = theme ? rgba(theme.muted, 0.55) : '#A3B18A';
      ctx.font = font(800, Math.round(h * 0.06));
      ctx.textBaseline = 'middle';
      tracked(ctx, 'ARTWORK', x + w / 2, y + h / 2, Math.round(h * 0.02), 'center');
    }
    ctx.restore();
  }

  /* Largest size in (min,max] keeping `text` inside maxW on one line. */
  function fitOne(ctx, text, maxW, weight, max, min, sp) {
    sp = sp || 0;
    for (let s = max; s > min; s -= 1) {
      ctx.font = font(weight, s);
      if (trackedWidth(ctx, text, sp) <= maxW) return s;
    }
    ctx.font = font(weight, min);
    return min;
  }

  function wrapAt(ctx, text, maxW) {
    const lines = [];
    for (const para of String(text).split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
        else line = test;
      }
      lines.push(line);
    }
    return lines;
  }

  /* Largest size whose wrapped block fits both maxW and maxH. */
  function fitBlock(ctx, text, maxW, maxH, weight, max, min, lh) {
    lh = lh || 1.18;
    for (let s = max; s > min; s -= 2) {
      ctx.font = font(weight, s);
      const lines = wrapAt(ctx, text, maxW);
      if (lines.length * s * lh <= maxH) return { size: s, lines: lines, lh: lh };
    }
    ctx.font = font(weight, min);
    return { size: min, lines: wrapAt(ctx, text, maxW), lh: lh };
  }

  function scrim(ctx, x, y, w, h, hex, from, to, dir) {
    const g = dir === 'up'
      ? ctx.createLinearGradient(x, y + h, x, y)
      : ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, rgba(hex, from));
    g.addColorStop(0.55, rgba(hex, from + (to - from) * 0.62));
    g.addColorStop(1, rgba(hex, to));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }

  /* Cached tileable noise -- echoes the printed-paper grain of the artwork. */
  let noiseTile = null;
  function grain(ctx, w, h, alpha) {
    if (!alpha) return;
    if (!noiseTile) {
      const n = document.createElement('canvas');
      n.width = n.height = 160;
      const nc = n.getContext('2d');
      const d = nc.createImageData(160, 160);
      let seed = 20250826;
      for (let i = 0; i < d.data.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = seed % 255;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
        d.data[i + 3] = 255;
      }
      nc.putImageData(d, 0, 0);
      noiseTile = n;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(noiseTile, 'repeat');
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* Scannable-code style bar strip, deterministic per seed string. */
  function codeBars(ctx, x, y, w, h, seed, color, count) {
    count = count || 23;
    const gap = (w / count) * 0.42;
    const bw = (w - gap * (count - 1)) / count;
    let s = hash(seed || 'card');
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const bh = h * (0.26 + ((s >>> 8) % 1000) / 1000 * 0.74);
      rr(ctx, x + i * (bw + gap), y + (h - bh) / 2, bw, bh, bw / 2);
      ctx.fill();
    }
  }

  function playBadge(ctx, cx, cy, r, bg, fg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    const t = r * 0.42;
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(cx - t * 0.6 + r * 0.07, cy - t);
    ctx.lineTo(cx + t + r * 0.07, cy);
    ctx.lineTo(cx - t * 0.6 + r * 0.07, cy + t);
    ctx.closePath();
    ctx.fill();
  }

  /* "LISTEN ON  PLATFORM" lockup, drawn from a top baseline. Returns width. */
  function cta(ctx, label, platform, x, y, size, theme, align) {
    ctx.textBaseline = 'top';
    const spA = size * 0.16, sizeB = size * 1.16, spB = sizeB * 0.09;
    ctx.font = font(700, size);
    const wA = label ? trackedWidth(ctx, label, spA) : 0;
    ctx.font = font(900, sizeB);
    const wB = platform ? trackedWidth(ctx, platform, spB) : 0;
    const gapW = label && platform ? size * 0.75 : 0;
    const total = wA + gapW + wB;
    let cx = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
    if (label) {
      ctx.font = font(700, size);
      ctx.fillStyle = theme.muted;
      tracked(ctx, label, cx, y + (sizeB - size) * 0.62, spA);
      cx += wA + gapW;
    }
    if (platform) {
      ctx.font = font(900, sizeB);
      ctx.fillStyle = theme.ink;
      tracked(ctx, platform, cx, y, spB);
    }
    return total;
  }

  function pill(ctx, text, x, y, size, theme, align) {
    ctx.font = font(800, size);
    const sp = size * 0.14;
    const tw = trackedWidth(ctx, text, sp);
    const padX = size * 1.2, h = size * 2.6;
    const w = tw + padX * 2;
    const px = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    ctx.fillStyle = theme.accent;
    rr(ctx, px, y, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = theme.onAccent;
    ctx.textBaseline = 'top';
    tracked(ctx, text, px + padX, y + (h - size) / 2 - size * 0.04, sp);
    return w;
  }

  function progress(ctx, x, y, w, pct, theme) {
    const h = 8;
    ctx.fillStyle = rgba(theme.rule, 0.28);
    rr(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = theme.ink;
    rr(ctx, x, y, Math.max(h, w * pct), h, h / 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * pct, y + h / 2, h * 1.5, 0, Math.PI * 2); ctx.fill();
  }

  PC.draw = {
    STACK: STACK, font: font, rgba: rgba, rr: rr, cover: cover, tracked: tracked,
    trackedWidth: trackedWidth, fitOne: fitOne, wrapAt: wrapAt, fitBlock: fitBlock,
    scrim: scrim, grain: grain, codeBars: codeBars, playBadge: playBadge,
    cta: cta, pill: pill, progress: progress, hash: hash,
  };
})();
