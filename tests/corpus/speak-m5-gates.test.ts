// THE M5 STYLE AND BOOK-END GATES. What Play speaks, against the original app's raw speak() strings (reference msgs 50427,
// 50431, 50436), 207 config, default speed:
//   1. m5-4-breisheet-binder-mod1.txt         B'reisheet Shabbat, all tabs ticked, Play from 1:1, "Ashkenazic - Binder/Mod 1"
//   2. m5-4-breisheet-sephardic-yerushalmi.txt the same, "Sephardic - Yerushalmi"
//   3. m5-5-rh-day1-shabbat-holidaymelody-rishon.txt  Shabbat Rosh Hashanah Day 1 Holiday Melody, Rishon only
//      (GEN21:1-4), the HiHoliday default "Ashkenazic - Binder Hi Holiday (Mod)"
//   4. m16-b-vaychi-shvii-from-50_21.txt      Vaychi, Play from Sh'vi'i 50:21 (W:(AT.FH), Common Melody; the end of Genesis
//   5. m16-c-simchat-torah-from-chatan-hatorah-33_27.txt  Simchat Torah "Ashkenazim and some Sephardim", Play from
//      Chatan HaTorah 33:27 (M:(ONFH) through Chatan Bereishit Bara and the Maftir; Common Melody; Deut → Gen → Num
//   6. m5-3-psalm150-default.txt              Tehillim, Psalm 150 (PSA150:1-150:6), "Sephardic - Syrian" (the default)
// Batch 10 (reference msg 50483, docs/OBSERVED.md), the same config:
//   7. m5-6-eichah-from-ch5.txt               Eichah, Play from Ch. 5 5:1, "Ashkenazic - Spiro": 5:1–22 and the R2 repeat of 5:21
//      (marks 5786–6427), built through the app path: tabParts → playParts (the repeat folded in) → partFlagsFor
//   8. m408-shabbat-hagadol-haftarah.txt      Shabbat HaGadol haftarah R1 MAL3:4-3:24 + R2 MAL3:23 (the repeat), Common Melody
//   9. m408-shavuot-haftarah-day2.txt         Shavuot Day 2 haftarah R1 HAB2:20 + R2 HAB3:1-19 (no repeat)
//  10. m461-simchat-torah-from-33_1-full.txt  Simchat Torah from 33:1, all ticked (marks 0–4197; the whole call of 5)
//  11. m461-psalm146-default.txt              Psalm 146, "Sephardic - Syrian": no closing hallelujah coda
// Batch m506 (reference, bead tt-cy7): psalms that end a book of Psalms or end in halleluyah, "Sephardic - Syrian", every tab
// ticked, Play from the first verse, the app path (tabParts → playParts → partFlagsFor):
//  12. m506-ps41.txt  Psalm 41 (end of Book 1, amen v'amen), marks 0–429     13. m506-ps72.txt  Psalm 72 (end of Book 2), 0–576
//  14. m506-ps106.txt Psalm 106 (end of Book 4, halleluyah), 0–1285          15. m506-ps148.txt Psalm 148 (halleluyah), 0–375
//  16. m506-book4.txt "Tehillim by Book: Book 4" PSA90:1-106:48, all 17 chapter tabs ticked, Play from 90:1, 0–8729
// Batch psalms (reference, tt-handoff/speak/psalms/README.txt, owner request): Readings > Tehillim, "Sephardic - Syrian",
// baseline prefs, toolbar Play, one whole string each, the app path:
//  17. ps-book1.txt    "Tehillim by Book > Tehillim Book 1" PSA1:1-40:18, marks 0–18680
//  18. ps-book3.txt    "Tehillim by Book > Tehillim Book 3" PSA73:1-89:53, marks 0–10009
//  19. ps-psalm119.txt "Tehillim by Chapter > Chapter 119" PSA119:1-176, marks 0–3975
//  NONE has a coda: each ends on its last verse's last word and the closing rest. The coda (P8) is Psalm 150 only.
// Batch 48 (reference, the same README, appended 2026-12-07; bead tt-6at): the same method:
//  17b. ps-book2.txt "Tehillim by Book > Tehillim Book 2" PSA41:1-72:20 (sedrot.xml and the picker's Details: Psalm 41
//       is read again, so 495 + 14 = 509 verses; the README's "PSA42:1" is a slip), marks 0–15061, no coda
//  18b. ps-book5.txt "Tehillim by Book > Tehillim Book 5" PSA107:1-150:6 (Psalm 119 inside), marks 0–18499, 704 verses
//       and Psalm 150's coda (705 verse segments): P8 holds at the end of Book 5 as at the end of Psalm 150.
// Batch 9 (reference msg 50451, docs/OBSERVED.md 2026-12-03 batch 9; bead tt-pi3), "Ashkenazic - Spiro", the app path:
//  20. m5-6-eichah-ch1-default.txt  Megillat Eichah, only the Ch. 1 tab ticked, toolbar Play, marks 0–1598
//  21. m5-6-ruth-default.txt        Megillat Ruth (RUT1:1-4:22, one section, its four chapter tabs), toolbar Play,
//      "Ashkenazic - Spiro" (the Ruth-Koheles-ShirHashirim default), marks 0–5572; no repeat after 4:22. HARD gate.
//  12–16 are ratcheted by verse (the Syrian Tehillim melody is unfinished); the ending is gated on its own (NO CODA).
// 1–3, 8, 9, 21 are HARD gates (byte for byte). 6, 7, 10, 11 are full or Play-from calls, ratcheted by verse like 4 and 5. 4 and 5 are Play-from-selection strings (the header, then the call from the
// selected word's first mark, marks not renumbered): they are compared mark by mark with the mark NUMBERS taken
// out, and the number of the first mark is checked on its own. What is left over is a RATCHET with a reason per entry:
// tests/fixtures/golden/m5-gates-known-diffs.json (by verse; an offset entry per file). A new difference fails, and so
// does a listed one that is fixed or changed. Regenerate deliberately with TT_UPDATE_RATCHET=1 and review the diff.
// Rules: docs/M5-GATES.md (B1–B4, A7b, A8–A11, C5, P1–P8, RP1, HS1, K1, W9, N2, C2b).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type Part } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { BOOK_END, endsBook } from '../../src/core/catalog/chapters';
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { CAPTURE_207 } from '../../src/core/speak/generate';
import { playCall, torahFlags, TORAH_FLAGS, type PartFlags, type PlayCall, type PlayStart } from '../../src/core/speak/playFrom';
import { playParts, readingFlags, repeatSections } from '../../src/core/speak/sections';
import { partFlagsFor, playChant } from '../../src/ui/chant';
import type { SedrotOption } from '../../src/core/catalog/sedrot';
import { parseSpeak } from '../../src/core/speak/parse';
import { firstDiff, splitMarks, verseSegments } from '../../src/core/speak/golden';
import { readData, readEvidence } from '../helpers/data';

const speakLine = (f: string) => readEvidence(f).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop() as string;
const RATCHET = path.resolve(__dirname, '../fixtures/golden/m5-gates-known-diffs.json');

const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const reading = (name: string) => sedrot.find((r) => r.name === name)!;
const torah = (name: string) => styles.find((s) => s.type === 'Torah' && s.name === name)!;
const COMMON = torah('Ashkenazic - Common Melody');

const breisheet = tabParts(reading("B'reisheet").options[0]);
const rhOption = reading('Rosh Hashanah').options.find((o) => o.name === 'Shabbat Rosh Hashanah Day 1-Holiday Melody')!;
const vaychi = tabParts(reading('Vaychi').options[0]);
const simchat = reading('Simchat Torah');
const simchatOption = simchat.options.find((o) => o.name === 'Ashkenazim and some Sephardim')!;
// The Simchat Torah tabs: the option's sections, then the reading's Maftir (NUM29:35-30:1), which the capture plays after
// GEN1:1-2:3 (docs/OBSERVED.md batch 7 lists it as a tab). attachMaftirs gives the CYCLE 5 option the CYCLE 0 Maftir
// (bead tt-kmn), so these are exactly the tabs the app shows.
const simchatTabs: Part[] = tabParts(simchatOption);

const psalmOption = sedrot.flatMap((r) => r.options).find((o) => o.type === 'Tehillim' && o.parts.some((p) => p.raw === 'PSA150:1-150:6'))!;
const SYRIAN = chosenStyle(styles, 'Tehillim', undefined)!;
const options = sedrot.flatMap((r) => r.options);
const eichahOption = reading('Megillat Eichah (Lamentations)').options.find((o) => o.type === 'Eichah' && o.parts.length === 2)!;
const SPIRO = chosenStyle(styles, 'Eichah', undefined)!;
const hagadolOption = options.find((o) => o.type === 'Haftarah' && o.name === 'Shabbat HaGadol')!;
const shavuotOption = reading('Shavuot').options.find((o) => o.type === 'Haftarah' && o.parts[0]?.raw === 'HAB2:20-2:20')!;
const psalm146Option = options.find((o) => o.type === 'Tehillim' && o.name === 'Tehillim Chapter 146')!;
const HAFTARAH = chosenStyle(styles, 'Haftarah', undefined)!;
const tehillim = (name: string) => options.find((o) => o.type === 'Tehillim' && o.name === name)!;
const ps41Option = tehillim('Tehillim Chapter 41'), ps72Option = tehillim('Tehillim Chapter 72');
const ps106Option = tehillim('Tehillim Chapter 106'), ps148Option = tehillim('Tehillim Chapter 148');
const book4Option = tehillim('Tehillim Book 4');
const book1Option = tehillim('Tehillim Book 1'), book3Option = tehillim('Tehillim Book 3'), ps119Option = tehillim('Tehillim Chapter 119');
const book2Option = tehillim('Tehillim Book 2'), book5Option = tehillim('Tehillim Book 5');
/** The Eichah tabs as the app shows them: R2 folded into Ch. 5 as `again` (sedrot.ts foldRepeats), as observed. */
const eichahFolded = tabParts(eichahOption);
const ruthOption = reading('Megillat Ruth').options[0];
const RUTH_STYLE = chosenStyle(styles, ruthOption.type, undefined)!;

type Built = { call: PlayCall; parts: ReadingRow[][] };
const build = (tabs: Part[], style: Style, start: ((parts: ReadingRow[][]) => PlayStart) | null, flags?: PartFlags, type = 'Torah'): Built => {
  const parts = tabs.map((t) => expandRange(t.range, db));
  return { call: playCall(parts, start?.(parts) ?? null, style, melodyOptsFor(CAPTURE_207, type), flags ?? torahFlags(tabs.map((t) => t.key), style)), parts };
};
const startAt = (part: number) => (parts: ReadingRow[][]): PlayStart => ({ part, verse: 0, word: 0 });
/** The app path: the played tabs → playParts (repeat sections folded in) → rows → partFlagsFor (src/ui/chant.ts). */
const buildApp = (o: SedrotOption, playing: Part[], style: Style, start: number | null, flags?: (tabs: Part[]) => PartFlags) => {
  const tabs = playParts(playing);
  return build(tabs, style, start === null ? null : startAt(start), (flags ?? ((t) => partFlagsFor(o.type, t, style)!))(tabs), o.type);
};
const ch5 = eichahFolded.findIndex((t) => t.label === 'Ch. 5');

const CASES = {
  binder: () => build(breisheet, torah('Ashkenazic - Binder/Mod 1'), null),
  yerushalmi: () => build(breisheet, torah('Sephardic - Yerushalmi'), null),
  rh: () => build(tabParts(rhOption).slice(0, 1), chosenStyle(styles, 'HiHoliday', undefined)!, null),
  vaychi: (flags?: PartFlags) => build(vaychi, COMMON, startAt(6), flags),
  simchat: (flags?: PartFlags) => build(simchatTabs, COMMON, startAt(5), flags),
  psalm: (flags?: PartFlags, style: Style = SYRIAN) => build(tabParts(psalmOption), style, null, flags ?? readingFlags('Tehillim', tabParts(psalmOption), style), 'Tehillim'),
  eichah: (flags?: (tabs: Part[]) => PartFlags) => buildApp(eichahOption, eichahFolded, SPIRO, ch5, flags),
  hagadol: (flags?: (tabs: Part[]) => PartFlags) => buildApp(hagadolOption, tabParts(hagadolOption), HAFTARAH, null, flags),
  shavuot: (flags?: (tabs: Part[]) => PartFlags) => buildApp(shavuotOption, tabParts(shavuotOption), HAFTARAH, null, flags),
  simchatFull: (flags?: PartFlags) => build(simchatTabs, COMMON, null, flags),
  psalm146: (flags?: PartFlags) => build(tabParts(psalm146Option), SYRIAN, null, flags ?? readingFlags('Tehillim', tabParts(psalm146Option), SYRIAN), 'Tehillim'),
  // batch m506: the app path (every tab ticked, Play from the first verse), the Tehillim default style
  ps41: (flags?: (tabs: Part[]) => PartFlags) => buildApp(ps41Option, tabParts(ps41Option), SYRIAN, null, flags),
  ps72: (flags?: (tabs: Part[]) => PartFlags) => buildApp(ps72Option, tabParts(ps72Option), SYRIAN, null, flags),
  ps106: (flags?: (tabs: Part[]) => PartFlags) => buildApp(ps106Option, tabParts(ps106Option), SYRIAN, null, flags),
  ps148: (flags?: (tabs: Part[]) => PartFlags) => buildApp(ps148Option, tabParts(ps148Option), SYRIAN, null, flags),
  book4: (flags?: (tabs: Part[]) => PartFlags) => buildApp(book4Option, tabParts(book4Option), SYRIAN, null, flags),
  // batch psalms: the same path
  book1: (flags?: (tabs: Part[]) => PartFlags) => buildApp(book1Option, tabParts(book1Option), SYRIAN, null, flags),
  book3: (flags?: (tabs: Part[]) => PartFlags) => buildApp(book3Option, tabParts(book3Option), SYRIAN, null, flags),
  ps119: (flags?: (tabs: Part[]) => PartFlags) => buildApp(ps119Option, tabParts(ps119Option), SYRIAN, null, flags),
  // batch 48: the same path
  book2: (flags?: (tabs: Part[]) => PartFlags) => buildApp(book2Option, tabParts(book2Option), SYRIAN, null, flags),
  book5: (flags?: (tabs: Part[]) => PartFlags) => buildApp(book5Option, tabParts(book5Option), SYRIAN, null, flags),
  // batch 9: Eichah with only the Ch. 1 tab ticked (no repeat: playParts adds R2 only with Ch. 5)
  eichahCh1: (flags?: (tabs: Part[]) => PartFlags) => buildApp(eichahOption, eichahFolded.slice(0, 1), SPIRO, null, flags),
  // batch 9: the whole of Ruth (every chapter tab ticked, toolbar Play)
  ruth: (flags?: (tabs: Part[]) => PartFlags) => buildApp(ruthOption, tabParts(ruthOption), RUTH_STYLE, null, flags),
} as const;
const FILES = {
  binder: 'm5-4-breisheet-binder-mod1.txt', yerushalmi: 'm5-4-breisheet-sephardic-yerushalmi.txt',
  rh: 'm5-5-rh-day1-shabbat-holidaymelody-rishon.txt', vaychi: 'm16-b-vaychi-shvii-from-50_21.txt',
  simchat: 'm16-c-simchat-torah-from-chatan-hatorah-33_27.txt', psalm: 'm5-3-psalm150-default.txt',
  eichah: 'm5-6-eichah-from-ch5.txt', hagadol: 'm408-shabbat-hagadol-haftarah.txt', shavuot: 'm408-shavuot-haftarah-day2.txt',
  simchatFull: 'm461-simchat-torah-from-33_1-full.txt', psalm146: 'm461-psalm146-default.txt',
  ps41: 'm506-ps41.txt', ps72: 'm506-ps72.txt', ps106: 'm506-ps106.txt', ps148: 'm506-ps148.txt', book4: 'm506-book4.txt',
  book1: 'ps-book1.txt', book3: 'ps-book3.txt', ps119: 'ps-psalm119.txt', book2: 'ps-book2.txt', book5: 'ps-book5.txt',
  eichahCh1: 'm5-6-eichah-ch1-default.txt', ruth: 'm5-6-ruth-default.txt',
} as const;

/** The plain (default-flag) build of a case, built once: the whole books are large (ps-book5 18,500 marks). */
const plainCache = new Map<keyof typeof CASES, Built>();
const plain = (n: keyof typeof CASES): Built => {
  if (!plainCache.has(n)) plainCache.set(n, CASES[n]());
  return plainCache.get(n)!;
};

// ---- the ratchet (by verse, mark numbers taken out)

type Known = { ref: string; marks: string; at: number; ours: string; golden: string; differing: number; reason?: string; hypothesis?: string };
type Offset = { ours: number; golden: number; reason?: string; hypothesis?: string };
type Entry = { offset: Offset | null; verses: Known[] };
const body = (g: string) => g.replace(/^\[:index mark \d+\]/, '');
const firstMark = (s: string) => Number(/\[:index mark (\d+)\]/.exec(s)![1]);
/** parseSpeak wants marks from 0: a Play-from string is parsed renumbered from its first mark */
const parseFrom = (s: string) => { const f = firstMark(s); return parseSpeak(s.replace(/\[:index mark (\d+)\]/g, (_m, n) => `[:index mark ${Number(n) - f}]`)); };

/** Our events from the call's first mark, in contiguous verse runs, against the golden's verse segments, in order. */
function verseDiffs(c: PlayCall, golden: string): Known[] {
  const ours = splitMarks(c.text).marks, gold = splitMarks(golden).marks;
  const segs = verseSegments(parseFrom(golden));
  const runs: { ref: string; idx: number[] }[] = [];
  for (let i = c.first; i < c.events.length; i++) {
    const v = c.events[i].verse, ref = `${v.book} ${v.chapter}:${v.verse}${v.coda ? ' coda' : ''}`, last = runs[runs.length - 1];
    if (last && last.ref === ref) last.idx.push(i - c.first); else runs.push({ ref, idx: [i - c.first] });
  }
  const g0 = firstMark(golden);
  const out: Known[] = [];
  for (let k = 0; k < Math.max(segs.length, runs.length); k++) {
    const s = segs[k], r = runs[k] ?? { ref: '—', idx: [] };
    const n = s ? s.last - s.first + 1 : 0;
    let at = -1, differing = 0;
    for (let j = 0; j < Math.max(n, r.idx.length); j++) {
      const a = r.idx[j] !== undefined ? body(ours[r.idx[j]]) : '—', b = j < n ? body(gold[s.first + j]) : '—';
      if (a !== b) { differing++; if (at < 0) at = j; }
    }
    if (differing) out.push({ ref: r.ref, marks: s ? `golden ${s.first + g0}–${s.last + g0} (${n}), ours ${r.idx.length}` : `golden —, ours ${r.idx.length}`, at,
      ours: r.idx[at] !== undefined ? body(ours[r.idx[at]]) : '—', golden: s && at < n ? body(gold[s.first + at]) : '—', differing });
  }
  return out;
}
const key = (d: Known) => `${d.ref}|${d.marks}|${d.at}|${d.ours}|${d.golden}|${d.differing}`;
const offsetOf = (c: PlayCall, golden: string): Offset | null => (firstMark(golden) === c.first ? null : { ours: c.first, golden: firstMark(golden) });

const loadRatchet = (): Record<string, Entry> => (fs.existsSync(RATCHET) ? JSON.parse(fs.readFileSync(RATCHET, 'utf8')) : {});
const RATCHETED = ['vaychi', 'simchat', 'psalm', 'eichah', 'simchatFull', 'psalm146', 'ps41', 'ps72', 'ps106', 'ps148', 'book4', 'book1', 'book3', 'ps119', 'eichahCh1', 'book2', 'book5'] as const;
if (process.env.TT_UPDATE_RATCHET) {
  const old = loadRatchet(), next: Record<string, Entry> = {};
  for (const name of RATCHETED) {
    const g = speakLine(FILES[name]), c = CASES[name]().call, o = old[FILES[name]];
    const keep = (d: Known) => { const x = o?.verses.find((k) => k.ref === d.ref); return x ? { ...d, reason: x.reason, hypothesis: x.hypothesis } : d; };
    const off = offsetOf(c, g);
    next[FILES[name]] = { offset: off && { ...off, reason: o?.offset?.reason, hypothesis: o?.offset?.hypothesis }, verses: verseDiffs(c, g).map(keep) };
  }
  fs.writeFileSync(RATCHET, JSON.stringify(next, null, 2) + '\n');
}

// ---- positive controls

it('positive control: each golden parses, has the 207 header, and the cases are the calls described', () => {
  const marks = (f: string) => parseFrom(speakLine(f));
  expect([marks(FILES.binder).length, marks(FILES.yerushalmi).length, marks(FILES.rh).length]).toEqual([7624, 9256, 214]);
  expect([firstMark(speakLine(FILES.vaychi)), marks(FILES.vaychi).length]).toEqual([4351, 617]);
  expect([firstMark(speakLine(FILES.simchat)), marks(FILES.simchat).length]).toEqual([1186, 3012]);
  const head = splitMarks(speakLine(FILES.binder)).head;
  for (const f of Object.values(FILES)) expect(splitMarks(speakLine(f)).head).toBe(head);
  expect(breisheet.map((t) => t.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
  expect(vaychi.map((t) => t.raw)).toEqual(['GEN47:28-48:9', 'GEN48:10-48:16', 'GEN48:17-48:22', 'GEN49:1-49:18', 'GEN49:19-49:26',
    'GEN49:27-50:20', 'GEN50:21-50:26', 'GEN50:23-50:26']);
  // sedrot names the Simchat Torah sections CHATANHATORAH and CHATANBEREISHEETBARA
  expect(simchatTabs.map((t) => `${t.key} ${t.raw}`)).toEqual(['KOHEN DEU33:1-33:7', 'LEVI DEU33:8-33:12', 'SHLISHI DEU33:13-33:17',
    'REVII DEU33:18-33:21', 'CHAMISHI DEU33:22-33:26', 'CHATANHATORAH DEU33:27-34:12', 'CHATANBEREISHEETBARA GEN1:1-2:3', 'MAFTIR NUM29:35-30:1']);
  expect(tabParts(rhOption)[0].raw).toBe('GEN21:1-21:4');
  expect(chosenStyle(styles, 'HiHoliday', undefined)!.name).toBe('Ashkenazic - Binder Hi Holiday (Mod)');
  expect([SYRIAN.name, tabParts(psalmOption).map((t) => t.raw).join(), firstMark(speakLine(FILES.psalm)), marks(FILES.psalm).length])
    .toEqual(['Sephardic - Syrian', 'PSA150:1-150:6', 0, 148]);
  // the start words: W:/(AT.FH (50:21) and M:(ONFH (33:27), each its part's first word
  const v = CASES.vaychi(), s = CASES.simchat();
  expect([v.parts[6][0].text.split(' ')[0], s.parts[5][0].text.split(' ')[0]]).toEqual(['W:/(AT.FH03', 'M:(ON/FH03?']);
  // batch 10
  expect([firstMark(speakLine(FILES.eichah)), marks(FILES.eichah).length]).toEqual([5786, 642]);
  expect([FILES.hagadol, FILES.shavuot, FILES.simchatFull, FILES.psalm146].map((f) => [firstMark(speakLine(f)), marks(f).length]))
    .toEqual([[0, 1288], [0, 826], [0, 4198], [0, 318]]);
  // batch m506
  expect(M506.map((n) => [firstMark(speakLine(FILES[n])), marks(FILES[n]).length])).toEqual([[0, 430], [0, 577], [0, 1286], [0, 376], [0, 8730]]);
  expect([ps41Option, ps72Option, ps106Option, ps148Option, book4Option].map((o) => o.parts.map((p) => p.raw).join())).toEqual(
    ['PSA41:1-41:14', 'PSA72:1-72:20', 'PSA106:1-106:48', 'PSA148:1-148:14', 'PSA90:1-106:48']);
  const b4 = tabParts(book4Option);
  expect([b4.length, b4[0].label, b4[16].label, playParts(b4).length]).toEqual([17, 'Ch. 90', 'Ch. 106', 17]);
  // batch psalms: first mark and mark count (README.txt: 18,681 / 10,010 / 3,976 index marks), the options' ranges, the tabs
  expect(PSALMS.map((n) => [firstMark(speakLine(FILES[n])), marks(FILES[n]).length])).toEqual([[0, 18681], [0, 10010], [0, 3976]]);
  expect([book1Option, book3Option, ps119Option].map((o) => o.parts.map((p) => p.raw).join())).toEqual(['PSA1:1-40:18', 'PSA73:1-89:53', 'PSA119:1-119:176']);
  expect([book1Option, book3Option, ps119Option].map((o) => tabParts(o).length)).toEqual([40, 17, 1]);
  // batch 48: README.txt 15,062 / 18,500 index marks; Book 2 starts at Psalm 41 (32 tabs), Book 5 has 44
  expect([firstMark(speakLine(FILES.book2)), marks(FILES.book2).length, firstMark(speakLine(FILES.book5)), marks(FILES.book5).length])
    .toEqual([0, 15062, 0, 18500]);
  expect([book2Option, book5Option].map((o) => o.parts.map((p) => p.raw).join())).toEqual(['PSA41:1-72:20', 'PSA107:1-150:6']);
  expect([book2Option, book5Option].map((o) => tabParts(o).map((t) => t.label)).map((l) => [l.length, l[0], l[l.length - 1]]))
    .toEqual([[32, 'Ch. 41', 'Ch. 72'], [44, 'Ch. 107', 'Ch. 150']]);
  expect([SPIRO.name, HAFTARAH.name]).toEqual(['Ashkenazic - Spiro', 'Ashkenazic - Common Melody']);
  // batch 9: Eichah Ch. 1 alone (marks 0–1598), the copy is the reference's file (sha256 pinned)
  expect([firstMark(speakLine(FILES.eichahCh1)), marks(FILES.eichahCh1).length]).toEqual([0, 1599]);
  expect(createHash('sha256').update(readEvidence(FILES.eichahCh1)).digest('hex')).toBe('cef1b8fce112a152c1052c6748b3c9ef73852cdf7c5c44f339c2455155fc8778');
  expect(eichahOption.parts.map((p) => p.raw)).toEqual(['LAM1:1-5:22', 'LAM5:21-5:21']);
  // batch 9: Ruth, the whole book (marks 0–5572), one section shown as four chapter tabs, no repeat; the reference's file
  expect([firstMark(speakLine(FILES.ruth)), marks(FILES.ruth).length]).toEqual([0, 5573]);
  expect(createHash('sha256').update(readEvidence(FILES.ruth)).digest('hex')).toBe('25e0180f221e465cbeb720e052269838e75e18d5f381a9b68fe8e8c5742b6ea0');
  expect([ruthOption.type, ruthOption.parts.map((p) => p.raw).join(), RUTH_STYLE.name]).toEqual(['Ruth-Koheles-ShirHashirim', 'RUT1:1-4:22', 'Ashkenazic - Spiro']);
  expect(playParts(tabParts(ruthOption)).map((t) => t.label)).toEqual(['Ch. 1', 'Ch. 2', 'Ch. 3', 'Ch. 4']);
  expect(hagadolOption.parts.map((p) => p.raw)).toEqual(['MAL3:4-3:24', 'MAL3:23-3:23']);
  expect(shavuotOption.parts.map((p) => p.raw)).toEqual(['HAB2:20-2:20', 'HAB3:1-3:19']);
  expect(tabParts(psalm146Option).map((t) => t.raw)).toEqual(['PSA146:1-146:10']);
  // repeat sections: Eichah's and HaGadol's R2, not Shavuot's
  expect([eichahOption, hagadolOption, shavuotOption].map((o) => repeatSections(o).map((p) => p.raw))).toEqual([['LAM5:21-5:21'], ['MAL3:23-3:23'], []]);
  // the app path folds the repeat in after Ch. 5 (the tab list shown with or without an R2 tab of its own)
  expect(eichahFolded.map((t) => t.key)).toEqual(['R1', 'R1.2', 'R1.3', 'R1.4', 'R1.5']); // no R2 tab: it rides on Ch. 5
  expect(eichahFolded[4].again?.raw).toBe('LAM5:21-5:21');
  const folded = playParts(eichahFolded).map((t) => `${t.key} ${t.range.from.ch}:${t.range.from.v}-${t.range.to.ch}:${t.range.to.v} ${t.shownAs ?? ''}`);
  expect(folded).toEqual(['R1 1:1-1:22 ', 'R1.2 2:1-2:22 ', 'R1.3 3:1-3:66 ', 'R1.4 4:1-4:22 ', 'R1.5 5:1-5:22 ', 'R2 5:21-5:21 R1.5']);
  expect(playParts(eichahFolded.slice(0, 1)).map((t) => t.key)).toEqual(['R1']); // Ch. 1 alone: no repeat
  expect(playParts(tabParts(hagadolOption)).map((t) => t.key)).toEqual(['R1', 'R2']); // a repeat with its own tab stays
});

it('Play from a word of the folded repeat (Eichah 5:21 again, word key nMain + 0): the call from that word = the golden from mark 6394', () => {
  const tabs = playParts(eichahFolded);
  const rep = tabs.findIndex((t) => t.shownAs === 'R1.5');
  const c = build(tabs, SPIRO, startAt(rep), partFlagsFor('Eichah', tabs, SPIRO), 'Eichah').call;
  const g = speakLine(FILES.eichah), off = 0; // R-PREFIX-LAM settled: Lam 1:12 (W6e) and Lam 4:3 (W6f, reference b12)
  expect(c.first + off).toBe(6394);
  const renum = c.text.replace(/\[:index mark (\d+)\]/g, (_m, n) => `[:index mark ${Number(n) + off}]`);
  const tail = splitMarks(g).head + g.slice(g.indexOf('[:index mark 6394]'));
  expect(firstDiff(renum, tail)?.report ?? null).toBeNull();
  // playChant (the app's call) with start part 1 gives the same string from the same mark
  const rows = tabs.slice(4).map((t) => expandRange(t.range, db));
  const pc = playChant(rows, { part: 1, verse: 0, word: 0 }, SPIRO, melodyOptsFor({}, 'Eichah'), partFlagsFor('Eichah', tabs.slice(4), SPIRO));
  expect(pc.marks.get(pc.first)).toMatchObject({ part: 1, verse: 0, word: 0 });
  expect(splitMarks(pc.text).marks.map((m) => m.replace(/^\[:index mark \d+\]/, '')))
    .toEqual(splitMarks(g).marks.slice(6394 - 5786).map((m) => m.replace(/^\[:index mark \d+\]/, '')));
});

it('P8 data: the only empty row in Psalms is psa 150:7, the end-of-book row (every book has one; Psalm 106 has none)', () => {
  const empties = db.rows.filter((r) => !r.text.trim());
  expect(empties.filter((r) => r.book === 'psa').map((r) => `${r.chapter}:${r.verse}`)).toEqual(['150:7']);
  for (const [b, ch, v] of [['deu', 34, 13], ['gen', 51, 1], ['lam', 5, 23]] as const) expect(empties.some((r) => r.book === b && r.chapter === ch && r.verse === v)).toBe(true);
  expect(db.verse('psa', 106, 49)).toBeUndefined();
  expect(db.verse('psa', 146, 10)!.text.trim().split(' ').pop()).toBe(db.verse('psa', 150, 6)!.text.trim().split(' ').pop());
});

it('BOOK_END is the last real verse of each book of the Torah in readings.jsonl', () => {
  for (const [book, end] of Object.entries(BOOK_END)) {
    const last = db.verse(book, end.ch, end.v);
    expect(last?.text.trim(), `${book} ${end.ch}:${end.v}`).toBeTruthy();
    expect(db.verse(book, end.ch, end.v + 1)?.text.trim() || '', `${book} after ${end.ch}:${end.v}`).toBe('');
    expect(db.verse(book, end.ch + 1, 1)?.text.trim() || '', `${book} ${end.ch + 1}:1`).toBe('');
    expect(endsBook(book, end.ch, end.v)).toBe(true);
  }
  expect(endsBook('gen', 50, 25)).toBe(false);
});

// ---- hard gates

describe('HARD GATE: byte for byte', () => {
  for (const name of ['binder', 'yerushalmi', 'rh', 'hagadol', 'shavuot', 'ruth'] as const) it(`${name} = ${FILES[name]}`, () => {
    const ours = CASES[name]().call.text, golden = speakLine(FILES[name]);
    expect(firstDiff(ours, golden)?.report ?? null).toBeNull();
    expect(ours === golden).toBe(true);
  });
});

// ---- ratchets (4, 5)

describe('RATCHET: Play from a selected word at a book end; Psalms 150 and 146; Eichah Ch. 5; Simchat Torah full (m5-gates-known-diffs.json)', () => {
  const known = loadRatchet();
  for (const name of RATCHETED) describe(name, () => {
    const g = speakLine(FILES[name]), c = plain(name).call, k = known[FILES[name]] ?? { offset: null, verses: [] };
    it('header equal; every known entry has a reason and an R-* hypothesis', () => {
      expect(splitMarks(c.text).head).toBe(splitMarks(g).head);
      for (const d of [...k.verses, ...(k.offset ? [k.offset] : [])]) expect(d.reason && /^R-/.test(d.hypothesis ?? ''), JSON.stringify(d)).toBeTruthy();
    });
    it('the first mark number: equal, or the known offset', () => {
      const got = offsetOf(c, g);
      expect(got && { ours: got.ours, golden: got.golden }).toEqual(k.offset && { ours: k.offset.ours, golden: k.offset.golden });
    });
    it('the verses that differ (mark numbers taken out) are exactly the known list', () => {
      const got = verseDiffs(c, g);
      const fresh = got.filter((d) => !k.verses.some((x) => key(x) === key(d)));
      const fixed = k.verses.filter((x) => !got.some((d) => key(x) === key(d)));
      expect(fresh, `NEW ${name} mismatches`).toEqual([]);
      expect(fixed.map(key), `FIXED or CHANGED: update m5-gates-known-diffs.json`).toEqual([]);
    });
    it('with the known offset put back and no known verse, the string is byte-identical', () => {
      if (k.verses.length) return;
      const d = k.offset ? k.offset.golden - k.offset.ours : 0;
      const renum = c.text.replace(/\[:index mark (\d+)\]/g, (_m, n) => `[:index mark ${Number(n) + d}]`);
      expect(firstDiff(renum, g)?.report ?? null).toBeNull();
    });
  });
});

// ---- batch m506: NO CODA (P8 is Psalm 150 only)

const M506 = ['ps41', 'ps72', 'ps106', 'ps148', 'book4'] as const;
const PSALMS = ['book1', 'book3', 'ps119'] as const;
/** The number of verses the call reads (the rows of its parts). */
const versesOf = (b: Built) => b.parts.reduce((n, p) => n + p.length, 0);
/** The golden's verse segments (each ends on a '.' note and its rest): a coda is a segment of its own. */
const goldenSegs = (f: string) => verseSegments(parseFrom(speakLine(f))).length;
const codaCounts = (b: Built, f: string) => ({
  verses: versesOf(b), golden: goldenSegs(f), ours: verseSegments(parseSpeak(b.call.text)).length,
  codaEvents: b.call.events.filter((e) => e.verse.coda).length,
});
/** The call's closing: the last '.' note (the last verse's last syllable) and what follows it, pitch taken out (Psalm
 *  41's closing note is ratcheted on pitch: 165 Hz ours, 147 golden). A coda would follow it as a verse of its own. */
const closing = (s: string) => {
  const m = splitMarks(s).marks;
  return m.slice(m.length - 1 - [...m].reverse().findIndex((x) => /\.\]$/.test(x))).map((x) => body(x).replace(/<(\d+),\d+>/g, '<$1,>'));
};

describe('NO CODA: a psalm that ends a book (41, 72, 106) or ends in halleluyah (106, 148) has no coda, nor has Book 4', () => {
  it('positive control: Psalm 150 HAS one (7 golden segments for 6 verses; our call ends with a coda verse)', () => {
    expect(codaCounts(CASES.psalm(), FILES.psalm)).toEqual({ verses: 6, golden: 7, ours: 7, codaEvents: 5 });
  });
  for (const name of M506) it(`${name}: verse segments, golden and ours = verses read; no coda event; the closing marks equal`, () => {
    const b = CASES[name](), g = speakLine(FILES[name]), v = versesOf(b);
    expect(codaCounts(b, FILES[name])).toEqual({ verses: v, golden: v, ours: v, codaEvents: 0 });
    const last = b.parts[b.parts.length - 1], end = last[last.length - 1];
    expect(b.call.events[b.call.events.length - 1].verse).toMatchObject({ book: 'psa', chapter: end.chapter, verse: end.verse });
    expect(closing(g)).toHaveLength(2);
    expect(closing(b.call.text)).toEqual(closing(g));
    expect(g.endsWith('[JH<1304,>-]  [JH]')).toBe(true);
  });
  // Batch 5 (bead tt-ra6, reference msg 50921) re-captured four of them in a later session: speak/b5/b5-psalm106.txt,
  // b5-book4.txt, b5-psalm148.txt, b5-psalm41.txt. Their SHA256SUMS (pinned here) are the m506 copies' byte for byte, so
  // these gates already cover them, and the original's strings are repeatable across sessions.
  it('batch 5 re-captures (tt-ra6) are the m506 strings byte for byte', () => {
    const B5: Record<string, string> = {
      'm506-ps106.txt': '62a5f60d255272ddb04bffb4f7e8627bbce5245c1a5bc129d9e02097483ed268', // b5-psalm106.txt
      'm506-book4.txt': 'f4e4209a2598ab796073867cce5c61caff7cb4f12aa1df33f41a9f6dbe090a15', // b5-book4.txt
      'm506-ps148.txt': 'ca0235debe066eb0223182c244de55843e050576039aebf4a4e472b802ee2c16', // b5-psalm148.txt
      'm506-ps41.txt': 'f14145c9fbf6e2879d0e7f45a72a21cd9f91dc5b61a5f95887d04a6070e27637', // b5-psalm41.txt
    };
    for (const [f, sha] of Object.entries(B5)) expect(createHash('sha256').update(readEvidence(f)).digest('hex'), f).toBe(sha);
  });
});

// Batch 48: Book 2 (Psalm 41 again, then 42–72) ends on 72:20 with no coda; Book 5 ends with Psalm 150's coda (P8).
describe('batch 48: the ends of Books 2 and 5', () => {
  it('Book 2: 509 verses (Psalm 41 read again), 509 golden segments and ours, no coda; the closing marks equal', () => {
    const b = plain('book2'), g = speakLine(FILES.book2);
    expect(codaCounts(b, FILES.book2)).toEqual({ verses: 509, golden: 509, ours: 509, codaEvents: 0 });
    expect(b.parts[0][0]).toMatchObject({ chapter: 41, verse: 1 });
    expect(closing(b.call.text)).toEqual(closing(g));
  });
  it('Book 5: 704 verses and the coda (705 segments, golden and ours), as Psalm 150 alone', () => {
    const b = plain('book5');
    expect(codaCounts(b, FILES.book5)).toEqual({ verses: 704, golden: 705, ours: 705, codaEvents: 5 });
  });
});

// Batch 48 rules (docs/OBSERVED.md 2026-12-08): each rule's deciding verses are exact in the books (golden = ours, mark
// numbers taken out), and were ratchet diffs without it (reds: docs/OBSERVED.md). The verse diffs are the ratchet's.
describe('batch 48: the rules\' deciding verses are exact', () => {
  const RULES: [string, (typeof RATCHETED)[number], string[]][] = [
    ['R-ILLUY-SECONDARY (stress.ts S4o)', 'book2', ['psa 42:6', 'psa 42:12', 'psa 43:5', 'psa 45:5']],
    ['R-AZLA-LEGARMEH (units.ts)', 'book5', ['psa 117:2', 'psa 137:1', 'psa 143:3']],
    ['R-TZINNORIT-HEAD (units.ts)', 'book2', ['psa 66:20']],
    ['R-TZINNORIT-HEAD (units.ts)', 'book1', ['psa 31:22']],
    ['R-PESIK-AFTER (units.ts, context.ts)', 'book2', ['psa 58:7', 'psa 61:9', 'psa 66:18']],
    ['R-OLEH-AFTER (stress.ts S4p)', 'book2', ['psa 53:5']],
    ['R-DECHI-75-OWN (stress.ts S2d)', 'book2', ['psa 44:27']],
    ['R-REVIA-KATON-GALGAL (events.ts oleHNext)', 'book2', ['psa 44:4']],
    ['R-CHATEF-SEGOL (syllabify.ts V3c)', 'book5', ['psa 144:15']],
    // b36's rules, re-attested in Book 2 (the same words as b36, but 58:9 is new: R-MUGRASH-LETTER's singing)
    ['R-MUGRASH-LETTER, R-QAMATS-BGDKPT, R-SHEWA-SUFFIX, R-SILLUQ-95, R-MAQAF-SPACE', 'book2', ['psa 58:9', 'psa 49:12', 'psa 63:4', 'psa 68:10', 'psa 68:13']],
  ];
  for (const [rule, name, refs] of RULES) it(`${rule}: ${refs.join(', ')} (${FILES[name]})`, () => {
    const got = new Set(verseDiffs(plain(name).call, speakLine(FILES[name])).map((d) => d.ref));
    const verses = new Set(plain(name).parts.flat().map((r) => `psa ${r.chapter}:${r.verse}`));
    for (const ref of refs) {
      expect(verses.has(ref), `${ref} is read`).toBe(true); // positive control: the verse is in the book
      expect(got.has(ref), `${ref} differs`).toBe(false);
    }
  });
});

// The batch psalms copies are the reference's files byte for byte (tt-handoff/speak/psalms/SHA256SUMS, pinned here).
it('batch psalms: the golden copies are the door\'s captures (SHA256SUMS)', () => {
  const PS: Record<string, string> = {
    'ps-book1.txt': 'be83dd5be136c180132863b0d0996229715568ddcd20f4f6cc8206fde0a6dee0',
    'ps-book3.txt': '8b525573f0f165522765dd5a99b19270e46cc6b53f94d64a81d825f84d8749c1',
    'ps-psalm119.txt': '1db1a31bbcf2fb9251bde371486c7cd4429f4b5172889cbecd6a4fc4aee54aa1',
    'ps-book2.txt': '4e2c17fec785c8ffbf58b78257d7c1d4a9cd6166e7e87ec0a351e4df4fe4a804', // batch 48
    'ps-book5.txt': '690bd409f9662e3410f63c3d749ffd01404d44c88e9d6153c5b5f48dbbb60a2d',
  };
  for (const [f, sha] of Object.entries(PS)) expect(createHash('sha256').update(readEvidence(f)).digest('hex'), f).toBe(sha);
});

// ---- red checks

describe('the gates go red (they can fail, where expected)', () => {
  const fresh = (name: (typeof RATCHETED)[number], c: PlayCall) => {
    const k = loadRatchet()[FILES[name]];
    return verseDiffs(c, speakLine(FILES[name])).filter((d) => !k.verses.some((x) => key(x) === key(d))).map((d) => d.ref);
  };
  const noBook: PartFlags = (i, rows) => ({ endOfAliyah: true });
  it('red (a): binder against the Common Melody string → FAIL at mark 0 (b\'-, 207 vs 233 Hz)', () => {
    const c = build(breisheet, COMMON, null).call;
    expect(firstDiff(c.text, speakLine(FILES.binder))?.mark).toBe(0);
  });
  it('red (b): Yerushalmi without TRUNCATE_EXTRA_UPBEATS (A8) → FAIL at mark 46 (1:2 W:/BO80HW.)', () => {
    const s = torah('Sephardic - Yerushalmi');
    const c = build(breisheet, { ...s, flags: { ...s.flags, TRUNCATE_EXTRA_UPBEATS: 'FALSE' } }, null).call;
    expect(firstDiff(c.text, speakLine(FILES.yerushalmi))?.mark).toBe(46);
  });
  it('red (c): Yerushalmi with ADJUST_HIGH_MILEIL_LAST_NOTE on (no A9) → FAIL at mark 50 (the rising g of 1:2 BO-HU)', () => {
    const s = torah('Sephardic - Yerushalmi');
    const c = build(breisheet, { ...s, flags: { ...s.flags, ADJUST_HIGH_MILEIL_LAST_NOTE: 'TRUE' } }, null).call;
    expect(firstDiff(c.text, speakLine(FILES.yerushalmi))?.mark).toBe(50);
  });
  it('red (d): Rosh Hashanah with no END_OF_ALIYAH → FAIL in 21:4', () => {
    const c = build(tabParts(rhOption).slice(0, 1), chosenStyle(styles, 'HiHoliday', undefined)!, null, () => ({})).call;
    const d = firstDiff(c.text, speakLine(FILES.rh));
    expect(d).not.toBeNull();
    expect(c.events[d!.mark as number].verse.verse).toBe(4);
  });
  it('red (e): Vaychi with no END_OF_BOOK (B1) → new diffs at both 50:26 (Sh\'vi\'i and Maftir)', () => {
    expect(fresh('vaychi', CASES.vaychi(noBook).call)).toEqual(['gen 50:26', 'gen 50:26']);
  });
  it('red (f): Simchat Torah with no END_OF_BOOK → new diffs at Deut 34:12 (B1) and Gen 1:1 (B2)', () => {
    const f = torahFlags(simchatTabs.map((t) => t.key), COMMON);
    expect(fresh('simchat', CASES.simchat((i, rows) => ({ ...f(i, rows), endOfBook: false })).call)).toEqual(['deu 34:12', 'gen 1:1']);
  });
  it('red (g): Simchat Torah with no IN_CREATION_DAY (B3) → new diffs at the six creation-day verses', () => {
    expect(fresh('simchat', CASES.simchat(TORAH_FLAGS).call)).toEqual(['gen 1:5', 'gen 1:8', 'gen 1:13', 'gen 1:19', 'gen 1:23', 'gen 1:31']);
  });
  it('red (h): Psalm 150 with the Torah rests (no P5) → new diffs in every verse', () => {
    const c = build(tabParts(psalmOption), SYRIAN, null, readingFlags('Tehillim', tabParts(psalmOption), SYRIAN), 'Torah').call;
    expect(fresh('psalm', c)).toEqual(['psa 150:1', 'psa 150:2', 'psa 150:3', 'psa 150:4', 'psa 150:5', 'psa 150:6', 'psa 150:6 coda']);
  });
  const noRepeat = (type: string, style: Style) => (tabs: Part[]): PartFlags => {
    const plain = readingFlags(type, tabs.map((t) => ({ ...t, key: 'X' })), style); // no R keys: RP1 cannot fire
    return type === 'Haftarah' ? TORAH_FLAGS : plain;
  };
  it('red (i): Eichah without RP1 (the closing cadence stays on 5:22) → new diffs at 5:22 and the repeated 5:21', () => {
    expect(fresh('eichah', CASES.eichah(noRepeat('Eichah', SPIRO)).call)).toEqual(['lam 5:22', 'lam 5:21']);
  });
  it('red (j): Eichah played from the folded tabs WITHOUT playParts → the call ends at 5:22 (no repeat)', () => {
    const tabs = eichahFolded.map(({ again, ...t }) => t);
    const c = build(tabs, SPIRO, startAt(ch5), partFlagsFor('Eichah', tabs, SPIRO), 'Eichah').call;
    expect(fresh('eichah', c)).toEqual(['lam 5:22', '—']);
  });
  it('red (k): Shabbat HaGadol with END_OF_ALIYAH on both sections (no RP1/HS1) → FAIL in 3:24 (golden mark 1219)', () => {
    const c = CASES.hagadol(noRepeat('Haftarah', HAFTARAH)).call;
    const d = firstDiff(c.text, speakLine(FILES.hagadol));
    expect(d?.mark).toBe(1219);
    expect(c.events[d!.mark as number].verse).toMatchObject({ chapter: 3, verse: 24 });
  });
  it('red (l): Shavuot Day 2 with END_OF_ALIYAH on Section 1 (no HS1) → FAIL at mark 11 (2:20 MI-PA-NAV)', () => {
    expect(firstDiff(CASES.shavuot(() => TORAH_FLAGS).call.text, speakLine(FILES.shavuot))?.mark).toBe(11);
  });
  it('red (m): Psalm 150 without the coda (no P8) → the coda goes missing', () => {
    const f = readingFlags('Tehillim', tabParts(psalmOption), SYRIAN);
    expect(fresh('psalm', CASES.psalm((i, rows) => ({ ...f(i, rows), coda: false })).call)).toEqual(['psa 150:6', '—']);
  });
  it('red (n): Psalm 146 WITH a coda → a new diff after 146:10', () => {
    const f = readingFlags('Tehillim', tabParts(psalm146Option), SYRIAN);
    expect(fresh('psalm146', CASES.psalm146((i, rows) => ({ ...f(i, rows), coda: true })).call)).toEqual(['psa 146:10', 'psa 146:10 coda']);
  });
  const withCoda = (tabs: Part[]): PartFlags => {
    const f = partFlagsFor('Tehillim', tabs, SYRIAN)!;
    return (i, rows) => ({ ...f(i, rows), coda: i === tabs.length - 1 });
  };
  it('red (p): Psalm 148 and Book 4 WITH a coda (P8 widened) → a new diff after the last verse, and the NO CODA gate fails', () => {
    expect(fresh('ps148', CASES.ps148(withCoda).call)).toEqual(['psa 148:14', 'psa 148:14 coda']);
    const b = CASES.book4(withCoda);
    // 106:48 (exact since R-PESIK-WORD) goes red with the coda too: its closing marks are followed by a coda verse
    expect(fresh('book4', b.call)).toEqual(['psa 106:48', 'psa 106:48 coda']);
    // the NO CODA gate's counts go red: one verse segment more than the verses read (and than the golden), coda events
    expect(codaCounts(b, FILES.book4)).toMatchObject({ verses: 323, golden: 323, ours: 324 });
    expect(codaCounts(b, FILES.book4).codaEvents).toBeGreaterThan(0);
  });
  it('red (q): Psalm 148 with the Torah melody options (a wrong option) → new diffs', () => {
    const tabs = tabParts(ps148Option);
    const c = build(tabs, SYRIAN, null, partFlagsFor('Tehillim', tabs, SYRIAN), 'Torah').call;
    expect(fresh('ps148', c).length).toBeGreaterThan(0);
  });
  it('red (r): Ruth in its other style, "Ashkenazic - Rosowsky/JTS" (not the default) → FAIL', () => {
    const jts = styles.find((s) => s.type === ruthOption.type && s.name === 'Ashkenazic - Rosowsky/JTS')!;
    expect(firstDiff(CASES.ruth((t) => partFlagsFor(ruthOption.type, t, jts)!).call.text, speakLine(FILES.ruth))).toBeNull(); // the flags alone: green
    const tabs = playParts(tabParts(ruthOption));
    const c = build(tabs, jts, null, partFlagsFor(ruthOption.type, tabs, jts), ruthOption.type).call;
    expect(firstDiff(c.text, speakLine(FILES.ruth))).not.toBeNull();
  });
  it('red (o): Simchat Torah full with no END_OF_BOOK → new diffs at Deut 34:12 and Gen 1:1', () => {
    const f = torahFlags(simchatTabs.map((t) => t.key), COMMON);
    expect(fresh('simchatFull', CASES.simchatFull((i, rows) => ({ ...f(i, rows), endOfBook: false })).call)).toEqual(['deu 34:12', 'gen 1:1']);
  });
});
