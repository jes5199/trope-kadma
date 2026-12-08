// tt-nhr review: Play of a special Maftir tab (a Torah option opened with `maftirIdx`) gives the same speak() string as
// the date-specific Maftir option played on its own, for every such Maftir in sedrot.xml (44). There is no capture of
// the original for these (reference bead tt-0gv); this pins that the override changes the verses and nothing else.
// The control: the plain option's own (Standard) Maftir gives a different string.
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { playChant, partFlagsFor } from '../../src/ui/chant';
import { melodyOptsFor } from '../../src/core/melody/styles';
import { loadCorpus } from '../../scripts/lib/melody-golden';
import { canonicalSelection, partRows, resolveSelection } from '../../src/ui/store';
import type { Selection } from '../../src/ui/selection';
import type { ReadingRow } from '../../src/core/readings';
import { readData } from '../helpers/data';

const style = loadCorpus('dectalk-speak-breisheet-rishon-207.txt').style;
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const db = parseReadings(readData('readings.jsonl'));

/** The speak() string App.onPlay builds from this tab on (all following tabs ticked). */
function speak(s: Selection): string {
  const r = resolveSelection(sedrot, s);
  if (!r.ok) throw new Error(r.message);
  const tabs = tabParts(r.option);
  const playing = tabs.slice(tabs.findIndex((t) => t.key === r.part.key));
  const rows = playing.map((t) => {
    const l = partRows(t, db);
    if ('error' in l) throw new Error(l.error);
    return l.rows as ReadingRow[];
  });
  return playChant(rows, null, style, melodyOptsFor({}, r.option.type), partFlagsFor(r.option.type, playing, style)).text;
}

it('Mishpatim Shekalim: the special Maftir tab == the Shekalim option alone; the Standard Maftir differs (control)', () => {
  const a = speak({ reading: 'Mishpatim', optionIdx: 0, partKey: 'MAFTIR', maftirIdx: 15 });
  const b = speak({ reading: 'Mishpatim', optionIdx: 15, partKey: 'MAFTIR' });
  expect(a.length).toBeGreaterThan(1000);
  expect(a).toBe(b);
  expect(speak({ reading: 'Mishpatim', optionIdx: 0, partKey: 'MAFTIR' })).not.toBe(a);
});

it('every date-specific Maftir (44): canonical → Torah option + maftirIdx, and its tab chants as the option alone', () => {
  let n = 0;
  const bad: string[] = [];
  for (const r of sedrot) r.options.forEach((m, mi) => {
    if (m.type !== 'Maftir' || m.cycle !== null) return;
    const c = canonicalSelection(sedrot, { reading: r.name, optionIdx: mi, partKey: 'MAFTIR' });
    if (c.maftirIdx === undefined) { bad.push(`no canonical form: ${r.name}/${mi} ${m.name}`); return; }
    n++;
    try {
      if (speak(c) !== speak({ reading: r.name, optionIdx: mi, partKey: 'MAFTIR' })) bad.push(`differs: ${r.name}/${mi} ${m.name}`);
    } catch (e) { bad.push(`error: ${r.name}/${mi} ${(e as Error).message}`); }
  });
  expect(bad).toEqual([]);
  expect(n).toBe(44);
});
