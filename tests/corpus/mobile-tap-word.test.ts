// The mobile reader's taps (src/mobile/tap.ts, slice 3, owner request) speak the original's own strings, byte for byte,
// through the mobile path (tapSpan → readerChant with the default profile's Prefs, settings.ts profilePrefs):
// - the cursor's word tapped again = the original's double-click on a word: m553-dbl-hebrew.txt (elohim, marks 7–9);
// - Play (or a tap while playing) from a word = the original's Play with one word selected: m553-f5-single.txt (bara,
//   marks 5–7831: to the end of every ticked tab).
// Setup of the captures (reference msg 50613): B'reisheet, Shabbat, every tab ticked, baseline prefs, Rishon shown.
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { readerChant } from '../../src/ui/readerPlay';
import { tapAction, tapSpan } from '../../src/mobile/tap';
import { profilePrefs } from '../../src/mobile/settings';
import { DEFAULT_PROFILE } from '../../src/mobile/profile';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const option = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'reisheet")!.options[0];
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const style = chosenStyle(styles, 'Torah', undefined)!;
const speak = (kind: 'from' | 'word', key: string) => {
  const r = readerChant(db, option, 'KOHEN', {}, tapSpan(kind, key), style, profilePrefs(DEFAULT_PROFILE));
  if ('error' in r) throw new Error(r.error);
  return r.chant;
};

it('the cursor tapped again sings that word alone: m553-dbl-hebrew.txt (elohim), byte for byte', () => {
  expect(tapAction('0.2', '0.2', false)).toEqual({ kind: 'word', key: '0.2' });
  const c = speak('word', '0.2');
  expect(c.text === readEvidence('m553-dbl-hebrew.txt')).toBe(true);
  expect([c.first, c.last]).toEqual([7, 9]);
});
it('Play from the cursor (and a tap while playing) = Play with one word selected: m553-f5-single.txt (bara)', () => {
  expect(tapAction('0.1', null, true)).toEqual({ kind: 'from', key: '0.1' });
  const c = speak('from', '0.1');
  expect(c.text === readEvidence('m553-f5-single.txt')).toBe(true);
  expect([c.first, c.last]).toEqual([5, 7831]);
});
it('red: a neighbouring word does not match either capture', () => {
  expect(speak('word', '0.1').text === readEvidence('m553-dbl-hebrew.txt')).toBe(false);
  expect(speak('from', '0.2').text === readEvidence('m553-f5-single.txt')).toBe(false);
});
