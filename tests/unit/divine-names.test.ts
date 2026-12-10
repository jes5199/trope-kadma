// scripts/lib/divine-names.ts: the divine-name occurrences, their Layer 1 class (generate.ts divineName's conditions,
// cross-checked against the engine's own phonemes), the golden accent table, and Layer 1 exactness against a golden.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES } from '../../src/core/melody/styles';
import type { ReadingRow } from '../../src/core/readings';
import {
  GOLDEN_ACCENT, classKey, l1Exactness, matchedIn, readRows, scanNames, speakLineOf, syllableSigs, tropeSets,
  type Occurrence, type Validation,
} from '../../scripts/lib/divine-names';
import { readData } from '../helpers/data';

const ROOT = path.resolve(__dirname, '../..');
const styles: Style[] = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const rows = readRows();
const row = (ref: string): ReadingRow => {
  const [b, cv] = ref.split(' '), [c, v] = cv.split(':').map(Number);
  const r = rows.find((x) => x.book === b && x.chapter === c && x.verse === v);
  if (!r) throw new Error(`no row ${ref}`);
  return r;
};
const scan = (rs: ReadingRow[]) => scanNames(rs, tropeSets(styles)).occurrences;
const yhwh = (ref: string, r = row(ref)) => scan([r]).filter((o) => o.l1).map((o) => classKey(o.l1!));

describe('Layer 1 classes of known instances', () => {
  it('Deu 32:6 H]5A=L:]-Y:HWFH: no AL, a closed syllable before (R-NAME-AL-CLOSED, golden b69-2)', () => {
    expect(yhwh('deu 32:6')).toEqual(['Adonai|closed|-']);
  });
  it('Lam 3:18 M"/Y:HWF75H: AL after a vowel (golden b11 `M EY | AL A1`)', () => {
    expect(yhwh('lam 3:18')).toEqual(['Adonai|al-after-vowel|-']);
  });
  it('Hab 3:19 Y:HWI70H: read Elohim (golden m408 `E1`)', () => {
    expect(yhwh('hab 3:19')).toEqual(['Elohim|elohim|-']);
  });
  it('Ps 32:11 BA75/YHWF74H and 26:1 W./BA/YHWF71H: prefix bet sung plosive (R-DIVINE-PREFIX-BET)', () => {
    expect(yhwh('psa 32:11')).toEqual(['Adonai|prefix|bet']);
    expect(yhwh('psa 26:1')).toContain('Adonai|prefix|bet');
  });
  it('the common two: Y:HWFH (AL, word start) and LA/YHWFH (vowelled prefix, yod silent), Gen 4:3', () => {
    expect(yhwh('gen 4:3')).toEqual(['Adonai|prefix|-']);
    expect(yhwh('gen 2:4')).toEqual(['Adonai|al-initial|-']);
  });
  it('red control: Deu 32:6 with the lamed given a vowel (H]5A=LA-Y:HWFH) is no longer closed, so the known-instance check fails', () => {
    const r = row('deu 32:6');
    const forged = { ...r, text: r.text.replace('H]5A=L:]-Y:HWFH', 'H]5A=LA-Y:HWFH') };
    expect(forged.text).not.toBe(r.text);
    expect(() => expect(yhwh('deu 32:6', forged)).toEqual(['Adonai|closed|-'])).toThrow();
  });
});

describe('the other names (Layer 2 only) and the trope on the name', () => {
  it('Gen 17:1 )"L $AD.AY: El and Shaddai; Gen 1:1 )E:LOHI73YM: the Elohim family, sung ETNACHTA', () => {
    const forms = scan([row('gen 17:1')]).map((o) => o.form);
    expect(forms).toEqual(expect.arrayContaining(['YHWH', 'El', 'Shaddai']));
    const g11 = scan([row('gen 1:1')]);
    expect(g11.map((o) => [o.form, o.tropes])).toEqual([['Elohim family', ['ETNACHTA']]]);
  });
  it('Num 1:6 CW.RI75Y$AD.F75Y (the personal name Tzurishaddai) is no Shaddai', () => {
    expect(scan([row('num 1:6')]).filter((o) => o.form === 'Shaddai')).toEqual([]);
  });
});

describe('golden accents', () => {
  it.each(GOLDEN_ACCENT)('$f is $accent in $test', ({ f, accent, test }) => {
    const src = fs.readFileSync(path.join(ROOT, test), 'utf8');
    expect(fs.existsSync(path.join(ROOT, 'tests/fixtures/golden', f))).toBe(true);
    // the m428 accent goldens are named `m428-accent-${…}` with the accent by position (ACCENT_DEFS order)
    expect(src.includes(f) || src.includes(f.replace(/\.txt$/, '')) || /m428-accent-/.test(f)).toBe(true);
    if (!/m428-accent-|dectalk-speak/.test(f)) expect(src).toContain(accent);
  });
});

describe('syllable signatures', () => {
  it('a Galician melisma (`d \'O | \'O | \'oy l`) is one syllable: the first onset, the last vowel and coda', () => {
    expect(syllableSigs("[:index mark 0][d <0,165>'O <326,165>-] [:index mark 1]['O <326,185>-] [:index mark 2]['oy<652,165>l <0,165> ]"))
      .toEqual(['d|oy|l']);
  });
  it('rests, the header and the trailer are no syllables; a glottal onset stays', () => {
    expect(syllableSigs("[:phon arpa on] [jh-][:index mark 0][JH<10,>'AH<326,147> ][:index mark 1][JH<652,>-]  [JH]")).toEqual(['JH|AH|']);
  });
});

describe('Layer 1 exactness against a golden', () => {
  const occ = scan([row('deu 32:6')]);
  const G = 'b69-2-nv-haazinu-seph.txt';
  const real = fs.readFileSync(path.join(ROOT, 'tests/fixtures/golden', G), 'latin1');
  const set = (text: string) => ({ files: [{ f: G, accent: '' }], gated: () => true, read: () => text });
  it('Deu 32:6 closed is EXACT in the default accent through b69-2 (and in no other accent: that golden is the default)', () => {
    const g = l1Exactness(occ, rows, styles, set(real));
    expect(g.filter((c) => c.exact).map((c) => [c.key, c.accent, c.goldens])).toEqual([['Adonai|closed|-', '', [G]]]);
  });
  it('red: the golden forged to sing the AL onset (`AL A1`, ours before R-NAME-AL-CLOSED) is no longer exact', () => {
    const line = speakLineOf(real);
    // mark 160 `[A1<326,233> ]` after `H AH L` (b69-2): give it the AL onset
    const forged = line.replace('[:index mark 160][A1', '[:index mark 160][AL<0,233>A1');
    expect(forged).not.toBe(line);
    expect(l1Exactness(occ, rows, styles, set(line)).find((x) => x.accent === '')!.exact).toBe(true);
    expect(l1Exactness(occ, rows, styles, set(forged)).find((x) => x.accent === '')!.exact).toBe(false);
  });
  it('Ps 68:21 W:/L"/YHWI71H in b36-3 keeps the prefix tsere and sings E1 alone: EXACT (R-NAME-ELOHIM-PREFIX, tt-6rq1)', () => {
    const F = 'b36-3-ps68-chapter.txt';
    const c = l1Exactness(scan([row('psa 68:21')]), rows, styles, { files: [{ f: F, accent: '' }], gated: () => true })
      .find((x) => x.key === 'Elohim|prefix|-' && x.accent === '')!;
    expect([c.exact, c.diff]).toEqual([true, undefined]);
    expect(c.goldens).toEqual([F]);
  });
});

// reference dn1: the 24 one-verse captures in the six non-default accents (speak-dn1). With them the whole grid is EX 49, KD 0,
// NC 0 of 49 (scripts/divine-names.ts): the three Adonai classes they cover EX in every accent, Elohim|prefix (Ps 68:21
// alone in the data) EX in every accent since R-NAME-ELOHIM-PREFIX (was KD, tt-6rq1).
describe('Layer 1 cells from the dn1 goldens', () => {
  const dn1 = GOLDEN_ACCENT.filter((g) => g.f.startsWith('dn1-'));
  const cells = l1Exactness(scan(['gen 18:14', 'deu 32:6', 'num 21:7', 'psa 68:21'].map(row)), rows, styles,
    { files: dn1.map(({ f, accent }) => ({ f, accent })), gated: () => true });
  const code = (c: { exact: boolean; diff?: unknown; goldens: string[] }) => (c.exact ? 'EX' : c.diff ? 'KD' : 'NC');
  it('24 goldens, 4 per accent; the four verses hold 5 classes (Num 21:7 has a second name); the blank column gets nothing from them', () => {
    expect(dn1.length).toBe(24);
    expect(cells.filter((c) => c.accent === '').map(code)).toEqual(Array(5).fill('NC'));
  });
  it('Adonai after a vowel (Gen 18:14), closed (Deu 32:6), prefix bet (Num 21:7): EX in all six accents', () => {
    for (const k of ['Adonai|al-after-vowel|-', 'Adonai|closed|-', 'Adonai|prefix|bet']) {
      expect(cells.filter((c) => c.key === k && c.accent !== '').map(code), k).toEqual(Array(6).fill('EX'));
    }
  });
  it('Elohim after a vowelled prefix (Ps 68:21 W:/L"/YHWI71H): EX in all six accents, the golden `L EY | E1` (R-NAME-ELOHIM-PREFIX)', () => {
    const ex = cells.filter((c) => c.key === 'Elohim|prefix|-' && c.accent !== '');
    expect(ex.map(code)).toEqual(Array(6).fill('EX'));
  });
});

describe('Layer 2: verses matched per melody', () => {
  const val: Validation = { verses: { 'Torah|x': { 'gen 1': 'fi,,ol' } }, readings: { 'Tehillim by Chapter~1': { m: 10, s: { 'sephardic-syrian': 10 } }, 'Tehillim by Chapter': { m: 10, s: { 'sephardic-syrian': 9 } } } };
  it('a non-empty entry is matched; Tehillim by whole chapters', () => {
    expect([1, 2, 3].map((v) => matchedIn(val, 'Torah', 'x', 'gen', 1, v))).toEqual([true, false, true]);
    expect(matchedIn(val, 'Tehillim', 'sephardic-syrian', 'psa', 2, 5)).toBe(true);
    expect(matchedIn(val, 'Tehillim', 'sephardic-syrian', 'psa', 1, 5)).toBe(false);
  });
});

// verse counts (data rows) per name, scripts/divine-names.ts 2026-12-09
const PINNED = { adonai: 3169, elohimReading: 128, elohim: 1312, el: 160, adonaiWritten: 219, shaddai: 14, yah: 43, all: 4121 };
describe('the whole readings data', () => {
  it('7 Layer 1 classes; every YHWH skeleton is read as the name; pinned totals', () => {
    const s = scanNames(rows, tropeSets(styles));
    const vs = (f: (o: Occurrence) => boolean) => new Set(s.occurrences.filter(f).map((o) => `${o.book} ${o.chapter}:${o.verse}`)).size;
    expect(s.unread).toEqual([]);
    expect(new Set(s.occurrences.filter((o) => o.l1).map((o) => classKey(o.l1!))).size).toBe(7);
    expect({
      adonai: vs((o) => o.l1?.reading === 'Adonai'), elohimReading: vs((o) => o.l1?.reading === 'Elohim'),
      elohim: vs((o) => o.form === 'Elohim family'), el: vs((o) => o.form === 'El'), adonaiWritten: vs((o) => o.form === 'Adonai written'),
      shaddai: vs((o) => o.form === 'Shaddai'), yah: vs((o) => o.form === 'Yah'), all: vs(() => true),
    }).toEqual(PINNED);
    expect(s.occurrences.every((o) => o.tropes.length > 0)).toBe(true);
  }, 120_000);
});
