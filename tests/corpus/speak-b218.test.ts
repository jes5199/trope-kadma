// THE b218 GATE (reference batch 218, 2026-12-23: tt-handoff/shots/b218/README.txt, SHA256SUMS verified (11 files); the copy in
// tests/fixtures/golden/b218-1-*). One capture after plan phase 3: the last reachable Common Melody reading. TT6 6.0.422 under Wine,
// a fresh launch, defaults (Accent blank), Diaspora, the app's clock pinned to 22-Dec-2026 (a fake clock for Wine only), started first
// time. Done as b217-16 (and b64, b210-5): the classic Custom readings form (b218-1-dialog.png: type Torah, Rishon = GEN50:21-50:21,
// every other slot empty, unnamed, not saved; Open), the melody set in What you hear on the Torah list (b218-1-style.png reads
// "Ashkenazic - Common Melody"), one toolbar Play from the first word to the end, one speak call (.times: one line).
//    1  Custom Torah, Rishon = GEN50:21-50:21, Common Melody (first-status: GEN 50:21, Trope: PASHTA)        2,079 B  0..51
// Purpose: Gen 50:21 is the one verse of Yom Kippur "Minchah-Standard Melody (Alt. Mishk. Hanefesh)" (b143-7's line, E44) with no
// byte-exact Common Melody witness (we sing the line's malformed Sheini once, a deliberate improvement); with this capture the index
// credits the line whole in Common Melody by its verses' witnesses, as b217-16 did in Binder (1,984 B, 0..48; the two differ).
// Results: docs/OBSERVED.md "reference batch 218".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import type { SedrotOption } from '../../src/core/catalog/sedrot';
import { tabParts } from '../../src/core/catalog/sedrot';
import { parseRange } from '../../src/core/catalog/range';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { melodyRowTypes } from '../../src/core/melody/auxMelody';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem } from '../../src/core/custom/custom';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const BINDER = 'Ashkenazic - Binder', CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', WEISBERG = 'Ashkenazic - Weisberg';

const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const verses = (s: string) => {
  const out: string[][] = [];
  let cur: string[] = [];
  for (const m of splitMarks(s).marks) { cur.push(m); if (m.includes('.]')) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur);
  return out;
};
const bare = (ms: string[]) => ms.join('').replace(/\[:index mark \d+\]/g, '');

/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b218-1-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const C1 = { k: '1-custom-gen50_21-cm', f: 'b218-1-custom-gen50-21-cm.txt', range: 'GEN50:21-50:21', tab: 'Gen. 50:21-50:21', status: 'GEN 50:21',
  bytes: 2079, last: 51, ends: 1, sha: 'c3dd042b2be7ffb56ff78d72ad5961fd0c2c4db69423ebb4e7f83c1a57976661',
  others: ['GEN50:20-50:21', 'GEN50:21-50:22', 'GEN50:20-50:20', 'GEN50:22-50:22'] };
const B217_16 = 'b217-16-custom-gen50-21-binder.txt', B143_7 = 'b143-7-yom-kippur-minchah-alt-mishk-hanefesh-cm.txt';
const TITLE = 'b218: the last reachable Common Melody reading, custom Torah GEN50:21 alone in Common Melody (Yom Kippur Alt. Mishk. Hanefesh, E44)';

describe(TITLE, () => {
  it(`positive control: ${C1.f} is the door's file (${C1.bytes} B, marks 0–${C1.last}, ${C1.ends} verse end)`, () => {
    const g = golden(C1.f), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([C1.sha, C1.bytes]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, C1.last, C1.last + 1]);
    expect(verseEnds(g)).toBe(C1.ends);
    expect(db.chapterVerses('gen', 50).filter((r) => r.verse === 21).length).toBe(1);
    expect(g.endsWith('[JH<978,>-]  [JH]')).toBe(true);
  });
  it(`the custom dialog (b218-1-dialog.png): type Torah, Rishon = ${C1.range} and nothing else; opened as "Customized reading", one tab ${C1.tab}; Common Melody on the Torah list (b218-1-style.png)`, () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(rangeProblem(db, 'torah', C1.range)).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: C1.range } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
    const o = custom(C1.range);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual([`KOHEN=${C1.range}`]);
    expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon']);
    expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual([C1.tab]);
    // the first word's status line (b218-1-first-status.png: "GEN 50:21", Trope PASHTA) names the range's first verse
    const r = parseRange(C1.range);
    expect(`${r.book.toUpperCase()} ${r.from.ch}:${r.from.v}`).toBe(C1.status);
    expect(styleOf(o).name.trim()).toBe(CM);
    expect(melodyRowTypes(o)).toEqual({ melody: 'Torah', aux: null });
  });
  it(`BYTE GATE: ${C1.k}`, () => {
    const o = play(custom(C1.range)), g = golden(C1.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it(`red: ${C1.k} against Binder, Spiro and Weisberg, custom ranges a verse longer, shorter or beside, and a one-byte change`, () => {
    const o = custom(C1.range), g = golden(C1.f);
    for (const other of [BINDER, SPIRO, WEISBERG]) {
      const s = styleOf(o, other);
      expect(s.name.trim()).toBe(other);
      expect(play(o, s) === g, other).toBe(false);
    }
    expect(C1.others.length).toBe(4);
    for (const r of C1.others) {
      expect(rangeProblem(db, 'torah', r), r).toBeNull();
      expect(play(custom(r)) === g, r).toBe(false);
    }
    const call = play(o), at = call.length >> 1;
    expect(report(call, g)).toBe('byte-identical');
    expect(report(call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1), g)).not.toBe('byte-identical');
  });
  it('the same verse in Binder (b217-16, 1,984 B, 0..48) is another string: Common Melody 0..51, 2,079 B; ours sings each as the door does', () => {
    const g = golden(C1.f), b = golden(B217_16), o = custom(C1.range);
    expect([Buffer.byteLength(b, 'latin1'), markNo(splitMarks(b).marks.at(-1)!)]).toEqual([1984, 48]);
    expect(g === b).toBe(false);
    expect(play(o, styleOf(o, BINDER))).toBe(b);
    expect(play(o)).toBe(g);
  });
  it("Gen 50:21 alone is its own string, not a slice of b143-7 (Yom Kippur Minchah Alt. Mishk. Hanefesh in Common Melody, E44)", () => {
    const g = golden(C1.f), g143 = golden(B143_7);
    // positive control on the referent: b143-7 is a Common Melody call that sings 50:21 mid-tab (its verse list is non-empty)
    expect(verses(g143).length).toBeGreaterThan(13);
    // the verse sung alone ends a reading (the closing rest after it); in b143-7 50:21 runs on mid-tab
    expect(verses(g143).map(bare)).not.toContain(bare(verses(g)[0]));
  });
}, 600000);
