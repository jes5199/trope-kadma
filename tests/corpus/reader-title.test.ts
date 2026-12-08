// The reader's heading, window title and Recent label: "<parasha>: <middle-list option text>" verbatim (reference msg 50717,
// shots $TT_HANDOFF/shots/m716/ and #50663/#50671), e.g. "M'tzora: Haftarah: Shabbat HaGadol".
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { readData } from '../helpers/data';
import { recentLabel } from '../../src/ui/recent';
import { resolveSelection } from '../../src/ui/store';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const label = (reading: string, option: string) => {
  const r = catalog.find((x) => x.name === reading)!;
  const o = r.options.find((x) => x.type === 'Haftarah' && x.name === option)
    ?? r.options.find((x) => x.name === option)!;
  return recentLabel(r, o);
};

it.each([
  ["M'tzora", 'Shabbat HaGadol', "M'tzora: Haftarah: Shabbat HaGadol"],
  ['Noach', 'Most Ashkenazim', 'Noach: Haftarah: Most Ashkenazim'],
  ['Mishpatim', 'Shabbat Erev Rosh Chodesh', 'Mishpatim: Haftarah: Shabbat Erev Rosh Chodesh'],
  ['Vayigash', 'Haftarah', 'Vayigash: Haftarah'],
  ['Vayeitzei', 'Shabbat', 'Vayeitzei: Shabbat'],
])('%s / %s → %s', (reading, option, want) => {
  expect(label(reading, option)).toBe(want);
});

// reference msg 50724 (shots $TT_HANDOFF/shots/gv/1b, 2b, 3b): an option opened with its date-specific Maftir, as
// the picker's preselected line opens it. A line that already names the reading is the title alone (2b).
it.each([
  ['Mishpatim', 'Shabbat', 'Shabbat Shekalim', 'Mishpatim: Shabbat Shekalim'],
  ['Mikeitz', 'Shabbat Mikeitz+Rosh Chodesh', 'Chanukah Day 6', "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6"],
  ["Tazria+M'tzora", 'Shabbat', 'Shabbat Rosh Chodesh', "Tazria+M'tzora: Shabbat Rosh Chodesh"],
])('%s / %s with the %s Maftir → %s', (reading, option, maftir, want) => {
  const r = catalog.find((x) => x.name === reading)!;
  const optionIdx = r.options.findIndex((o) => o.type === 'Torah' && o.cycle === '0' && o.name === option);
  const maftirIdx = r.options.findIndex((o) => o.type === 'Maftir' && o.name === maftir);
  expect([optionIdx, maftirIdx].every((i) => i >= 0)).toBe(true);
  const res = resolveSelection(catalog, { reading, optionIdx, partKey: 'MAFTIR', maftirIdx });
  if (!res.ok) throw new Error(res.message);
  expect(recentLabel(res.reading, res.option)).toBe(want);
});

// R-TITLE-NAMED, confirmed by batch 5 (reference msg 50921, shots/b5/yhk-3a..3d): a line that names its reading is the title
// alone, on holiday lines too; a Pesach Torah line is "<reading>: <line>".
it.each([
  ['Purim', 'Purim', 'Purim'], // yhk-3a
  ['Rosh Chodesh', 'Rosh Chodesh', 'Rosh Chodesh'], // yhk-3b (Kislev)
  ['Pesach', 'Pesach Day 1', 'Haftarah: Pesach Day 1'], // yhk-3c
  ['Pesach', 'Diaspora - Day 1 (Weekday)', 'Pesach: Diaspora - Day 1 (Weekday)'], // yhk-3d
])('b5: %s / %s → %s', (reading, option, want) => {
  expect(label(reading, option)).toBe(want);
});
