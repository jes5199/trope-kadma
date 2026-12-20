import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import path from 'node:path';
import { contentPlugin } from './tools/content-plugin';
import { basicAuthPlugin } from './tools/basic-auth-plugin';
import { dectalkDevPlugin } from './tools/dectalk-dev-plugin';
import { staticAssetsPlugin } from './tools/static-assets-plugin';
import { mobileRoutePlugin } from './tools/mobile-route-plugin';
const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
// Tefillah Trainer 2.1's 2009 data (its 47 prayers not in the 2014 copy: src/core/prayers/edition2009.ts); optional.
const data2009Dir = process.env.TT_DATA_2009_DIR ?? path.join(path.dirname(dataDir), 'data-tftr2009');
// TT_BASIC_AUTH="user:pass" gates every request (use when tunnelling); it must come first.
export default defineConfig({
  // The dependency optimizer's cache belongs to THIS checkout (tt-tzgh). Vite's default, node_modules/.vite, was shared
  // by every checkout whose node_modules is a symlink (verify, nightly, agents' worktrees -> the serve checkout's), and
  // its config hash includes the root: a vite started in another checkout found the hash wrong and deleted the cache's
  // deps/ at once, under any dev server already running on it (an e2e sweep), and the next vite here re-optimized.
  // TT_VITE_CACHE_DIR overrides it (tests/unit/vite-cache-dir.test.ts).
  cacheDir: process.env.TT_VITE_CACHE_DIR ?? path.resolve(__dirname, '.vite-cache'),
  plugins: [basicAuthPlugin(process.env.TT_BASIC_AUTH), mobileRoutePlugin(), preact(), contentPlugin(dataDir, data2009Dir), dectalkDevPlugin(__dirname), staticAssetsPlugin(dataDir, __dirname, data2009Dir)],
  // Agents' git worktrees live under .claude/worktrees: never watch them (a change there reloaded the page). Anchored to
  // this root, so a dev server started INSIDE a worktree (whose path contains .claude) still watches its own files.
  preview: { host: '127.0.0.1', port: 4199, strictPort: true },
  server: { host: '127.0.0.1', port: 5199, strictPort: true, watch: { ignored: [path.resolve(__dirname, '.claude') + '/**', path.resolve(__dirname, 'local') + '/**'] } },
  // ES workers: the DECtalk worker lazy-loads its engine (code splitting needs format 'es').
  worker: { format: 'es' },
  build: {
    rollupOptions: {
      input: { main: path.resolve(__dirname, 'index.html'), dectalk: path.resolve(__dirname, 'dectalk.html'), fonts: path.resolve(__dirname, 'fonts.html'),
        // the mobile UI (src/mobile): the info page and the reader at /read (src/mobile/base.ts, tools/mobile-route-plugin.ts)
        mobile: path.resolve(__dirname, 'mobile.html') },
    },
  },
});
