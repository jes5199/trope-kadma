// The melody rules from the last sung known diffs of the Syrian Tehillim captures (ps-book2, m506-book4, ps-book5;
// "Sephardic - Syrian"): R-A6-OLEH-SHALSHELET and R-A6-SILLUQ-WORD (events.ts), the chatef in A11b (R-A6-POSTSHEWA),
// R-GROUP-PAST-YORED, R-TARCHA-NEAR and R-MUNACH-DECHI-LEGARMEH (units.ts), R-DECHI-SHEWA-OWN (stress.ts). Each fixed verse
// is built as the app plays its chapter (Readings > Tehillim, every tab, Play) and compared mark for mark with the
// whole-book golden's segment for it (mark numbers taken out); controls are captured verses of the same shapes that
// sang right before and must still. docs/OBSERVED.md "The last sung known diffs of the Syrian Psalms"; docs/EXCEPTIONS.md
// E8, E16-E21.
import { describe, expect, it } from 'vitest';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { CAPTURE_207 } from '../../src/core/speak/generate';
import { playCall } from '../../src/core/speak/playFrom';
import { playParts } from '../../src/core/speak/sections';
import { partFlagsFor } from '../../src/ui/chant';
import { splitMarks } from '../../src/core/speak/golden';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const options = parseSedrot(readData('encodings/sedrot.xml')).flatMap((r) => r.options);
const SYRIAN = chosenStyle(styles, 'Tehillim', undefined)!;
/** a mark's content without its number (and, on a call's last mark, without the call's trailer) */
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '').replace(/\]\s.*$/s, ']');
const goldenMarks = new Map<string, string[]>();
const gold = (f: string, first: number, last: number) => {
  if (!goldenMarks.has(f)) goldenMarks.set(f, splitMarks(readEvidence(f).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop()!).marks);
  const ms = goldenMarks.get(f)!;
  expect(ms.length).toBeGreaterThan(8000); // the whole book is there (a missing file or a short read is not "no marks")
  return ms.slice(first, last + 1).map(body);
};
/** our marks (no numbers) for psa CH:V, as the app plays Tehillim Chapter CH */
const ours = (ch: number, v: number) => {
  const o = options.find((x) => x.type === 'Tehillim' && x.name === `Tehillim Chapter ${ch}`)!;
  const tabs = playParts(tabParts(o));
  const call = playCall(tabs.map((t) => expandRange(t.range, db)), null, SYRIAN, melodyOptsFor(CAPTURE_207, 'Tehillim'), partFlagsFor('Tehillim', tabs, SYRIAN)!);
  const ms = splitMarks(call.text).marks;
  return call.events.flatMap((e, i) => (e.verse.chapter === ch && e.verse.verse === v && !e.verse.coda ? [body(ms[i])] : []));
};

describe('positive control: the goldens sing the fixed marks so', () => {
  it.each([
    ['ps-book2.txt', 4567, '[B <0,174>AX<122,174> ]'], // 50:23 the yored's upbeat shewa, k 1 + A11b, no A6 after the oleh
    ['ps-book5.txt', 13445, '[V <0,147>AX<122,147> ]'], // 137:9 W:/NIP."64C after the shalshelet, k 2, no A6
    ['m506-book4.txt', 8451, '[AL<0,165>AH<326,165> ]'], // 106:39 the SILLUQ's upbeat after the MERCHA on its word, no A6
    ['ps-book2.txt', 12910, '[U <489,147> ]'], // 69:15 the tarcha's upbeat d4, k 2 + the chatef (:A after the stress
    ['ps-book2.txt', 602, "[B <0,147>'EY<326,147>T <0,147> ]"], // 42:5 MERCHA TROPE_GROUP=REVIA `d d`
    ['ps-book5.txt', 10123, '[L <0,147>O <326,147>JH<10,> ]'], // 125:3 the tarcha DEFAULT `^d8 d8`
    ['ps-book5.txt', 13384, '[H <0,165>AH<326,165> ]'], // 137:7 MUNACH BEFORE=DECHI's e8 (the d8 truncated)
    ['ps-book5.txt', 4731, "[N <0,174>'AH<652,174>Y <0,174> ]"], // 118:16 13Y:HWFH stressed on its last syllable
  ])('%s mark %i', (f, n, b) => expect(gold(f, n, n)[0]).toBe(b));
});

describe('the fixed verses, mark for mark with the whole-book goldens', () => {
  it.each([
    ['R-A6-OLEH-SHALSHELET: 50:23 (OLEH then its yored on one word)', 50, 23, 'ps-book2.txt', 4555, 4588],
    ['R-A6-OLEH-SHALSHELET: 137:9 (an ILLUY after a SHALSHELET)', 137, 9, 'ps-book5.txt', 13438, 13462],
    ['R-A6-SILLUQ-WORD: 106:39 (MERCHA and SILLUQ on one word)', 106, 39, 'm506-book4.txt', 8432, 8455],
    ['A11b counts a post-tonic chatef: 69:15 W./MI/M.A73(:AMAQ."Y', 69, 15, 'ps-book2.txt', 12886, 12918],
    ['R-GROUP-PAST-YORED: 42:5 (a MERCHA before a one-word oleh ve-yored, then a REVIA clause)', 42, 5, 'ps-book2.txt', 558, 623],
    ['R-TARCHA-NEAR: 125:3 (a tarcha two units from the SILLUQ)', 125, 3, 'ps-book5.txt', 10084, 10138],
    ['R-MUNACH-DECHI-LEGARMEH: 137:7 (the DECHI word before a legarmeh)', 137, 7, 'ps-book5.txt', 13355, 13403],
    ['R-DECHI-SHEWA-OWN: 118:16 (13Y:HWFH)', 118, 16, 'ps-book5.txt', 4727, 4750],
  ])('%s', (_n, ch, v, f, a, b) => expect(ours(ch, v)).toEqual(gold(f, a, b)));
});

describe('controls: captured verses of the same shapes, unchanged', () => {
  it.each([
    ['68:20 60YO71WM: the REVIA after an empty yored still assimilated (the yored, not the oleh, is its previous unit)', 68, 20, 'ps-book2.txt', 11908, 11943],
    ['106:29 B.:/MA71(AL:L"Y/HE92M: the ETNACHTA after the MERCHA on its word still assimilated', 106, 29, 'm506-book4.txt', 8173, 8196],
    ['94:7 13WA/Y.O74)M:R25W. LO74): R-MUNACH-DECHI-WORD before a MUNACH (TROPE_GROUP=ETNACHTA)', 94, 7, 'm506-book4.txt', 1642, 1666],
    ['15:5 LO71) LF60QF71X before an ETNACHTA: the MERCHA stays DEFAULT', 15, 5, 'ps-book1.txt', 4926, 4970],
    ['35:10 MI71Y KF60MO71W/KF before a DECHI: DEFAULT', 35, 10, 'ps-book1.txt', 14892, 14943],
    ['74:9 LO71) RF60)I71YNW. before a MERCHA and ETNACHTA: DEFAULT', 74, 9, 'ps-book3.txt', 926, 958],
  ])('%s', (_n, ch, v, f, a, b) => expect(ours(ch, v)).toEqual(gold(f, a, b)));
});
