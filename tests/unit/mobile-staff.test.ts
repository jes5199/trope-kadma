// The mobile reader's staff (slice 4, tt-ri6s.12): the shown tab's staff is the workalike's (ui/tabStaff.ts, lifted out
// of the workalike's App staffOfRows), laid out as one sideways strip (src/mobile/staffStrip.ts), and the sung note is
// found by the chant's per-part marks.
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { staffItems, staffSpelling, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { partFlagsFor, CHANT_OPTS } from '../../src/ui/chant';
import { tabRows } from '../../src/ui/store';
import { tabStaff } from '../../src/ui/tabStaff';
import { evStripX, stripDraws, stripScroll, sungEv } from '../../src/mobile/staffStrip';
import { readData } from '../helpers/data';
import { arial } from '../helpers/arial';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const common = parseTropedefs(readData('encodings/tropedef.xml'), 'tropedef.xml')[0];
const option = (reading: string, name?: string) => {
  const r = catalog.find((x) => x.name === reading)!;
  return name ? r.options.find((o) => o.name === name)! : r.options[0];
};

describe('mobile staff = the workalike staff (ui/tabStaff.ts)', () => {
  const bre = option("B'reisheet");
  const tabs = tabParts(bre);
  const kohen = tabs[0];
  const st = tabStaff(kohen, db, common, bre.type, { tabs });
  if ('error' in st) throw new Error(st.error);

  it("B'reisheet's first tab in Common Melody: the same items the model gives for its rows (Gen 1:1 on)", () => {
    expect(common.name).toBe('Ashkenazic - Common Melody');
    const tr = tabRows(kohen, db);
    if ('error' in tr) throw new Error(tr.error);
    expect(`${tr.rows[0].chapter}:${tr.rows[0].verse}`).toBe('1:1');
    const flags = partFlagsFor(bre.type, [kohen], common)?.(0, tr.rows) ?? {};
    const events = melodyFor(tr.rows, common, { ...CHANT_OPTS, ...flags });
    expect(st.items).toEqual(staffItems(events, tr.rows, translitLyrics(tr.rows), undefined, staffSpelling(common)));
    expect(st.againEv).toBe(events.length);
  });

  it("Gen 1:1's notes are the original's screenshot reading (tests/corpus/staff.test.ts)", () => {
    const v1 = st.items.filter((i) => i.verse === 0 && i.kind === 'note') as StaffNote[];
    expect(v1.map((n) => `${n.step} ${n.lyric?.text ?? '__'}`)).toEqual([
      "4 B'", '4 rei', '5 shit', '4 __', '4 ba', '3 ra', '0 e', '0 lo', '4 him', '4 eit', '2 __', '4 ha', '4 sha', '5 ma', '4 yim',
      "0 v'", '4 eit', '2 __', '4 ha', '5 a', '3 retz',
    ]);
  });

  it('the strip: one system holding every item, drawn left to right', () => {
    const draws = stripDraws(st.items, st.rows, st.decor, arial);
    expect(draws).toHaveLength(1);
    expect(draws[0].hits.map((h) => h.ev)).toEqual(st.items.map((i) => i.ev));
    expect(draws[0].heads).toHaveLength(st.items.filter((i) => i.kind === 'note').length);
    const x0 = evStripX(draws, 0)!, x9 = evStripX(draws, 9)!;
    expect(x0).toBeGreaterThan(0);
    expect(x9).toBeGreaterThan(x0);
    expect(evStripX(draws, st.items.length + 5)).toBeNull();
  });
});

describe('a folded repeat (Eichah 5:21 after 5:22)', () => {
  it('the strip breaks for it, and its sung marks count on from againEv', () => {
    const r = catalog.find((x) => x.options.some((o) => tabParts(o).some((t) => t.again)))!;
    const o = r.options.find((x) => tabParts(x).some((t) => t.again))!;
    const tab = tabParts(o).find((t) => t.again)!;
    const style = parseTropedefs(readData('encodings/tropedef megillot.xml'), 'tropedef megillot.xml').find((s) => s.type === o.type)
      ?? common;
    const st = tabStaff(tab, db, style, o.type, { tabs: tabParts(o) });
    if ('error' in st) throw new Error(st.error);
    expect(st.againEv).toBeGreaterThan(0);
    expect(st.items.length).toBeGreaterThan(st.againEv);
    const draws = stripDraws(st.items, st.rows, st.decor, arial);
    expect(draws.flatMap((d) => d.hits.map((h) => h.ev))).toEqual(st.items.map((i) => i.ev));
    expect(sungEv({ tab: tab.key, offset: 3, local: 2 }, tab.key, st.againEv)).toBe(st.againEv + 2);
  });
});

describe('sung mark → staff event; scrolling', () => {
  it('sungEv: the tab itself counts from 0; another tab or nothing: null', () => {
    expect(sungEv({ tab: 'KOHEN', offset: 0, local: 7 }, 'KOHEN', 100)).toBe(7);
    expect(sungEv({ tab: 'LEVI', offset: 0, local: 7 }, 'KOHEN', 100)).toBeNull();
    expect(sungEv(null, 'KOHEN', 100)).toBeNull();
  });
  it('stripScroll: no move inside the comfortable band; else the note lands at 30%, never before the start', () => {
    expect(stripScroll({ left: 0, width: 400 }, 200)).toBeNull();
    expect(stripScroll({ left: 0, width: 400 }, 380)).toBe(260);
    expect(stripScroll({ left: 1000, width: 400 }, 1010)).toBe(890);
    expect(stripScroll({ left: 100, width: 400 }, 20)).toBe(0);
  });
});
