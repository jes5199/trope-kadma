// tt-hy8 (b6, reference msg 50991; shots/b6/hy8/hy8-staff-sb-top-vs-p-bottom.png): the HaftarahBlessing exercises' `].`
// and `],` draw nothing in the text pane but put their "." / "," after the word's last syllable in the staff lyrics:
// H18Sb line 4 ends "b'-ya-mei-nu." where H18P's (the same text ending `V:61?`) ends "nu"; "a-do-nay," for `Vl03],`.
import fs from 'node:fs';
import path from 'node:path';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { exerciseStaff, prepareLine } from '../../src/ui/tutor/exerciseChant';
import { dataDir, readData } from '../helpers/data';

const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const TYPE = 'HaftarahBlessing';
const style = chosenStyle(styles, styleType(TYPE), 'Ashkenazic - Schleifer')!;
const line = (file: string, n: number) =>
  decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', file)))).split(/\r?\n/)[n - 1];
const lyrics = (l: string) =>
  exerciseStaff(prepareLine(l, heb, style.encoding, TYPE), style, TYPE).flatMap((it) => (it.kind === 'note' && it.lyric ? [it.lyric.text] : []));

describe('`].` and `],` in the staff lyrics (tt-hy8)', () => {
  it('the corpus was read: line 4 of H18Sb ends `V:61].?`, of H18P `V:61?`', () => {
    expect(line('H18Sb.txt', 4)).toMatch(/V:61\]\.\? *$/);
    expect(line('H18P.txt', 4)).toMatch(/V:61\? *$/);
  });
  it('H18Sb: the last lyric is "nu." (b6 hy8 staff, top); H18P: "nu" (bottom)', () => {
    expect(lyrics(line('H18Sb.txt', 4)).at(-1)).toBe('nu.');
    expect(lyrics(line('H18P.txt', 4)).at(-1)).toBe('nu');
  });
  it('`],` gives "," on the word\'s last syllable: "a-do-nay," (b6 hy8 staff, both)', () => {
    const l = lyrics(line('H18P.txt', 1));
    // the name's "nay" as the original's lyric reads it (R-LYR-AY, reference b55; ours spelled "nai" before)
    expect(l.slice(4, 7)).toEqual(['a', 'do', 'nay,']);
    expect(l.filter((x) => x.endsWith(',')).length).toBe((line('H18P.txt', 1).match(/\],/g) ?? []).length);
  });
});

// b8 item 4 (shots/b8/4-*): the same in "Use Hebrew under music" mode. Line 1 of H18Sb / H18P: וָה, לָם, רוֹת, from
// Y:HOWFHVl03], HF(OWLFMVl06], HAD.OWROWTVl12],; H18Sb line 4's last syllable "נוּ׃." (the "." at the syllable's
// right: the SVG lyric is drawn left-to-right, so a trailing "." lands there), H18P's "נוּ׃".
describe('`].` and `],` under Hebrew lyrics (b8 4)', () => {
  const heLyrics = (l: string) =>
    exerciseStaff(prepareLine(l, heb, style.encoding, TYPE), style, TYPE, true).flatMap((it) => (it.kind === 'note' && it.lyric ? [it.lyric.text] : []));
  it('line 1: the `],` words end "וָה," "לָם," "רוֹת," (both files)', () => {
    for (const f of ['H18Sb.txt', 'H18P.txt']) {
      const l = heLyrics(line(f, 1));
      const commas = l.filter((x) => x.endsWith(','));
      // in staff order (the shot's second system: "...-מִים, --> ... -רוֹת,")
      expect(commas.slice(0, 4)).toEqual(['וָה,', 'לָם,', 'מִים,', 'רוֹת,']);
      expect(commas.length).toBe((line(f, 1).match(/\],/g) ?? []).length);
    }
  });
  it('line 4: H18Sb ends "נוּ׃." and H18P "נוּ׃"', () => {
    expect(heLyrics(line('H18Sb.txt', 4)).at(-1)).toBe('נוּ׃.');
    expect(heLyrics(line('H18P.txt', 4)).at(-1)).toBe('נוּ׃');
  });
});
