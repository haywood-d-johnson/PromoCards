/* Card template registry.
   ------------------------------------------------------------------
   Every template is an object:
     { id, label, note, w, h, draw(ctx, c) }
   where `c` is { d: fields, t: theme, img: HTMLImageElement|null, grain: number }.

   To add a format, push another object onto PC.TEMPLATES -- the UI, the
   preview grid and the PNG export all pick it up with no other changes.
   ------------------------------------------------------------------ */
(function () {
  const PC = (window.PC = window.PC || {});
  const D = PC.draw;
  const f = D.font;

  /* Paint the ground for a card: flat colour + optional grain is applied at
     the end of each draw, so this only lays the base. */
  function ground(ctx, w, h, t) {
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, w, h);
  }

  const TEMPLATES = [
    /* 1 -- link-preview / share card. The layout in the reference image. */
    {
      id: 'share-wide',
      label: 'Share Wide',
      note: 'OG image, Twitter/X card, link preview',
      w: 1200, h: 630,
      draw: function (ctx, c) {
        const { d, t, img } = c;
        ground(ctx, 1200, 630, t);

        const pad = 52, art = 630 - pad * 2;
        D.cover(ctx, img, pad, pad, art, art, 6, t);

        const x = pad + art + 60, right = 1200 - 56, colW = right - x;
        ctx.textBaseline = 'top';

        const eSize = 22;
        const tSize = D.fitOne(ctx, d.title, colW, 900, 132, 40);
        const sSize = D.fitOne(ctx, d.subtitle, colW, 600, 44, 20);
        const blockH = eSize * 1.2 + 26 + tSize * 1.02 + 14 + sSize * 1.25;
        let y = (630 - blockH) / 2 - 26;

        ctx.font = f(800, eSize);
        ctx.fillStyle = t.muted;
        D.tracked(ctx, d.eyebrow, x, y, eSize * 0.24);
        y += eSize * 1.2 + 26;

        ctx.font = f(900, tSize);
        ctx.fillStyle = t.ink;
        ctx.fillText(d.title, x, y);
        y += tSize * 1.02 + 14;

        ctx.font = f(600, sSize);
        ctx.fillStyle = t.muted;
        ctx.fillText(d.subtitle, x, y);

        const badgeR = 30, cy = 630 - pad - badgeR - 6;
        D.playBadge(ctx, right - badgeR, cy, badgeR, t.accent, t.onAccent);
        D.cta(ctx, d.cta, d.platform, right - badgeR * 2 - 22, cy - 13, 21, t, 'right');

        D.grain(ctx, 1200, 630, c.grain);
      },
    },

    /* 2 -- feed post: art on top, information panel beneath. */
    {
      id: 'square-split',
      label: 'Square Split',
      note: 'Instagram / Facebook feed post',
      w: 1080, h: 1080,
      draw: function (ctx, c) {
        const { d, t, img } = c;
        ground(ctx, 1080, 1080, t);

        // Top-anchored crop: square artwork usually carries its title up there.
        const artH = 620;
        D.cover(ctx, img, 0, 0, 1080, artH, 0, t, 0);
        ctx.fillStyle = t.panel;
        ctx.fillRect(0, artH, 1080, 1080 - artH);

        const pad = 68, colW = 1080 - pad * 2;
        let y = artH + 58;
        ctx.textBaseline = 'top';

        ctx.font = f(800, 24);
        ctx.fillStyle = t.muted;
        D.tracked(ctx, d.eyebrow, pad, y, 6);
        y += 46;

        const tSize = D.fitOne(ctx, d.title, colW, 900, 116, 40);
        ctx.font = f(900, tSize);
        ctx.fillStyle = t.ink;
        ctx.fillText(d.title, pad, y);
        y += tSize * 1.04 + 12;

        const sSize = D.fitOne(ctx, d.subtitle, colW, 600, 40, 20);
        ctx.font = f(600, sSize);
        ctx.fillStyle = t.muted;
        ctx.fillText(d.subtitle, pad, y);

        D.codeBars(ctx, pad, 1080 - pad - 46, 260, 46, d.title, D.rgba(t.muted, 0.8));
        D.cta(ctx, d.cta, d.platform, 1080 - pad, 1080 - pad - 40, 22, t, 'right');

        D.grain(ctx, 1080, 1080, c.grain);
      },
    },

    /* 3 -- artwork takes the whole frame, text sits in a scrim. */
    {
      id: 'bleed-tile',
      label: 'Bleed Tile',
      note: 'Artwork-forward post, thumbnail',
      w: 1080, h: 1080,
      draw: function (ctx, c) {
        const { d, t, img } = c;
        ground(ctx, 1080, 1080, t);
        D.cover(ctx, img, 0, 0, 1080, 1080, 0, t);
        // Two passes: a long soft fall plus a hard foot, so type stays legible
        // no matter how bright the bottom of the artwork is. Scrims use the
        // theme's `photo` colour, which is dark even in light palettes.
        D.scrim(ctx, 0, 300, 1080, 780, t.photo, 0, 0.92);
        D.scrim(ctx, 0, 720, 1080, 360, t.photo, 0, 0.8);

        const pad = 76, colW = 1080 - pad * 2 - 40;
        ctx.textBaseline = 'top';

        const tSize = D.fitOne(ctx, d.title, colW, 900, 132, 44);
        const sSize = D.fitOne(ctx, d.subtitle, colW, 600, 40, 20);
        let y = 1080 - pad - sSize * 1.3 - tSize * 1.02 - 14;

        ctx.font = f(800, 23);
        ctx.fillStyle = t.glow;
        D.tracked(ctx, d.eyebrow, pad, y - 46, 6);

        ctx.font = f(900, tSize);
        ctx.fillStyle = '#EDECE8';
        ctx.fillText(d.title, pad, y);
        y += tSize * 1.02 + 14;

        ctx.font = f(600, sSize);
        ctx.fillStyle = D.rgba(t.glow, 0.95);
        ctx.fillText(d.subtitle, pad, y);

        D.playBadge(ctx, 1080 - pad - 44, 1080 - pad - 44, 44, t.accent, t.onAccent);

        D.grain(ctx, 1080, 1080, c.grain);
      },
    },

    /* 4 -- vertical story / reel. */
    {
      id: 'story',
      label: 'Story',
      note: 'IG / TikTok story, 9:16',
      w: 1080, h: 1920,
      draw: function (ctx, c) {
        const { d, t, img } = c;
        ground(ctx, 1080, 1920, t);

        // Top lockup -- hairline / label / hairline -- anchors the empty head.
        ctx.textBaseline = 'top';
        ctx.font = f(800, 26);
        const eW = D.trackedWidth(ctx, d.eyebrow, 9);
        ctx.fillStyle = t.muted;
        D.tracked(ctx, d.eyebrow, 540, 214, 9, 'center');
        ctx.fillStyle = D.rgba(t.rule, 0.45);
        ctx.fillRect(540 - eW / 2 - 130, 226, 92, 2);
        ctx.fillRect(540 + eW / 2 + 38, 226, 92, 2);

        const art = 840, ax = (1080 - art) / 2, ay = 400;
        ctx.save();
        ctx.shadowColor = D.rgba('#000000', 0.5);
        ctx.shadowBlur = 70;
        ctx.shadowOffsetY = 26;
        D.cover(ctx, img, ax, ay, art, art, 8, t);
        ctx.restore();

        const colW = 1080 - 130 * 2;
        let y = ay + art + 104;

        const tSize = D.fitOne(ctx, d.title, colW, 900, 160, 48);
        ctx.font = f(900, tSize);
        ctx.fillStyle = t.ink;
        ctx.textAlign = 'center';
        ctx.fillText(d.title, 540, y);
        y += tSize * 1.04 + 18;

        const sSize = D.fitOne(ctx, d.subtitle, colW, 600, 46, 22);
        ctx.font = f(600, sSize);
        ctx.fillStyle = t.muted;
        ctx.fillText(d.subtitle, 540, y);
        ctx.textAlign = 'left';

        D.codeBars(ctx, 540 - 190, 1690, 380, 58, d.title, D.rgba(t.muted, 0.75));
        D.cta(ctx, d.cta, d.platform, 540, 1790, 26, t, 'center');

        D.grain(ctx, 1080, 1920, c.grain);
      },
    },

    /* 5 -- "now playing" strip: banner, email header, site hero. */
    {
      id: 'now-bar',
      label: 'Now Playing Bar',
      note: 'Site banner, email header, YouTube art',
      w: 1600, h: 500,
      draw: function (ctx, c) {
        const { d, t, img } = c;
        ground(ctx, 1600, 500, t);

        const pad = 56, art = 500 - pad * 2;
        D.cover(ctx, img, pad, pad, art, art, 6, t);

        const x = pad + art + 56;
        const badgeR = 52, badgeCx = 1600 - pad - badgeR;
        const colW = badgeCx - badgeR - 56 - x;
        ctx.textBaseline = 'top';

        let y = pad + 26;
        ctx.font = f(800, 21);
        ctx.fillStyle = t.muted;
        D.tracked(ctx, d.eyebrow, x, y, 6);
        y += 42;

        const tSize = D.fitOne(ctx, d.title, colW, 900, 96, 34);
        ctx.font = f(900, tSize);
        ctx.fillStyle = t.ink;
        ctx.fillText(d.title, x, y);
        y += tSize * 1.04 + 10;

        const sSize = D.fitOne(ctx, d.subtitle, colW, 600, 34, 18);
        ctx.font = f(600, sSize);
        ctx.fillStyle = t.muted;
        ctx.fillText(d.subtitle, x, y);

        const barY = 500 - pad - 54;
        D.progress(ctx, x, barY, colW, 0.38, t);
        ctx.font = f(600, 20);
        ctx.fillStyle = t.muted;
        ctx.fillText(d.elapsed, x, barY + 26);
        ctx.textAlign = 'right';
        ctx.fillText(d.duration, x + colW, barY + 26);
        ctx.textAlign = 'left';

        D.playBadge(ctx, badgeCx, 250, badgeR, t.accent, t.onAccent);

        D.grain(ctx, 1600, 500, c.grain);
      },
    },

    /* 6 -- lyric / pull-quote, 4:5 for maximum feed real estate. */
    {
      id: 'lyric',
      label: 'Lyric Card',
      note: 'Pull-quote post, 4:5',
      w: 1080, h: 1350,
      draw: function (ctx, c) {
        const { d, t, img } = c;
        ground(ctx, 1080, 1350, t);

        const pad = 84;
        ctx.textBaseline = 'top';

        const chipTop = 1350 - pad - 128;
        const top = 300, bottom = chipTop - 70;
        const block = D.fitBlock(ctx, d.lyric, 1080 - pad * 2, bottom - top, 700, 76, 30, 1.22);
        // Centre the mark + quote as one group, so a short lyric does not
        // leave a hole above or below it.
        const blockH = block.lines.length * block.size * block.lh;
        let y = top + (bottom - top - blockH) / 2;

        ctx.font = f(900, 190);
        ctx.fillStyle = D.rgba(t.muted, 0.28);
        ctx.fillText('“', pad - 14, Math.max(80, y - 176));

        ctx.font = f(700, block.size);
        ctx.fillStyle = t.ink;
        for (const line of block.lines) {
          ctx.fillText(line, pad, y);
          y += block.size * block.lh;
        }

        const chip = 128, cy = 1350 - pad - chip;
        D.cover(ctx, img, pad, cy, chip, chip, 6, t);

        const tx = pad + chip + 28;
        ctx.font = f(800, 21);
        ctx.fillStyle = t.muted;
        D.tracked(ctx, d.eyebrow, tx, cy + 8, 6);

        const tSize = D.fitOne(ctx, d.title, 520, 900, 54, 26);
        ctx.font = f(900, tSize);
        ctx.fillStyle = t.ink;
        ctx.fillText(d.title, tx, cy + 42);

        const sSize = D.fitOne(ctx, d.subtitle, 520, 600, 28, 16);
        ctx.font = f(600, sSize);
        ctx.fillStyle = t.muted;
        ctx.fillText(d.subtitle, tx, cy + 42 + tSize * 1.05 + 8);

        D.cta(ctx, d.cta, d.platform, 1080 - pad, cy + chip - 30, 20, t, 'right');

        D.grain(ctx, 1080, 1350, c.grain);
      },
    },
  ];

  PC.TEMPLATES = TEMPLATES;
})();
