import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { GOLDEN_FIXTURE, GOLDEN_URL, HELLO_HB, goldenText } from '../src/dectalk/presets';
import { MOCK_MANIFEST_URL, type MockManifestEntry } from '../src/dectalk/mock-engine';

// Dev-server-only, read-only routes for the DECtalk playground. The WAVs are dtUS.dll output: rendered by
// scripts/make-mock-wavs.ts through our TypeScript engine and proven byte-identical to the Python spike's
// (tests/vectors/engine-refs.json); they live in gitignored local/out and are never bundled into a build.
// The golden preset's text is the app's captured speak() string: local/fixtures/breisheet-rishon.txt if a
// checkout has it, else the golden_40 case's text in engine-refs.json (the text golden_40.wav was rendered from).
//   GET /__dectalk-mock/manifest.json   input text → pre-rendered WAV map for the mock engine
//   GET /__dectalk-mock/<name>.wav      local/out/<name>.wav (whitelisted names only)
//   GET /__dectalk-dev/golden-40.txt    the golden preset text, derived like spike/run_golden.py

const WAVS: { name: string; text: (root: string) => string | null }[] = [
  { name: 'hello_hb', text: () => HELLO_HB },
  { name: 'golden_40', text: (root) => readGolden(root) },
];

export function readGolden(root: string): string | null {
  const f = path.join(root, GOLDEN_FIXTURE);
  if (fs.existsSync(f)) return goldenText(fs.readFileSync(f, 'latin1'));
  const refs = path.join(root, 'tests/vectors/engine-refs.json');
  return fs.existsSync(refs) ? (JSON.parse(fs.readFileSync(refs, 'utf8')).cases?.golden_40?.text ?? null) : null;
}

type MarkList = { mark: number; sample: number }[];
function readMarks(file: string): MarkList | undefined {
  if (!fs.existsSync(file)) return undefined;
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  const list = Array.isArray(j) ? j : j.index_marks ?? j.marks;
  return Array.isArray(list) ? list.map((m: { mark: number; sample: number }) => ({ mark: m.mark, sample: m.sample })) : undefined;
}

export function buildMockManifest(root: string): MockManifestEntry[] {
  const out: MockManifestEntry[] = [];
  for (const w of WAVS) {
    const wav = path.join(root, 'local/out', `${w.name}.wav`);
    const text = w.text(root);
    if (!fs.existsSync(wav) || text === null) continue;
    const marks = readMarks(path.join(root, 'local/out', `${w.name}.marks.json`)) ?? readMarks(path.join(root, 'local/out', `${w.name}.json`));
    out.push({ name: w.name, text, wav: `/__dectalk-mock/${w.name}.wav`, ...(marks ? { marks } : {}) });
  }
  return out;
}

export function dectalkDevPlugin(root: string): Plugin {
  return {
    name: 'tt-dectalk-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/__dectalk-mock/') && !url.startsWith('/__dectalk-dev/')) return next();
        if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; res.setHeader('Allow', 'GET, HEAD'); return res.end('read-only'); }
        res.setHeader('Cache-Control', 'no-store');
        const send = (type: string, body: Buffer | string) => { res.setHeader('Content-Type', type); res.end(req.method === 'HEAD' ? undefined : body); };
        if (url === MOCK_MANIFEST_URL) return send('application/json', JSON.stringify(buildMockManifest(root)));
        if (url === GOLDEN_URL) {
          const t = readGolden(root);
          if (t === null) { res.statusCode = 404; return res.end(`missing ${GOLDEN_FIXTURE} and tests/vectors/engine-refs.json`); }
          return send('text/plain; charset=utf-8', t);
        }
        const m = /^\/__dectalk-mock\/([a-z0-9_]+)\.wav$/.exec(url);
        if (m && WAVS.some((w) => w.name === m[1])) {
          const f = path.join(root, 'local/out', `${m[1]}.wav`);
          if (fs.existsSync(f)) return send('audio/wav', fs.readFileSync(f));
        }
        res.statusCode = 404;
        res.end('not found');
      });
    },
  };
}
