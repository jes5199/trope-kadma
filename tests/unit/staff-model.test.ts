// M3 gate 1: the pure staff model. Pitch tokens (all three tropedef files), glyphs, slur/extender, lyrics, rests.
import { staffItems, staffPitch, staffSpelling, glyphOf, verseStarts, UNKNOWN_STEP, type StaffNote } from '../../src/core/staff/model';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { pitchNumber } from '../../src/core/melody/pitch';
import type { MelodyEvent, NoteEvent } from '../../src/core/melody/events';
import type { ReadingRow } from '../../src/core/readings';
import { readData } from '../helpers/data';

const TROPEDEFS = ['encodings/tropedef.xml', 'encodings/tropedef Tehillim.xml', 'encodings/tropedef megillot.xml'];

describe('staffPitch: every PITCH token in the three tropedef files', () => {
  const tokens = new Map<string, number>(); // token → uses
  const perFile: Record<string, number> = {};
  for (const f of TROPEDEFS) {
    const xml = readData(f);
    let n = 0;
    for (const m of xml.matchAll(/\sPITCH="([^"]*)"/g)) { tokens.set(m[1], (tokens.get(m[1]) ?? 0) + 1); n++; }
    perFile[f] = n;
  }

  it('the corpus is not empty (zero-hit guard: each file has PITCH attributes)', () => {
    for (const f of TROPEDEFS) expect(perFile[f], f).toBeGreaterThan(100);
    expect(tokens.size).toBeGreaterThan(20);
  });

  it('every non-empty token parses; failures listed', () => {
    const failures: string[] = [];
    for (const [t, n] of tokens) {
      if (t === '') continue; // PITCH="" is "no note" (the engine records hz 0); staffPitch must throw on it, below
      try { staffPitch(t); } catch { failures.push(`${JSON.stringify(t)} x${n}`); }
    }
    expect(failures).toEqual([]);
  });

  it('round-trip: step + accidental + quarter reproduce pitchNumber (the melody engine) for every token', () => {
    const SEMI = [0, 2, 4, 5, 7, 9, 11];
    const bad: string[] = [];
    for (const t of tokens.keys()) {
      if (t === '') continue;
      const p = staffPitch(t), n = pitchNumber(t)!;
      const oct = Math.floor(p.step / 7), deg = ((p.step % 7) + 7) % 7;
      const midi = 60 + 12 * oct + SEMI[deg] + (p.acc === '#' ? 1 : p.acc === 'b' ? -1 : 0);
      if (midi !== n.base || Math.sign(n.frac) !== p.quarter) bad.push(`${t}: staff ${midi}/${p.quarter}, engine ${n.base}/${n.frac}`);
    }
    expect(bad).toEqual([]);
  });

  it('spot values: octaves, numerals, accidentals, quarter tones', () => {
    expect(staffPitch('c')).toEqual({ step: 0, acc: null, quarter: 0 });
    expect(staffPitch('C')).toEqual({ step: 7, acc: null, quarter: 0 });
    expect(staffPitch('2')).toEqual({ step: -1, acc: null, quarter: 0 });
    expect(staffPitch('3')).toEqual({ step: -7, acc: null, quarter: 0 });
    expect(staffPitch('b-')).toEqual({ step: 6, acc: 'b', quarter: 0 });
    expect(staffPitch('Bb')).toEqual({ step: 13, acc: 'b', quarter: 0 });
    expect(staffPitch('g#')).toEqual({ step: 4, acc: '#', quarter: 0 });
    expect(staffPitch('e/')).toEqual({ step: 2, acc: null, quarter: -1 });
    expect(staffPitch('fx')).toEqual({ step: 3, acc: null, quarter: 1 });
  });

  it('throws on a non-note (never a silent wrong note)', () => {
    for (const t of ['', 'False', 'h', 'bb', 'c##', '8']) expect(() => staffPitch(t), t).toThrow(/not a note/);
  });
});

describe('glyphOf', () => {
  it('maps every duration letter, both cases of the alphabet, and the dot', () => {
    const want: Array<[string, string]> = [['w', 'w'], ['i', 'w'], ['h', 'h'], ['j', 'h'], ['q', 'q'], ['k', 'q'],
      ['e', 'e'], ['l', 'e'], ['s', 's'], ['m', 's'], ['t', 't'], ['n', 't'], ['f', 'f'], ['o', 'f']];
    for (const [l, b] of want) {
      expect(glyphOf(l)).toEqual({ base: b, dots: 0 });
      expect(glyphOf(l + '.')).toEqual({ base: b, dots: 1 });
    }
    expect(glyphOf('Q')).toEqual({ base: 'q', dots: 0 });
  });
  it('throws on an empty or unknown letter', () => {
    for (const l of ['', 'x', 'q2', '.']) expect(() => glyphOf(l), l).toThrow(/no glyph/);
  });
});

// ---- staffItems on hand-written events
const row = (chapter: number, verse: number): ReadingRow =>
  ({ idx: 0, book: 'gen', chapter, verse, alt_idx: null, alt_tag: null, length: 0, text: '', xlat: '' });
const V = { book: 'gen', chapter: 1, verse: 1 };
const note = (word: number, syl: number, pitch: string, letter: string, o: Partial<NoteEvent> = {}): NoteEvent => ({
  kind: 'note', verse: V, word, syl, vowel: 'AH', pitch, n: 0, t: 0, hz: 0, letter, ms: 0,
  stressed: false, continues: false, unit: 0, trope: 'X', context: 0, rule: '', ...o,
});
const lyr = (r: number, w: number, s: number) => `w${w}s${s}r${r}`;

describe('staffItems', () => {
  // word 0: syl 0 (g t.), syl 1 stressed melisma (a e ~ g q); rest e; word 1: one syllable (C e.)
  const events: MelodyEvent[] = [
    note(0, 0, 'g', 't.'),
    note(0, 1, 'a', 'e', { stressed: true, continues: true }),
    note(0, 1, 'g', 'q', { stressed: true }),
    { kind: 'rest', ms: 0, letter: 'e', verse: V, afterWord: 0, unit: 0 },
    note(1, 0, 'C', 'e.', { stressed: true }),
  ];
  const items = staffItems(events, [row(1, 1)], lyr);

  it('one item per event, in order, ev = index', () => {
    expect(items.map((i) => [i.kind, i.ev])).toEqual([['note', 0], ['note', 1], ['note', 2], ['rest', 3], ['note', 4]]);
  });
  it('pitch and glyph', () => {
    const n = items.filter((i): i is StaffNote => i.kind === 'note');
    expect(n.map((x) => [x.step, x.glyph.base, x.glyph.dots])).toEqual([[4, 't', 1], [5, 'e', 0], [4, 'q', 0], [7, 'e', 1]]);
  });
  it('slur from `continues`; extender and no lyric on the continuation note', () => {
    expect(items.map((i) => i.kind === 'note' ? [i.slurToNext, i.extender] : 'rest'))
      .toEqual([[false, false], [true, false], [false, true], 'rest', [false, false]]);
    expect((items[2] as StaffNote).lyric).toBeNull();
  });
  it('lyrics: first note of each syllable, bold = stressed, hyphen when the word has a later syllable', () => {
    expect(items.map((i) => i.kind === 'note' ? i.lyric : 'rest')).toEqual([
      { text: 'w0s0r0', bold: false, hyphenAfter: true },
      { text: 'w0s1r0', bold: true, hyphenAfter: false },
      null, 'rest',
      { text: 'w1s0r0', bold: true, hyphenAfter: false },
    ]);
  });
  it('rest: glyph and the word it follows', () => {
    expect(items[3]).toEqual({ kind: 'rest', ev: 3, verse: 0, afterWord: 0, glyph: { base: 'e', dots: 0 } });
  });
  it('verse = index into the rows given', () => {
    const v2 = { book: 'gen', chapter: 1, verse: 2 };
    const it2 = staffItems([note(0, 0, 'g', 'e'), { ...note(0, 0, 'a', 'e'), verse: v2 }], [row(1, 1), row(1, 2)], lyr);
    expect(it2.map((i) => i.verse)).toEqual([0, 1]);
    expect([...verseStarts(it2, [row(1, 1), row(1, 2)])]).toEqual([[0, { verse: 0, label: '1:1' }], [1, { verse: 1, label: '1:2' }]]);
  });
  it('PITCH="" (no note in the data, hz 0) → a placeholder on the middle line marked unknown, not a failed staff', () => {
    const [a, b] = staffItems([note(0, 0, '', 'e'), note(0, 1, 'g', 'q')], [row(1, 1)], lyr) as StaffNote[];
    expect(a).toMatchObject({ kind: 'note', step: UNKNOWN_STEP, acc: null, quarter: 0, unknown: true, glyph: { base: 'e', dots: 0 } });
    expect(a.lyric).toEqual({ text: 'w0s0r0', bold: false, hyphenAfter: true });
    expect(UNKNOWN_STEP).toBe(6); // B4, the middle line
    expect('unknown' in b).toBe(false);
  });
  it('throws: unparseable pitch, empty letter, verse not in rows, continues into another syllable', () => {
    expect(() => staffItems([note(0, 0, 'False', 'e')], [row(1, 1)], lyr)).toThrow(/not a note/);
    expect(() => staffItems([note(0, 0, 'g', '')], [row(1, 1)], lyr)).toThrow(/no glyph/);
    expect(() => staffItems([note(0, 0, 'g', 'e')], [row(1, 2)], lyr)).toThrow(/not in the rows/);
    expect(() => staffItems([note(0, 0, 'g', 'e', { continues: true }), note(0, 1, 'g', 'e')], [row(1, 1)], lyr)).toThrow(/another syllable/);
  });
});

// tt-knv (reference msg 50551, m524e-staff-shorten-on.png): with "Shorten trope pauses" the original's staff draws the
// shortened rests (eighth/quarter become sixteenths) and leaves the notes alone. The staff is built from the same
// melodyFor events Play chants, so the shortened rests must reach the staff items.
import { melodyFor } from '../../src/core/melody/events';
import { CHANT_OPTS } from '../../src/ui/chant';
import { commonMelody, gen } from '../helpers/melody';
describe('staff rests follow "Shorten trope pauses" (tt-knv)', () => {
  const rows = [1, 2, 3, 4, 5].map((v) => gen(1, v));
  const plain = staffItems(melodyFor(rows, commonMelody(), CHANT_OPTS), rows, () => "");
  const short = staffItems(melodyFor(rows, commonMelody(), { ...CHANT_OPTS, shortenPauses: true }), rows, () => "");
  const rests = (it: typeof plain) => it.filter((x) => x.kind === 'rest').map((x) => JSON.stringify((x as { glyph: unknown }).glyph));
  const notes = (it: typeof plain) => it.filter((x) => x.kind !== 'rest').map((x) => JSON.stringify(x));
  it('notes are unchanged, the same number of rests, and some rest glyphs shorter', () => {
    expect(notes(short)).toEqual(notes(plain));
    expect(rests(short).length).toBe(rests(plain).length);
    expect(rests(plain).length).toBeGreaterThan(5);
    expect(rests(short)).not.toEqual(rests(plain));
  });
});

// DATA-COVERAGE #11: tropedef TROPEDEF @PREFER_FLATS (5 styles; TRUE only in "Ashkenazic - N.Schwartz High Holy Days
// high key", PITCHBEND 0, whose tokens hold D# ×6 and b- ×20). PREFER_FLATS="TRUE" respells a sharp token as the flat
// of the same pitch (D#5 → E♭5: reference b28 2a, shots/b28/2-schwartz-gen21_3-avraham-Eflat-crop3x.png). Absent does the
// same (reference b28 2b: Torah Common Melody draws its g# as A♭4, 2-common-gen12_7w5-Aflat-crop.png). FALSE spells every
// altered note as a sharp, a flat token too (reference b40 3: Rosowsky/JTS draws its `a-` as G♯4, 3a-sos-1_1-rosowsky-staff.png).
describe('PREFER_FLATS (tropedef style flag) → the staff spells sharps as flats', () => {
  const styles = (['tropedef.xml', 'tropedef megillot.xml', 'tropedef Tehillim.xml'] as const)
    .flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
  const named = (type: string, name: string) => styles.find((s) => s.type === type && s.name === name)!;
  const schwartz = named('HiHoliday', 'Ashkenazic - N.Schwartz High Holy Days high key');

  it('the corpus: 5 styles carry the flag, one TRUE (zero-hit guard)', () => {
    const withFlag = styles.filter((s) => s.flags.PREFER_FLATS !== undefined).map((s) => `${s.name}=${s.flags.PREFER_FLATS}`);
    expect(withFlag.length).toBe(5);
    expect(withFlag.filter((x) => x.endsWith('=TRUE'))).toEqual(['Ashkenazic - N.Schwartz High Holy Days high key=TRUE']);
  });

  it('staffSpelling reads the flag: TRUE or absent → flats; FALSE → sharps (b28 2, b40 3)', () => {
    expect(staffSpelling(schwartz)).toEqual({ bend: 0, preferFlats: true, preferSharps: false });
    expect(staffSpelling(named('Torah', 'Sephardic - Yerushalmi'))).toEqual({ bend: 0, preferFlats: false, preferSharps: true });
    expect(staffSpelling(named('Ruth-Koheles-ShirHashirim', 'Ashkenazic - Rosowsky/JTS')).preferSharps).toBe(true);
    expect(staffSpelling(named('Torah', 'Ashkenazic - Common Melody'))).toEqual({ bend: 0, preferFlats: true, preferSharps: false });
    expect(staffSpelling(named('Haftarah', 'Ashkenazic - Common Melody'))).toEqual({ bend: -7, preferFlats: true, preferSharps: false });
  });

  it('staffPitch: a sharp token is spelled as a flat when flats are preferred; flats, naturals and quarter tones unchanged', () => {
    expect(staffPitch('D#', 0, true)).toEqual({ step: 9, acc: 'b', quarter: 0 }); // E♭5
    expect(staffPitch('f#', 0, true)).toEqual({ step: 4, acc: 'b', quarter: 0 }); // G♭4
    expect(staffPitch('b-', 0, true)).toEqual({ step: 6, acc: 'b', quarter: 0 });
    expect(staffPitch('g', 0, true)).toEqual({ step: 4, acc: null, quarter: 0 });
    expect(staffPitch('e/', 0, true)).toEqual({ step: 2, acc: null, quarter: -1 });
    expect(staffPitch('D#')).toEqual({ step: 8, acc: '#', quarter: 0 }); // control: not preferred, the token's sharp
  });

  it('staffPitch: a flat token is spelled as a sharp when sharps are preferred (b40 3: `a-` → G♯4)', () => {
    expect(staffPitch('a-', 0, false, true)).toEqual({ step: 4, acc: '#', quarter: 0 }); // G♯4
    expect(staffPitch('B-', 0, false, true)).toEqual({ step: 12, acc: '#', quarter: 0 }); // A♯5
    expect(staffPitch('f#', 0, false, true)).toEqual({ step: 3, acc: '#', quarter: 0 });
    expect(staffPitch('g', 0, false, true)).toEqual({ step: 4, acc: null, quarter: 0 });
    expect(staffPitch('a-')).toEqual({ step: 5, acc: 'b', quarter: 0 }); // control: the token's flat
  });

  it('staffItems with the Schwartz style\'s spelling draws no sharp; with Yerushalmi\'s (FALSE), no flat', () => {
    const ev = [note(0, 0, 'D#', 'e'), note(0, 1, 'b-', 'e'), note(1, 0, 'f#', 'q')];
    const accs = (sp: Parameters<typeof staffItems>[4]) => (staffItems(ev, [row(1, 1)], lyr, undefined, sp) as StaffNote[]).map((n) => [n.step, n.acc]);
    expect(accs(staffSpelling(schwartz))).toEqual([[9, 'b'], [6, 'b'], [4, 'b']]);
    expect(accs(staffSpelling(named('Torah', 'Sephardic - Yerushalmi')))).toEqual([[8, '#'], [5, '#'], [3, '#']]);
  });
});
