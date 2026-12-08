// Tefillah Trainer 2.1's 47 prayers that only its 2009 data has (data-tftr2009/only-in-2009.txt): reachable as the
// "2009 edition" prayer book's one list (OURS, UNVERIFIED), served and shipped from their own folder.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseServices, fileKey } from '../../src/core/prayers/catalog';
import { parsePrayer } from '../../src/core/prayers/parse';
import { EDITION_2009_BOOK, edition2009Service, only2009, parseOnlyList } from '../../src/core/prayers/edition2009';
import { listedFor, NUSACHS } from '../../src/ui/prayers/options';
import { prayerUrl, register2009 } from '../../src/ui/prayers/data';
import { copyStaticAssets } from '../../tools/static-assets-plugin';
import { dataDir } from '../helpers/data';

const DIR = process.env.TT_DATA_2009_DIR ?? path.join(path.dirname(dataDir), 'data-tftr2009');
const raw = parseOnlyList(fs.readFileSync(path.join(DIR, 'only-in-2009.txt'), 'utf8'));
const svc2014 = parseServices(fs.readFileSync(path.join(dataDir, 'services.json'), 'utf8'));
const only = only2009(raw, svc2014);
const svc2009 = parseServices(fs.readFileSync(path.join(DIR, 'services.json'), 'utf8'));
const svc = edition2009Service(svc2009, only);
const listed = svc.sections.flatMap((s) => s.items);

describe('the 2009 edition (data-tftr2009)', () => {
  it('one of the 47 is the 2014 copy\'s file by another case (named by the 2014 services): it stays the 2014 one', () => {
    expect(raw).toHaveLength(47);
    expect(raw.filter((f) => !only.includes(f))).toEqual(['5.1.1.215.3.3a_Chol_Mincha_Cons_Gevurot_melody_Pent.xml']);
  });
  it('lists every one of the other 46 once (the two motif files only as melodies), none of them in the 2014 data', () => {
    expect(only).toHaveLength(46);
    const files = listed.map((i) => fileKey(i.prayer));
    expect(new Set(files).size).toBe(files.length);
    const motifs = only.filter((f) => /^m\d+[a-z]_/.test(f));
    expect(motifs).toHaveLength(2);
    expect(new Set(files)).toEqual(new Set(only.filter((f) => !motifs.includes(f)).map(fileKey)));
    const in2014 = new Set(fs.readdirSync(path.join(dataDir, 'prayers')).map(fileKey));
    for (const f of only) expect(in2014.has(fileKey(f)), f).toBe(false);
  });
  it('keeps 2.1\'s own names where a 2009 service lists the prayer, and every file parses', () => {
    const named = svc.sections.filter((s) => s.title !== 'Not in a 2009 service').flatMap((s) => s.items);
    expect(named.length).toBe(29);
    for (const it of listed) {
      expect(it.display.trim(), it.prayer).not.toBe('');
      const p = parsePrayer(fs.readFileSync(path.join(DIR, 'prayers', it.prayer), 'utf8'));
      expect(p.verses.length + p.elems.length, it.prayer).toBeGreaterThan(0);
    }
  });
  it('only the 2009 book lists it ("All" too); the 2009 book lists nothing else', () => {
    expect(NUSACHS).toContain(EDITION_2009_BOOK);
    expect(listedFor(EDITION_2009_BOOK, svc)).toBe(true);
    expect(listedFor('All', svc)).toBe(true);
    expect(listedFor(NUSACHS[0], svc)).toBe(false);
    for (const s of svc2009) expect(listedFor(EDITION_2009_BOOK, s)).toBe(false);
  });
  it('the build ships the 47 files (46 asked for) under content/tftr2009 at the URL the client asks for, and nothing else of 2009', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-2009-'));
    try {
      copyStaticAssets(dataDir, path.resolve(__dirname, '../..'), out, DIR);
      register2009(only);
      expect(fs.readdirSync(path.join(out, 'content/tftr2009/prayers'))).toHaveLength(47);
      for (const f of only) {
        expect(prayerUrl(f)).toMatch(/^\/content\/tftr2009\/prayers\//);
        expect(fs.existsSync(path.join(out, decodeURIComponent(prayerUrl(f)))), f).toBe(true);
      }
      for (const f of ['services.json', 'only-in-2009.txt']) expect(fs.existsSync(path.join(out, 'content/tftr2009', f))).toBe(true);
      expect(prayerUrl('1.1.3.210.1.3a_Chol_Shach_Orth Eng_Avot_Pent Cons.xml')).toMatch(/^\/content\/prayers\//);
    } finally { fs.rmSync(out, { recursive: true, force: true }); }
  });
});
