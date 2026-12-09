// One-off: the app's icons (public/img/icon-{96,192,512}.png) from the Readings button's open scroll (src/mobile/App.tsx,
// the header's .m-readings <svg>): white strokes, as .m-icon svg draws them (mobile.css: stroke-width 1.8, round caps and
// joins), on the app's dark ink (#18202b, mobile.css --ink) in a rounded square. Used by the web app manifest, mobile.html's
// apple-touch-icon and the Media Session's Now Playing artwork. Rendered with rsvg-convert (librsvg).
// Usage: npx tsx scripts/render-icons.ts
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const app = fs.readFileSync(path.join(root, 'src/mobile/App.tsx'), 'utf8');
// the drawing inside the Readings button's <svg viewBox="0 0 24 24">…</svg>
const m = app.match(/class="m-icon m-readings"[\s\S]*?<svg viewBox="0 0 24 24"[^>]*>([\s\S]*?)<\/svg>/);
if (!m) throw new Error('the Readings icon <svg> was not found in src/mobile/App.tsx');
const drawing = m[1].replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\s+/g, ' ').trim();
if (!/<rect/.test(drawing) || !/<path/.test(drawing)) throw new Error(`unexpected drawing: ${drawing}`);

const INK = '#18202b';
// the 24-unit drawing centred in a 36-unit square (a margin of 6 units round it), the square's corners rounded at 22%
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36">
  <rect width="36" height="36" rx="8" fill="${INK}"/>
  <g transform="translate(6 6)" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${drawing}</g>
</svg>`;

const out = path.join(root, 'public/img');
fs.mkdirSync(out, { recursive: true });
for (const px of [96, 192, 512]) {
  const file = path.join(out, `icon-${px}.png`);
  execFileSync('rsvg-convert', ['-w', String(px), '-h', String(px), '-o', file], { input: svg });
  console.log(`${path.relative(root, file)}: ${fs.statSync(file).size} bytes`);
}
