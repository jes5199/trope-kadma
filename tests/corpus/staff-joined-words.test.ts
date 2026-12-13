// tt-nsl4: the staff's lyric functions must lay out every word the engine joins to the next (units.ts joinMaqafWords:
// R-MAQAF-SPACE, Ps 68:13 W./N:WAT- sung as the next word's first sub-word, and R-KETIV-MAQAF-LEAD, 2Ki 5:18's unread
// ketiv as the next word's empty first syllable). Before the fix the lyric functions split words with joinKetivPrefixes
// only, so Ps 68:13's staff threw "translit: no syllable 2 of word 6 in row 0" and the app showed no staff for the
// psalm. Every verse of readings.jsonl with such a word, chanted with its type's default style, builds a staff under
// the transliteration, under the Hebrew, and with tropes on the transliteration.
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { joinKetivPrefixes, joinMaqafWords } from '../../src/core/melody/units';
import { TROPEDEF_FILES, defaultStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import { staffItems, type LyricFn } from '../../src/core/staff/model';
import { translitLyrics, translitWord } from '../../src/core/staff/translit';
import { hebrewLyrics } from '../../src/core/staff/hebrewLyrics';
import { translitMarks, withVerseColon } from '../../src/core/staff/translitTropes';
import { CHANT_OPTS } from '../../src/ui/chant';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const TORAH = new Set(['gen', 'exo', 'lev', 'num', 'deu']);
const typeOf = (book: string): string =>
  TORAH.has(book) ? 'Torah' : book === 'psa' ? 'Tehillim' : book === 'lam' ? 'Eichah' : book === 'est' ? 'Esther'
    : ['rut', 'ecc', 'sng'].includes(book) ? 'Ruth-Koheles-ShirHashirim' : 'Haftarah';

// every verse with a word joinMaqafWords joins (R-MAQAF-SPACE) or leads with a ketiv (R-KETIV-MAQAF-LEAD)
const joinedVerses = db.verses.flatMap((row) => {
  const { joined, ketivLead } = joinMaqafWords(joinKetivPrefixes(tokenizeVerse(row.text)));
  return joined.size || ketivLead.size ? [{ row, ref: `${row.book} ${row.chapter}:${row.verse}`, joined: [...joined], ketivLead: [...ketivLead] }] : [];
});

const staffs = (rows: ReadingRow[]) => {
  const type = typeOf(rows[0].book);
  const style = defaultStyle(styles, styleType(type))!.style;
  const events = melodyFor(rows, style, melodyOptsFor(CHANT_OPTS, type));
  return {
    translit: staffItems(events, rows, translitLyrics(rows)),
    hebrew: staffItems(events, rows, hebrewLyrics(rows)),
    tropes: staffItems(events, rows, withVerseColon(rows, translitLyrics(rows)), translitMarks(rows)),
  };
};

describe('tt-nsl4: every word the engine joins to the next lays out on the staff', () => {
  it('the corpus has the joined words (R-MAQAF-SPACE Ps 68:13, R-KETIV-MAQAF-LEAD 2Ki 5:18)', () => {
    expect(db.verses.length).toBeGreaterThan(10000); // the corpus is there (12143 verses)
    expect(joinedVerses.map((v) => `${v.ref} joined ${v.joined} ketivLead ${v.ketivLead}`)).toEqual([
      '2ki 5:18 joined  ketivLead 21',
      'psa 68:13 joined 6 ketivLead ',
    ]);
  });

  it.each(joinedVerses.map((v) => [v.ref, v]))('%s: transliteration, Hebrew and tropes-on-transliteration staffs', (_ref, v) => {
    for (const [kind, items] of Object.entries(staffs([v.row]))) {
      const notes = items.filter((i) => i.kind === 'note');
      expect(notes.length, kind).toBeGreaterThan(0);
      // the joined word's notes all carry lyrics of the word the engine sings (none left for the word joined away)
      for (const w of v.joined) {
        const lyr = notes.filter((n) => n.word === w && n.lyric).map((n) => n.lyric!.text);
        expect(lyr.length, `${kind} word ${w}`).toBeGreaterThan(2);
        expect(notes.some((n) => n.word === w - 1), `${kind} word ${w - 1}`).toBe(false);
      }
    }
  });

  it("psa 68:13 under the transliteration: the joined word has the engine's four syllables", () => {
    const v = joinedVerses.find((x) => x.ref === 'psa 68:13')!;
    const lyr = staffs([v.row]).translit.filter((n) => n.kind === 'note' && n.word === 6 && n.lyric).map((n) => n.kind === 'note' ? n.lyric!.text : '');
    expect(lyr).toEqual(['un', 'vat', 'ba', 'yit']);
  });

  it('the whole of Psalm 68 builds both staffs', () => {
    const rows = db.chapterVerses('psa', 68);
    expect(rows.length).toBeGreaterThan(30);
    for (const items of Object.values(staffs(rows))) expect(items.filter((i) => i.kind === 'note').length).toBeGreaterThan(0);
  });

  it('RED: the lyrics split as before the fix (joinKetivPrefixes only) throw at Ps 68:13', () => {
    const rows = [db.verse('psa', 68, 13)!];
    const words = joinKetivPrefixes(tokenizeVerse(rows[0].text)).map((t) => translitWord(t, false).text);
    const before: LyricFn = (r, w, s) => {
      const t = words[w]?.[s];
      if (t === undefined) throw new Error(`translit: no syllable ${s} of word ${w} in row ${r}`);
      return t;
    };
    const events = melodyFor(rows, defaultStyle(styles, 'Tehillim')!.style, melodyOptsFor(CHANT_OPTS, 'Tehillim'));
    expect(() => staffItems(events, rows, before)).toThrow('translit: no syllable 2 of word 6 in row 0');
  });
});
