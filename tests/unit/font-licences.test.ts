// Every font the app ships has its licence text alongside it (owner request: GPL fonts OK, licence shipped with each;
// public/fonts/LICENSES/README.txt). A font added to public/fonts without a README entry and licence file fails here.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const FONTS = join(__dirname, '../../public/fonts');
const LIC = join(FONTS, 'LICENSES');

describe('font licences ship with the fonts', () => {
  const fonts = readdirSync(FONTS).filter((f) => /\.(ttf|otf|woff2?)$/i.test(f));
  const readme = readFileSync(join(LIC, 'README.txt'), 'utf8');
  it('the shipped font list is not empty (zero-hit guard)', () => expect(fonts.length).toBeGreaterThanOrEqual(3));
  it.each(fonts)('%s is listed in LICENSES/README.txt with licence files that exist', (f) => {
    const line = readme.split('\n- ').find((l) => l.startsWith(f) || l.includes(`\n${f}`) || l.startsWith(`- ${f}`) || l.split(' ')[0] === f);
    expect(line, `${f} missing from README.txt`).toBeDefined();
    const files = [...line!.matchAll(/([\w.-]+\.txt)/g)].map((m) => m[1]);
    expect(files.length, `${f}: no licence file named`).toBeGreaterThan(0);
    for (const t of files) expect(existsSync(join(LIC, t)), `${f}: ${t}`).toBe(true);
  });
  it('the GPL text ships with the GPL font', () => {
    expect(readFileSync(join(LIC, 'GNU-GPL-2.txt'), 'utf8')).toMatch(/GNU GENERAL PUBLIC LICENSE\s+Version 2/);
  });
});
