import fs from 'node:fs';
import path from 'node:path';
import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

export function resolveContentPath(rootIn: string, url: string): string | null {
  const root = path.resolve(rootIn);
  const pathname = url.split('?')[0];
  if (!pathname.startsWith('/content/')) return null;
  let rel: string;
  try { rel = decodeURIComponent(pathname.slice('/content/'.length)); } catch { return null; }
  const full = path.resolve(root, rel);
  if (full !== root && !full.startsWith(root + path.sep)) return null;
  return full;
}

// HTML under /content/ (the tutorial pages and, since M10, the help pages) is served as TEXT: the app fetches it as text and
// sanitises it (ui/tutor/sanitize.ts); a browser opening the URL directly must not render it in our origin.
const TYPES: Record<string, string> = { '.xml': 'application/xml; charset=utf-8', '.json': 'application/json',
  '.jsonl': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.htm': 'text/plain; charset=utf-8',
  '.html': 'text/plain; charset=utf-8', '.png': 'image/png', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  // M8 media (src/ui/media.ts): the Tutor icons, and Intro.mas, a plain RIFF WAV under its own extension.
  '.bmp': 'image/bmp', '.mas': 'audio/wav' };

/** `full` (inside `root`) with every path segment below `root` matched case-insensitively where the exact name does
 *  not exist (the tutorial files' case differs from training.xml's: L1="0A.RTF" is 0a.htm, and the client asks for
 *  lower case). Directories fold too, as the static build lower-cases every name (static-assets-plugin.ts
 *  copyLowercased), so dev and the build answer the same URLs. A segment with no match leaves the rest as asked. */
export function caseFold(root: string, full: string): string {
  const base = path.resolve(root);
  const rel = path.relative(base, full);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return full;
  let cur = base;
  const segs = rel.split(path.sep);
  for (let i = 0; i < segs.length; i++) {
    const exact = path.join(cur, segs[i]);
    if (fs.existsSync(exact)) { cur = exact; continue; }
    let hit: string | undefined;
    try { hit = fs.readdirSync(cur).find((f) => f.toLowerCase() === segs[i].toLowerCase()); } catch { /* not a directory */ }
    if (!hit) return path.join(cur, ...segs.slice(i));
    cur = path.join(cur, hit);
  }
  return cur;
}

const ALLOWED_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Hostname part of a Host header value ("localhost:5199" -> "localhost", "[::1]:5199" -> "[::1]"), lowercased. */
export function hostnameOf(host: string | undefined): string | null {
  if (!host) return null;
  const m = /^(\[[0-9a-f:.]+\]|[^:\s\/]+)(?::\d+)?$/i.exec(host.trim());
  return m ? m[1].toLowerCase() : null;
}

/** Serves `/content/*` from `root`. Calls `next()` for anything else. Defends against DNS rebinding by
 *  refusing any `/content/` request whose Host is not a loopback name (Vite's own host check runs only
 *  after configureServer middlewares). */
export function handleContentRequest(
  root: string,
  req: { url?: string; method?: string; headers: { host?: string } },
  res: ServerResponse,
  next: () => void,
): void {
  const pathname = (req.url ?? '').split('?')[0];
  if (!pathname.startsWith('/content/')) return next();
  const hostname = hostnameOf(req.headers.host);
  if (hostname === null || !ALLOWED_HOSTNAMES.has(hostname)) { res.statusCode = 403; return void res.end(); }
  const asked = resolveContentPath(root, req.url ?? '');
  if (asked === null) return next();
  const full = caseFold(root, asked);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; return void res.end(); }
  let real: string, realRoot: string;
  try {
    realRoot = fs.realpathSync(root);
    real = fs.realpathSync(full);
    if (!fs.statSync(real).isFile()) throw new Error('not a file');
  } catch { res.statusCode = 404; return void res.end(); }
  // Symlinks inside the data dir must not lead outside it.
  if (resolveContentPath(realRoot, '/content/' + path.relative(realRoot, real).split(path.sep).map(encodeURIComponent).join('/')) !== real) {
    res.statusCode = 403; return void res.end();
  }
  res.setHeader('Content-Type', TYPES[path.extname(real).toLowerCase()] ?? 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'HEAD') return void res.end();
  fs.createReadStream(real)
    .on('error', () => { if (!res.headersSent) res.statusCode = 500; res.end(); })
    .pipe(res);
}

/** `/content/tftr2009/*` (src/ui/prayers/data.ts EDITION_2009_ROOT) is served from the 2009 data folder, when present. */
export const EDITION_2009_PREFIX = '/content/tftr2009/';

export function contentPlugin(root: string, root2009?: string): Plugin {
  if (!fs.existsSync(root)) throw new Error(`TT_DATA_DIR not found: ${root}`);
  const has2009 = !!root2009 && fs.existsSync(root2009);
  return {
    name: 'tt-content',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? '';
        if (url.startsWith(EDITION_2009_PREFIX)) {
          if (!has2009) { res.statusCode = 404; return void res.end(); }
          return handleContentRequest(root2009!, { url: '/content/' + url.slice(EDITION_2009_PREFIX.length), method: req.method, headers: req.headers }, res, next);
        }
        return handleContentRequest(root, req, res, next);
      });
    },
  };
}
