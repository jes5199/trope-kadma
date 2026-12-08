import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { resolveContentPath, handleContentRequest, hostnameOf } from '../../tools/content-plugin';

describe('resolveContentPath', () => {
  const root = '/data';
  it('maps /content/x to root/x', () => expect(resolveContentPath(root, '/content/encodings/sedrot.xml')).toBe('/data/encodings/sedrot.xml'));
  it('decodes %20', () => expect(resolveContentPath(root, '/content/encodings/tropedef%20megillot.xml')).toBe('/data/encodings/tropedef megillot.xml'));
  it('rejects traversal', () => expect(resolveContentPath(root, '/content/../../etc/passwd')).toBeNull());
  it('rejects encoded traversal', () => expect(resolveContentPath(root, '/content/%2e%2e/x')).toBeNull());
  it('rejects sibling-prefix dirs', () => expect(resolveContentPath(root, '/content/../data2/x')).toBeNull());
  it('rejects encoded absolute paths', () => expect(resolveContentPath(root, '/content/%2fetc/passwd')).toBeNull());
  it('accepts trailing-slash root', () => expect(resolveContentPath('/data/', '/content/a')).toBe('/data/a'));
  it('ignores other prefixes', () => expect(resolveContentPath(root, '/src/main.tsx')).toBeNull());
});

describe('handleContentRequest (real middleware, temp dir)', () => {
  let tmp: string, server: http.Server, port: number;
  beforeAll(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-content-'));
    const root = path.join(tmp, 'root');
    fs.mkdirSync(path.join(root, 'sub'), { recursive: true });
    fs.writeFileSync(path.join(root, 'a.xml'), '<a/>');
    fs.writeFileSync(path.join(tmp, 'secret.txt'), 'secret');
    fs.symlinkSync(path.join(tmp, 'secret.txt'), path.join(root, 'link.txt'));
    server = http.createServer((req, res) => handleContentRequest(root, req, res, () => { res.statusCode = 299; res.end('next'); }));
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    port = (server.address() as AddressInfo).port;
  });
  afterAll(async () => {
    await new Promise((r) => server.close(r));
    fs.rmSync(tmp, { recursive: true, force: true });
  });
  const call = (method: string, url: string, host?: string) =>
    new Promise<{ status: number; body: string; type?: string }>((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port, method, path: url, headers: host === undefined ? { host: `127.0.0.1:${port}` } : { host } }, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body, type: res.headers['content-type'] }));
      });
      req.on('error', reject);
      req.end();
    });

  it('200 for a GET', async () => {
    const r = await call('GET', '/content/a.xml');
    expect(r).toMatchObject({ status: 200, body: '<a/>', type: 'application/xml; charset=utf-8' });
  });
  it('405 for a POST', async () => expect((await call('POST', '/content/a.xml')).status).toBe(405));
  it('404 for a directory', async () => expect((await call('GET', '/content/sub')).status).toBe(404));
  it('404 for a missing file', async () => expect((await call('GET', '/content/nope.xml')).status).toBe(404));
  it('403 for a symlink pointing outside the root', async () => expect((await call('GET', '/content/link.txt')).status).toBe(403));
  it('HEAD has headers and no body', async () => {
    const r = await call('HEAD', '/content/a.xml');
    expect(r).toMatchObject({ status: 200, body: '' });
  });
  it('passes non-content requests on', async () => expect((await call('GET', '/src/main.tsx')).status).toBe(299));
  it.each(['evil.example:5199', 'evil.example', 'localhost.evil.example', '127.0.0.1.evil.example:80', '[::2]:5199'])('403 for bad Host %j', async (h) => {
    expect((await call('GET', '/content/a.xml', h)).status).toBe(403);
  });
  it.each(['localhost', 'localhost:5199', '127.0.0.1', '127.0.0.1:5199', '[::1]', '[::1]:5199', 'LOCALHOST:1'])('200 for good Host %j', async (h) => {
    expect((await call('GET', '/content/a.xml', h)).status).toBe(200);
  });
  it('bad Host is rejected before the path is even resolved', async () => {
    expect((await call('GET', '/content/nope.xml', 'evil.example')).status).toBe(403);
  });
});

describe('hostnameOf', () => {
  it('rejects a missing or empty Host', () => { expect(hostnameOf(undefined)).toBeNull(); expect(hostnameOf('')).toBeNull(); });
  it('strips the port', () => { expect(hostnameOf('[::1]:5199')).toBe('[::1]'); expect(hostnameOf('LocalHost:80')).toBe('localhost'); });
});
