// M6 gates against the original's screenshots (tests/fixtures/m6/observed.ts; docs/OBSERVED.md batch 13).
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { loadTropeNames } from '../../src/core/tropes/names';
import {
  COLOR_NAMES, DEFAULT_GROUP_COLORS, PALETTES, colorGroups, darker, groupColor, letterCount, markColor, paseqColor, versePhrases,
} from '../../src/core/tropes/colors';
import { englishLabel, englishRows, layoutLines, verseTropes } from '../../src/ui/layout';
import { statusTrope } from '../../src/ui/StatusBar';
import { readData } from '../helpers/data';
import { ENGLISH_ROWS, GROUP_COLOURS, GROUP_COLOURS_TEN, PAUSAL_SEEN, SEL_FRAMES, SEL_S34 } from '../fixtures/m6/observed';

const db = parseReadings(readData('readings.jsonl'));
const names = loadTropeNames(readData('encodings/tropenames3.xml'));
const LETTER: Record<string, string> = { Aqua: 'A', Fuchsia: 'F', Yellow: 'Y', Blue: 'B', White: 'W', Gray: 'G' };
const nameOf = (c: readonly number[]) => Object.entries(COLOR_NAMES).find(([, v]) => v.every((x, i) => x === c[i]))?.[0] ?? '?';

type V = { chapter: number; verse: number; words: ReturnType<typeof renderVerse>; tropes: ReturnType<typeof verseTropes>; xlat: string };
function verses(book: string, from: string, to: string): V[] {
  const [c1, v1] = from.split(':').map(Number), [c2, v2] = to.split(':').map(Number);
  const out: V[] = [];
  for (let c = c1; c <= c2; c++) for (let v = c === c1 ? v1 : 1; c < c2 || v <= v2; v++) {
    const r = db.verse(book, c, v);
    if (!r) break;
    const words = renderVerse(r.text, { book });
    out.push({ chapter: c, verse: v, words, tropes: verseTropes(words, book === 'psa'), xlat: r.xlat });
  }
  return out;
}
const phrasesOf = (v: V, tehillim: boolean) =>
  versePhrases(v.words.map((w, i) => ({ letters: letterCount(w.hebrew), trope: v.tropes[i] })), v.xlat, tehillim);

describe('trope-group colours (Highlight trope groups colors on Trope text)', () => {
  for (const [book, rows] of Object.entries(GROUP_COLOURS)) {
    it(`every word of ${book} ${rows[0].ref}–${rows.at(-1)!.ref} has the original's colour`, () => {
      const vs = rows.map((r) => verses(book, r.ref, r.ref)[0]);
      // Psalm 150 is a whole part (the chapter tab): its last group is End of Aliyah. Gen/Esther: not part ends here.
      const groups = colorGroups(vs, { tehillim: book === 'psa', endOfAliyah: book === 'psa' });
      rows.forEach((r, i) => {
        const got = groups[i].filter((g) => g).map((g) => LETTER[DEFAULT_GROUP_COLORS[g!.key as keyof typeof DEFAULT_GROUP_COLORS] ?? 'White'])
          .join('').slice(0, r.colours.length);
        expect(`${r.ref} ${got}`).toBe(`${r.ref} ${r.colours}`);
      });
    });
  }
  it("Gen 1:1–1:7 with the ten-colour palette (m523) has the original's colours, more groups coloured", () => {
    const L: Record<string, string> = { Red: 'R', LightBlue: 'L', Yellow: 'Y', Orange: 'O', Green: 'G', Aqua: 'A', White: 'W', Fuchsia: 'F', Pink: 'P', Salmon: 'S' };
    const ten = PALETTES[2].colors;
    const vs = GROUP_COLOURS_TEN.map((r) => verses('gen', r.ref, r.ref)[0]);
    const groups = colorGroups(vs, { tehillim: false });
    GROUP_COLOURS_TEN.forEach((r, i) => {
      const got = groups[i].filter((g) => g).map((g) => L[ten[g!.key as keyof typeof ten] ?? 'White']).join('').slice(0, r.colours.length);
      expect(`${r.ref} ${got}`).toBe(`${r.ref} ${r.colours}`);
    });
    expect(groupColor('ETNACHTA', ten)).toEqual([127, 179, 255]);
    expect(darker([127, 179, 255])).toEqual([95, 134, 191]); // 1:1 בראשית selected in m523-…-a
    expect(PALETTES[0].colors).toEqual(DEFAULT_GROUP_COLORS);
  });
  it('paints the sampled RGB, and darkens the selected word to 3/4', () => {
    expect(groupColor('ETNACHTA', DEFAULT_GROUP_COLORS)).toEqual([255, 144, 255]);
    expect(groupColor('SOF_PASUK', DEFAULT_GROUP_COLORS)).toEqual([112, 255, 255]);
    expect(groupColor('ZAKEF_KATON', DEFAULT_GROUP_COLORS)).toEqual([255, 255, 112]);
    expect(groupColor('END_OF_ALIYAH', DEFAULT_GROUP_COLORS)).toEqual([112, 112, 255]);
    expect(groupColor('KADMA_LEGARMEH', DEFAULT_GROUP_COLORS)).toEqual([255, 255, 255]);
    expect(darker([255, 144, 255])).toEqual([191, 108, 191]); // m6-gen-a: 1:1 בראשית selected
    expect(darker([112, 255, 255])).toEqual([84, 191, 191]); // m6-click-after-1: על־פני 1:2
    expect(darker([255, 255, 255])).toEqual([191, 191, 191]); // m6-ps150-a: הללו
    expect(nameOf(groupColor('REVIA', DEFAULT_GROUP_COLORS))).toBe('White');
  });
});

describe('selection phrase and English span (sel-gen1_1-1_3, all frames)', () => {
  const vs = verses('gen', '1:1', '1:5');
  const tradition = 'ASHKENAZ-COMMON NAMES';
  SEL_FRAMES.forEach((f, k) => {
    it(`frame w${String(k).padStart(2, '0')}: GEN 1:${f.verse} word ${f.word} (${f.status})`, () => {
      const v = vs[f.verse - 1];
      // the status bar of the frame names this word: the frames are the words in order
      const t = v.tropes[f.word]!;
      expect(statusTrope({ key: '', ref: '', trope: t.name, beforePesik: t.beforePesik }, tradition, names)).toBe(f.status);
      const ph = phrasesOf(v, false);
      const p = ph.ofWord[f.word];
      expect(ph.ofWord.map((x, i) => (x === p ? i : -1)).filter((i) => i >= 0)).toEqual(f.phrase);
      expect(ph.chunks[p].join(' ')).toBe(f.english);
    });
  });
  it(`s34: the next word is ${SEL_S34.ref} ${SEL_S34.status}`, () => {
    const t = vs[4].tropes[0]!;
    expect(names.displayName(tradition, t.name)).toBe(SEL_S34.status);
  });
});

describe('English pane rows', () => {
  for (const [book, ex] of Object.entries(ENGLISH_ROWS)) {
    it(`${book} ${ex.from}–${ex.to}: each row holds the phrases that begin on its Hebrew line`, () => {
      const vs = verses(book, ex.from, ex.to);
      const ps = vs.map((v) => phrasesOf(v, book === 'psa'));
      const lines = layoutLines(vs, true);
      const rows = englishRows(lines, (vi, wi) => ps[vi].ofWord[wi]).map((row) => row.map(({ verse, phrase }) =>
        `${phrase === 0 ? `${englishLabel(vs[verse], verse === 0)} ` : ''}${ps[verse].chunks[phrase].join(' ')}`).join(' '));
      expect(rows.slice(0, ex.rows.length)).toEqual(ex.rows);
    });
  }
});

describe('pausal power: mark colours seen in the shots', () => {
  const vs = [...verses('gen', '1:1', '1:7'), ...verses('est', '1:1', '1:5')];
  const find = (where: string) => {
    const [bk, ref] = where.split(' ');
    return (bk === 'Gen' ? vs.slice(0, 7) : vs.slice(7)).find((x) => `${x.chapter}:${x.verse}` === ref)!;
  };
  for (const s of PAUSAL_SEEN) {
    it(`${s.where}: ${s.colour ?? 'black'}`, () => {
      const v = find(s.where);
      const word = s.where.split(' ')[2];
      const bare = (s: string) => s.replace(/[\u0591-\u05C7\s]/g, '');
      const wi = v.words.findIndex((w) => bare(w.hebrew) === bare(word));
      expect(wi, `${word} in ${s.where}`).toBeGreaterThanOrEqual(0);
      const w = v.words[wi];
      expect(w.accents).toContain(s.code);
      const last = wi === v.words.map((x) => x.accents.length > 0).lastIndexOf(true);
      expect(markColor(s.code, { codes: w.accents, trope: v.tropes[wi], tehillim: false, pausal: true, silluq: last && s.code === '75' })).toBe(s.colour);
    });
  }
  it('tt-woc: a doubled segol/telisha\'s positional copy is grey (colours off too); with "Show doubled accents once" it is not', () => {
    const seg = { codes: ['75', '31', '01'], trope: { name: 'SEGOL', beforePesik: false }, tehillim: false };
    expect(markColor('01', { ...seg, pausal: false })).toBe('grey');
    expect(markColor('31', { ...seg, pausal: false })).toBeNull();
    expect(markColor('01', { ...seg, pausal: false, doubledOnce: true })).toBeNull();
    expect(markColor('01', { ...seg, pausal: true, doubledOnce: true })).toBe('red');
    for (const [s, p] of [['24', '04'], ['44', '14']]) {
      expect(markColor(p, { codes: [s, p], trope: null, tehillim: false, pausal: false }), p).toBe('grey');
      expect(markColor(p, { codes: [s, p], trope: null, tehillim: false, pausal: false, doubledOnce: true }), p).toBeNull();
    }
    expect(markColor('01', { codes: ['01'], trope: null, tehillim: false, pausal: false })).toBeNull();
  });
  it('the positional pashta is grey with colours off too; other marks are black', () => {
    expect(markColor('03', { codes: ['33', '03'], trope: { name: 'PASHTA', beforePesik: false }, tehillim: false, pausal: false })).toBe('grey');
    expect(markColor('33', { codes: ['33', '03'], trope: { name: 'PASHTA', beforePesik: false }, tehillim: false, pausal: false })).toBeNull();
    expect(markColor('80', { codes: ['80'], trope: { name: 'ZAKEF_KATON', beforePesik: false }, tehillim: false, pausal: false })).toBeNull();
  });
  it('a meteg stays black; the munach legarmeh and its paseq are orange (Esth 1:2), a mahpach paseq black (Gen 1:5)', () => {
    expect(markColor('75', { codes: ['75'], trope: null, tehillim: false, pausal: true })).toBeNull();
    const leg = { codes: ['74', '05'], trope: { name: 'MUNACH', beforePesik: true }, tehillim: false, pausal: true };
    expect(markColor('74', leg)).toBe('orange');
    expect(paseqColor(leg)).toBe('orange');
    expect(paseqColor({ ...leg, trope: { name: 'MAPACH', beforePesik: true } })).toBeNull();
  });
});

describe('words with no trope (a meteg-only word) still have a group and a phrase', () => {
  for (const [book, ref, w] of [['1ki', '1:27', 9], ['1sa', '20:2', 7], ['2ki', '5:27', 3]] as const) {
    it(`${book} ${ref} word ${w}`, () => {
      const v = verses(book, ref, ref)[0];
      expect(v.tropes[w]).toBeNull(); // the control: this word really has no trope
      const g = colorGroups([v], { tehillim: false })[0];
      const ph = phrasesOf(v, false);
      v.words.forEach((x, i) => {
        if (x.para || letterCount(x.hebrew) === 0) return;
        expect(`${i} ${g[i] ? 'group' : 'none'} ${ph.ofWord[i] >= 0 ? 'phrase' : 'none'}`).toBe(`${i} group phrase`);
      });
    });
  }
});
