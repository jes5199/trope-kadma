// The mobile reader closes each tab as the workalike draws it (src/mobile/closing.ts; white-words finding, owner request):
// the tab's last trope group is End of Aliyah (or End of Book), from the flags Play sings it with.
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { tabWords } from '../../src/ui/readerPlay';
import { tabRows } from '../../src/ui/store';
import { tabParts } from '../../src/core/catalog/sedrot';
import { closedGroups, tabClosing } from '../../src/mobile/closing';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const style = chosenStyle(styles, 'Torah', undefined)!;

const groupsOf = (reading: string, tab: string, close = true) => {
  const option = catalog.find((r) => r.name === reading)!.options[0];
  const part = tabParts(option).find((t) => t.key === tab)!;
  const tr = tabRows(part, db);
  if ('error' in tr) throw new Error(tr.error);
  const { info } = tabWords(tr.rows, tr.nMain, part.range.book);
  return { rows: tr.rows, groups: closedGroups(info, tr.nMain, false, close ? tabClosing(option, tab, db, style) : undefined) };
};
const lastKey = (g: ReturnType<typeof groupsOf>['groups']) => g.at(-1)!.filter((x) => x).at(-1)!.key;

it("Vayeishev's Rishon (Gen 37:1–11) closes End of Aliyah; its other verses keep their own groups", () => {
  const { rows, groups } = groupsOf('Vayeishev', 'KOHEN');
  expect([rows[0].chapter, rows[0].verse, rows.at(-1)!.chapter, rows.at(-1)!.verse]).toEqual([37, 1, 37, 11]);
  expect(lastKey(groups)).toBe('END_OF_ALIYAH');
  expect(lastKey(groups.slice(0, -1))).toBe('SOF_PASUK');
});
it('red: without the closing (tabWords alone) the last group is a plain Sof Pasuk', () => {
  expect(lastKey(groupsOf('Vayeishev', 'KOHEN', false).groups)).toBe('SOF_PASUK');
});
it("Vaychi's Maftir (to Gen 50:26) closes End of Book", () => {
  expect(lastKey(groupsOf('Vaychi', 'MAFTIR').groups)).toBe('END_OF_BOOK');
});
