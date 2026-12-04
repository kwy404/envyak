// Hand drawn SVG illustrations for the alpine expedition landing page.
// Colors come from CSS classes and custom properties (see site/template.html),
// so every drawing follows the day (light) or camp (dark) theme.
// The direction is described in site/DESIGN.md.

/** Deterministic pseudo random numbers, so the build output is stable. */
const rng = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const r1 = (x) => Math.round(x * 10) / 10;

/** A shaggy fringe: a row of rounded strands hanging from (x0..x1, y). */
const fringe = (x0, x1, y, len, rand, step = 11) => {
  let d = `M${x0} ${y}`;
  for (let x = x0; x < x1; x += step) {
    const l = len * (0.75 + rand() * 0.5);
    const w = step * (0.9 + rand() * 0.2);
    d += ` Q${r1(x + w * 0.15)} ${r1(y + l)} ${r1(x + w * 0.5)} ${r1(y + l + 2)} Q${r1(x + w * 0.85)} ${r1(y + l)} ${r1(Math.min(x + w, x1))} ${y}`;
  }
  return d + ' Z';
};

const sparkle = (x, y, s, cls = 'a-spark', delay = 0) =>
  `<path class="${cls}" style="animation-delay:${delay}s" transform="translate(${x} ${y}) scale(${s})" d="M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10 Z"/>`;

const crate = (x, y, w, h, label, id) => {
  const planks = [];
  for (let i = 1; i < 3; i++) planks.push(`<path class="a-crate-line" d="M${x + 4} ${r1(y + (h * i) / 3)} H${x + w - 4}"/>`);
  const tagW = Math.max(28, label.length * 7.4 + 12);
  return `<g class="a-crate" id="${id}">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" class="a-crate-body"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h * 0.22}" rx="5" class="a-crate-top"/>
    ${planks.join('')}
    <path class="a-crate-edge" d="M${x + 3} ${y + 3} L${x + w - 3} ${y + h - 3} M${x + w - 3} ${y + 3} L${x + 3} ${y + h - 3}" opacity=".35"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" class="a-crate-edge" fill="none"/>
    <circle cx="${x + 6}" cy="${y + 6}" r="1.6" class="a-nail"/><circle cx="${x + w - 6}" cy="${y + 6}" r="1.6" class="a-nail"/>
    <circle cx="${x + 6}" cy="${y + h - 6}" r="1.6" class="a-nail"/><circle cx="${x + w - 6}" cy="${y + h - 6}" r="1.6" class="a-nail"/>
    <g transform="translate(${r1(x + w / 2 - tagW / 2)} ${r1(y + h / 2 - 9)})">
      <rect width="${r1(tagW)}" height="18" rx="4" class="a-tag"/>
      <circle cx="6" cy="9" r="1.8" class="a-tag-hole"/>
      <text x="${r1(tagW / 2 + 3)}" y="12.6" text-anchor="middle" class="a-tag-text">${label}</text>
    </g>
  </g>`;
};

const YAK_DEFS = `    <linearGradient id="g-hide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--art-hide-1)"/><stop offset=".55" style="stop-color:var(--art-hide-2)"/><stop offset="1" style="stop-color:var(--art-hide-3)"/></linearGradient>
    <linearGradient id="g-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--art-hide-2)"/><stop offset="1" style="stop-color:var(--art-hide-3)"/></linearGradient>
    <linearGradient id="g-horn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" style="stop-color:var(--art-horn-1)"/><stop offset="1" style="stop-color:var(--art-horn-2)"/></linearGradient>
    <linearGradient id="g-crate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--art-crate-1)"/><stop offset="1" style="stop-color:var(--art-crate-2)"/></linearGradient>
    <linearGradient id="g-blanket" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--art-blanket-1)"/><stop offset="1" style="stop-color:var(--art-blanket-2)"/></linearGradient>`;

/** The yak with its labeled crates, cropped to the animal. */
export const yakFigure = (title) => {
  const rand = rng(7);
  return `<svg class="art yak-figure" viewBox="70 60 400 345" ${title ? `role="img" aria-labelledby="yak-title"><title id="yak-title">${title}</title>` : 'aria-hidden="true" focusable="false">'}
  <defs>
${YAK_DEFS}
  </defs>
  <g class="a-yak">
    <g class="a-legs-far">
      <rect x="236" y="318" width="24" height="70" rx="10" class="a-leg-far"/>
      <rect x="392" y="318" width="24" height="70" rx="10" class="a-leg-far"/>
      <rect x="234" y="378" width="28" height="13" rx="5" class="a-hoof"/>
      <rect x="390" y="378" width="28" height="13" rx="5" class="a-hoof"/>
    </g>
    <path class="a-tail" d="M438 238 C460 250 462 290 452 318" fill="none"/>
    <path class="a-tail-tuft" d="M444 304 C436 324 446 344 456 340 C468 336 470 318 460 302 Z"/>
    <path d="M176 262 C172 214 214 184 280 182 C352 178 430 190 446 240 C456 270 448 312 436 330 L184 336 C176 312 176 288 176 262 Z" fill="url(#g-hide)"/>
    <path class="a-fur" d="${fringe(178, 440, 318, 26, rand, 12)}"/>
    <path class="a-fur-dark" d="${fringe(186, 432, 330, 22, rand, 10)}"/>
    <path class="a-highlight" d="M226 196 C270 182 360 180 410 198 C380 192 300 192 236 206 Z"/>
    <g class="a-legs-near">
      <rect x="204" y="320" width="27" height="72" rx="11" class="a-leg"/>
      <rect x="362" y="322" width="27" height="70" rx="11" class="a-leg"/>
      <rect x="201" y="381" width="33" height="14" rx="6" class="a-hoof"/>
      <rect x="359" y="381" width="33" height="14" rx="6" class="a-hoof"/>
      <path class="a-fur" d="${fringe(200, 236, 330, 18, rand, 9)}"/>
      <path class="a-fur" d="${fringe(358, 394, 330, 16, rand, 9)}"/>
    </g>
    <path d="M240 200 C276 186 352 184 392 198 L400 252 C352 262 286 262 238 252 Z" fill="url(#g-blanket)"/>
    <path class="a-blanket-stripe" d="M242 214 C290 202 350 202 394 212 M244 238 C292 228 352 228 398 238" fill="none"/>
    <path class="a-tassel" d="M246 252 v10 M266 255 v10 M286 257 v10 M306 258 v10 M326 258 v10 M346 257 v10 M366 255 v10 M386 253 v10"/>
    <g class="a-crates">
      ${crate(262, 120, 82, 76, 'PORT', 'crate-port')}
      ${crate(344, 140, 56, 58, 'URL', 'crate-url')}
      ${crate(280, 72, 52, 48, 'KEY', 'crate-key')}
      <path class="a-rope" d="M258 200 L300 120 M350 200 L330 120 M262 160 C300 168 350 168 402 160" fill="none"/>
    </g>
    <g class="a-head">
      <path d="M118 246 C112 212 136 196 160 198 C190 200 206 222 204 256 C202 290 190 320 162 326 C132 330 114 306 112 282 C110 268 116 258 118 246 Z" fill="url(#g-face)"/>
      <path class="a-horn" d="M134 214 C112 206 90 194 86 166 C98 186 116 192 140 198 Z" fill="url(#g-horn)"/>
      <path class="a-horn" d="M184 210 C204 200 220 182 216 156 C228 182 214 206 194 222 Z" fill="url(#g-horn)"/>
      <path class="a-ear" d="M118 236 C100 236 88 246 86 256 C100 258 114 252 122 246 Z"/>
      <path class="a-ear" d="M200 236 C216 234 228 242 232 252 C218 256 206 250 198 246 Z"/>
      <path class="a-fur" d="${fringe(126, 196, 214, 22, rand, 9)}"/>
      <ellipse cx="148" cy="300" rx="34" ry="24" class="a-muzzle"/>
      <ellipse cx="136" cy="300" rx="4.5" ry="3.2" class="a-nostril"/>
      <ellipse cx="160" cy="300" rx="4.5" ry="3.2" class="a-nostril"/>
      <path class="a-smile" d="M138 312 C146 318 154 318 162 312" fill="none"/>
      <g class="a-eye-l"><ellipse cx="140" cy="258" rx="7" ry="7.5" class="a-eye"/><circle cx="142.5" cy="255.5" r="2.4" class="a-eye-shine"/></g>
      <g class="a-eye-r"><ellipse cx="180" cy="258" rx="7" ry="7.5" class="a-eye"/><circle cx="182.5" cy="255.5" r="2.4" class="a-eye-shine"/></g>
      <ellipse cx="128" cy="276" rx="7" ry="4" class="a-blush"/><ellipse cx="190" cy="276" rx="7" ry="4" class="a-blush"/>
    </g>
  </g>
</svg>`;
};

/** A ridge line across a 1600 wide layer: a jagged, deterministic silhouette. */
const ridge = (seed, base, amp, peaks, h = 600) => {
  const rand = rng(seed);
  let d = `M0 ${h} L0 ${base}`;
  const step = 1600 / peaks;
  for (let i = 0; i < peaks; i++) {
    const x0 = i * step;
    const top = base - amp * (0.45 + rand() * 0.55);
    const px = x0 + step * (0.3 + rand() * 0.4);
    const sh = base - amp * (0.05 + rand() * 0.3);
    d += ` L${r1(px - step * 0.12)} ${r1(top + amp * 0.12)} L${r1(px)} ${r1(top)} L${r1(px + step * 0.1)} ${r1(top + amp * 0.08)} L${r1(x0 + step)} ${r1(sh)}`;
  }
  return d + ` L1600 ${h} Z`;
};

/** Snow caps: small polygons hugging the highest points of a ridge. */
const caps = (seed, base, amp, peaks) => {
  const rand = rng(seed);
  const step = 1600 / peaks;
  let d = '';
  for (let i = 0; i < peaks; i++) {
    const x0 = i * step;
    const top = base - amp * (0.45 + rand() * 0.55);
    const px = x0 + step * (0.3 + rand() * 0.4);
    rand();
    if (base - top < amp * 0.6) continue;
    const w = step * 0.12;
    d += `M${r1(px)} ${r1(top)} L${r1(px + w * 0.8)} ${r1(top + amp * 0.07)} L${r1(px + w * 0.35)} ${r1(top + amp * 0.12)} L${r1(px)} ${r1(top + amp * 0.08)} L${r1(px - w * 0.4)} ${r1(top + amp * 0.13)} L${r1(px - w)} ${r1(top + amp * 0.12)} Z `;
  }
  return d;
};

/** Stars for the night sky, as one path of tiny diamonds plus a few twinklers. */
const stars = () => {
  const rand = rng(99);
  let d = '';
  let twinkle = '';
  for (let i = 0; i < 140; i++) {
    const x = r1(rand() * 1600);
    const y = r1(rand() * 360);
    const s = r1(0.6 + rand() * 1.4);
    if (i % 12 === 0) twinkle += `<circle cx="${x}" cy="${y}" r="${r1(s * 1.4)}" class="h-twinkle" style="animation-delay:${r1(rand() * 4)}s"/>`;
    else d += `M${x} ${r1(y - s)}l${s} ${s}l-${s} ${s}l-${s} -${s}Z`;
  }
  return `<path class="h-stars" d="${d}"/>${twinkle}`;
};

const cloud = (x, y, s, cls) =>
  `<g class="h-cloud ${cls}" transform="translate(${x} ${y}) scale(${s})"><path d="M0 40 C0 22 18 14 32 20 C38 4 66 0 78 16 C92 6 118 12 118 32 C134 32 140 40 136 46 L2 46 C-2 46 0 42 0 40 Z"/></g>`;

/** Hero: four parallax layers. Each layer is its own svg so CSS can move it. */
export const heroLayers = () => {
  const far = ridge(3, 330, 210, 9);
  const mid = ridge(11, 400, 190, 7);
  const near = ridge(21, 470, 120, 6);
  return `<div class="h-sky" aria-hidden="true">
  <svg class="h-layer h-celestial" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMin slice" focusable="false">
    <g class="h-night">${stars()}</g>
    <g class="h-sun"><circle cx="1220" cy="150" r="120" class="h-sun-glow"/><circle cx="1220" cy="150" r="54" class="h-sun-disc"/></g>
    <g class="h-moon"><circle cx="1220" cy="140" r="46" class="h-moon-disc"/><circle cx="1240" cy="128" r="40" class="h-moon-shade"/></g>
    <g class="h-day">${cloud(140, 90, 1.1, 'c1')}${cloud(760, 60, 0.8, 'c2')}${cloud(1380, 230, 0.7, 'c3')}</g>
  </svg>
  <svg class="h-layer" data-depth="0.08" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" focusable="false"><path class="h-r1" d="${far}"/><path class="h-snow" d="${caps(3, 330, 210, 9)}"/></svg>
  <svg class="h-layer" data-depth="0.16" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" focusable="false"><path class="h-r2" d="${mid}"/><path class="h-snow h-snow-2" d="${caps(11, 400, 190, 7)}"/></svg>
  <svg class="h-layer" data-depth="0.26" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" focusable="false"><path class="h-r3" d="${near}"/>${pines()}</svg>
  <svg class="h-layer h-front" data-depth="0.36" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" focusable="false">
    <path class="h-r4" d="M0 600 L0 520 C180 500 320 540 520 512 C700 488 860 520 1040 500 C1220 480 1400 506 1600 488 L1600 600 Z"/>
    <path class="h-trail" d="M-10 586 C200 560 360 572 560 548 C760 524 900 540 1100 520 C1260 504 1420 512 1610 500" fill="none"/>
    <g class="h-camp"><path class="h-tent" d="M210 548 L250 496 L290 548 Z"/><path class="h-tent-door" d="M244 548 L250 520 L256 548 Z"/><circle cx="318" cy="540" r="26" class="h-fire-glow"/><path class="h-fire" d="M310 548 C306 536 316 530 318 518 C322 530 330 534 326 548 Z"/></g>
  </svg>
</div>`;
};

/** A row of pine trees along the near ridge. */
const pines = () => {
  const rand = rng(5);
  let d = '';
  for (let i = 0; i < 34; i++) {
    const x = r1(rand() * 1600);
    const h = r1(26 + rand() * 30);
    const y = r1(470 + rand() * 60);
    d += `M${x} ${r1(y - h)} L${r1(x + h * 0.32)} ${y} L${r1(x - h * 0.32)} ${y} Z`;
  }
  return `<path class="h-pines" d="${d}"/>`;
};

/** Checkpoint positions on the trail map, in percent of the map box. */
export const TRAIL_POINTS = [
  [6, 82], [15, 64], [25, 75], [34, 56], [43, 66], [52, 45], [61, 54], [69, 36], [77, 43], [86, 25],
];

/** Contour lines: noisy concentric rings around a few summits. */
const contours = (seed, w, h, centers) => {
  const rand = rng(seed);
  let d = '';
  for (const [cx, cy, rings, size] of centers)
    for (let k = 1; k <= rings; k++) {
      const r = (size * k) / rings;
      const n = 28;
      let ring = '';
      const wob = [];
      for (let i = 0; i < n; i++) wob.push(1 + (rand() - 0.5) * 0.18);
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const f = wob[i % n];
        const x = r1(cx + Math.cos(a) * r * 1.5 * f);
        const y = r1(cy + Math.sin(a) * r * f);
        ring += (i ? ' L' : 'M') + x + ' ' + y;
      }
      d += ring + ' Z ';
    }
  return d;
};

/** The trail map behind the live checkpoints in the playground. */
export const trailMap = () => {
  const pts = TRAIL_POINTS.map(([x, y]) => [x * 10, y * 3]);
  let d = `M${pts[0][0] - 50} ${pts[0][1] + 18}`;
  let prev = [pts[0][0] - 50, pts[0][1] + 18];
  for (const [x, y] of [...pts, [975, 22]]) {
    const mx = (prev[0] + x) / 2;
    d += ` C${r1(mx)} ${prev[1]} ${r1(mx)} ${y} ${x} ${y}`;
    prev = [x, y];
  }
  return `<svg class="trail-svg" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <path class="t-contour" d="${contours(41, 1000, 300, [[820, 70, 6, 70], [260, 230, 5, 60], [560, 150, 4, 46], [120, 60, 3, 40]])}"/>
  <path class="t-route-shadow" d="${d}"/>
  <path class="t-route" d="${d}"/>
</svg>`;
};

/** A stitched expedition patch; the icon is laid over it in HTML. */
export const patch = (shape = 'circle') => {
  const body =
    shape === 'shield'
      ? 'M60 6 L108 22 L104 70 C100 94 82 108 60 116 C38 108 20 94 16 70 L12 22 Z'
      : shape === 'hex'
        ? 'M60 4 L110 32 L110 88 L60 116 L10 88 L10 32 Z'
        : 'M60 6 A54 54 0 1 1 59.9 6 Z';
  return `<svg class="patch-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
  <path class="p-edge" d="${body}"/>
  <path class="p-face" d="${body}" transform="translate(60 60) scale(.86) translate(-60 -60)"/>
  <path class="p-stitch" d="${body}" transform="translate(60 60) scale(.78) translate(-60 -60)"/>
  <path class="p-ridge" d="M28 84 L46 62 L56 72 L70 52 L92 84 Z" transform="translate(60 60) scale(.86) translate(-60 -60)"/>
</svg>`;
};

/** Closing scene: the summit, with the yak planting the flag. */
export const summitScene = () => {
  const rand = rng(11);
  return `<svg class="art summit-art" viewBox="0 0 1200 300" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax slice">
  <path class="s-far" d="${ridge(31, 230, 120, 6, 300).replace(/1600/g, '1200')}"/>
  <path class="s-peak" d="M0 300 L0 270 L300 240 L520 150 L600 96 L690 150 L900 230 L1200 260 L1200 300 Z"/>
  <path class="s-peak-snow" d="M600 96 L640 122 L618 120 L606 134 L592 118 L572 124 Z"/>
  <path class="s-trail" d="M80 290 C260 276 380 250 470 196 C520 166 560 130 596 100" fill="none"/>
  <g transform="translate(522 100) scale(.2)">${yakBody(rand)}</g>
  <path class="s-pole" d="M640 98 V30"/><path class="s-flag" d="M640 32 L684 42 L640 54 Z"/>
</svg>`;
};

/** A compact yak silhouette for the summit scene. */
const yakBody = (rand) => `<g class="c-yak">
    <rect x="40" y="108" width="20" height="56" rx="8" class="a-leg-far"/><rect x="170" y="108" width="20" height="56" rx="8" class="a-leg-far"/>
    <path d="M20 70 C20 34 60 20 110 20 C170 18 214 30 222 66 C226 90 220 110 212 120 L28 124 C22 104 20 88 20 70 Z" class="c-body"/>
    <path class="c-fur" d="${fringe(22, 216, 110, 22, rand, 11)}"/>
    <rect x="58" y="110" width="22" height="58" rx="9" class="a-leg"/><rect x="186" y="110" width="22" height="56" rx="9" class="a-leg"/>
    <rect x="70" y="-30" width="66" height="52" rx="5" class="c-crate"/><rect x="136" y="-12" width="46" height="34" rx="5" class="c-crate"/>
    <path d="M-30 64 C-34 36 -12 24 8 26 C30 28 40 46 38 70 C36 96 24 112 4 114 C-18 116 -30 96 -30 64 Z" class="c-head"/>
    <path d="M-16 34 C-30 26 -40 12 -38 -4 C-30 12 -18 18 -4 22 Z M22 32 C34 24 42 10 38 -6 C48 12 40 28 28 38 Z" class="a-horn-solid"/>
  </g>`;

/** Contour texture as a standalone SVG, used as a CSS mask on the bands. */
export const topoTexture = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="600" height="400"><path fill="none" stroke="#000" stroke-width="1.2" d="${contours(77, 600, 400, [[120, 90, 7, 80], [470, 300, 8, 90], [420, 60, 4, 40], [90, 340, 5, 50]])}"/></svg>`;

/** 404: a yak at a signpost with arrows pointing nowhere. */
export const lostYak = () => `<svg class="art" viewBox="0 0 260 200" role="img" aria-label="A yak looking at a signpost">
  <ellipse cx="130" cy="184" rx="110" ry="10" fill="#000" opacity=".12"/>
  <rect x="176" y="70" width="8" height="112" rx="3" fill="#7a5233"/>
  <path d="M150 74 H218 L230 86 L218 98 H150 Z" fill="#c8742b"/><path d="M210 106 H142 L130 118 L142 130 H210 Z" fill="#2f7fa3"/>
  <text x="186" y="90" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11" font-weight="700" fill="#172036">404</text>
  <text x="172" y="122" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="10" font-weight="700" fill="#172036">HOME</text>
  <g transform="translate(18 76)">
    <rect x="30" y="64" width="16" height="42" rx="6" fill="#6b4128"/><rect x="96" y="64" width="16" height="42" rx="6" fill="#6b4128"/>
    <path d="M14 50 C14 22 44 10 84 10 C120 10 140 24 142 50 C144 66 138 76 132 82 L20 84 C16 72 14 62 14 50 Z" fill="#9a6440"/>
    <path d="M20 80 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l6 -10 Z" fill="#7a4a2c"/>
    <rect x="44" y="66" width="18" height="44" rx="7" fill="#7a4a2c"/><rect x="110" y="66" width="18" height="44" rx="7" fill="#7a4a2c"/>
    <rect x="50" y="-14" width="48" height="36" rx="4" fill="#c8742b"/><rect x="60" y="-2" width="28" height="11" rx="2.5" fill="#f5e6c8"/>
    <path d="M118 40 C114 18 130 8 146 10 C164 12 172 28 170 48 C168 70 158 82 142 82 C126 82 120 64 118 40 Z" fill="#7a4a2c"/>
    <path d="M128 20 C118 12 112 0 114 -12 C120 2 128 8 138 12 Z M160 20 C170 12 176 0 172 -12 C182 2 178 14 168 24 Z" fill="#f5e6c8"/>
    <circle cx="140" cy="42" r="4" fill="#f5e6c8"/><circle cx="141" cy="41" r="2" fill="#172036"/>
    <circle cx="160" cy="42" r="4" fill="#f5e6c8"/><circle cx="161" cy="41" r="2" fill="#172036"/>
    <ellipse cx="148" cy="66" rx="14" ry="9" fill="#b98a66"/>
    <text x="176" y="10" font-family="ui-sans-serif, system-ui, sans-serif" font-size="22" font-weight="800" fill="#c8742b">?</text>
  </g>
</svg>`;
