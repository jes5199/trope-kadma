// Reference b60 items 2-3 (tt-handoff/shots/b60/README.txt, SHA256SUMS verified): Tehillim by Chapter, Sephardic - Syrian,
// the chapter tab's text pane. tehillim/psN-colours-full.png ("Color tropes to show pausal power" ticked, psN-seepanel.png;
// the opening, w1 selected), the target sessions' tehillim/3-LABEL-full.png (colours on, scrolled to the selected word)
// and tehillim/psN-plain-full.png (colours off).
//
// Sampled (not by eye) as pausal-b54..b58: connected blobs of 20 px and more within 45 (RGB distance) of a MARK_RGB colour
// (red 238,11,22; orange 255,153,50; green 51,153,102) or within 20 of the grey (133,133,133); a blob most of whose pixels
// touch dark ink is a ClearType fringe; one colour < 12 px apart is one mark. Each text row found by its band of ink rows
// (> 30 dark px, > 20 rows tall), its marks taken 32 px above to 30 px below, right to left. Only whole rows (the pane's
// last row, cut at the bottom, is left out). The rows are our layoutLines rows (ui/layout.ts), from the shot's first.
//
// Ours drew most of these rows differently before b60; the general rules (core/tropes/colors.ts) that make
// every row equal: R-TEH-POSITIONAL-GREY (oleh 60, tzinnorit 82 grey in every mode, as the mugrash 11), R-TEH-YORED-RED,
// R-TEH-REVIA-RANK, R-TEH-MAHPACH-LEGARMEH, and TARCHA / SHALSHELET KETANAH green, SHALSHELET GEDOLAH red. PAZER orange
// (44:3 ידך, 44:4 בחרבם, 79:1 אלהים, 79:2 נתנו, 90:4 שנים), GALGAL green, TZINNOR orange, ILLUY green as before.
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { layoutLines, verseTropes, type LaidVerse } from '../../src/ui/layout';
import { markColors } from '../../src/ui/paint';
import { readData } from '../helpers/data';
import fs from 'node:fs';

const db = parseReadings(readData('readings.jsonl'));
const SHOTS_DIR = '$TT_HANDOFF/shots/b60/tehillim';
const LETTER = { red: 'R', orange: 'O', green: 'G', grey: 'g' } as const;

/** our marks per layout row of a chapter's first `z` verses, right to left (R/O/G and g for grey) */
function rowMarks(ch: number, z: number, pausal = true): string[] {
  const vs: LaidVerse[] = [];
  for (let v = 1; v <= z && db.verse('psa', ch, v); v++) vs.push({ chapter: ch, verse: v, words: renderVerse(db.verse('psa', ch, v)!.text, { book: 'psa' }) });
  const per = vs.map((v) => {
    const t = verseTropes(v.words, true);
    const last = v.words.map((w) => w.accents.length > 0).lastIndexOf(true);
    return v.words.map((w, i) => {
      const mc = markColors({ segments: w.segments, accents: w.accents, trope: t[i] ?? null, last: i === last }, { tehillim: true, pausal });
      let s = '';
      w.segments.forEach((sg, si) => {
        (sg.runs ?? []).forEach((_, ri) => { const c = mc.of(si, ri); if (c) s += LETTER[c]; });
        const c = mc.seg(si);
        if (c) s += LETTER[c];
      });
      return s;
    });
  });
  return layoutLines(vs, true).map((line) => line.map((p) => (p.segments.every((x) => x.t === 'gap') ? '' : per[p.verse][p.word])).join(''));
}

/** [shot, chapter, our first row, the shot's whole rows as sampled] */
const COLOURS: Array<[string, number, number, string[]]> = [
  ['ps3-colours-full.png', 3, 0, ['GRgOOGRR', 'OGR', 'gOGRR', 'OGgR']],
  ['3-ps3_3-shalshelet-full.png', 3, 4, ['GGGGRR', 'GOGR', 'gOGRR', 'OGR', 'GGGRR']],
  ['ps44-colours-full.png', 44, 0, ['GGRR', 'OGRGR', 'GGgOGRR', 'OOGOR']],
  ['3-ps44_3-pazer-full.png', 44, 0, ['GGRR', 'OGRGR', 'GGgOGRR', 'OOGOR']],
  ['3-ps44_4-pazer-full.png', 44, 4, ['GgORR', 'GGOGR', 'OGgR', 'GOGRGRR', 'GGR', 'gOGRR']],
  ['ps79-colours-full.png', 79, 0, ['OgR', 'OGOR', 'OGR', 'GGRR']],
  ['3-ps79_1-pazer-full.png', 79, 0, ['OgR', 'OGOR', 'OGR', 'GGRR']],
  ['3-ps79_2-pazer-full.png', 79, 4, ['OGROGR', 'GgORR', 'GORgGR', 'GRR', 'GOR', 'GgORR']],
  ['ps90-colours-full.png', 90, 0, ['OGgR', 'RGOGRGRR', 'OgGRGGR', 'GgOGRR']],
  ['3-ps90_4-pazer-full.png', 90, 4, ['GOR', 'gOGRR', 'GGORGOGR', 'GRR', 'OGR', 'gOGRR']],
  ['ps131-colours-full.png', 131, 0, ['GOgR', 'OGOGR', 'RGGRR', 'GOOgR']],
  ['3-ps131_1-shalshelet-full.png', 131, 0, ['GOgR', 'OGOGR', 'RGGRR', 'GOOgR']],
];
/** colours off: only the grey marks (the mugrash, oleh, tzinnorit) */
const PLAIN: Array<[string, number, string[]]> = [
  ['ps3-plain-full.png', 3, ['g', '', 'g', 'g']],
  ['ps44-plain-full.png', 44, ['', '', 'g', '']],
  ['ps79-plain-full.png', 79, ['g', '', '', '']],
  ['ps90-plain-full.png', 90, ['g', '', 'g', 'g']],
  ['ps131-plain-full.png', 131, ['g', '', '', 'g']],
];

describe('b60 2-3: pausal-power mark colours of the Tehillim chapters, against the shots', () => {
  it('positive control: the shots hold every colour and the grey; 55 colour rows, 260 marks', () => {
    const all = COLOURS.flatMap(([, , , r]) => r).join('');
    expect(COLOURS.flatMap(([, , , r]) => r).length).toBe(55);
    expect(all.length).toBe(260);
    expect(new Set(all)).toEqual(new Set(['R', 'O', 'G', 'g']));
  });
  it.each(COLOURS)('%s: ours, row by row (Ps %i from our row %i)', (shot, ch, from, rows) => {
    expect(fs.existsSync(`${SHOTS_DIR}/${shot}`)).toBe(true);
    expect(rowMarks(ch, 9).slice(from, from + rows.length)).toEqual(rows);
  });
  it.each(PLAIN)('%s (colours off): only the grey marks', (shot, ch, rows) => {
    expect(fs.existsSync(`${SHOTS_DIR}/${shot}`)).toBe(true);
    expect(rowMarks(ch, 9, false).slice(0, rows.length)).toEqual(rows);
  });
  it('the targets\' marks: PAZER orange, SHALSHELET KETANAH green, SHALSHELET GEDOLAH red (one word each)', () => {
    const word = (ch: number, v: number, w: number) => {
      const words = renderVerse(db.verse('psa', ch, v)!.text, { book: 'psa' });
      const real = words.flatMap((x, i) => (!x.para && /[א-ת]/.test(x.hebrew) ? [i] : []));
      const i = real[w - 1], t = verseTropes(words, true);
      const mc = markColors({ segments: words[i].segments, accents: words[i].accents, trope: t[i] ?? null, last: false }, { tehillim: true, pausal: true });
      return { name: t[i]!.name, colours: mc.used };
    };
    expect(word(44, 3, 2)).toEqual({ name: 'PAZER', colours: ['orange'] });
    expect(word(90, 4, 3)).toEqual({ name: 'PAZER', colours: ['orange'] });
    expect(word(3, 3, 5)).toEqual({ name: 'SHALSHELET', colours: ['green'] });
    expect(word(131, 1, 9)).toMatchObject({ name: 'SHALSHELET', colours: ['red'] });
  });
});
