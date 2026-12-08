// "Melody descriptions" (Melody Help ▾): the entries against the tropedef files and against the original's window
// (shots/melodyhelp/torah-p01..p11 and haftarah-p01, transcribed by hand from the images).
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, stylesOfType } from '../../src/core/melody/styles';
import { melodyHelpEntries } from '../../src/core/melody/melodyHelp';
import { melodyLabel } from '../../src/ui/hear';
import { readData } from '../helpers/data';

const all = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));

// Every entry's name as the original's window shows it, in order (torah-p01..p11).
const TORAH_SHOWN = ['ASHKENAZIC - COMMON MELODY', 'ASHKENAZIC - J.JACOBSON', 'ASHKENAZIC - N.SCHWARTZ',
  'ASHKENAZIC - ROSOWSKY (HIGH SILLUQ)', 'ASHKENAZIC - ROSOWSKY', 'ASHKENAZIC - ROSENBAUM/LIPTON', 'ASHKENAZIC - PROPIS',
  'ASHKENAZIC - WEISBERG', 'ASHKENAZIC - BINDER', 'ASHKENAZIC - WOLFF/PORTNOY', 'ASHKENAZIC - BINDER/MOD 1',
  'ASHKENAZIC - BINDER MOD 2', 'ASHKENAZIC - AVERY/BINDER', 'ASHKENAZIC - AVERY/BINDER HIGH SOF PASUK',
  'ASHKENAZIC - AVERY/BINDER - MOD 2', 'ASHKENAZIC - CHABAD', 'ASHKENAZIC - SPIRO', 'ASHKENAZIC - GROB',
  'ASHKENAZIC - KREINCES', 'ASHKENAZIC - BRITISH', 'ASHKENAZIC - HUNGARIAN', 'ASHKENAZIC - HUNGARIAN - MOD 1',
  'ASHKENAZIC - GOLDENBERG', 'ASHKENAZIC - LANDAU', 'ASHKENAZIC - ZEMEL', 'ASHKENAZIC - SCHUBERT', 'ASHKENAZIC - KING',
  'SEPHARDIC - YERUSHALMI', 'SEPHARDIC - MOROCCAN - CASABLANCA', 'SEPHARDIC - MOROCCAN - (IDELSOHN)',
  'SEPHARDIC - SYRIAN - HALAB (ALEPPO)', 'SEPHARDIC - MOSES GASTER(SPANISH-PORTUGUESE)'];
// haftarah-p01: the first seven.
const HAFTARAH_SHOWN = ['ASHKENAZIC - COMMON MELODY', 'ASHKENAZIC - ROSOWSKY', 'ASHKENAZIC - ROSENBAUM/LIPTON',
  'ASHKENAZIC - PROPIS', 'ASHKENAZIC - WEISBERG', 'ASHKENAZIC - BINDER/AVERY (REFORM STANDARD)', 'ASHKENAZIC - BINDER/AVERY MOD 2'];

describe('Melody descriptions', () => {
  const torah = melodyHelpEntries(all, 'Torah');
  const haftarah = melodyHelpEntries(all, 'Haftarah');
  it('Torah: 32 entries, the names as the original shows them, in its order', () => {
    expect(torah).toHaveLength(32);
    expect(torah.map((e) => e.name.trim())).toEqual(TORAH_SHOWN);
  });
  it('each entry is "NAME: DESCRIPTION" in tropedef file order', () => {
    const styles = stylesOfType(all, 'Torah');
    expect(torah.map((e) => e.description)).toEqual(styles.map((s) => s.attrs.DESCRIPTION ?? ''));
    expect(torah[0].text).toBe('ASHKENAZIC - COMMON MELODY: A common style used in many Chabad and other synagogues.');
    expect(torah[1].text).toBe("ASHKENAZIC - J.JACOBSON: Torah Trope of Dr. Joshua Jacobson as found in 'Chanting the Hebrew Bible', 2002, JPS pub.");
    expect(torah[26].text).toBe('ASHKENAZIC - KING: This melody is taught by Cantor Thom King.');
  });
  it('an empty description shows as "NAME:" (torah-p10/p11: SEPHARDIC - YERUSHALMI)', () => {
    expect(torah[27].text).toBe('SEPHARDIC - YERUSHALMI:');
  });
  it('Haftarah has its own set (haftarah-p01)', () => {
    expect(haftarah.length).toBe(stylesOfType(all, 'Haftarah').length);
    expect(haftarah.slice(0, 7).map((e) => e.name.trim())).toEqual(HAFTARAH_SHOWN);
    expect(haftarah[0].text).toBe('ASHKENAZIC - COMMON MELODY: A common and traditional East European melody.');
    expect(haftarah[1].text).toBe('ASHKENAZIC - ROSOWSKY: A traditional melody of East European origin.');
    expect(haftarah.map((e) => e.text)).not.toEqual(torah.map((e) => e.text));
  });
});

describe('Esther (door msg 50602: esther-melodyhelp.png, esther-melody-field.png)', () => {
  const esther = melodyHelpEntries(all, 'Esther');
  it('the first entry keeps the name\'s trailing space: "ASHKENAZIC - BINDER: NO DETOURS : Version of…"', () => {
    expect(esther[0].text.startsWith('ASHKENAZIC - BINDER: NO DETOURS : Version of traditional East European melody')).toBe(true);
    expect(esther[1].text.startsWith('ASHKENAZIC - JACOBSON: Version of traditional East European melody.')).toBe(true);
  });
  it('the Melody field shows the name trimmed: "Ashkenazic - Binder: No detours"', () => {
    const name = stylesOfType(all, 'Esther')[0].name;
    expect(name).toBe('Ashkenazic - Binder: No detours ');
    expect(melodyLabel(name)).toBe('Ashkenazic - Binder: No detours');
  });
});
