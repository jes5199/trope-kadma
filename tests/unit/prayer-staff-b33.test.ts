// Reference b33 4 (tt-handoff/shots/b33/README.txt 4; 4a-kaddish-dayNo-*, 4b-kaddish-btwRHYK-*, SHA256SUMS verified):
// Tefillah 2.1, Kaddish Yatom. The file has no music (every Elem's Dur and Pitch empty), yet the music pane shows EMPTY
// STAVES with the lyrics under them, the red phrase bars and the phrase barlines (4a-staff.png: "ra-ba. | A-mein. |
// B'-a-l'-ma"). The lyrics run straight through both versions of the line: V10 "L'-ei-la min kol-bir-cha-ta
// v'-shi-ra-ta," TEAL, then V11 "L'-ei-la ul-ei-la mi-kol-bir-cha-ta v'-shi-ra-ta," MAROON (4a-staff-scrolled.png).
// Special day "No" and "Btw Rosh Hashanah and Yom Kippur" give pixel-identical staves: the staff does not depend on it.
// Correcting our b14 2 reading "Kaddish Yatom is text only (no staff)".
import { readData } from '../helpers/data';
import { parsePrayer } from '../../src/core/prayers/parse';
import { prayerStaff, replacedVerses, altVerses, type PrayerStaff } from '../../src/ui/prayers/staff';
import { prayerSpeech } from '../../src/core/prayers/chant';
import { layoutSystems } from '../../src/core/staff/layout';
import { drawSystem } from '../../src/ui/staffGeometry';
import type { StaffNote } from '../../src/core/staff/model';

const KADDISH = '1.2.3.480.1_Shab_Musaf_Orth_Kaddish Yatom_text.xml';
const AVOT = '1.1.3.210.1.3a_Chol_Shach_Orth Eng_Avot_Pent Cons.xml';
const kad = parsePrayer(readData(`prayers/${KADDISH}`));
const ok = (s: PrayerStaff) => { if ('error' in s) throw new Error(s.error); return s; };
const measure = (t: string) => t.length * 7;

describe('b33 4: Kaddish Yatom, no music, still a staff', () => {
  const s = ok(prayerStaff(kad));
  const notes = s.items.filter((i): i is StaffNote => i.kind === 'note');
  /** the lyric line of verse v: syllables joined by their hyphens, words by spaces */
  const line = (v: number) => notes.filter((n) => n.verse === v && n.lyric)
    .map((n) => n.lyric!.text + (n.lyric!.hyphenAfter ? '-' : ' ')).join('').trim();

  it('positive control: the file has no music (every Elem unset) and the speech has no notes', () => {
    expect(kad.elems.length).toBe(254);
    expect(kad.elems.every((e) => e.kind === 'unset')).toBe(true);
    expect(prayerSpeech(kad).events).toHaveLength(0);
  });
  it('one silent syllable per Elem, every one with its lyric; no rests', () => {
    expect(s.items).toHaveLength(254);
    expect(notes.every((n) => n.silent && n.lyric)).toBe(true);
  });
  it('the lyrics start "Yit-ga-dal v\'-yit-ka-dash" (4a-staff.png) and run through V10 then V11 (4a-staff-scrolled.png)', () => {
    expect(line(0)).toMatch(/^Yit-ga-dal v'-yit-ka-dash sh'-meih ra-ba\.$/);
    expect(line(9)).toBe("L'-ei-la min kol-bir-cha-ta v'-shi-ra-ta,");
    expect(line(10)).toBe("L'-ei-la ul-ei-la mi-kol-bir-cha-ta v'-shi-ra-ta,");
    const order = notes.map((n) => n.verse);
    expect(order.lastIndexOf(9) + 1).toBe(order.indexOf(10)); // V11 straight after V10
  });
  // the browser eyeball against 4a (b33 4): the lyrics are syllabified as the engine sings them (the prayer rules, not
  // reading text: "B'-a-l'-ma", not "B'-ol-ma" + an empty syllable), and V12, which has no VerseStarts, runs on lower case
  it('4a: V3 "B\'-a-l\'-ma di v\'-ra", V6 "ul-a-l\'-mei a-l\'-ma-ya.", V12 "tush-b\'-cha-ta" lower case; no empty lyric', () => {
    expect(line(2)).toMatch(/^B'-a-l'-ma di v'-ra chir-u-teih,/);
    expect(line(5)).toMatch(/ul-a-l'-mei a-l'-ma-ya\.$/);
    expect(line(11)).toMatch(/^tush-b'-cha-ta /);
    expect(notes.filter((n) => n.lyric && n.lyric.text === '')).toEqual([]);
    expect(kad.verses[11].verseStarts).toBe(false); // positive control: the data's V12 has no VerseStarts
  });
  it('V10 teal (replaced), V11 maroon (the option), nothing else coloured', () => {
    expect([...(s.replaced ?? [])]).toEqual([9]);
    expect([...(s.alt ?? [])]).toEqual([10]);
    expect([...replacedVerses(kad)]).toEqual([9]);
    expect([...altVerses(kad)]).toEqual([10]);
  });
  it('drawn: empty staves (no head, stem, flag, ledger, accidental), the lyrics, the phrase barlines', () => {
    const systems = layoutSystems(s.items, s.rows, 1300, measure, s.decor);
    const draws = systems.map((y) => drawSystem(y, { measure, width: 1300 }));
    for (const d of draws) {
      expect(d.staffLines).toHaveLength(5);
      expect([d.heads, d.stems, d.flags, d.ledgers, d.accidentals, d.dots, d.slurs].map((x) => x.length)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    }
    expect(draws.flatMap((d) => d.lyrics).length).toBe(notes.filter((n) => n.lyric).length);
    // the phrase barline before "A-mein." (Kaddish V2, after V1's EOP "ra-ba.") and before "B'-a-l'-ma" (V3)
    const first = s.items.findIndex((i) => i.verse === 1), third = s.items.findIndex((i) => i.verse === 2);
    expect([s.decor!.bars.get(first), s.decor!.bars.get(third)]).toEqual(['phrase', 'phrase']);
  });
  it('red: a prayer WITH music is unchanged (Avot: notes with heads, none silent)', () => {
    const a = ok(prayerStaff(parsePrayer(readData(`prayers/${AVOT}`))));
    expect(a.items.some((i) => i.kind === 'note' && i.silent)).toBe(false);
    const d = drawSystem(layoutSystems(a.items, a.rows, 1300, measure, a.decor)[0], { measure, width: 1300 });
    expect(d.heads.length).toBeGreaterThan(0);
  });
});
