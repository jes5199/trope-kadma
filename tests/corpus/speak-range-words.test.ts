// tt-1j8 review: every word of a tab can be played alone ("Play selected Word", a double-click) and to the end of its
// trope group, without throwing. A ketiv-only word has no notes (its qere, the next word, sings it, and layout.ts draws
// the ketiv on the qere's piece): it plays its qere (Eichah 5 has 6 such words, Esther 1:16 one).
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, wordOrder, type PlayMode } from '../../src/ui/readerPlay';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));

const TABS: [string, number, string][] = [
  ['Megillat Eichah (Lamentations)', 0, 'R1.5'], ['Megillat Esther', 0, 'R1'], ['Noach', 12, 'R1'],
  ['Megillat Kohelet (Ecclesiastes)', 0, 'R1.12'],
];

for (const [name, oi, key] of TABS) describe(`${name} ${key}: every word`, () => {
  const o = sedrot.find((r) => r.name === name)!.options[oi];
  const tab = tabParts(o).find((t) => t.key === key)!;
  const style = chosenStyle(styles, styleType(o.type), undefined)!;
  const l = tabRows(tab, db);
  if ('error' in l) throw new Error(l.error);
  const { groups, order } = tabWords(l.rows, l.nMain, tab.range.book);
  const all = wordOrder(groups); // also the ketiv-only words (not in `order`)
  // Only this tab ticked (its folded repeat still follows it): the flags across tabs are speak-range-flags' gate.
  const only = Object.fromEntries(tabParts(o).map((t) => [t.key, t.key === key]));
  it('positive control: the tab has words, and the word list includes the folded repeat\'s verses when there is one', () => {
    expect(all.length).toBeGreaterThan(50);
    if (l.rows.length > l.nMain) expect(order.some((k) => Number(k.split('.')[0]) >= l.nMain)).toBe(true);
  });
  for (const mode of ['word', 'group'] as PlayMode[]) it(`"${mode}" from each of the ${all.length} words: no error, at least one note`, () => {
    const bad: string[] = [];
    for (const k of all) {
      try {
        const r = readerChant(db, o, key, only, playSpan({ kind: 'mode', mode }, { anchor: k, focus: k }, groups, l.nMain), style, DEFAULT_PREFS);
        if ('error' in r) bad.push(`${k}: ${r.error}`);
        else if (r.chant.last < r.chant.first) bad.push(`${k}: empty`);
      } catch (e) { bad.push(`${k}: THROW ${(e as Error).message}`); }
    }
    expect(bad).toEqual([]);
  }, 120000);
  it('a ketiv-only word plays exactly its qere', () => {
    const ketiv = all.filter((k) => !order.includes(k));
    if (name.includes('Eichah')) expect(ketiv.length).toBe(7); // 6 in Eichah 5, and 5:21 again in the folded repeat
    if (name === 'Megillat Esther') expect(ketiv.length).toBeGreaterThanOrEqual(1);
    for (const k of ketiv) {
      const [v, w] = k.split('.').map(Number);
      const qere = order.find((x) => { const [qv, qw] = x.split('.').map(Number); return qv === v && qw > w; })!;
      const play = (x: string) => {
        const r = readerChant(db, o, key, only, playSpan({ kind: 'dbl', key: x }, null, groups, l.nMain), style, DEFAULT_PREFS);
        if ('error' in r) throw new Error(r.error);
        return r.chant.text;
      };
      expect(play(k), `${k} → ${qere}`).toBe(play(qere));
    }
  }, 120000);
});
