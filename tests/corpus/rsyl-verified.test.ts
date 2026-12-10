// tt-z46: R-SYL syllabifier rules that the Gen 1:1–6:8 golden did not reach, now separated by later byte-exact captures
// (docs/M2-RESEARCH.md, "2026-12-05 R-SYL verification"). Each case chants ONE verse on its own and finds its marks,
// byte for byte (mark numbers taken out), as one contiguous run at the expected place in the capture. It also pins the
// word the rule decides: its syllables, and the rule's trace id fired on it, so the case is about that rule and not
// just a verse that happens to match. Each case was seen red (the verse no longer found in its capture) under a
// temporary flip of its rule's branch, 2026-12-05; the flip ids are given per case.
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { speakReading, CAPTURE_207, TRAILER } from '../../src/core/speak/generate';
import { splitMarks } from '../../src/core/speak/golden';
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import { joinKetivPrefixes, endsVerse } from '../../src/core/melody/units';
import { syllabifyWord, bookSylCtx } from '../../src/core/syllables/syllabify';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const speakLine = (f: string) => readEvidence(f).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop()!;
const bodies = (text: string) => splitMarks(text.endsWith(TRAILER) ? text.slice(0, -TRAILER.length) : text).marks
  .map((m) => m.replace(/^\[:index mark \d+\]/, ''));
const row = (book: string, ch: number, v: number): ReadingRow => {
  const r = db.verse(book, ch, v);
  if (!r) throw new Error(`no row ${book} ${ch}:${v}`);
  return r;
};
function occurrences(gold: string[], ours: string[]): number[] {
  const out: number[] = [];
  for (let i = 0; i + ours.length <= gold.length; i++) if (ours.every((b, j) => gold[i + j] === b)) out.push(i);
  return out;
}

type Case = {
  rule: string; flip: string; file: string; type: string; ref: [string, number, number]; endOfAliyah: boolean; at: number;
  /** the word (index in the verse) the rule decides, its raw text, its syllables (`first-last` token range, vowel, `'`) */
  word: number; raw: string; syl: string;
  /** a rule id the syllabifier's trace must report on that word ('' when the rule is not a traced branch) */ trace: string;
  what: string;
};
const CASES: Case[] = [
  { rule: 'W7 tsere', flip: 'tsere without meteg → short', file: 'b3-vayishlach-chamishi.txt', type: 'Torah', ref: ['gen', 34, 21],
    endOfAliyah: false, at: 994, word: 5, raw: 'W:/Y"$:B70W.', syl: "0-0AX 2-2EY 3-3AX 4-5U'", trace: 'W7 after long " → vocal',
    what: 'a tsere without meteg is long: the shewa after it is vocal' },
  { rule: 'W7 holam', flip: 'holam without meteg → short', file: 'm461-simchat-torah-from-33_1-full.txt', type: 'Torah',
    ref: ['deu', 33, 16], endOfAliyah: false, at: 696, word: 4, raw: '$OK:N/I73Y?', syl: "0-0O 1-1AX 2-4IY'",
    trace: 'W7 after long O → vocal', what: 'a holam without meteg is long' },
  { rule: 'W7 holam', flip: 'holam without meteg → short', file: 'm5-2-esther-default.txt', type: 'Esther', ref: ['est', 1, 13],
    endOfAliyah: false, at: 797, word: 3, raw: 'YOD:("74Y', syl: "0-0O 1-1AX 2-3EY'", trace: 'W7 after long O → vocal',
    what: 'a holam without meteg is long (Esther)' },
  { rule: 'W7 hiriq-yod', flip: 'hiriq-yod → short', file: 'm461-simchat-torah-from-33_1-full.txt', type: 'Torah',
    ref: ['deu', 33, 9], endOfAliyah: false, at: 375, word: 15, raw: 'W./B:RI75YT/:KF73', syl: "0-2U 3-4IY 5-5AX 7-7AH'",
    trace: 'W7 after long I+meteg → vocal', what: 'a hiriq-yod is long (a plain hiriq with meteg, YI75H:YEH, stays short)' },
  { rule: 'W7 qibbuts', flip: 'qibbuts without meteg → long', file: 'm663-2-erevrc-haftarah.txt', type: 'Haftarah',
    ref: ['1sa', 20, 34], endOfAliyah: false, at: 961, word: 3, raw: 'HA/$.UL:XF73N?', syl: "0-0AH 2-3U 4-5AH'",
    trace: 'W7 after short U → silent', what: 'a qibbuts without meteg is short: the shewa after it is silent' },
  { rule: 'W7 qibbuts', flip: 'qibbuts without meteg → long', file: 'ps-book1.txt', type: 'Tehillim', ref: ['psa', 6, 3],
    endOfAliyah: false, at: 1601, word: 4, raw: ')UM:LA60L', syl: "0-1U 2-3AH'", trace: 'W7 after short U → silent',
    what: 'a qibbuts without meteg is short (Psalms)' },
  { rule: 'W7 qibbuts+meteg', flip: 'qibbuts with meteg (or a secondary accent) → long (the rule before tt-z46)', file: 'ps-book3.txt',
    type: 'Tehillim', ref: ['psa', 78, 19], endOfAliyah: false, at: 3080, word: 8, raw: '11$UL:XF81N', syl: "0-1U 2-3AH'",
    trace: "W6m after the mugrash's own letter (U+meteg) → silent (R-SHEWA-MUGRASH)",
    what: 'the shewa after the mugrash\'s own letter is silent (R-SHEWA-MUGRASH, which now decides this word before W7: its qibbuts+meteg branch has no captured case left)' },
  { rule: 'W7 segol+meteg', flip: 'segol with meteg (or a secondary accent) → long', file: 'ps-book1.txt', type: 'Tehillim',
    ref: ['psa', 1, 2], endOfAliyah: false, at: 57, word: 4, raw: 'XE60P:C/O71W?', syl: "0-1EH 2-4O'",
    trace: 'W7 after short E+meteg → silent', what: 'a segol under a secondary accent (the oleh, S4f) is short' },
  { rule: 'W7 segol+meteg', flip: 'segol with meteg (or a secondary accent) → long', file: 'm663-1-vayeitzei-shabbat.txt', type: 'Torah',
    ref: ['gen', 31, 3], endOfAliyah: false, at: 5089, word: 7, raw: 'W:/)E75H:YE73H?', syl: "0-0AX 2-3EH 4-5EH'",
    trace: 'W7 after short E+meteg → silent', what: 'a segol with a meteg (75) is short' },
  { rule: 'H2 ]- (W7)', flip: 'qamats ]- before a shewa → short', file: 'ps-book1.txt', type: 'Tehillim', ref: ['psa', 17, 10],
    endOfAliyah: false, at: 5567, word: 1, raw: 'S.F]-G:R92W.', syl: "0-0AH 2-2AX 3-4U'", trace: 'W7 after long F → vocal',
    what: 'a qamats hinted ]- is gadol (long): the shewa after it is vocal' },
  { rule: 'H2 ]- (Q1)', flip: 'qamats ]- ignored (Q1 decides: qatan)', file: 'm506-book4.txt', type: 'Tehillim', ref: ['psa', 104, 3],
    endOfAliyah: false, at: 5522, word: 4, raw: 'HA/&.F]-M-(FBI71YM', syl: "0-0AH 2-4AH 6-6AH 7-9IY'",
    trace: 'H2 qamats hint ]-', what: 'a qamats hinted ]- in a closed unstressed syllable is gadol (AH), not qatan' },
  { rule: 'N1 Elohim', flip: 'Y:HWIH read Adonai', file: 'm408-shavuot-haftarah-day2.txt', type: 'Haftarah', ref: ['hab', 3, 19],
    endOfAliyah: true, at: 774, word: 0, raw: 'Y:HWI70H', syl: "0-0E1 1-1O 2-3IY'", trace: 'N1 divine name',
    what: 'the name pointed with hiriq reads Elohim (E1 O IY)' },
  { rule: 'N1 prefix', flip: 'a prefix other than LA/ keeps its own vowel', file: 'm5-5-rh-day1-shabbat-holidaymelody-rishon.txt',
    type: 'HiHoliday', ref: ['gen', 21, 1], endOfAliyah: false, at: 0, word: 0, raw: 'WA95/YHWF91H?', syl: "0-2A1 3-3O 4-5AH'",
    trace: 'N1 divine name after a vowelled prefix', what: 'WA/YHWFH: the prefix reads A1 and the yod is silent, as LA/' },
  { rule: 'C1', flip: 'the carried hiriq dropped', file: 'm408-shabbat-hagadol-haftarah.txt', type: 'Haftarah', ref: ['mal', 3, 4],
    endOfAliyah: false, at: 0, word: 4, raw: 'WI/YR75W.$FLF92_IM', syl: "0-2IY 3-4U 5-5AH 6-6AH' 6-7IY", trace: '',
    what: "Jerusalem's carried hiriq is its own syllable after the lamed's" },
  { rule: 'C1', flip: 'the carried hiriq dropped', file: 'm5-6-eichah-ch1-default.txt', type: 'Eichah', ref: ['lam', 1, 7],
    endOfAliyah: false, at: 415, word: 1, raw: 'Y:RW.$FLA81_IM]N', syl: "0-0AX 1-2U 3-3AH 4-4AH' 4-5IY", trace: '',
    what: "Jerusalem's carried hiriq (Eichah, Spiro)" },
  { rule: 'V1 :F', flip: 'chatef qamats reads O', file: 'm5-2-esther-default.txt', type: 'Esther', ref: ['est', 2, 5],
    endOfAliyah: false, at: 1817, word: 6, raw: 'MFR:D.:FKA81Y', syl: "0-1O 2-2O1 3-4AH'", trace: '',
    what: 'a chatef qamats reads O1' },
  { rule: 'S3 95 silluq', flip: 'no silluq from a 95/35', file: 'b2-1-mikeitz-kohen.txt', type: 'Torah', ref: ['gen', 41, 9],
    endOfAliyah: false, at: 474, word: 8, raw: 'HA/Y.O95WM00', syl: "0-0AH 2-4O'", trace: 'S1 accent letter (silluq)',
    what: 'a verse-final word with no 75 takes its 95 as the silluq (Torah)' },
  { rule: 'S3 95 silluq', flip: 'no silluq from a 95/35', file: 'ps-book1.txt', type: 'Tehillim', ref: ['psa', 6, 3],
    endOfAliyah: false, at: 1601, word: 12, raw: '(:ACFM/F95Y00?', syl: "0-0A1 1-1AH 2-4AH'", trace: 'S1 accent letter (silluq)',
    what: 'a verse-final word with no 75 takes its 95 as the silluq (stressed)' },
  { rule: 'S2b 82 alone', flip: 'a lone 82 sets no stress', file: 'ps-book1.txt', type: 'Tehillim', ref: ['psa', 22, 9],
    endOfAliyah: false, at: 8599, word: 5, raw: 'K.I82Y', syl: "0-1IY'", trace: 'S1 companion code with no pre/postpositive is an accent',
    what: 'an 82 without 02 (Psalms) is an accent: it stresses its syllable' },
  { rule: 'K1 ketiv', flip: 'the ketiv read', file: 'm663-2-erevrc-haftarah.txt', type: 'Haftarah', ref: ['1sa', 20, 24],
    endOfAliyah: false, at: 307, word: 7, raw: '*(AL-HA/L.E73XEM', syl: '', trace: '',
    what: 'a ketiv is not read, even one with an accent of its own (K3)' },
  { rule: 'K1 qere', flip: 'the qere not read', file: 'm663-2-erevrc-haftarah.txt', type: 'Haftarah', ref: ['1sa', 20, 24],
    endOfAliyah: false, at: 307, word: 8, raw: '**)EL-HA/L.E73XEM', syl: "1-2EH 4-4AH 6-6EH' 7-8EH", trace: '',
    what: 'its qere is read' },
];

const styleOf = (type: string): Style => chosenStyle(styles, type, undefined)!;
const sylSig = (s: ReturnType<typeof syllabifyWord>) =>
  s.map((x) => `${x.letters[0]}-${x.letters[1]}${x.vowel}${x.stressed ? "'" : ''}`).join(' ');

describe('tt-z46: R-SYL rules separated by a golden capture (one verse, byte for byte, at its place)', () => {
  for (const c of CASES) it(`${c.rule}: ${c.ref.join(' ')} ${c.raw}, ${c.what} = ${c.file} from mark ${c.at}`, () => {
    const gold = bodies(speakLine(c.file));
    const style = styleOf(c.type);
    const rows = [row(...c.ref)];
    const marks = bodies(speakReading([{ rows, endOfAliyah: c.endOfAliyah }], style,
      { ...CAPTURE_207, ...melodyOptsFor({}, c.type) }).text);
    expect(marks.length).toBeGreaterThan(5);
    expect(occurrences(gold, marks)).toEqual([c.at]);
  });
});

describe('tt-z46: the rule decides that word (its syllables, its trace id)', () => {
  for (const c of CASES) it(`${c.rule}: ${c.ref.join(' ')} word ${c.word} ${c.raw} → ${c.syl || '(not read)'}`, () => {
    const r = row(...c.ref);
    const own = tokenizeVerse(r.text);
    const toks = joinKetivPrefixes(own);
    expect(r.text.split(' ').filter(Boolean)[c.word]).toBe(c.raw);
    const lastWord = endsVerse(toks) ? toks.map((w) => w.some((t) => t.t === 'letter')).lastIndexOf(true) : -1;
    const ids: string[] = [];
    const s = syllabifyWord(toks[c.word], { lastWordOfVerse: c.word === lastWord, ...bookSylCtx(r.book) }, { trace: (id) => ids.push(id) });
    expect(sylSig(s)).toBe(c.syl);
    if (c.trace) expect(ids).toContain(c.trace);
  });
});
