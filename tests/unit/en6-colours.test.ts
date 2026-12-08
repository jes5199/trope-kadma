// tt-en6 (reference msg 50735, $TT_HANDOFF/shots/en6/, SHA256SUMS checked): the colour table with Show details, the
// drop-down's full list, Shalshelet (Gen 39:8), End of Book (Gen 50:26) and the Psalm 1 groups. docs/OBSERVED.md "tt-en6".
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import {
  COLOR_MENU, COLOR_NAMES, COLOR_TABLE, DEFAULT_GROUP_COLORS, PALETTES, colorGroups, colorLabel, colorOptions, groupColor, markColor,
  paseqColor,
} from '../../src/core/tropes/colors';
import { verseTropes } from '../../src/ui/layout';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const bare = (s: string) => s.replace(/[^א-ת־]/g, '');
const LETTER: Record<string, string> = { White: 'W', Aqua: 'A', Fuchsia: 'F', Yellow: 'Y', Blue: 'B', Gray: 'G' };
function verses(book: string, ch: number, from: number, to: number) {
  const out = [];
  for (let v = from; v <= to; v++) {
    const words = renderVerse(db.verse(book, ch, v)!.text, { book });
    out.push({ words, tropes: verseTropes(words, book === 'psa') });
  }
  return out;
}
/** Each verse as "word:colour" for the words that have a group, default colours. */
function painted(book: string, ch: number, from: number, to: number, opts: { endOfAliyah?: boolean; endOfBook?: boolean }) {
  const vs = verses(book, ch, from, to);
  const g = colorGroups(vs, { tehillim: book === 'psa', ...opts });
  return vs.map((v, k) => v.words.flatMap((w, i) => {
    const x = g[k][i];
    if (!x) return [];
    const name = Object.entries(COLOR_NAMES).find(([, c]) => c.every((n, j) => n === groupColor(x.key, DEFAULT_GROUP_COLORS)[j]))![0];
    return [`${bare(w.hebrew)}:${LETTER[name]}`];
  }).join(' '));
}

describe('tt-en6: Customize highlight colors, Show details (1-color-details.png)', () => {
  it('15 slots in the shown order with the shown defaults; no OLEH slot', () => {
    expect(COLOR_TABLE.map((e) => `${e.label} ${e.def}`)).toEqual([
      'Sof Pasuk Aqua', 'Etnachta Fuchsia', 'Zakef Katon Yellow', 'Revia White', 'Tevir White',
      'Segol White', 'Geresh White', 'Gershayim White', 'Telisha Gedola White', 'Zakef Gadol White',
      'Pazer White', 'Shalshelet White', 'Karne Fara White', 'End of Aliyah Blue', 'End of Book Gray',
    ]);
    expect(COLOR_TABLE.some((e) => /OLEH/.test(e.key))).toBe(false);
  });
  it('the three buttons; Version 5 sets the defaults', () => {
    expect(PALETTES.map((p) => p.label)).toEqual(['Use Version 5 color defaults', 'Use five default colors', 'Use ten default colors']);
    expect(PALETTES[0].colors).toEqual(DEFAULT_GROUP_COLORS);
  });
  it('the drop-down: exactly 12 names in the shown order (2-color-dropdown-open.png), each with a colour', () => {
    expect(COLOR_MENU.map(colorLabel)).toEqual(['White', 'Aqua', 'Fuchsia', 'Purple', 'Pink', 'Red', 'Yellow', 'Blue', 'Orange', 'Salmon', 'Green', 'Gray']);
    for (const n of COLOR_MENU) expect(COLOR_NAMES[n]).toBeDefined();
    expect(COLOR_NAMES.LightBlue).toEqual([127, 179, 255]); // the menu's Blue, sampled
    expect(COLOR_NAMES.Purple).toEqual([176, 74, 176]); // the menu's Purple, sampled
    // a slot on the Version 5 Blue keeps it (hidden option); otherwise the menu alone
    expect(colorOptions('Blue')).toEqual([...COLOR_MENU, 'Blue']);
    expect(colorOptions('Aqua')).toEqual([...COLOR_MENU]);
  });
});

describe('tt-en6: Shalshelet, Gen 39:8 (3-vayeishev-shishi-gen39-8-shalshelet.png, 3-zoom-shalshelet.png)', () => {
  it('וימאן is White (no box), its mark red in pausal colours, its paseq black', () => {
    expect(painted('gen', 39, 8, 8, {})[0].split(' ')[0]).toBe('וימאן:W');
    const [v] = verses('gen', 39, 8, 8);
    const t = v.tropes[0]!;
    expect(t.name).toBe('SHALSHELET');
    const codes = v.words[0].accents;
    expect(codes).toContain('65');
    expect(markColor('65', { codes, trope: t, tehillim: false, pausal: true })).toBe('red');
    expect(paseqColor({ codes, trope: t, tehillim: false, pausal: true })).toBeNull();
  });
});

describe('tt-en6: End of Book, Gen 50:26 (4-vaychi-gen50-26-end-of-book.png, 4b-…-context.png)', () => {
  it('the last group is Gray; the verse\'s earlier groups and 50:25 keep their colours', () => {
    expect(painted('gen', 50, 25, 26, { endOfAliyah: true, endOfBook: true })).toEqual([
      'וישבע:Y יוסף:Y את־בני:F ישראל:F לאמר:F פקד:Y יפקד:Y אלהים:Y אתכם:Y והעלתם:A את־עצמתי:A מזה:A',
      'וימת:Y יוסף:Y בן־מאה:F ועשר:F שנים:F ויחנטו:Y אתו:Y ויישם:G בארון:G במצרים:G',
    ]);
  });
});

describe('tt-en6: Psalm 1, the chapter tab (5-psalm1-f1..f6)', () => {
  it('ETNACHTA Fuchsia, sof pasuk Aqua with its MERCHAs only, the last group Blue; OLEH and TZINNOR not filled', () => {
    const fill = painted('psa', 1, 1, 6, { endOfAliyah: true }).map((v) => v.split(' ').filter((w) => !w.endsWith(':W')).join(' '));
    expect(fill).toEqual([
      'לא:F עמד:F ישב:A', // 1:1: לא (MUNACH) before ישב is not filled
      'יומם:A ולילה:A',
      'ועלהו:F לא־יבול:F יצליח:A', // 1:3: על־פלגי (OLEH) and כעץ … not filled; אשר־יעשה (MUNACH) not filled
      'לא־כן:F הרשעים:F אשר־תדפנו:A רוח:A',
      'במשפט:F בעדת:A צדיקים:A',
      'דרך:F צדיקים:F תאבד:B', // 1:6: ודרך רשעים before תאבד are not filled
    ]);
  });
});
