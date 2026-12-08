// "Show tropes on English transliteration" (bead tt-jdj; shots/6nr/6-tropes-on-translit.png, Gen 1:1–1:5): each word's
// accent glyphs at the syllable whose letter carries them, below-accents under it, above-accents over it, and a colon
// after the verse's last syllable.
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { sylMarks, translitMarks, withVerseColon } from '../../src/core/staff/translitTropes';
import { translitLyrics } from '../../src/core/staff/translit';
import { staffItems, type StaffNote } from '../../src/core/staff/model';
import { melodyFor } from '../../src/core/melody/events';
import { CHANT_OPTS } from '../../src/ui/chant';
import { readData } from '../helpers/data';
import { commonMelody } from '../helpers/melody';

const db = parseReadings(readData('readings.jsonl').split('\n').filter((l) => /"book": "gen", "chapter": 1,/.test(l)).join('\n'));
const rows = [1, 2, 3].map((v) => db.verse('gen', 1, v)!) as ReadingRow[];
const TIPCHA = '֖', MUNACH = '֣', ETNACHTA = '֑', MERCHA = '֥', METEG = 'ֽ', PASHTA = '֙', ZAQEF = '֔';

describe('tropes on the transliteration', () => {
  const t = translitLyrics(rows), m = translitMarks(rows);
  /** word w of row r: each syllable as "text" plus "^marks" above / "_marks" below */
  const word = (r: number, w: number) => {
    const out: string[] = [];
    for (let s = 0; ; s++) {
      let x: string;
      try { x = t(r, w, s); } catch { break; }
      const k = m(r, w, s);
      out.push(x + (k?.above ? `^${k.above}` : '') + (k?.below ? `_${k.below}` : ''));
    }
    return out;
  };
  it('Gen 1:1: tipcha under shit, munach under ra, etnachta under him, silluq under a of ha-a-retz', () => {
    expect(word(0, 0)).toEqual(["B'", 'rei', `shit_${TIPCHA}`]);
    expect(word(0, 1)).toEqual(['ba', `ra_${MUNACH}`]);
    expect(word(0, 2)).toEqual(['e', 'lo', `him_${ETNACHTA}`]);
    expect(word(0, 3)).toEqual([`eit_${MERCHA}`]);
    expect(word(0, 6)).toEqual(['ha', `a_${METEG}`, 'retz']);
  });
  it('Gen 1:2 tohu: a pashta over each of its syllables (the word draws two); va-vo-hu: zaqef over vo', () => {
    // the first is drawn as the reading view draws it: U+05A8, the same glyph as the pashta (the shot shows two alike)
    expect(word(1, 2)).toEqual([`to^\u05A8`, `hu^${PASHTA}`]);
    expect(word(1, 3)).toEqual(['va', `vo^${ZAQEF}`, 'hu']);
  });
  it('Gen 1:3 vay-hi-or (word 4, the maqaf compound): meteg under vay, silluq under or', () => {
    expect(word(2, 4)).toEqual([`vay_${METEG}`, 'hi', `or_${METEG}`]);
  });
  it('the colon after each verse\'s last syllable, nowhere else', () => {
    const c = withVerseColon(rows, t);
    expect(c(0, 6, 2)).toBe('retz:');
    expect(c(0, 6, 1)).toBe('a');
    expect(c(0, 5, 0)).toBe("v'");
    expect(c(1, 1, 0)).not.toMatch(/:$/);
  });
  it('sylMarks: above and below split, other points ignored', () => {
    expect(sylMarks('שָׁ֔')).toEqual({ above: ZAQEF, below: '' });
    expect(sylMarks('בָּ')).toBeNull();
  });
  it('staffItems carries the marks on the lyric of the syllable\'s first note only', () => {
    const items = staffItems(melodyFor(rows.slice(0, 1), commonMelody(), CHANT_OPTS), rows.slice(0, 1), t, m);
    const shit = items.filter((i): i is StaffNote => i.kind === 'note' && i.word === 0 && i.syl === 2);
    expect(shit[0].lyric?.marks).toEqual({ above: '', below: TIPCHA });
    expect(shit.slice(1).every((n) => n.lyric === null)).toBe(true);
    const plain = staffItems(melodyFor(rows.slice(0, 1), commonMelody(), CHANT_OPTS), rows.slice(0, 1), t);
    expect(plain.some((i) => i.kind === 'note' && i.lyric?.marks)).toBe(false);
  });
});
