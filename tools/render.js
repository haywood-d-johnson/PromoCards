/* Headless batch renderer -- same brand.js / draw.js / templates.js the
   studio uses, so a card can never drift between the two.

     node tools/render.js                       all formats, default copy
     node tools/render.js --theme everglade     pick a palette
     node tools/render.js --only story,lyric    pick formats
     node tools/render.js --art assets/x.png --title "NEW SONG"

   Output lands in out/. Requires: npm install @napi-rs/canvas
*/
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const ROOT = path.join(__dirname, '..');

/* ---- args ---- */
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const opts = {
  theme: arg('theme', 'woodsmoke'),
  only: arg('only', '').split(',').map((s) => s.trim()).filter(Boolean),
  art: arg('art', 'assets/CARE3000.png'),
  grain: Number(arg('grain', '5')) / 1000,
  out: arg('out', 'out'),
};

const fields = {
  eyebrow: arg('eyebrow', 'SONG'),
  title: arg('title', 'CARE'),
  subtitle: arg('subtitle', 'Haywood D, Simon Barjona'),
  cta: arg('cta', 'LISTEN ON'),
  platform: arg('platform', 'SPOTIFY'),
  lyric: arg('lyric', 'Every green thing you kept alive\nwas practice for keeping me.'),
  elapsed: arg('elapsed', '1:24'),
  duration: arg('duration', '3:47'),
};

/* ---- load the browser modules into a shimmed global ---- */
const sandbox = {
  window: {},
  document: { createElement: (tag) => (tag === 'canvas' ? createCanvas(1, 1) : {}) },
  Math,
  parseInt,
  String,
  Number,
  Object,
  Array,
  console,
};
sandbox.window.document = sandbox.document;
vm.createContext(sandbox);
for (const file of ['brand.js', 'draw.js', 'templates.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', file), 'utf8'), sandbox, { filename: file });
}
const PC = sandbox.window.PC;

/* Archivo if the machine has it, otherwise whatever the OS grotesk is. */
for (const dir of [path.join(ROOT, 'assets', 'fonts')]) {
  if (fs.existsSync(dir)) GlobalFonts.loadFontsFromDir(dir);
}

async function main() {
  const theme = PC.THEMES[opts.theme];
  if (!theme) {
    console.error('Unknown theme "%s". Available: %s', opts.theme, Object.keys(PC.THEMES).join(', '));
    process.exit(1);
  }

  let img = null;
  const artPath = path.isAbsolute(opts.art) ? opts.art : path.join(ROOT, opts.art);
  if (fs.existsSync(artPath)) img = await loadImage(artPath);
  else console.warn('No artwork at %s -- drawing placeholders.', opts.art);

  const outDir = path.isAbsolute(opts.out) ? opts.out : path.join(ROOT, opts.out);
  fs.mkdirSync(outDir, { recursive: true });

  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'card';
  const picked = PC.TEMPLATES.filter((t) => !opts.only.length || opts.only.includes(t.id));

  for (const tpl of picked) {
    const canvas = createCanvas(tpl.w, tpl.h);
    const ctx = canvas.getContext('2d');
    tpl.draw(ctx, { d: fields, t: theme, img, grain: opts.grain });

    const name = `${slug(fields.title)}_${tpl.id}_${opts.theme}_${tpl.w}x${tpl.h}.png`;
    fs.writeFileSync(path.join(outDir, name), canvas.toBuffer('image/png'));
    console.log('%s  %dx%d', name, tpl.w, tpl.h);
  }
  console.log('\n%d card(s) -> %s', picked.length, path.relative(process.cwd(), outDir) || '.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
