// Hand written SVG illustrations for the landing page. Colors come from CSS
// classes and custom properties (see the "art" block in site/template.html),
// so every drawing follows the light or dark theme.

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

/** The hero scene: a yak hauling labeled crates over a mountain pass. */
export const heroYak = () => {
  const rand = rng(7);
  return `<svg class="art art-hero" viewBox="0 0 560 460" role="img" aria-labelledby="hero-art-title">
  <title id="hero-art-title">A shaggy yak carrying crates labeled PORT, URL and KEY across a mountain pass</title>
  <defs>
    <radialGradient id="g-halo" cx="50%" cy="50%" r="50%"><stop offset="0" style="stop-color:var(--art-halo)"/><stop offset="1" style="stop-color:var(--art-halo);stop-opacity:0"/></radialGradient>
    <linearGradient id="g-mtn-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--art-mtn-far-1)"/><stop offset="1" style="stop-color:var(--art-mtn-far-2)"/></linearGradient>
    <linearGradient id="g-mtn-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--art-mtn-near-1)"/><stop offset="1" style="stop-color:var(--art-mtn-near-2)"/></linearGradient>
    <linearGradient id="g-hide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--art-hide-1)"/><stop offset=".55" style="stop-color:var(--art-hide-2)"/><stop offset="1" style="stop-color:var(--art-hide-3)"/></linearGradient>
    <linearGradient id="g-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--art-hide-2)"/><stop offset="1" style="stop-color:var(--art-hide-3)"/></linearGradient>
    <linearGradient id="g-horn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" style="stop-color:var(--art-horn-1)"/><stop offset="1" style="stop-color:var(--art-horn-2)"/></linearGradient>
    <linearGradient id="g-crate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--art-crate-1)"/><stop offset="1" style="stop-color:var(--art-crate-2)"/></linearGradient>
    <linearGradient id="g-blanket" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--art-blanket-1)"/><stop offset="1" style="stop-color:var(--art-blanket-2)"/></linearGradient>
    <radialGradient id="g-shadow" cx="50%" cy="50%" r="50%"><stop offset="0" style="stop-color:var(--art-shadow)"/><stop offset="1" style="stop-color:var(--art-shadow);stop-opacity:0"/></radialGradient>
  </defs>
  <circle cx="300" cy="200" r="200" fill="url(#g-halo)" class="a-halo"/>
  <path d="M0 330 L70 250 L118 282 L196 170 L262 250 L300 214 L378 120 L452 236 L500 196 L560 262 V460 H0 Z" fill="url(#g-mtn-far)"/>
  <path class="a-snow" d="M196 170 L214 196 L203 192 L194 204 L184 188 Z M378 120 L404 160 L390 154 L378 170 L366 152 L356 156 Z M500 196 L514 214 L502 212 L494 220 Z"/>
  <path d="M0 360 C60 330 120 352 170 336 C240 314 300 330 360 318 C430 304 500 330 560 316 V460 H0 Z" fill="url(#g-mtn-near)"/>
  <ellipse cx="290" cy="402" rx="200" ry="20" fill="url(#g-shadow)"/>
  ${sparkle(470, 80, 0.9, 'a-spark', 0)}${sparkle(90, 120, 0.6, 'a-spark', 1.2)}${sparkle(520, 170, 0.5, 'a-spark', 2.1)}${sparkle(40, 230, 0.45, 'a-spark', 0.6)}
  <circle class="a-dust" cx="150" cy="70" r="2.2"/><circle class="a-dust" cx="420" cy="40" r="1.6" style="animation-delay:-2s"/><circle class="a-dust" cx="250" cy="34" r="1.8" style="animation-delay:-4s"/><circle class="a-dust" cx="520" cy="110" r="1.4" style="animation-delay:-1s"/>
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

/** Spot: a checklist where some rows fail, for "every error at once". */
export const spotReport = () => `<svg class="art art-spot" viewBox="0 0 220 150" aria-hidden="true" focusable="false">
  <rect x="44" y="14" width="132" height="126" rx="14" class="s-paper"/>
  <rect x="84" y="6" width="52" height="18" rx="7" class="s-clip"/>
  ${[0, 1, 2, 3]
    .map((i) => {
      const y = 40 + i * 24;
      const ok = i === 0 || i === 2;
      return `<g transform="translate(60 ${y})"><circle cx="8" cy="8" r="8" class="${ok ? 's-ok' : 's-bad'}"/>${
        ok ? '<path d="M4 8.5l2.8 2.8L12 5.6" class="s-mark"/>' : '<path d="M5 5l6 6M11 5l-6 6" class="s-mark"/>'
      }<rect x="24" y="3" width="${ok ? 58 : 74}" height="5" rx="2.5" class="s-line"/><rect x="24" y="11" width="${ok ? 36 : 50}" height="3.5" rx="1.75" class="s-line-soft"/></g>`;
    })
    .join('')}
  ${sparkle(190, 30, 0.55, 's-spark', 0.4)}${sparkle(28, 112, 0.4, 's-spark', 1.4)}
</svg>`;

/** Spot: a vault door with masked characters, for secrets. */
export const spotVault = () => `<svg class="art art-spot" viewBox="0 0 220 150" aria-hidden="true" focusable="false">
  <rect x="40" y="18" width="140" height="116" rx="20" class="s-vault"/>
  <rect x="52" y="30" width="116" height="92" rx="14" class="s-vault-in"/>
  <circle cx="110" cy="76" r="30" class="s-dial"/>
  <g class="s-dial-spin"><circle cx="110" cy="76" r="20" class="s-dial-in"/>${[0, 60, 120, 180, 240, 300]
    .map((a) => `<rect x="108.5" y="52" width="3" height="9" rx="1.5" class="s-dial-tick" transform="rotate(${a} 110 76)"/>`)
    .join('')}</g>
  <circle cx="110" cy="76" r="5" class="s-dial-hub"/>
  <rect x="58" y="128" width="104" height="18" rx="9" class="s-chip"/>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${78 + i * 13}" cy="137" r="3.2" class="s-dot"/>`).join('')}
</svg>`;

/** Spot: a string tag turning into a typed number tag. */
export const spotTypes = () => `<svg class="art art-spot" viewBox="0 0 220 150" aria-hidden="true" focusable="false">
  <g transform="translate(18 44)"><rect width="78" height="34" rx="9" class="s-tag-str"/><text x="39" y="22" text-anchor="middle" class="s-mono">"3000"</text></g>
  <path d="M104 61 H126" class="s-arrow"/><path d="M120 54 L128 61 L120 68" class="s-arrow"/>
  <g transform="translate(134 44)"><rect width="70" height="34" rx="9" class="s-tag-num"/><text x="35" y="22" text-anchor="middle" class="s-mono s-mono-strong">3000</text></g>
  <g transform="translate(134 88)"><rect width="70" height="22" rx="7" class="s-type"/><text x="35" y="15" text-anchor="middle" class="s-mono s-small">number</text></g>
  <g transform="translate(18 88)"><rect width="78" height="22" rx="7" class="s-type-soft"/><text x="39" y="15" text-anchor="middle" class="s-mono s-small">string</text></g>
  ${sparkle(118, 30, 0.5, 's-spark', 0.8)}
</svg>`;

/** Spot: runtime platforms stacked like crates. */
export const spotRuntimes = () => `<svg class="art art-spot" viewBox="0 0 220 150" aria-hidden="true" focusable="false">
  ${[
    [30, 92, 'node'],
    [86, 92, 'bun'],
    [142, 92, 'deno'],
    [58, 46, 'edge'],
    [114, 46, 'web'],
  ]
    .map(
      ([x, y, label], i) =>
        `<g class="s-float" style="animation-delay:${-i * 0.7}s"><rect x="${x}" y="${y}" width="48" height="40" rx="9" class="s-box s-box-${i}"/><rect x="${x}" y="${y}" width="48" height="9" rx="4" class="s-box-top"/><text x="${x + 24}" y="${y + 29}" text-anchor="middle" class="s-mono s-small s-on-box">${label}</text></g>`,
    )
    .join('')}
</svg>`;

/** Wide closing scene: the yak on a ridge at sunrise. */
export const ctaScene = () => {
  const rand = rng(11);
  return `<svg class="art art-cta" viewBox="0 0 640 220" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
  <defs>
    <radialGradient id="g-sun" cx="50%" cy="50%" r="50%"><stop offset="0" style="stop-color:var(--art-sun)"/><stop offset="1" style="stop-color:var(--art-sun);stop-opacity:0"/></radialGradient>
    <linearGradient id="g-ridge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--art-mtn-near-1)"/><stop offset="1" style="stop-color:var(--art-mtn-near-2)"/></linearGradient>
  </defs>
  <circle cx="470" cy="120" r="110" fill="url(#g-sun)"/>
  <circle cx="470" cy="128" r="34" class="c-sun"/>
  <path d="M0 220 V170 C80 150 140 160 220 140 C300 120 360 150 440 136 C520 122 580 140 640 128 V220 Z" fill="url(#g-ridge)"/>
  <g transform="translate(250 64) scale(.62)" class="c-yak">
    <rect x="40" y="108" width="20" height="56" rx="8" class="a-leg-far"/><rect x="170" y="108" width="20" height="56" rx="8" class="a-leg-far"/>
    <path d="M20 70 C20 34 60 20 110 20 C170 18 214 30 222 66 C226 90 220 110 212 120 L28 124 C22 104 20 88 20 70 Z" class="c-body"/>
    <path class="c-fur" d="${fringe(22, 216, 110, 22, rand, 11)}"/>
    <rect x="58" y="110" width="22" height="58" rx="9" class="a-leg"/><rect x="186" y="110" width="22" height="56" rx="9" class="a-leg"/>
    <rect x="70" y="-30" width="66" height="52" rx="5" class="c-crate"/><rect x="136" y="-12" width="46" height="34" rx="5" class="c-crate"/>
    <path d="M-30 64 C-34 36 -12 24 8 26 C30 28 40 46 38 70 C36 96 24 112 4 114 C-18 116 -30 96 -30 64 Z" class="c-head"/>
    <path d="M-16 34 C-30 26 -40 12 -38 -4 C-30 12 -18 18 -4 22 Z M22 32 C34 24 42 10 38 -6 C48 12 40 28 28 38 Z" class="a-horn-solid"/>
  </g>
  <path d="M396 110 V64" class="c-pole"/><path d="M396 66 L430 74 L396 84 Z" class="c-flag"/>
  ${sparkle(120, 50, 0.6, 'a-spark', 0.2)}${sparkle(560, 40, 0.5, 'a-spark', 1.1)}${sparkle(60, 110, 0.4, 'a-spark', 2)}
</svg>`;
};

/** 404: a yak at a signpost with arrows pointing nowhere. */
export const lostYak = () => `<svg class="art" viewBox="0 0 260 200" role="img" aria-label="A yak looking at a signpost">
  <ellipse cx="130" cy="184" rx="110" ry="10" fill="#000" opacity=".12"/>
  <rect x="176" y="70" width="8" height="112" rx="3" fill="#7a5233"/>
  <path d="M150 74 H218 L230 86 L218 98 H150 Z" fill="#f4b740"/><path d="M210 106 H142 L130 118 L142 130 H210 Z" fill="#2dd4bf"/>
  <text x="186" y="90" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11" font-weight="700" fill="#172036">404</text>
  <text x="172" y="122" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="10" font-weight="700" fill="#172036">HOME</text>
  <g transform="translate(18 76)">
    <rect x="30" y="64" width="16" height="42" rx="6" fill="#6b4128"/><rect x="96" y="64" width="16" height="42" rx="6" fill="#6b4128"/>
    <path d="M14 50 C14 22 44 10 84 10 C120 10 140 24 142 50 C144 66 138 76 132 82 L20 84 C16 72 14 62 14 50 Z" fill="#9a6440"/>
    <path d="M20 80 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l6 -10 Z" fill="#7a4a2c"/>
    <rect x="44" y="66" width="18" height="44" rx="7" fill="#7a4a2c"/><rect x="110" y="66" width="18" height="44" rx="7" fill="#7a4a2c"/>
    <rect x="50" y="-14" width="48" height="36" rx="4" fill="#f4b740"/><rect x="60" y="-2" width="28" height="11" rx="2.5" fill="#f5e6c8"/>
    <path d="M118 40 C114 18 130 8 146 10 C164 12 172 28 170 48 C168 70 158 82 142 82 C126 82 120 64 118 40 Z" fill="#7a4a2c"/>
    <path d="M128 20 C118 12 112 0 114 -12 C120 2 128 8 138 12 Z M160 20 C170 12 176 0 172 -12 C182 2 178 14 168 24 Z" fill="#f5e6c8"/>
    <circle cx="140" cy="42" r="4" fill="#f5e6c8"/><circle cx="141" cy="41" r="2" fill="#172036"/>
    <circle cx="160" cy="42" r="4" fill="#f5e6c8"/><circle cx="161" cy="41" r="2" fill="#172036"/>
    <ellipse cx="148" cy="66" rx="14" ry="9" fill="#b98a66"/>
    <text x="176" y="10" font-family="ui-sans-serif, system-ui, sans-serif" font-size="22" font-weight="800" fill="#f4b740">?</text>
  </g>
</svg>`;
