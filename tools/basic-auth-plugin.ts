import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

/** Returns true if the request carries the expected `user:pass` Basic credentials. */
export function checkBasicAuth(header: string | undefined, expected: string): boolean {
  if (!header?.startsWith('Basic ')) return false;
  let got: string;
  try { got = Buffer.from(header.slice(6), 'base64').toString('utf8'); } catch { return false; }
  const a = crypto.createHash('sha256').update(got).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Gates EVERY dev-server request behind HTTP Basic auth when `credentials` ("user:pass") is set.
 * Used when the localhost server is reached through a tunnel. Must be listed before other plugins
 * so that its middleware runs first.
 */
export function basicAuthPlugin(credentials: string | undefined): Plugin {
  const gate = (server: { middlewares: { use(f: (req: IncomingMessage, res: ServerResponse, next: () => void) => void): void } }) => {
    if (!credentials) return;
    if (!credentials.includes(':')) throw new Error('TT_BASIC_AUTH must be "user:pass"');
    server.middlewares.use((req, res, next) => {
      if (checkBasicAuth(req.headers.authorization, credentials)) return next();
      res.statusCode = 401;
      res.setHeader('WWW-Authenticate', 'Basic realm="TropeTrainer (private)"');
      res.end('auth required');
    });
  };
  // Both the dev server and `vite preview` (the built dist, which is what the tunnel serves).
  return { name: 'tt-basic-auth', configureServer: gate, configurePreviewServer: gate };
}
