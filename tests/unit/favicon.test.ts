// The site's favicon is the app's scroll icon (jes): /favicon.ico (a real ICO, made from public/img/icon-512.png) and
// a PNG link on every page Vite builds, the modern app, its info page and /legacy included.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../..');
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));

describe('favicon', () => {
  it('every page links /favicon.ico and the 96 px scroll icon', () => {
    expect(pages).toEqual(expect.arrayContaining(['index.html', 'mobile.html']));
    for (const p of pages) {
      const s = readFileSync(path.join(root, p), 'utf8');
      expect(s, p).toContain('<link rel="icon" href="/favicon.ico" sizes="any" />');
      expect(s, p).toContain('href="/img/icon-96.png"');
    }
  });
  it('public/favicon.ico is an ICO with 16 and 32 px images', () => {
    const b = readFileSync(path.join(root, 'public/favicon.ico'));
    expect([b.readUInt16LE(0), b.readUInt16LE(2)]).toEqual([0, 1]);
    const n = b.readUInt16LE(4);
    const sizes = Array.from({ length: n }, (_, i) => b[6 + 16 * i] || 256);
    expect(sizes).toEqual(expect.arrayContaining([16, 32]));
  });
});
