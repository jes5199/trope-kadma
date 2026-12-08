// tt-b16: the data's English-only rows (empty Hebrew, a translation) in the English pane. Reference msg 50887,
// shots/b4/4a-shir-ch8-english-end.png and 4b-rc-haftarah-sec1-step-end.png.
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { englishOnly } from '../../src/ui/store';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const options = sedrot.flatMap((r) => r.options);
const find = (pred: (o: SedrotOption) => boolean) => options.find(pred)!;
const keys = (xs: { chapter: number; verse: number }[]) => xs.map((x) => `${x.chapter}:${x.verse}`);

it('Shir HaShirim, Ch. 8 (the last tab): 8:13\'s English after 8:14\'s; earlier tabs none', () => {
  const o = find((x) => x.name === 'Shir HaShirim' && x.parts[0]?.raw === 'SOS1:1-8:14');
  const tabs = tabParts(o);
  const last = englishOnly(o, tabs.at(-1)!, db);
  expect(keys(last.after)).toEqual(['8:13']);
  expect(last.after[0].text).toMatch(/^You who dwell in the gardens, with friends in attendance, let me hear your voice!$/);
  expect(last.before).toEqual([]);
  for (const t of tabs.slice(0, -1)) expect(englishOnly(o, t, db), t.label).toEqual({ before: [], after: [] });
});

it('Shabbat Rosh Chodesh haftarah: 66:18 opens Section 2\'s 66:23; Section 1 (66:24, then the PPP gap) shows none', () => {
  const o = find((x) => x.type === 'Haftarah' && x.name === 'Shabbat Rosh Chodesh');
  const [s1, s2] = tabParts(o);
  expect([s1.raw, s2.raw]).toEqual(['ISA66:1-66:24', 'ISA66:23-66:23']);
  expect(englishOnly(o, s1, db)).toEqual({ before: [], after: [] });
  const e = englishOnly(o, s2, db);
  expect(keys(e.before)).toEqual(['66:18']);
  expect(e.before[0].text).toMatch(/^For I know their works and their thoughts: the time comes, that I will gather all nations/);
  expect(e.before[0].text).not.toContain('^');
  expect(e.after).toEqual([]);
});

it('the Torah books\' PPP rows are not English; a tab ending mid-book has none', () => {
  // Deut 34:12 is followed by an empty row whose translation is "PPP"
  const o = find((x) => x.parts.some((p) => p.raw.startsWith('DEU33:27')));
  for (const t of tabParts(o)) expect(englishOnly(o, t, db), t.label).toEqual({ before: [], after: [] });
});
