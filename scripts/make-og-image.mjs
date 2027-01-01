// Renders the 1200×630 link-preview images (share and preview spec §5), one per core feeling and body area,
// to public/og/<wheel>-<wedge>.png: a chunky wheel turned so that wedge points right, beside the name and tagline.
// The emoji wheel is drawn from its own cells, each with its emoji (emoji previews spec).
// Run: node scripts/make-og-image.mjs
// Rerun and commit public/og/ when a wheel file, the color tokens, the color code, the layout code, the app's name,
// the tagline, or an emoji (`emoji` in src/data/feelings.json) changes.
// Font: Inter 4.1 (InterVariable.woff2), by Rasmus Andersson and the Inter Project Authors,
// from https://github.com/rsms/inter/releases/tag/v4.1, under the SIL Open Font License 1.1 (scripts/fonts/OFL.txt).
// Emoji: Noto Color Emoji 2.057 (Noto-COLRv1-noflags.ttf), by Google, from
// https://github.com/googlefonts/noto-emoji/releases/tag/v2026-09-24-unicode18_0, under the SIL Open Font License 1.1
// (scripts/fonts/NotoColorEmoji-OFL.txt).
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p, enc = 'utf8') => readFileSync(new URL(`../${p}`, import.meta.url), enc);

// The app's own TypeScript modules, loaded through Vite without starting a dev server.
const vite = await createServer({ root, configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { loadData } = await vite.ssrLoadModule('/src/data/load.ts');
const { buildLayout, homes } = await vite.ssrLoadModule('/src/model/layout.ts');
const { buildFillTable } = await vite.ssrLoadModule('/src/render/colors.ts');
const { OG_SIZE, ogImagePath } = await vite.ssrLoadModule('/src/og.ts');
const { EMOJI_GLOW } = await vite.ssrLoadModule('/src/render/wheel.ts');
const { labelRotation } = await vite.ssrLoadModule('/src/render/labels.ts');

const { wheels, feelings } = loadData();
const core = buildLayout(wheels[0]);
const home = homes(core);
const layouts = wheels.map((w, i) => ({ wheel: w, layout: i === 0 ? core : buildLayout(w, home) }));
const hueNames = wheels.flatMap((w) => w.children.map((n) => n.hue));

const { page: pageText, titles } = JSON.parse(read('src/data/locales/en.json'));
const after = titles.home.split(': ')[1] ?? '';
const tagline = after.charAt(0).toUpperCase() + after.slice(1);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: OG_SIZE, deviceScaleFactor: 1 });

// The dark theme's colors, read the way readPalette (src/render/colors.ts) reads them.
await tab.setContent(`<html data-theme="dark"><head><style>${read('src/styles/tokens.css')}</style></head></html>`);
const tokens = await tab.evaluate((hueNames) => {
  const cs = getComputedStyle(document.documentElement);
  const v = (name) => cs.getPropertyValue(name).trim().toLowerCase();
  return {
    bg: v('--bg'), fg: v('--fg'), muted: v('--muted'), gap: v('--gap'), focus: v('--focus'), outline: v('--outline'), surface: v('--surface'),
    hues: Object.fromEntries(hueNames.map((h) => [h, v(`--hue-${h}`)])),
  };
}, hueNames);
const { muted, ...palette } = tokens;
const fills = buildFillTable(palette, 3, 'dark');

// Geometry, pinned from the approved mock: the wheel's center sits just off the left edge.
const TAU = Math.PI * 2;
const R = 590;
const CX = -12.8;
const CY = 315;
/** Cells per full turn on rings 1 and 2: each ring-0 wedge is cut into about equal-width cells. */
const PER_TURN = [null, 21, 42];
const STROKE = 5;
const TEXT_LEFT = CX + R + 70;
const TEXT_RIGHT = 60;
const NAME_MAX = 100;
const TAGLINE_RATIO = 0.55;
/**
 * Emoji previews spec: each emoji is sized to its own cell, not its ring, so the core's emoji is big: this share of
 * the smaller of its cell's depth and its width at the middle, up to EMOJI_MAX px. A pair (😭😭) also keeps to
 * PAIR_FILL of its cell's depth; a single emoji never reaches that.
 */
const EMOJI_FILL = 0.72;
const PAIR_FILL = 0.9;
const EMOJI_MAX = 120;
/** emojiRise (src/render/wheel.ts), read the same way: the face it draws, its canvas, and the alpha that counts. */
const RISE_FACE = '😀';
const RISE_BOX = 200;
const RISE_ALPHA = 40;
const MEASURE_PX = 100;

const pt = (r, a) => `${(CX + r * Math.cos(a)).toFixed(2)} ${(CY + r * Math.sin(a)).toFixed(2)}`;
/** An annular sector, clockwise from a0 to a1 on screen (y down). */
function cellPath(r0, r1, a0, a1) {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${pt(r1, a0)} A${r1} ${r1} 0 ${large} 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0} ${r0} 0 ${large} 0 ${pt(r0, a0)}Z`;
}

/** The segment on `ring` covering wheel angle `a`, or undefined where that ring has none. */
function segmentAt(layout, ring, a) {
  const { segments, starts } = layout.rings[ring];
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (starts[m] <= a) lo = m;
    else hi = m - 1;
  }
  const s = layout.segments[segments[lo]];
  return s && s.start <= a && a < s.end ? s : undefined;
}

/** SVG paths for a wheel turned so `featured`'s middle points at 3 o'clock. */
function wheelSvg(layout, featured) {
  const turn = -featured.mid;
  // Its own edges, not its ring's: on the body wheel, closed feelings are a rim and sensations reach out to it.
  const cell = (ring, a0, a1, seg) =>
    `<path d="${cellPath(seg.inner * R, seg.outer * R, a0 + turn, a1 + turn)}" fill="${fills.fill(seg.hue, ring, true)}"/>`;
  let out = '';
  for (const i of layout.rings[0].segments) {
    const wedge = layout.segments[i];
    out += cell(0, wedge.start, wedge.end, wedge);
    const width = wedge.end - wedge.start;
    // Each outer ring splits every cell of the ring inside it evenly, so the cells line up from ring to ring.
    const middle = Math.max(1, Math.round(width / (TAU / PER_TURN[1])));
    for (let ring = 1; ring < layout.rings.length; ring++) {
      const n = middle * (PER_TURN[ring] / PER_TURN[1]);
      for (let j = 0; j < n; j++) {
        const a0 = wedge.start + (width * j) / n;
        const a1 = wedge.start + (width * (j + 1)) / n;
        const seg = segmentAt(layout, ring, (a0 + a1) / 2);
        if (seg) out += cell(ring, a0, a1, seg);
      }
    }
  }
  return `<g stroke="${palette.bg}" stroke-width="${STROKE}" stroke-linejoin="round">${out}</g>`;
}

/**
 * The code points a font's character table maps, from its format 12 cmap (Windows, full Unicode). Read from the file,
 * since a browser falls back to another font for a missing character, and its drawing can't tell which drew it.
 */
function fontCodePoints(buf) {
  const u16 = (o) => buf.readUInt16BE(o);
  const u32 = (o) => buf.readUInt32BE(o);
  let cmap = -1;
  for (let i = 0; i < u16(4); i++) if (buf.toString('latin1', 12 + 16 * i, 16 + 16 * i) === 'cmap') cmap = u32(20 + 16 * i);
  if (cmap < 0) throw new Error('the emoji font has no cmap');
  for (let i = 0; i < u16(cmap + 2); i++) {
    const rec = cmap + 4 + 8 * i;
    const sub = cmap + u32(rec + 4);
    if (u16(rec) === 3 && u16(rec + 2) === 10 && u16(sub) === 12) {
      const set = new Set();
      for (let g = 0; g < u32(sub + 12); g++) {
        const at = sub + 16 + 12 * g;
        for (let c = u32(at); c <= u32(at + 4); c++) set.add(c);
      }
      return set;
    }
  }
  throw new Error('the emoji font has no format 12 cmap');
}

const emojiOf = (seg) => (seg.node.kind === 'feeling' ? feelings[seg.node.id]?.emoji : undefined);

/**
 * An emoji wheel turned so `featured`'s middle points at 3 o'clock (emoji previews spec): every cell as the layout has
 * it, and each emoji at its cell's middle, sized to that cell, turned as the app turns labels, and moved down its own
 * "down" by the font's rise, so it's centered on its picture. `width` is each emoji's width at 1 px.
 */
function emojiWheel(wheel, layout, featured, width, rise) {
  const turn = -featured.mid;
  let out = '';
  const faces = [];
  for (const seg of layout.segments) {
    const { inner, outer } = wheel.rings[seg.ring];
    const r0 = inner * R;
    const r1 = outer * R;
    const a0 = seg.start + turn;
    const a1 = seg.end + turn;
    out += `<path d="${cellPath(r0, r1, a0, a1)}" fill="${fills.fill(seg.hue, seg.ring, true)}"/>`;
    const text = emojiOf(seg);
    if (!text) continue;
    const rMid = (r0 + r1) / 2;
    const depth = r1 - r0;
    const chord = 2 * rMid * Math.sin(Math.min(a1 - a0, Math.PI) / 2);
    const px = Math.min(EMOJI_FILL * chord, EMOJI_FILL * depth, (PAIR_FILL * depth) / width[text], EMOJI_MAX);
    const angle = (a0 + a1) / 2;
    const rot = labelRotation(angle);
    const off = rise * px;
    faces.push({
      text, px, rot, blur: Math.max(0.5, Math.round(EMOJI_GLOW.blur * px * 2) / 2),
      x: CX + rMid * Math.cos(angle) - Math.sin(rot) * off,
      y: CY + rMid * Math.sin(angle) + Math.cos(rot) * off,
    });
  }
  return { svg: `<g stroke="${palette.bg}" stroke-width="${STROKE}" stroke-linejoin="round">${out}</g>`, faces };
}

const inter = read('scripts/fonts/InterVariable.woff2', null).toString('base64');
const notoFile = read('scripts/fonts/Noto-COLRv1-noflags.ttf', null);
const noto = notoFile.toString('base64');
await tab.setContent(`<html><head><style>
  @font-face { font-family: Inter; src: url(data:font/woff2;base64,${inter}) format('woff2'); font-weight: 100 900; font-display: block; }
  @font-face { font-family: NotoEmoji; src: url(data:font/ttf;base64,${noto}) format('truetype'); font-display: block; }
  body { margin: 0; width: ${OG_SIZE.width}px; height: ${OG_SIZE.height}px; background: ${palette.bg}; position: relative; overflow: hidden;
    font-family: Inter; font-optical-sizing: auto; }
  svg, canvas { position: absolute; inset: 0; }
  #text { position: absolute; left: ${TEXT_LEFT}px; top: 50%; translate: 0 -50%; }
  #text div { white-space: nowrap; width: max-content; }
  #name { color: ${palette.fg}; font-weight: 700; line-height: 1.1; }
  #tagline { color: ${muted}; font-weight: 500; margin-top: 0.4em; }
</style></head><body>
  <svg viewBox="0 0 ${OG_SIZE.width} ${OG_SIZE.height}" width="${OG_SIZE.width}" height="${OG_SIZE.height}"></svg>
  <canvas width="${OG_SIZE.width}" height="${OG_SIZE.height}"></canvas>
  <div id="text"><div id="name">${esc(pageText.name)}</div><div id="tagline">${esc(tagline)}</div></div>
</body></html>`);
const sizes = await tab.evaluate(async ({ avail, nameMax, ratio }) => {
  await Promise.all([document.fonts.load('700 100px Inter'), document.fonts.load('500 50px Inter')]);
  await document.fonts.ready;
  if (!document.fonts.check('700 100px Inter') || !document.fonts.check('500 50px Inter')) throw new Error('Inter did not load');
  /** The largest whole px size ≤ max at which el fits on one line in `avail`. */
  const fit = (el, max) => {
    let px = max;
    for (el.style.fontSize = `${px}px`; el.getBoundingClientRect().width > avail && px > 1; ) el.style.fontSize = `${--px}px`;
    return px;
  };
  const name = fit(document.getElementById('name'), nameMax);
  const tagline = fit(document.getElementById('tagline'), Math.round(ratio * name));
  return { name, tagline };
}, { avail: OG_SIZE.width - TEXT_RIGHT - TEXT_LEFT, nameMax: NAME_MAX, ratio: TAGLINE_RATIO });

// Emoji previews spec: every emoji is Noto's, or the script stops, so an image never shows the machine's own emoji.
// Every character but the emoji presentation selector (U+FE0F) must be in Noto's table. A joined emoji (❤️‍🩹) drawn
// as its parts would pass, so look at the images.
const emojiTexts = [...new Set(layouts.flatMap(({ wheel, layout }) => (wheel.labels === 'emoji' ? layout.segments.map(emojiOf) : [])).filter(Boolean))];
const notoHas = fontCodePoints(notoFile);
const missing = emojiTexts.filter((t) => [...t].some((c) => c !== '\uFE0F' && !notoHas.has(c.codePointAt(0))));
if (missing.length) throw new Error(`Noto Color Emoji does not draw: ${missing.join(' ')}`);
const emojiFont = await tab.evaluate(async ({ texts, face, box, alpha, measure }) => {
  await document.fonts.load(`${measure}px NotoEmoji`, face);
  if (!document.fonts.check(`${measure}px NotoEmoji`, face)) throw new Error('Noto Color Emoji did not load');
  const g = new OffscreenCanvas(box, box).getContext('2d', { willReadFrequently: true });
  g.font = `${measure}px NotoEmoji`;
  const width = Object.fromEntries(texts.map((t) => [t, g.measureText(t).width / measure]));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(face, box / 2, box / 2);
  const d = g.getImageData(0, 0, box, box).data;
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < box; y++) {
    for (let x = 0; x < box; x++) {
      if (d[(y * box + x) * 4 + 3] > alpha) {
        if (top < 0) top = y;
        bottom = y + 1;
        break;
      }
    }
  }
  return { width, face: g.measureText(face).width / measure, rise: top < 0 ? 0 : (box / 2 - (top + bottom) / 2) / measure };
}, { texts: emojiTexts.concat(RISE_FACE), face: RISE_FACE, box: RISE_BOX, alpha: RISE_ALPHA, measure: MEASURE_PX });
// A joined emoji (❤️‍🩹) Noto doesn't join draws as its parts, wider than one picture: each emoji must be as wide as
// the emoji people see in it (grapheme clusters), so 😭😭 is two and ❤️‍🩹 is one.
const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' });
const unjoined = emojiTexts.filter((t) => Math.abs(emojiFont.width[t] - [...graphemes.segment(t)].length * emojiFont.face) > 0.05 * emojiFont.face);
if (unjoined.length) throw new Error(`Noto Color Emoji draws these as more than one picture: ${unjoined.join(' ')}`);

const outDir = new URL('../public/og/', import.meta.url);
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
let count = 0;
for (const { wheel, layout } of layouts) {
  for (const i of layout.rings[0].segments) {
    const featured = layout.segments[i];
    const { svg, faces } = wheel.labels === 'emoji'
      ? emojiWheel(wheel, layout, featured, emojiFont.width, emojiFont.rise)
      : { svg: wheelSvg(layout, featured), faces: [] };
    await tab.evaluate(({ svg, faces, glow }) => {
      document.querySelector('svg').innerHTML = svg;
      const g = document.querySelector('canvas').getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = glow;
      g.shadowOffsetY = 0;
      for (const f of faces) {
        g.setTransform(Math.cos(f.rot), Math.sin(f.rot), -Math.sin(f.rot), Math.cos(f.rot), f.x, f.y);
        g.font = `${f.px}px NotoEmoji`;
        g.shadowBlur = f.blur;
        g.fillText(f.text, 0, 0);
      }
    }, { svg, faces, glow: EMOJI_GLOW.color });
    const file = ogImagePath({ wheel: wheel.id, wedge: featured.node.id });
    await tab.screenshot({ path: fileURLToPath(new URL(`../public/${file}`, import.meta.url)) });
    count++;
  }
}
console.log(`${count} images in public/og/ (name ${sizes.name}px, tagline ${sizes.tagline}px)`);

await browser.close();
await vite.close();
