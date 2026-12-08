// tt-38p: trope names follow the selected melody (reference msg 50632, shots/m553t): the status bar names a word in the
// tropenames3 TRADITION whose NAME is the melody's tropedef ENCODING. No separate setting exists in the original.
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { loadTropeNames, traditionOf } from '../../src/core/tropes/names';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, stylesOfType } from '../../src/core/melody/styles';
import { verseTropes } from '../../src/ui/layout';
import { StatusBar, statusTrope } from '../../src/ui/StatusBar';
import { wordInfo } from '../../src/ui/wordInfo';
import { loadPrefs } from '../../src/ui/store';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const names = loadTropeNames(readData('encodings/tropenames3.xml'));
const torah = stylesOfType(TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f)), 'Torah');
const styleNamed = (n: string) => { const s = torah.find((x) => x.name.trim() === n); if (!s) throw new Error(`no style ${n}`); return s; };

function verse(c: number, v: number) {
  const words = renderVerse(db.verse('gen', c, v)!.text, { book: 'gen' });
  return { chapter: c, verse: v, words, tropes: verseTropes(words, false) };
}
type V = ReturnType<typeof verse>;
const g11 = verse(1, 1);
const g14 = verse(1, 4);
/** the status bar's text for word `wi` of `v` under melody `style` */
const bar = (style: string, v: V, wi: number) => {
  const w = wordInfo('gen', [v], 0, wi)!;
  const tradition = traditionOf(names, styleNamed(style).encoding);
  const el = StatusBar({ word: w, tradition, names }) as { props: { children: unknown[] } };
  return String(el.props.children[0]);
};
/** the index of the word whose letters are those of `hebrew` (points and accents ignored) */
const letters = (s: string) => s.replace(/[^א-ת]/g, '');
const at = (v: V, hebrew: string) => {
  const i = v.words.findIndex((w) => letters(w.hebrew) === letters(hebrew));
  if (i < 0) throw new Error(`no word ${hebrew} in ${v.words.map((w) => w.hebrew).join(' ')}`);
  return i;
};

describe('trope names follow the melody (tt-38p, door msg 50632)', () => {
  it("the tradition is the style's ENCODING; with none, the default style's", () => {
    expect(traditionOf(names, styleNamed('Ashkenazic - Common Melody').encoding)).toBe('ASHKENAZ-COMMON NAMES');
    expect(traditionOf(names, styleNamed('Sephardic - Moroccan - (Idelsohn)').encoding)).toBe('SEPHARDIC');
    expect(traditionOf(names, styleNamed('Ashkenazic - Propis').encoding)).toBe('ASHKENAZ-AVERY-BINDER');
    expect(traditionOf(names, null)).toBe('ASHKENAZ-COMMON NAMES');
    expect(traditionOf(names, 'NO SUCH TRADITION')).toBe('ASHKENAZ-COMMON NAMES');
  });
  it('Common Melody: Gen 1:1 בָּרָא reads "(GEN 1:1)  Trope: MUNACH"', () => {
    expect(bar('Ashkenazic - Common Melody', g11, at(g11, 'בָּרָא'))).toBe('(GEN 1:1)  Trope: MUNACH');
  });
  it('Sephardic - Moroccan (Idelsohn): TARCHA, SHOFAR HOLEICH, ATNAKH, and the verse end SILLUQ', () => {
    const s = 'Sephardic - Moroccan - (Idelsohn)';
    expect(bar(s, g11, at(g11, 'בְּרֵאשִׁית'))).toBe('(GEN 1:1)  Trope: TARCHA');
    expect(bar(s, g11, at(g11, 'בָּרָא'))).toBe('(GEN 1:1)  Trope: SHOFAR HOLEICH');
    expect(bar(s, g11, at(g11, 'אֱלֹהִים'))).toBe('(GEN 1:1)  Trope: ATNAKH');
    expect(bar(s, g11, at(g11, 'הָאָרֶץ'))).toBe('(GEN 1:1)  Trope: SILLUQ');
  });
  it('Ashkenazic - Propis: the verse end SOF PASUK, then MUNACH / TIPCHA / ETNACHTA', () => {
    const s = 'Ashkenazic - Propis';
    expect(bar(s, g11, at(g11, 'הָאָרֶץ'))).toBe('(GEN 1:1)  Trope: SOF PASUK');
    expect(bar(s, g11, at(g11, 'בָּרָא'))).toBe('(GEN 1:1)  Trope: MUNACH');
    expect(bar(s, g11, at(g11, 'בְּרֵאשִׁית'))).toBe('(GEN 1:1)  Trope: TIPCHA');
    expect(bar(s, g11, at(g11, 'אֱלֹהִים'))).toBe('(GEN 1:1)  Trope: ETNACHTA');
  });
  it('Ashkenazic - J.Jacobson: the verse end SILLUQ; the TIPCHA right before the ETNACHTA word (Gen 1:4) stays TIPCHA', () => {
    const s = 'Ashkenazic - J.Jacobson';
    expect(bar(s, g11, at(g11, 'הָאָרֶץ'))).toBe('(GEN 1:1)  Trope: SILLUQ');
    const et = g14.tropes.findIndex((t) => t?.name === 'ETNACHTA');
    expect(g14.tropes[et - 1]?.name).toBe('TIPCHA');
    expect(bar(s, g14, et - 1)).toBe('(GEN 1:4)  Trope: TIPCHA');
    expect(statusTrope(wordInfo('gen', [g14], 0, et)!, traditionOf(names, styleNamed(s).encoding), names)).toBe('ETNACHTA');
  });
  it('an old saved `tradition` pref is dropped on load', () => {
    const p = loadPrefs({ getItem: () => JSON.stringify({ tradition: 'SEPHARDIC', speed: 4 }) });
    expect('tradition' in p).toBe(false);
  });
});
