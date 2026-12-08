// Reference b32 3 (shots/b32/3-*.png, SHA256SUMS verified): the "Eichah Melody:" row of an Eichah-melody haftarah and
// Megillat Eichah's "Melody:" are ONE setting, both directions. Rosen/JTS set in the D'varim haftarah showed in Megillat
// Eichah (3-eichah-melody.png); Spiro:No detours set in Megillat Eichah showed in the haftarah's row
// (3-haftarah-after-eichah-change.png). Ours: both rows read and write prefs.styles under the tropedef TYPE that
// melodyRowTypes names (App.tsx), and both name "Eichah".
import { parseSedrot, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { melodyRowTypes } from '../../src/core/melody/auxMelody';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const opt = (r: string, o: string) => sedrot.find((x) => x.name === r)!.options.find((x) => x.name === o)!;
const DV_E = opt("D'varim", 'Haftarah - Eichah Melody');
const TB_E = opt("Tisha B'Av", "Haftarat Tisha B'Av-Shacharit-Eichah Melody");
const MEG = opt('Megillat Eichah (Lamentations)', 'Eichah/Lamentations');

/** App.tsx: a row's setter writes prefs.styles[key]; a row shows chosenStyle(styles, key, prefs.styles[key]). */
type Rows = (o: SedrotOption) => { melody: string; aux: string | null };
const setAux = (rows: Rows, o: SedrotOption, p: Record<string, string>, name: string) => ({ ...p, [rows(o).aux!]: name });
const setMelody = (rows: Rows, o: SedrotOption, p: Record<string, string>, name: string) => ({ ...p, [rows(o).melody]: name });
// the style list is the TYPE's (a key with a suffix, as in the red below, still lists the Eichah styles)
const shows = (key: string, p: Record<string, string>) => chosenStyle(styles, key.replace(/ \(aux\)$/, ''), p[key])!.name;

function oneSetting(rows: Rows) {
  // haftarah → Megillat Eichah
  const a = setAux(rows, DV_E, {}, 'Ashkenazic - Rosen/JTS');
  const megShows = shows(rows(MEG).melody, a);
  // Megillat Eichah → both haftarot
  const b = setMelody(rows, MEG, a, 'Ashkenazic - Spiro:No detours');
  return [megShows, shows(rows(DV_E).aux!, b), shows(rows(TB_E).aux!, b), shows(rows(DV_E).melody, b)];
}

describe('b32 3: the Eichah Melody row IS Megillat Eichah\'s Melody', () => {
  it('the rows\' keys: the haftarot\'s Melody = Haftarah, their second row = Eichah = Megillat Eichah\'s Melody', () => {
    expect([DV_E, TB_E, MEG].map(melodyRowTypes)).toEqual([
      { melody: 'Haftarah', aux: 'Eichah' }, { melody: 'Haftarah', aux: 'Eichah' }, { melody: 'Eichah', aux: null }]);
  });
  it('both directions (3-eichah-melody.png, 3-haftarah-after-eichah-change.png); the haftarah\'s own Melody is untouched', () => {
    expect(oneSetting(melodyRowTypes)).toEqual(['Ashkenazic - Rosen/JTS', 'Ashkenazic - Spiro:No detours', 'Ashkenazic - Spiro:No detours',
      'Ashkenazic - Common Melody']);
  });
  it('red: a separate key for the second row (e.g. "Eichah (aux)") fails both directions', () => {
    const apart: Rows = (o) => { const r = melodyRowTypes(o); return { ...r, aux: r.aux && `${r.aux} (aux)` }; };
    expect(oneSetting(apart)).toEqual(['Ashkenazic - Spiro', 'Ashkenazic - Rosen/JTS', 'Ashkenazic - Rosen/JTS', 'Ashkenazic - Common Melody']);
  });
});
