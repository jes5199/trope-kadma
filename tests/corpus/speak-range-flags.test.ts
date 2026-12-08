// tt-1j8 review: a partial play must sing its span exactly as the whole call sings it. The closing flags of a part
// (END_OF_ALIYAH / END_OF_CHAPTER / END_OF_BOOK, Haftarah sections, a folded repeat) depend on the parts that follow it,
// so a partial play built from fewer parts can change its own last verse (bug: Eichah Ch. 5 "to end of Verse" on 5:22
// sang END_OF_CHAPTER). Reference, built independently of readerChant: the whole call (playCall, every part, no
// start/end) cut as TEXT at the span's marks: header + [first mark … the mark after the last] + the closing `  [JH]`.
// Every multi-tab option (and every tab carrying a folded repeat), the last verse of the tab, "to end of Verse".
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { playCall } from '../../src/core/speak/playFrom';
import { CAPTURE_207 } from '../../src/core/speak/generate';
import { playParts } from '../../src/core/speak/sections';
import { firstDiff } from '../../src/core/speak/golden';
import { partFlagsFor } from '../../src/ui/chant';
import { hearSpeakOpts } from '../../src/ui/hear';
import { playbackOpts } from '../../src/core/speak/speed';
import { DEFAULT_PREFS, partRows } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));

type Case = { name: string; option: SedrotOption; tab: number };
const cases: Case[] = [];
for (const r of sedrot) r.options.forEach((o, oi) => {
  const tabs = tabParts(o);
  if (tabs.length > 1) cases.push({ name: `${r.name} #${oi} ${o.name} (${o.type}) tab 0`, option: o, tab: 0 });
  tabs.forEach((t, ti) => { if (t.again) cases.push({ name: `${r.name} #${oi} ${o.name} (${o.type}) ${t.key} (folded repeat)`, option: o, tab: ti }); });
});

/** The whole call (every tab, all ticked: Play from a later tab is this call sliced, golden m663-4, reference msg 50669), cut
 *  as text at marks first..last. */
function cutFromWhole(o: SedrotOption, first: number, last: number, style: NonNullable<ReturnType<typeof chosenStyle>>): string {
  const playing = playParts(tabParts(o));
  const rowsOf = playing.map((t) => { const l = partRows(t, db); if ('error' in l) throw new Error(l.error); return l.rows; });
  const pb = hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel));
  const whole = playCall(rowsOf, null, style, { ...CAPTURE_207, ...melodyOptsFor({}, o.type), ...pb }, partFlagsFor(o.type, playing, style)).text;
  const m0 = whole.indexOf('[:index mark 0]'), a = whole.indexOf(`[:index mark ${first}]`), b = whole.indexOf(`[:index mark ${last + 1}]`);
  const tail = /\s*\[JH\]\s*$/.exec(whole)!;
  return whole.slice(0, m0) + whole.slice(a, b >= 0 ? b : tail.index).replace(/\s+$/, '') + tail[0];
}

it('positive control: the corpus has multi-tab options of several types and folded-repeat tabs', () => {
  expect(cases.length).toBeGreaterThan(90);
  expect(new Set(cases.map((c) => c.option.type)).size).toBeGreaterThan(3);
  expect(cases.filter((c) => c.name.includes('folded repeat')).length).toBeGreaterThanOrEqual(6);
});

describe('GATE: a partial play = the same span cut from the whole call', () => {
  for (const c of cases) it(c.name, () => {
    const style = chosenStyle(styles, styleType(c.option.type), undefined);
    expect(style, 'a style for the type').toBeTruthy();
    const tab = tabParts(c.option)[c.tab];
    const l = partRows(tab, db);
    if ('error' in l) { expect(l.error).toMatch(/./); return; } // a known data gap (readings.test covers them)
    const v = l.rows.length - 1;
    const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: `${v}.0`, focus: `${v}.0` }, [], l.rows.length);
    const r = readerChant(db, c.option, tab.key, {}, sp, style!, DEFAULT_PREFS);
    if ('error' in r) {
      // never: every range in sedrot.xml expands (Vayishlach's Chamishi GEN33:21 clamps to 34:1, tt-0h6)
      expect.fail(r.error);
    }
    // The slice starts in the shown tab, at its row v (m663 review: the text-cut reference alone cannot see a wrong `from`).
    const w0 = r.chant.marks.get(r.chant.first);
    expect(w0?.part, 'first mark in the shown part').toBe(r.from);
    expect((r.playing[r.from] as { key: string }).key, 'the shown part is the shown tab').toBe(tab.key);
    expect(w0?.verse, 'first mark on row v of the shown tab').toBe(v);
    const ref = cutFromWhole(c.option, r.chant.first, r.chant.last, style!);
    expect(firstDiff(r.chant.text, ref)?.report ?? null).toBeNull();
  }, 60000);
});
