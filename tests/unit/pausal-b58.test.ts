// Reference b58 item 6 (tt-handoff/shots/b58/text/6-{esther,ruth,shir,kohelet,eichah}-colours-full.png; SHA256SUMS verified): the
// Megillot reading, each megillah's Ch. 1 tab as it opens (1:1 w1 selected), the default style, "Color tropes to show
// pausal power" ticked (6-*-seepanel.png).
//
// Sampled (not by eye) as pausal-b54..b57: connected blobs within 45 (RGB distance) of a MARK_RGB colour (red 238,11,22;
// orange 255,153,50; green 51,153,102); a blob most of whose pixels touch dark ink is a ClearType fringe. Each text line
// found by its band of ink rows, its marks taken right to left. Esther and Kohelet (WRAPPED, the line layout fitted to
// the column: a large font) as b57: blobs of 20 px and more, one colour < 12 px apart one mark, 32 px above to 30 px below
// the band; their 4 whole lines. Ruth, Shir haShirim and Eichah (paragraph layout, a small font): blobs of 5 px and more,
// < 5 px apart, 20 px above to 22 px below; their first 10 lines (the 11th is cut by the pane). The small red qere
// beside a ketiv (drawn in the letter band, not a mark) is masked by its x-span: Ruth line 7 יעשה (x 1300–1340), Shir
// line 9 רחיטנו (960–1010), Eichah line 5 מן בת־ציון (985–1065) and line 10 מחמודיהם (970–1045).
//
// The one difference found (Ruth 1:2 שְׁנֵֽי־בָנָ֣יו ׀ before מַחְל֤וֹן וְכִלְיוֹן֙: its munach GREEN, its paseq black, where ours drew
// both orange as a munach legarmeh's) is R-LEGARMEH-REVIA (ui/layout.ts verseTropes): a munach with a paseq is a
// legarmeh only before REVIA; Lam 1:1 איכה ׀ (before REVIA) keeps both orange in the same shots.
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { verseTropes } from '../../src/ui/layout';
import { markColors } from '../../src/ui/paint';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const LETTER = { red: 'R', orange: 'O', green: 'G' } as const;

const SHOTS: Record<string, { book: string; lines: string[] }> = {
  esther: { book: 'est', lines: ['OGRGROG', 'ROGORROR', 'OOGROGROG', 'RRGORGRO'] },
  kohelet: { book: 'qoh', lines: ['OGRORRGO', 'GRGOGRROR', 'GROGRRGOGR', 'OGRRGOGRG'] },
  ruth: { book: 'rut', lines: ['ROGRGORGOGGROGRGOGRR', 'GGOGGOGGGORGORGO', 'RRGOGRGOGRRGRORGORG', 'ORGOGRRGOGRORGORRG', 'OROGRGOGRGORGORRRO',
    'GRGORGROGRRGOGRGR', 'OGRGGORGOORRGORGRO', 'GRGRGORRORGORRGOGRG', 'ORGORGORRGORGOGRGOG', 'RGGOROGRROOROGROROGR'] },
  shir: { book: 'sos', lines: ['GOGRROGRGORROGROGR', 'OGRROGRGORGORGORO', 'RRGORORGRORROGRO', 'RGGROGRGOGRRGRGORGR', 'OGRGOGROGRRGOROROGR',
    'OROGRROGRORRGORORR', 'GOROGRRGOROGRRGGORGO', 'RRGGOROGRRGORGOGRRGGOGR', 'ORRGORORROGRORRO', 'GRGOGRROGRGOGROGROGRR'] },
  eichah: { book: 'lam', lines: ['OOGROGRORGRORORRGOR', 'OGRGOROGRGORRGGOGR', 'OGRGORGOGRRGOROGRO', 'RORGOGRRGGOGRGOGR', 'OGORRGORGROGRGO',
    'GRRGRGORORGOGRGGRGOR', 'GROGRRGOGROGRGOGR', 'GOGRRGRGORGRGORGORG', 'ORROGRORGOGRGRGORR', 'GOGRGOOGRGORGORRG'] },
};

/** one verse's marks, in reading order (`legarmehRule` false: R-LEGARMEH-REVIA's paseqOnly dropped) */
function verseMarks(book: string, ch: number, v: number, pausal = true, legarmehRule = true): string {
  let out = '';
  const words = renderVerse(db.verse(book, ch, v)!.text, { book });
  const tropes = verseTropes(words, false).map((t) => (t && !legarmehRule ? (({ paseqOnly: _, ...x }) => x)(t) : t));
  const last = words.map((w) => w.accents.length > 0).lastIndexOf(true);
  words.forEach((w, i) => {
    const mc = markColors({ segments: w.segments, accents: w.accents, trope: tropes[i] ?? null, last: i === last }, { tehillim: false, pausal });
    w.segments.forEach((s, si) => {
      (s.runs ?? []).forEach((_, ri) => { const c = mc.of(si, ri); if (c && c !== 'grey') out += LETTER[c]; });
      const c = mc.seg(si);
      if (c && c !== 'grey') out += LETTER[c];
    });
  });
  return out;
}
/** our marks from 1:1 on, across chapter ends, until at least `n` are drawn */
function ours(book: string, n: number, legarmehRule = true): string {
  let out = '';
  for (let ch = 1, v = 1; out.length < n && db.verse(book, ch, v);) {
    out += verseMarks(book, ch, v, true, legarmehRule);
    if (db.verse(book, ch, v + 1)) v++;
    else { ch++; v = 1; }
  }
  return out;
}
const chapterMarks = (book: string, ch: number) => { let s = ''; for (let v = 1; db.verse(book, ch, v); v++) s += verseMarks(book, ch, v); return s; };

describe('b58 6: pausal-power mark colours of the five megillot\'s openings, against the shots', () => {
  it('positive control: the shots have all three colours, 617 marks in all; ours with pausal colours off has none', () => {
    const all = Object.values(SHOTS).flatMap((s) => s.lines).join('');
    expect(all.length).toBe(617);
    expect(new Set(all)).toEqual(new Set(['R', 'O', 'G']));
    for (const s of Object.values(SHOTS)) expect(verseMarks(s.book, 1, 1, false)).toBe('');
  });
  for (const [k, s] of Object.entries(SHOTS)) {
    it(`${k}: ours from 1:1 w1, in reading order, is the shot's lines mark for mark`, () => {
      const shot = s.lines.join('');
      expect(ours(s.book, shot.length).slice(0, shot.length)).toBe(shot);
    });
  }
  it('Shir haShirim\'s ten lines run past Ch. 1\'s end (1:17) into Ch. 2: the text runs on across the chapter', () => {
    const shot = SHOTS.shir.lines.join(''), ch1 = chapterMarks('sos', 1);
    expect(ch1.length).toBeLessThan(shot.length);
    expect(shot.slice(0, ch1.length)).toBe(ch1);
  });
  it('red (R-LEGARMEH-REVIA off): Ruth 1:2 שני־בניו ׀ draws its munach and paseq orange (OO for the shot\'s G)', () => {
    const shot = SHOTS.ruth.lines.join('');
    const o = ours('rut', shot.length + 1, false);
    expect(o.slice(0, shot.length)).not.toBe(shot);
    expect(o.slice(27, 29)).toBe('OO');
    expect(shot[27]).toBe('G');
  });
});
