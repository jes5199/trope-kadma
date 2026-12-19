// Bead tt-1vl: Torah words that show in the Hebrew pane but get no melody notes (Common Melody / Torah, Gen–Deut chapter
// by chapter). At the bead's filing (2aeb7d5) 31 lettered words had none, in four groups:
//   A  a verse-final word whose silluq is written 95 (gen 41:9, exo 7:23, lev 21:18): now S3 (units.ts wordUnits),
//      byte-gated on Ps 95:9 / 148:12 (m506); the Torah words are UNVERIFIED (reference request js-verification-batch-2).
//   B  the Decalogue's `00]L` verse ends inside a row (exo 20:13, deu 5:17, 3 words each): now S5, byte-gated on
//      Deut 5:17 (m663-4, marks 4997–) and Ex 20:2–4 (m553c-custom-torahfull).
//   C  a read prefix before a maqaf and a ketiv (`(AL-*CAW.F)RO/W **CAW.F)RF73/YW`, 20 words): K1/K2 sing the prefix
//      as the qere's lent syllables, byte-gated on Ex 21:8 (m671-1), Deut 33:9 (m461) and 1Sa 20:38 (m663-2). The
//      prefix word itself carries no notes. Reference batch 2 (msg 50819, Gen 33:4, gated in speak-b2.test.ts): the prefix is
//      a stop of its own (empty trope, no box: readerPlay.ts isReadPrefix), the qere's lent notes are flagged `lent`
//      (a Play from the qere leaves them out; the staff's box on the qere starts after them).
//   D  the inverted nun (num 10:35, 10:36 `N]8`): no letters, nothing to sing here (no call start). Reference b180 1: at a
//      reading's start (10:35, the first verse of a speak() call) it is sung, R-INVNUN-LEAD (units.ts joinInvertedNun).
// Pure ketivs (`*…` before their qere, 55 words) are not read (K3 keeps an accent's rest) and are not counted.
// This sweep pins the set: any other word losing its notes turns it red.
import { parseReadings } from '../../src/core/readings';
import { melodyFor } from '../../src/core/melody/events';
import { prepareVerses } from '../../src/core/melody/units';
import { readData } from '../helpers/data';
import { renderVerse } from '../../src/core/notation/render';
import { isReadPrefix } from '../../src/ui/readerPlay';
import { commonMelody } from '../helpers/melody';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import type { MelodyTrace } from '../../src/core/melody/events';

type Tok = { t: string; kind?: string };
const lettered = (toks: Tok[]) => toks.some((t) => t.t === 'letter');
const ketivAt = (toks: Tok[]) => toks.findIndex((t) => t.t === 'kq' && t.kind === 'ketiv');

it('Torah: the only lettered words without notes are ketivs and K1 read prefixes, whose syllables the qere sings', () => {
  const db = parseReadings(readData('readings.jsonl'));
  let words = 0, sung = 0, pureKetiv = 0;
  const prefixes: string[] = [], other: string[] = [], lentMissing: string[] = [], nuns: string[] = [], notStop: string[] = [];
  const formerlyDropped = new Map<string, string[]>(); // A and B: word → its notes' tropes
  const AB = ['gen 41:9 w8', 'exo 7:23 w6', 'lev 21:18 w13', 'exo 20:13 w1', 'exo 20:13 w4', 'exo 20:13 w7',
    'deu 5:17 w1', 'deu 5:17 w4', 'deu 5:17 w7'];
  for (const b of ['gen', 'exo', 'lev', 'num', 'deu']) for (const ch of db.chapters(b)) {
    const rows = db.chapterVerses(b, ch);
    const ev = melodyFor(rows, commonMelody(), { voiceAdj: 0 });
    const notes = new Map<string, Array<{ syl: number; trope: string; lent: boolean }>>();
    for (const e of ev) if (e.kind === 'note') {
      const k = `${e.verse.verse}|${e.word}`;
      if (!notes.has(k)) notes.set(k, []);
      notes.get(k)!.push({ syl: e.syl, trope: e.trope, lent: !!e.lent });
    }
    prepareVerses(rows).forEach((v) => v.words.forEach((w, wi) => {
      const id = `${b} ${ch}:${v.ref.verse} w${wi}`;
      const toks = w.tokens as Tok[];
      if (toks.some((t) => t.t === 'invertedNun')) nuns.push(id);
      if (!lettered(toks)) return;
      words++;
      const ns = notes.get(`${v.ref.verse}|${wi}`);
      if (AB.includes(id)) formerlyDropped.set(id, (ns ?? []).map((n) => n.trope));
      if (ns) { sung++; return; }
      // K1 moved the read prefix's tokens onto the qere (joinKetivPrefixes): the raw word still shows it
      const k = ketivAt(toks), star = w.raw.indexOf('*');
      if (k >= 0 && star === 0) { pureKetiv++; return; }
      if (k >= 0 && star > 0) {
        prefixes.push(id);
        const next = v.words[wi + 1], nn = notes.get(`${v.ref.verse}|${wi + 1}`) ?? [];
        const lent = next?.lent ?? 0;
        if (!lent || ![...Array(lent).keys()].every((s) => nn.some((n) => n.syl === s))) lentMissing.push(id);
        if (nn.some((n) => n.lent !== n.syl < lent)) lentMissing.push(`${id} (lent flag)`);
        // a stop of its own: drawn with its letters, the ketiv riding on the qere (layout.ts), never boxed
        if (!isReadPrefix(renderVerse(rows.find((r) => r.verse === v.ref.verse)!.text, { book: b, showUnknown: false })[wi]?.segments)) notStop.push(id);
        return;
      }
      other.push(id);
    }));
  }
  expect(words).toBeGreaterThan(60000); // positive control: the corpus was read
  expect(sung).toBe(words - pureKetiv - prefixes.length);
  expect(other).toEqual([]);
  expect(pureKetiv).toBe(55);
  expect(prefixes).toEqual([
    'gen 33:4 w5', 'gen 34:3 w5', 'gen 34:12 w10', 'gen 36:5 w2', 'gen 36:14 w10', 'gen 39:20 w8',
    'exo 21:8 w3', 'exo 22:4 w5', 'exo 35:11 w5', 'lev 9:22 w2', 'lev 11:21 w8', 'lev 21:5 w0', 'lev 25:30 w9',
    'deu 2:33 w6', 'deu 22:21 w1', 'deu 22:24 w9', 'deu 22:25 w3', 'deu 27:10 w5', 'deu 32:13 w1', 'deu 33:9 w8',
  ]);
  expect(lentMissing).toEqual([]);
  expect(notStop).toEqual([]);
  expect(nuns).toEqual(['num 10:35 w0', 'num 10:36 w7']);
  // A and B are sung, each closing on a silluq
  expect([...formerlyDropped.keys()].sort()).toEqual([...AB].sort());
  for (const [id, tropes] of formerlyDropped) expect(tropes.at(-1), id).toMatch(/SILLUQ/);
}, 120_000);

// 2026-12-05 re-enumeration (tt-1vl): every Torah style, not Common Melody alone. Swept by hand over all 32 TYPE="Torah"
// styles and the 6 TYPE="HiHoliday" ones, Gen–Deut: no Torah style leaves a lettered word unsung (pure ketivs and K1
// prefixes aside, as above). The 6 HiHoliday styles each leave the same 11 words unsung: their TROPEs SHALSHELET,
// MERCHA_CHEFULAH, YERACH_BEN-YOMO and KARNEI_FARAH have one DEFAULT context with `<NOTES/>` (empty) in tropedef.xml.
// No HiHoliday reading in sedrot.xml holds one of these words (Gen 1, 21, 22; Lev 16, 18, 19; Num 29; Deu 29–30), so
// only a custom "High Holidays Torah" reading reaches them. What the original sings there is UNVERIFIED (no capture of
// an empty context; reference question in docs/OBSERVED.md 2026-12-05 tt-1vl). Gated here: Binder (Torah) and Sephardic -
// Syrian whole, Binder High Holiday pinned (it is also the instrument's positive control: the sweep can go red), and at
// data level every Torah style's TROPEs (PESIK aside) have notes and the HiHoliday styles' empty set is those four.
const unsung = (style: Style) => {
  const db = parseReadings(readData('readings.jsonl'));
  let words = 0;
  const miss: Array<{ id: string; tropes: string[]; empty: boolean }> = [];
  for (const b of ['gen', 'exo', 'lev', 'num', 'deu']) for (const ch of db.chapters(b)) {
    const rows = db.chapterVerses(b, ch);
    const trace: MelodyTrace = { units: [], selections: [], diag: [] };
    const has = new Set<string>();
    for (const e of melodyFor(rows, style, { voiceAdj: 0 }, trace)) if (e.kind === 'note') has.add(`${e.verse.verse}|${e.word}`);
    prepareVerses(rows).forEach((v, vi) => v.words.forEach((w, wi) => {
      const toks = w.tokens as Tok[];
      if (!lettered(toks)) return;
      words++;
      if (has.has(`${v.ref.verse}|${wi}`) || ketivAt(toks) >= 0) return; // ketivs and K1 prefixes: the test above
      const us = trace.units.map((u, i) => ({ u, s: trace.selections[i] })).filter(({ u }) => u.v === vi && u.word === wi);
      miss.push({ id: `${b} ${ch}:${v.ref.verse} w${wi}`, tropes: us.map(({ u }) => u.name),
        empty: us.length > 0 && us.every(({ s }) => !!s && s.context.notes.length === 0) });
    }));
  }
  return { words, miss };
};
const styleNamed = (name: string, type: string) => {
  const s = parseTropedefs(readData('encodings/tropedef.xml'), 'tropedef.xml').find((x) => x.name === name && x.type === type);
  if (!s) throw new Error(`no style ${name}`);
  return s;
};
const emptyTropes = (s: Style) => [...s.tropes].filter(([, d]) => d.contexts.every((c) => c.notes.length === 0)).map(([n]) => n).sort();

it('Torah, every Torah style: no TROPE but PESIK is note-less; HiHoliday styles: exactly the four rare accents are', () => {
  const all = parseTropedefs(readData('encodings/tropedef.xml'), 'tropedef.xml');
  const torah = all.filter((s) => s.type === 'Torah'), hh = all.filter((s) => s.type === 'HiHoliday');
  expect(torah.length).toBe(32);
  expect(hh.length).toBe(6);
  for (const s of torah) expect(emptyTropes(s).filter((n) => n !== 'PESIK'), s.name).toEqual([]);
  for (const s of hh) expect(emptyTropes(s), s.name).toEqual(['KARNEI_FARAH', 'MERCHA_CHEFULAH', 'SHALSHELET', 'YERACH_BEN-YOMO']);
});

it.each(['Ashkenazic - Binder', 'Sephardic - Syrian - Halab (Aleppo)'])('Torah, %s: every lettered word but a ketiv gets notes', (name) => {
  const s = styleNamed(name, 'Torah');
  const { words, miss } = unsung(s);
  expect(words).toBeGreaterThan(60000);
  expect(miss).toEqual([]);
}, 120_000);

it('Torah, Binder High Holiday: the 11 words of its empty TROPEs (SHALSHELET, MERCHA_CHEFULAH, YERACH, KARNEI) are unsung', () => {
  const { words, miss } = unsung(styleNamed('Ashkenazic - Binder High Holiday', 'HiHoliday'));
  expect(words).toBeGreaterThan(60000);
  expect(miss.map((m) => `${m.id} ${m.tropes.join('+')}`)).toEqual([
    'gen 19:16 w0 SHALSHELET', 'gen 24:12 w0 SHALSHELET', 'gen 27:25 w12 MERCHA_CHEFULAH', 'gen 39:8 w0 SHALSHELET',
    'exo 5:15 w8 MERCHA_CHEFULAH', 'lev 8:23 w0 SHALSHELET', 'lev 10:1 w18 MERCHA_CHEFULAH', 'num 14:3 w13 MERCHA_CHEFULAH',
    'num 32:42 w6 MERCHA_CHEFULAH', 'num 35:5 w4 YERACH_BEN-YOMO', 'num 35:5 w5 KARNEI_FARAH',
  ]);
  // each is explained by the data: every unit on the word selected a context with no notes
  for (const m of miss) expect(m.empty, m.id).toBe(true);
}, 120_000);
