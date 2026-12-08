// The e2e scripts' seeded styles (scripts/lib/e2e-prefs.ts) must be the app's own defaults, so a seeded run chants
// exactly as a fresh one after OK; and every e2e script that launches a browser goes through the seeding.
import fs from 'node:fs';
import path from 'node:path';
import { SEEDED_STYLES, acknowledgeStyleNotices, unseeded } from '../../scripts/lib/e2e-prefs';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, defaultStyle } from '../../src/core/melody/styles';
import { readData } from '../helpers/data';

const all = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const scripts = path.resolve(__dirname, '../../scripts');

it('SEEDED_STYLES = defaultStyle() for every reading TYPE (and no blessing TYPE)', () => {
  const types = ['Torah', 'Haftarah', 'HiHoliday', 'Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim', 'Tehillim'];
  expect(Object.keys(SEEDED_STYLES).sort()).toEqual([...types].sort());
  for (const t of types) expect(SEEDED_STYLES[t], t).toBe(defaultStyle(all, t)!.style.name);
});

it('every scripts/*-e2e.ts wraps its browser in acknowledgeStyleNotices (static check)', () => {
  const files = fs.readdirSync(scripts).filter((f) => f.endsWith('-e2e.ts'));
  expect(files.length).toBeGreaterThan(25); // the corpus is there
  const launches = (s: string) => (s.match(/\.launch\(/g) ?? []).length;
  const bad = files.filter((f) => {
    const s = fs.readFileSync(path.join(scripts, f), 'utf8');
    return launches(s) > 0 && !/const browser = acknowledgeStyleNotices\(/.test(s);
  });
  expect(bad).toEqual([]);
  // control: a script text without the wrapper is caught
  expect(launches('const browser = await chromium.launch({});') > 0 && !/acknowledgeStyleNotices\(/.test('const browser = await chromium.launch({});')).toBe(true);
});

// tt-g6v: Playwright's Browser.newPage makes its page through this.newContext(), so a bound original newPage still
// went through the seeding newContext and unseeded(browser).newPage seeded anyway (m8-tutor-e2e G never saw the
// reading's first-open box). A fake browser that delegates the same way.
it('unseeded(browser).newPage does not seed, though newPage goes through this.newContext (as Playwright)', async () => {
  const seeded: string[] = [];
  const makeContext = () => ({
    addInitScript: async () => { seeded.push('context'); },
    newPage: async () => ({ addInitScript: async () => { seeded.push('page'); }, once: () => undefined }),
    close: async () => undefined,
  });
  const fake = {
    async newContext() { return makeContext(); },
    async newPage(this: { newContext(): Promise<ReturnType<typeof makeContext>> }) { return (await this.newContext()).newPage(); },
  };
  const browser = acknowledgeStyleNotices(fake as never);
  await browser.newPage();
  expect(seeded.length).toBeGreaterThan(0); // control: the wrapped browser's page is seeded
  seeded.length = 0;
  await unseeded(browser).newPage();
  await unseeded(browser).newContext();
  expect(seeded).toEqual([]);
});
