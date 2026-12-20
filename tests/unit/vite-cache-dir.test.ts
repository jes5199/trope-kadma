// tt-tzgh: vite's dependency-optimizer cache must belong to this checkout. The default (node_modules/.vite) is shared by
// every checkout whose node_modules is a symlink (the verify and nightly checkouts and agents' worktrees all point at
// the serve checkout's), and the optimizer's config hash includes the root: a vite started in another checkout deleted
// node_modules/.vite/deps under a dev server already running (an e2e sweep), whose next page loads then hung.
import path from 'node:path';
import fs from 'node:fs';
import { resolveConfig } from 'vite';

const ROOT = path.resolve(__dirname, '../..');

describe('vite cacheDir (tt-tzgh)', () => {
  it('is inside this checkout and not behind the node_modules symlink', async () => {
    const saved = process.env.TT_VITE_CACHE_DIR;
    delete process.env.TT_VITE_CACHE_DIR;
    try {
      const c = await resolveConfig({ root: ROOT, configFile: path.join(ROOT, 'vite.config.ts'), logLevel: 'silent' }, 'serve');
      const dir = path.resolve(c.cacheDir);
      expect(dir.startsWith(ROOT + path.sep)).toBe(true);
      expect(dir.split(path.sep)).not.toContain('node_modules');
    } finally {
      if (saved !== undefined) process.env.TT_VITE_CACHE_DIR = saved;
    }
  }, 60000);

  it('is ignored by git', () => {
    const lines = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split('\n').map((l) => l.trim());
    expect(lines).toContain('.vite-cache/');
  });
});
