// Renders docs/og.svg to docs/og.png (1200x630) with a locally installed
// Chrome or Edge in headless mode. Many platforms ignore SVG share images.
// Usage: node scripts/og-png.mjs [path to chrome]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const candidates = [
  process.argv[2],
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const browser = candidates.find((path) => existsSync(path));
if (!browser) {
  console.error('og-png: no Chrome, Chromium or Edge found; pass its path as the first argument');
  process.exit(1);
}

// A wrapper page with no margins. The SVG fills the viewport, so the result
// is right even when the OS display scale shrinks the CSS viewport.
const svg = readFileSync(`${root}docs/og.svg`, 'utf8');
const page = `${root}og-render.tmp.html`;
writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:100vw;height:100vh;overflow:hidden}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
const out = `${root}docs/og.png`;
try {
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', `--screenshot=${out}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 60000 });
} finally {
  rmSync(page, { force: true });
}
const png = readFileSync(out);
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== 1200 || height !== 630) throw new Error(`og.png is ${width}x${height}, expected 1200x630`);
console.log(`og-png: docs/og.png ${width}x${height}, ${statSync(out).size} bytes`);
