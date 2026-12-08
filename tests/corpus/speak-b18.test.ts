// THE b18 GATE (reference batch 18, 2026-12-05: tt-handoff/shots/b18/README.txt 5, SHA256SUMS verified; the copy in
// tests/fixtures/golden/b18-5-*). TT6 6.0.422, Diaspora, baseline prefs. Emor (Shabbat), Common Melody, Lev 21:5 w1
// לֹא־ (the read prefix before the ketiv יקרחה / qere יִקְרְחוּ; status "(LEV 21:5)  Trope:", empty) selected, Play (with
// options) > Play to end of Verse: 2,121 B, marks 159–209.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { evidenceDir, readData } from '../helpers/data';

const FILE = 'b18-5-lev21_5-play-to-end-of-verse.txt';
const golden = () => fs.readFileSync(path.join(evidenceDir, FILE), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const emor = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === 'Emor')!.options.find((o) => o.name === 'Shabbat')!;
const style = chosenStyle(styles, styleType(emor.type), undefined)!;

const tab = () => {
  const t = tabParts(emor).find((x) => { const l = tabRows(x, db); return !('error' in l) && l.rows.some((r) => r.book === 'lev' && r.chapter === 21 && r.verse === 5); })!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const at = (w: ReturnType<typeof tab>) => `${w.l.rows.findIndex((r) => r.chapter === 21 && r.verse === 5)}.0`;
const ours = () => {
  const w = tab();
  const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: at(w), focus: at(w) }, w.groups, w.l.nMain);
  const r = readerChant(db, emor, w.t.key, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};

describe('b18 5', () => {
  it('positive control: the door\'s file, 2,121 B, marks 159–209; the tab, the style, the selected word', () => {
    const g = golden();
    expect([createHash('sha256').update(g).digest('hex'), Buffer.byteLength(g)]).toEqual(['8ed911e0c2e0b4feb5d7f31461a5ce2ce70877d2878eef24f8dfcc183874fe69', 2121]);
    const m = splitMarks(g).marks;
    expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m[m.length - 1])![1])]).toEqual([159, 209]);
    expect(style.name).toBe('Ashkenazic - Common Melody');
    const w = tab();
    expect(w.order).toContain(at(w));
    expect(w.l.rows[Number(at(w).split('.')[0])].text.split(' ')[0]).toBe('LO75)-*YIQ:R:XFH');
  });
  it('Lev 21:5 Play to end of Verse from w1, byte for byte', () => {
    const o = ours(), g = golden();
    expect(o, firstDiff(o, g)?.report).toBe(g);
  });
});
