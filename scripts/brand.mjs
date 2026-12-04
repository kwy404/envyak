// Writes the brand SVGs (logo, banners, social card, favicon) from one
// hand drawn mascot: a geometric yak carrying two labeled crates.
// Four colors: night, hide, cream and amber.
import { writeFileSync, mkdirSync } from 'node:fs';

const C = { night: '#172036', hide: '#9a6440', cream: '#f5e6c8', amber: '#f4b740' };
const FONT = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

/** The yak on a 64 unit grid, facing left. */
const yak = `
  <g stroke-linejoin="round" stroke-linecap="round">
    <rect x="18.5" y="40" width="4.5" height="12" rx="1.5" fill="${C.hide}"/>
    <rect x="25.5" y="40" width="4.5" height="12" rx="1.5" fill="${C.hide}"/>
    <rect x="40" y="40" width="4.5" height="12" rx="1.5" fill="${C.hide}"/>
    <rect x="47" y="40" width="4.5" height="12" rx="1.5" fill="${C.hide}"/>
    <rect x="18.5" y="49.5" width="33" height="2.5" fill="${C.night}" opacity=".35"/>
    <path d="M15 31 Q15 24 22 24 H47 Q54 24 54 31 V40 L51 45 L48 40 L45 45 L42 40 L39 45 L36 40 L33 45 L30 40 L27 45 L24 40 L21 45 L18 40 L15 41 Z" fill="${C.hide}"/>
    <path d="M18 40 L21 45 L24 40 L27 45 L30 40 L33 45 L36 40 L39 45 L42 40 L45 45 L48 40 L51 45 L54 40 V37 H15 V41 Z" fill="${C.night}" opacity=".18"/>
    <path d="M54 29 Q59 30 58 37" fill="none" stroke="${C.hide}" stroke-width="2.4"/>
    <rect x="21" y="22.5" width="29" height="3" rx="1.2" fill="${C.cream}"/>
    <rect x="23" y="10" width="14" height="13" rx="1.6" fill="${C.amber}"/>
    <rect x="23" y="10" width="14" height="3" rx="1.2" fill="${C.night}" opacity=".18"/>
    <rect x="26" y="15.5" width="8" height="4.5" rx=".8" fill="${C.cream}"/>
    <rect x="27.3" y="17.2" width="5.4" height="1.1" rx=".5" fill="${C.night}" opacity=".55"/>
    <rect x="38.5" y="14" width="11" height="9" rx="1.6" fill="${C.amber}"/>
    <rect x="38.5" y="14" width="11" height="2.6" rx="1.2" fill="${C.night}" opacity=".18"/>
    <rect x="40.8" y="18" width="6.4" height="3.6" rx=".8" fill="${C.cream}"/>
    <path d="M6 33 Q6 25 13 25 Q20 25 20 32 L19 38 Q17 42 12 42 Q6 41 6 36 Z" fill="${C.hide}"/>
    <path d="M6 35 Q6 41 12 42 Q17 42 19 38 L19.5 35 Z" fill="${C.night}" opacity=".18"/>
    <path d="M8.5 27.5 Q3 25.5 4.2 18.5" fill="none" stroke="${C.cream}" stroke-width="2.6"/>
    <path d="M16.5 26.5 Q21.5 23.5 19.8 17" fill="none" stroke="${C.cream}" stroke-width="2.6"/>
    <circle cx="10.2" cy="32" r="1.5" fill="${C.cream}"/>
    <circle cx="10.2" cy="32" r=".7" fill="${C.night}"/>
    <rect x="7.5" y="37.2" width="5.5" height="1.3" rx=".65" fill="${C.night}" opacity=".45"/>
  </g>`;

const logo = (size = 64) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-labelledby="t">
  <title id="t">envyak logo: a yak carrying two labeled crates</title>
  <rect x="1" y="1" width="62" height="62" rx="15" fill="${C.night}"/>
  <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" fill="none" stroke="${C.cream}" stroke-opacity=".22"/>
  <g transform="translate(2.5 2.5) scale(.92)">${yak}
  </g>
</svg>
`;

const grid = (w, h, color, step = 40) => {
  let lines = '';
  for (let x = step; x < w; x += step) lines += `M${x} 0V${h}`;
  for (let y = step; y < h; y += step) lines += `M0 ${y}H${w}`;
  return `<path d="${lines}" stroke="${color}" stroke-width="1" fill="none"/>`;
};

const banner = (dark, w = 1280, h = 400, tagline = 'Typed environment variables. Every error at once.') => {
  const bg = dark ? '#0d1322' : '#fbf6ec';
  const fg = dark ? C.cream : C.night;
  const muted = dark ? '#b9b2a4' : '#5b5f6e';
  const gridColor = dark ? '#ffffff' : C.night;
  // Scale to the tighter side and center, so wide and tall cards both fit.
  const s = Math.min(h / 400, w / 1200);
  const ox = Math.max(0, (w - 1200 * s) / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">
  <title id="t">envyak: ${tagline}</title>
  <defs>
    <radialGradient id="glow" cx="22%" cy="45%" r="60%">
      <stop offset="0" stop-color="${C.amber}" stop-opacity="${dark ? 0.22 : 0.3}"/>
      <stop offset="1" stop-color="${C.amber}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${bg}" stop-opacity="0"/>
      <stop offset="1" stop-color="${bg}" stop-opacity=".9"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="${bg}"/>
  <g opacity="${dark ? 0.06 : 0.07}">${grid(w, h, gridColor)}</g>
  <rect width="${w}" height="${h}" fill="url(#glow)"/>
  <rect width="${w}" height="${h}" fill="url(#fade)"/>
  <g transform="translate(${ox} 0)">
  <g transform="translate(${90 * s} ${(h - 280 * s) / 2}) scale(${4.4 * s})">
    <rect x="1" y="1" width="62" height="62" rx="15" fill="${C.night}"/>
    <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" fill="none" stroke="${C.cream}" stroke-opacity=".22"/>
    <g transform="translate(2.5 2.5) scale(.92)">${yak}</g>
  </g>
  <text x="${450 * s}" y="${h / 2 - 10 * s}" font-family="${FONT}" font-size="${104 * s}" font-weight="800" letter-spacing="-3" fill="${fg}">envyak</text>
  <text x="${454 * s}" y="${h / 2 + 50 * s}" font-family="${FONT}" font-size="${30 * s}" font-weight="500" fill="${muted}">${tagline}</text>
  <g transform="translate(${454 * s} ${h / 2 + 88 * s})">
    <rect width="${300 * s}" height="${44 * s}" rx="${10 * s}" fill="${dark ? '#ffffff' : C.night}" fill-opacity="${dark ? 0.07 : 0.06}" stroke="${fg}" stroke-opacity=".15"/>
    <text x="${18 * s}" y="${29 * s}" font-family="${MONO}" font-size="${20 * s}" fill="${fg}"><tspan fill="${C.amber}">$</tspan> npm i envyak</text>
  </g>
  </g>
</svg>
`;
};

const root = new URL('../', import.meta.url);
mkdirSync(new URL('assets/', root), { recursive: true });
mkdirSync(new URL('docs/', root), { recursive: true });
writeFileSync(new URL('assets/logo.svg', root), logo(256));
writeFileSync(new URL('docs/favicon.svg', root), logo(64));
writeFileSync(new URL('assets/banner-light.svg', root), banner(false));
writeFileSync(new URL('assets/banner-dark.svg', root), banner(true));
writeFileSync(new URL('docs/og.svg', root), banner(true, 1200, 630));
console.log('wrote assets/logo.svg, assets/banner-light.svg, assets/banner-dark.svg, docs/og.svg, docs/favicon.svg');
