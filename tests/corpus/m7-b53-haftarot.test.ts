/**
 * Reference batch 53 item 3 (tt-6xb): the 17 sedrot.xml haftarot that no list of ours offers, checked at their nearest
 * misses in the original. Every row below is the original's Select-reading dialog, middle list scrolled to the Haftarah
 * section (shots/b53/3-haftarot/<shot>.png, SHA256SUMS checked; README.txt "Item 3"). All Readings, Annual, "Use annual
 * maftir" unticked. Labels are as shown; a label ending in "…" is cut off by the list's right edge, and only the visible
 * part is compared. Ours must offer exactly these lines, in this order, and none of the 17.
 *
 * Not used as evidence: g-ak-2026-israel (switching to In Israel after a pick reset the selection to Rosh Chodesh Tevet,
 * the reference's own gotcha) and g-ak-israel-plus1..3 (the ±year steps from there land on Rosh Hashanah / Ha'azinu rows).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));

/** The 17 (0-based option index within the READING, OPTION and HAFTARAH together), with their names in sedrot.xml. */
const SEVENTEEN: Record<string, Record<number, string>> = {
  "Acharei+K'doshim": { 12: 'Shabbat Erev Rosh Chodesh', 13: 'Shabbat HaGadol', 14: 'Regular - Ashkenazim', 15: 'Regular - Sephardim and Italian' },
  "M'tzora": { 15: 'Shabbat Rosh Chodesh' },
  "P'kudei": { 30: 'Shabbat Parah: Sephardim and Chabad', 31: 'Shabbat Parah: Ashkenazim' },
  Tazria: { 21: 'Shabbat Rosh Chodesh' },
  "Tazria+M'tzora": { 14: 'Shabbat HaGadol', 15: 'Regular' },
  Vayakhel: { 32: 'Shabbat HaChodesh: Ashkenazim', 33: 'Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)', 34: 'Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)' },
  "Vayakhel+P'kudei": { 9: 'Ashkenazim', 10: 'Sephardim', 12: 'Shabbat Shekalim: Ashkenazim', 13: 'Shabbat Shekalim: Sephardim and Chabad' },
};

type Case = { shot: string; iso: string; mode: Locale; label: string; torah: string[]; haft: string[] };
const PLAIN_TORAH = (next: string) => ['Shabbat', `Shabbat afternoon (${next})`, 'Weekday'];
const HACHODESH_VP = [
  'Haftarah: Shabbat HaChodesh: Most Ashkenazim',
  'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim',
  'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)',
  'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (…',
  'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial…',
  'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim…',
];
const CASES: Case[] = [
  // a. Vayakhel+P'kudei on HaChodesh and Parah; P'kudei read alone in between.
  { shot: 'a1-vp-2026-haft', iso: '2026-03-14', mode: 'diaspora', label: "Vayakhel+P'kudei", torah: ['Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday'], haft: HACHODESH_VP },
  { shot: 'a2-vp-plus1-haft', iso: '2027-03-13', mode: 'diaspora', label: "P'kudei", torah: PLAIN_TORAH('Vayikra'), haft: ['Haftarah: Ashkenazim', 'Haftarah: Sephardim'] },
  { shot: 'a2-vp-plus2-haft', iso: '2028-03-25', mode: 'diaspora', label: "Vayakhel+P'kudei", torah: ['Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday'], haft: HACHODESH_VP },
  { shot: 'a2-vp-plus3-haft', iso: '2029-03-10', mode: 'diaspora', label: "Vayakhel+P'kudei", torah: ['Shabbat Parah', 'Shabbat afternoon (Vayikra)', 'Weekday'],
    haft: ['Haftarah: Shabbat Parah: Sephardim and Chabad', 'Haftarah: Shabbat Parah: Ashkenazim'] },
  // b. Vayakhel alone on Parah (the week before HaChodesh).
  { shot: 'b-vayakhel-2025-haft', iso: '2025-03-22', mode: 'diaspora', label: 'Vayakhel', torah: ['Shabbat Parah', "Shabbat afternoon (P'kudei)", 'Weekday'],
    haft: ['Haftarah: Shabbat Parah:Sephardim and Chabad', 'Haftarah: Shabbat Parah:Ashkenazim'] },
  // c. P'kudei alone on HaChodesh (and Erev Rosh Chodesh).
  { shot: 'b-minus4-haft', iso: '2025-03-29', mode: 'diaspora', label: "P'kudei", torah: ['Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday'], haft: [
    'Haftarah: Shabbat HaChodesh: Ashkenazim',
    'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim',
    'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)',
    'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (…',
    'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad(Ezekial 4…',
    'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim…',
  ] },
  // d. Tazria on HaChodesh (27 Adar II), M'tzora on 5 Nisan.
  { shot: 'd-tazria-2035-haft', iso: '2035-04-07', mode: 'diaspora', label: 'Tazria', torah: ['Shabbat HaChodesh', "Shabbat afternoon (M'tzora)", 'Weekday'], haft: [
    'Haftarah: Shabbat HaChodesh: Most Ashkenazim',
    'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim',
    'Haftarah: Shabbat HaChodesh+Rosh Chodesh: Most Ashkenazim',
    'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)',
    'Haftarah: Shabbat HaChodesh+Rosh Chodesh: Most Sephardim (Ezeki…',
    'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (…',
    'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial…',
    'Haftarah: Shabbat HaChodesh+Rosh Chodesh: Some Sephardim and C…',
    'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim…',
  ] },
  { shot: 'd-tm-plus10-haft', iso: '2035-04-14', mode: 'diaspora', label: "M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah'] },
  // e. M'tzora on HaGadol (and the other HaGadol years passed on the way).
  { shot: 'd-tm-plus2-haft', iso: '2027-04-17', mode: 'diaspora', label: "M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah: Shabbat HaGadol', 'Haftarah: Regular'] },
  { shot: 'd-tm-plus5-haft', iso: '2030-04-13', mode: 'diaspora', label: "M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah: Shabbat HaGadol', 'Haftarah: Regular'] },
  { shot: 'd-tm-plus8-haft', iso: '2033-04-09', mode: 'diaspora', label: "M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah: Shabbat HaGadol', 'Haftarah: Regular'] },
  // f. Tazria+M'tzora on Rosh Chodesh Iyyar (Diaspora and Israel) and on Erev Rosh Chodesh (Israel); plain years.
  { shot: 'd-tm-plus1-haft', iso: '2026-04-18', mode: 'diaspora', label: "Tazria+M'tzora", torah: ['Shabbat Rosh Chodesh', 'Shabbat afternoon (Acharei)', 'Weekday'], haft: ['Haftarah: Shabbat Rosh Chodesh'] },
  { shot: 'f-tm-israel-2026-haft', iso: '2026-04-18', mode: 'israel', label: "Tazria+M'tzora", torah: ['Shabbat Rosh Chodesh', 'Shabbat afternoon (Acharei)', 'Weekday'], haft: ['Haftarah: Shabbat Rosh Chodesh'] },
  { shot: 'f-tm-israel-plus1-haft', iso: '2027-04-17', mode: 'israel', label: "M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah: Shabbat HaGadol', 'Haftarah: Regular'] },
  { shot: 'f-tm-israel-plus2-haft', iso: '2028-04-29', mode: 'israel', label: "Tazria+M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah'] },
  { shot: 'f-tm-israel-plus3-haft', iso: '2029-04-14', mode: 'israel', label: "Tazria+M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah: Shabbat Erev Rosh Chodesh'] },
  { shot: 'd0-tm-2025-haft', iso: '2025-05-03', mode: 'diaspora', label: "Tazria+M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah'] },
  { shot: 'd-tm-plus3-haft', iso: '2028-04-29', mode: 'diaspora', label: "Tazria+M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah'] },
  { shot: 'd-tm-plus4-haft', iso: '2029-04-21', mode: 'diaspora', label: "Tazria+M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah'] },
  { shot: 'd-tm-plus6-haft', iso: '2031-04-26', mode: 'diaspora', label: "Tazria+M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah'] },
  { shot: 'd-tm-plus7-haft', iso: '2032-04-17', mode: 'diaspora', label: "Tazria+M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah'] },
  { shot: 'd-tm-plus9-haft', iso: '2034-04-22', mode: 'diaspora', label: "Tazria+M'tzora", torah: PLAIN_TORAH('Acharei'), haft: ['Haftarah'] },
  // g. Acharei+K'doshim after Pesach, Diaspora 2026 and Israel 2029.
  { shot: 'g-ak-2026-haft', iso: '2026-04-25', mode: 'diaspora', label: "Acharei+K'doshim", torah: PLAIN_TORAH('Emor'), haft: ['Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian'] },
  { shot: 'g-ak-israel-2029-haft', iso: '2029-04-21', mode: 'israel', label: "Acharei+K'doshim", torah: PLAIN_TORAH('Emor'), haft: ['Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian'] },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pickerDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${d}-${MONTHS[m - 1]}-${y}`; };

function rowAt(iso: string, mode: Locale) {
  const abs = absFromIso(iso);
  const rows = pickerRows(abs - 3, abs + 3, mode, 'all').filter((r) => r.kind === 'parsha' && r.dates === pickerDate(iso));
  if (rows.length !== 1) throw new Error(`${rows.length} parasha rows on ${iso} ${mode}`);
  return rows[0];
}
/** The shot's text, with a cut-off label ("…") compared on its visible part. */
const seen = (ours: string[], shot: string[]) => ours.map((x, i) => (shot[i]?.endsWith('…') && x.startsWith(shot[i].slice(0, -1)) ? shot[i] : x));

describe('door batch 53 item 3: the 17 unreached haftarot at their nearest misses (shots/b53/3-haftarot)', () => {
  it('the 17 are in sedrot.xml as Haftarah options under these names (positive control: right referents)', () => {
    let n = 0;
    for (const [reading, opts] of Object.entries(SEVENTEEN)) for (const [i, name] of Object.entries(opts)) {
      const o = byName.get(reading)!.options[Number(i)];
      expect(`${reading} #${i} ${o.type} ${o.name}`).toBe(`${reading} #${i} Haftarah ${name}`);
      expect(o.parts.length).toBeGreaterThan(0);
      n++;
    }
    expect(n).toBe(17);
    expect(CASES.length).toBe(24);
  });

  it.each(CASES)('$shot: $label $iso ($mode): Torah and Haftarah lines as shown', ({ iso, mode, label, torah, haft }) => {
    const r = rowAt(iso, mode);
    expect(r.label).toBe(label);
    const o = rowOptions(r, byName.get(r.reading)!, mode);
    expect(o.groups.map((g) => g.title)).toEqual([`Torah readings (${label})`, `Haftarah readings (${label})`]);
    expect(o.preselected).toEqual([0, 0]);
    const t = o.groups[0].items.map((i) => i.label), h = o.groups[1].items.map((i) => i.label);
    expect(seen(t, torah)).toEqual(torah);
    expect(seen(h, haft)).toEqual(haft);
  });

  it.each(CASES)('$shot: none of the 17 is offered', ({ iso, mode }) => {
    const r = rowAt(iso, mode);
    const banned = SEVENTEEN[r.reading] ?? {};
    const offered = rowOptions(r, byName.get(r.reading)!, mode).groups.flatMap((g) => g.items.map((i) => i.optionIdx));
    expect(offered.length).toBeGreaterThan(0);
    expect(offered.filter((i) => i in banned).map((i) => `${r.reading} #${i}`)).toEqual([]);
  });
});
