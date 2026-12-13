// M8: the tutorials reach the browser by lower-case name, in dev (content-plugin caseFold) and in the static build
// (static-assets-plugin copies tutorials/ and, since M10, help/ lower-cased). Dev serves the pages as text.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { caseFold, handleContentRequest } from '../../tools/content-plugin';
import { copyLowercased, copyStaticAssets } from '../../tools/static-assets-plugin';
import { parseTraining, pageUrl, exercisesUrl } from '../../src/core/tutor/training';
import { dataDir, readData } from '../helpers/data';
import crypto from 'node:crypto';
import { INTRO_URL, MEDIA_URLS, TUTOR_ICON_URL } from '../../src/ui/media';
import { CONTROL_URLS } from '../../src/ui/tutor/controls';
import { parseToc } from '../../src/core/help/guide';
import { helpUrl } from '../../src/ui/help/data';
import { decodeText } from '../../src/core/tutor/decode';
import { cleanImgSrc } from '../../src/ui/tutor/sanitize';
import { parseServices } from '../../src/core/prayers/catalog';
import { SERVICES_URL, prayerUrl } from '../../src/ui/prayers/data';

describe('caseFold (dev server)', () => {
  it('finds 0a.htm for 0A.htm, keeps an exact hit, and leaves a miss alone', () => {
    const d = path.join(dataDir, 'tutorials');
    expect(caseFold(dataDir, path.join(d, '0A.HTM'))).toBe(path.join(d, '0a.htm'));
    expect(caseFold(dataDir, path.join(d, '2B.htm'))).toBe(path.join(d, '2B.htm'));
    expect(caseFold(dataDir, path.join(d, 'nope.htm'))).toBe(path.join(d, 'nope.htm'));
  });
  it('folds directory names too, as the build lower-cases them', () => {
    expect(caseFold(dataDir, path.join(dataDir, 'TUTORIALS', '0A.htm'))).toBe(path.join(dataDir, 'tutorials', '0a.htm'));
    expect(caseFold(dataDir, path.join(dataDir, 'Encodings', 'TRAINING.XML'))).toBe(path.join(dataDir, 'encodings', 'training.xml'));
    expect(caseFold(dataDir, path.join(dataDir, 'NoDir', 'x'))).toBe(path.join(dataDir, 'NoDir', 'x'));
  });
});

describe('the static build\'s content', () => {
  let tmp: string;
  beforeAll(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-static-')); });
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

  it('copyLowercased lower-cases names and refuses two that fold together', () => {
    const src = path.join(tmp, 'src');
    fs.mkdirSync(src);
    fs.writeFileSync(path.join(src, 'AB.txt'), 'x');
    copyLowercased(src, path.join(tmp, 'out'));
    expect(fs.readdirSync(path.join(tmp, 'out'))).toEqual(['ab.txt']);
    fs.writeFileSync(path.join(src, 'ab.TXT'), 'y');
    expect(() => copyLowercased(src, path.join(tmp, 'out2'))).toThrow(/fold/);
  });

  it('every page and exercise file the client asks for exists in dist', () => {
    const out = path.join(tmp, 'dist');
    copyStaticAssets(dataDir, path.resolve(__dirname, '../..'), out);
    const sets = parseTraining(readData('encodings/training.xml'));
    let n = 0;
    for (const s of sets) for (const l of s.lessons) {
      for (const url of [pageUrl(l.page), ...(l.exercises ? [exercisesUrl(l.exercises)] : [])]) {
        expect(fs.existsSync(path.join(out, decodeURIComponent(url))), url).toBe(true);
        n++;
      }
    }
    expect(n).toBe(197 + 159);
    expect(fs.existsSync(path.join(out, 'content/encodings/training.xml'))).toBe(true);
    // tt-co6: prayers mode's services.json and every prayer file a service names, at the URL the client asks for
    expect(fs.existsSync(path.join(out, SERVICES_URL))).toBe(true);
    let np = 0;
    for (const s of parseServices(readData('services.json'))) for (const sec of s.sections) for (const it of sec.items) {
      expect(fs.existsSync(path.join(out, decodeURIComponent(prayerUrl(it.prayer)))), it.prayer).toBe(true);
      np++;
    }
    expect(np).toBeGreaterThan(2000);
  });

  it('M10: every help page, its images and the TOC / index are in dist under the lower-case URL the client asks for', () => {
    const out = path.join(tmp, 'dist-help');
    copyStaticAssets(dataDir, path.resolve(__dirname, '../..'), out);
    const at = (url: string) => path.join(out, decodeURIComponent(url));
    const toc = parseToc(readData('help/uhtoc.xml'));
    for (const f of ['uhtoc.xml', 'uhindex.xml']) expect(fs.existsSync(at(helpUrl(f))), f).toBe(true);
    let imgs = 0;
    const missing: string[] = [];
    for (const p of toc.pages) {
      expect(fs.existsSync(at(helpUrl(p.source))), p.source).toBe(true);
      const html = decodeText(fs.readFileSync(path.join(dataDir, 'help', p.source)));
      for (const m of html.matchAll(/<img\b[^>]*\bsrc=("([^"]*)"|([^\s>]+))/gi)) {
        const src = cleanImgSrc(m[2] ?? m[3], 'help');
        expect(src, `${p.source}: ${m[0]}`).not.toBeNull();
        if (fs.existsSync(at(src!))) imgs++; else missing.push(`${p.source}: ${src}`);
      }
    }
    expect(imgs).toBeGreaterThan(100);
    // Missing from the original's own Help-TT6 folder too (the page names a file that was never shipped).
    expect(missing).toEqual(['iTunesExport-TT6.html: /content/help/hebrec.jpg']);
  });
});

describe('the dev server serves content HTML as text', () => {
  it('a tutorial page (asked in another case) comes back as text/plain with nosniff', async () => {
    const server = http.createServer((req, res) => handleContentRequest(dataDir, req, res, () => { res.statusCode = 299; res.end(); }));
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    const port = (server.address() as { port: number }).port;
    try {
      const res = await fetch(`http://127.0.0.1:${port}/content/TUTORIALS/0A.htm`);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(await res.text()).toMatch(/<html/i);
    } finally {
      await new Promise((r) => server.close(r));
    }
  });
  it('M10: a help page (asked in lower case, with a space) comes back as text/plain with nosniff', async () => {
    const server = http.createServer((req, res) => handleContentRequest(dataDir, req, res, () => { res.statusCode = 299; res.end(); }));
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    const port = (server.address() as { port: number }).port;
    try {
      const res = await fetch(`http://127.0.0.1:${port}${helpUrl('Copyright notices.html')}`);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(decodeText(new Uint8Array(await res.arrayBuffer()))).toMatch(/<html/i);
      const img = await fetch(`http://127.0.0.1:${port}/content/help/audio%20settings_files/image018.jpg`);
      expect(img.status).toBe(200);
      expect(img.headers.get('content-type')).toBe('image/jpeg');
    } finally {
      await new Promise((r) => server.close(r));
    }
  });
});

// M8 media (tt-34f, src/ui/media.ts): the Tutor icons and Intro.mas reach dist and the dev server, verbatim.
describe('the media files (tt-34f)', () => {
  // tt-handoff/data/media/SHA256SUMS (reference msg 50592): the bytes as the original ships them.
  const SHA: Record<string, string> = {
    [INTRO_URL]: 'c5e318dc7661b2d69f3233511bef9e8ca9babd29462936768ea43f7fc86931e2',
    [TUTOR_ICON_URL]: 'f6b7e91e1c122b0c8c1340bb7c0a82b767c418fc2965724cbbd18007f0fc1301',
    // tt-handoff/data/media/controls/SHA256SUMS (reference msg 50739, bead tt-drx)
    '/content/media/controls/d-blue-arrow-mask.bmp': 'f9238ab3f9a2f56e4398deb1d2e2a73982b390c86f43fc742614814a451b8f07',
    '/content/media/controls/d-blue-arrow.bmp': 'b453b8ae97a7de13edbe94e618bed406acfd998753f5fcc7ba937d32a90c8ecd',
    '/content/media/controls/d-blue-arrowglow.bmp': '2c80a92d1e6e3537bfe1250f05c6c29ce1345dcd15ccb9f242f385d1a1fa871e',
    '/content/media/controls/hebstop.bmp': '23a942dbe33dcc082ec67cdcdf260339ccf941442ccef4fb4dd14c72462eb1a1',
    '/content/media/controls/l-blue-arrow-mask.bmp': '9539da25e204c811df0aff8e50e1a768a7076055ca4ae4cda58f30401f8dcee9',
    '/content/media/controls/l-blue-arrow_glow.bmp': 'f53a99deba1fab9d4e96adcefb9136756603fbaceeda5961a58f37f50d0cf094',
    '/content/media/controls/r-blue-arrow-mask.bmp': '6bde546db9fffe2b7ad0ad2d928c79e35291e3eeee2302002895c1b3be1d8712',
    '/content/media/controls/r-blue-arrow.bmp': '264a5dbf375e495ad34077cae4a416ea473c70257cb4d00ecf2579cd18d4a46f',
    '/content/media/controls/r-blue-arrowglow.bmp': 'f682a5eda2eb02391791420781129f4fb216f303025be310280306f694c2c7a3',
    '/content/media/controls/u-blue-arrow-mask.bmp': '13ff924dd40608f3a51f9254f93c3149e8bb7928ad671fd5f392b4910f5ba962',
    '/content/media/controls/u-blue-arrow.bmp': '2c1264936f08a75e2c0bc85e941a9d173f5161decb34d95c7ad821763e2da568',
    '/content/media/controls/u-blue-arrow_glow.bmp': 'fef4a8d22ae614aff4fa09c6bbdb66378730aa7fff8303de317f17685a7a4104',
  };
  const URLS = [...MEDIA_URLS, ...CONTROL_URLS];
  const sha = (b: Buffer) => crypto.createHash('sha256').update(b).digest('hex');
  let tmp: string;
  let out: string;
  beforeAll(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-media-'));
    out = path.join(tmp, 'dist');
    copyStaticAssets(dataDir, path.resolve(__dirname, '../..'), out);
  }, 120_000); // copying the whole static tree took over vitest's 10 s default under load (verify of 6db12e7)
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

  it('every media URL the app asks for is in dist, byte for byte the original', () => {
    expect(MEDIA_URLS.length).toBe(2);
    expect(CONTROL_URLS.length).toBe(12);
    for (const url of URLS) {
      const f = path.join(out, url);
      expect(fs.existsSync(f), url).toBe(true);
      expect(sha(fs.readFileSync(f)), url).toBe(SHA[url]);
    }
    // only what is served: not media/'s README, checksums or our spectrogram
    expect(fs.readdirSync(path.join(out, 'content/media')).sort()).toEqual(['controls', 'intro.mas', 'tutor-icons']);
    // TutorialNote*.bmp: never opened by the original (reference msg 50739), not shipped; nor the controls' checksums
    expect(fs.readdirSync(path.join(out, 'content/media/tutor-icons')).sort()).toEqual(['tutorial.bmp', 'tutorialmask.bmp']);
    expect(fs.readdirSync(path.join(out, 'content/media/controls')).every((f) => f.endsWith('.bmp'))).toBe(true);
  });

  it('intro.mas is a RIFF WAV: PCM 16-bit mono 11025 Hz, 23.64 s', () => {
    const b = fs.readFileSync(path.join(out, INTRO_URL));
    expect(b.toString('latin1', 0, 4)).toBe('RIFF');
    expect(b.toString('latin1', 8, 12)).toBe('WAVE');
    let at = 12, fmt: Buffer | null = null, dataLen = 0;
    while (at + 8 <= b.length) {
      const id = b.toString('latin1', at, at + 4), len = b.readUInt32LE(at + 4);
      if (id === 'fmt ') fmt = b.subarray(at + 8, at + 8 + len);
      if (id === 'data') { dataLen = len; break; }
      at += 8 + len + (len & 1);
    }
    expect(fmt).not.toBeNull();
    expect([fmt!.readUInt16LE(0), fmt!.readUInt16LE(2), fmt!.readUInt32LE(4), fmt!.readUInt16LE(14)]).toEqual([1, 1, 11025, 16]);
    expect(dataLen / 2 / 11025).toBeCloseTo(23.64, 2);
  });

  it('the icons are 16x16 BMPs', () => {
    for (const url of [TUTOR_ICON_URL]) {
      const b = fs.readFileSync(path.join(out, url));
      expect(b.toString('latin1', 0, 2), url).toBe('BM');
      expect([b.readInt32LE(18), b.readInt32LE(22)], url).toEqual([16, 16]);
    }
  });

  it('the dev server serves them by the same URLs, with their types', async () => {
    const server = http.createServer((req, res) => handleContentRequest(dataDir, req, res, () => { res.statusCode = 299; res.end(); }));
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    const port = (server.address() as { port: number }).port;
    try {
      const want = (url: string) => (url === INTRO_URL ? 'audio/wav' : 'image/bmp');
      for (const url of URLS) {
        const res = await fetch(`http://127.0.0.1:${port}${url}`);
        expect(res.status, url).toBe(200);
        expect(res.headers.get('content-type'), url).toBe(want(url));
        expect(sha(Buffer.from(await res.arrayBuffer())), url).toBe(SHA[url]);
      }
    } finally {
      await new Promise((r) => server.close(r));
    }
  });

});
