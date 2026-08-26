# Promo Cards

Modular promo cards in the brand palette — the Spotify share-card idea, six
formats, four palettes, one artwork.

Open `index.html` (double-click it, or serve the folder) to get a studio: type
the release details on the left, watch every format repaint, download PNGs.
`tools/render.js` renders the same cards from the command line for batch work.

---

## The two ways to use it

**Studio** — `index.html`. Live preview, drag-and-drop artwork, per-card
`PNG` / `Copy` buttons and a `Download all PNGs` button.

**CLI** — for a whole release at once:

```bash
node tools/render.js --theme walnut --title "SLOW GROWTH" --subtitle "Haywood D"
```

| flag | default | notes |
| --- | --- | --- |
| `--theme` | `woodsmoke` | `woodsmoke`, `everglade`, `walnut`, `cararra` |
| `--only` | all | comma-separated template ids |
| `--art` | `assets/CARE3000.png` | any image path |
| `--out` | `out` | output directory |
| `--grain` | `5` | 0–14, film grain strength |
| `--title` `--subtitle` `--eyebrow` `--cta` `--platform` `--lyric` `--elapsed` `--duration` | | card copy |

Needs `npm install` once (for `@napi-rs/canvas`). The CLI loads the *same*
`brand.js` / `draw.js` / `templates.js` the browser does, so a card can never
drift between the two.

---

## Formats

| id | size | for |
| --- | --- | --- |
| `share-wide` | 1200×630 | OG image, link preview, X card |
| `square-split` | 1080×1080 | feed post — artwork over an info panel |
| `bleed-tile` | 1080×1080 | artwork-forward post, thumbnail |
| `story` | 1080×1920 | IG / TikTok story |
| `now-bar` | 1600×500 | site banner, email header, channel art |
| `lyric` | 1080×1350 | pull-quote post |

## Palettes

Each theme maps the eight brand colours onto *roles*, so templates never name a
hex:

| role | what it paints |
| --- | --- |
| `bg` | card ground |
| `panel` | secondary surface |
| `ink` / `muted` | primary / supporting text |
| `accent` / `onAccent` | play badge, buttons |
| `rule` | hairlines, progress track |
| `glow` | supporting ink on top of photos |
| `photo` | what photos get darkened with — always dark, even in light palettes |

`walnut` uses Cararra ink rather than Woodsmoke deliberately: dark type on
either warm tone tops out near 3.8:1, while light type on Walnut clears 6:1.

---

## Adding a format

Push one object onto `PC.TEMPLATES` in `js/templates.js`:

```js
{
  id: 'banner', label: 'Wide Banner', note: 'where it gets used',
  w: 1920, h: 480,
  draw: function (ctx, c) {
    const { d, t, img } = c;          // copy, theme, artwork
    ctx.fillStyle = t.bg; ctx.fillRect(0, 0, 1920, 480);
    D.cover(ctx, img, 40, 40, 400, 400, 6, t);
    // ...
    D.grain(ctx, 1920, 480, c.grain);
  },
}
```

The sidebar checkbox, the preview grid, the export filename and the CLI all
pick it up with no other edits. Helpers live in `js/draw.js`:
`cover` (crop with a vertical focus point), `tracked` (letter-spaced text),
`fitOne` / `fitBlock` (shrink type to fit), `scrim`, `grain`, `codeBars`,
`playBadge`, `cta`, `pill`, `progress`.

Adding a palette is the same move on `PC.THEMES` in `js/brand.js`.

---

## Artwork

`assets/CARE3000.png` is baked into `js/hero-embed.js` as a downscaled data
URI. That is deliberate: a canvas that has drawn a `file://` image is tainted
and refuses to export, so embedding it is what lets `index.html` work by
double-click with no server. To bake in different default art:

```bash
python tools/make_embed.py assets/NEW-ART.png
```

Artwork dropped onto the studio at runtime is read with `FileReader`, so it is
already a data URI and needs none of this. Square artwork works best;
`square-split` anchors its crop to the top of the image so a cover wordmark
survives.

---

## Notes

- **The play badge is a generic glyph, not a platform logo.** Spotify's mark is
  a trademark with its own usage rules — if you need the official badge, get it
  from the Spotify brand resources and drop it in as an asset.
- The `platform` field is plain text, so the same cards work for Apple Music,
  Bandcamp, YouTube, or a plain "OUT NOW".
- `out/` holds a rendered set of all six formats in all four palettes, plus
  `contact-sheet.png`, as a reference.
