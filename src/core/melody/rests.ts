// Rests after a word (R1). Code-side: no NOTE in the style is a rest. Golden-derived table (docs/M2-RESEARCH.md
// R-REST); the D letter goes through dur2ms like a note's.
import type { TropeUnit } from './units';
import { isMelodyCode, melodyCodeRest } from './tropeNames';

/** Rest letter after a disjunctive (by melody name). Counts: golden Gen 1:1–6:8 (tests/corpus/melody-golden). */
export const REST_AFTER: Readonly<Record<string, string>> = {
  SILLUQ: 'q.', // 978 ms, every verse end
  ETNACHTA: 'q', // 652
  SEGOL: 'q', // 652
  ZAKEF_KATON: 'e.', // 489
  ZAKEF_GADOL: 'e.', // 489
  TIPCHA: 'e', // 326
  REVIA: 'e', // 326
  PASHTA: 's.', // 245
  TEVIR: 's.', // 245
  ZARKA: 's.', // 245
  YETIV: 's.', // 245
  GERESH: 's', // 163
  AZLA: 's', // 163
  TELISHA_GEDOLA: 's', // 163
  PAZER: 's', // 163
  GERSHAYIM: 's', // 163
  KARNEI_FARAH: 's', // 163: golden Esther 7:9 HFMF84N]L, mark 8375 JH<163,> (docs/M5-HAFTARAH.md E6)
};
/**
 * Tehillim (TAAMEI_EMET, "Sephardic - Syrian") rests that differ from the table above (P5, golden m5-3 Psalm 150,
 * every verse): the verse end is h (1,304 ms), DECHI s (163: 150:3, 150:4, 150:6), a REVIA after a MUGRASH (REVIA
 * MUGRASH) s (163: 150:1 to 150:5), a plain REVIA (REVIA GADOL) e. (489: 150:6 YF81H.). ETNACHTA (652) and a paseq
 * (326) are as in Torah. R-REST-PAZER-PSALM (golden m461-psalm146 146:1, m506-book4 98:1, 99:5, 99:9): a PAZER that
 * is its verse's first unit (events.ts key PAZER_START) rests e. (489); later in the verse s as in Torah (90:4, 104:35,
 * 148:14). R-REVIA-KATON: a REVIA before an OLEH (the style's REVIA BEFORE=OLEH IS="REVIA KATON") rests s (163; golden
 * m506-book4 90:17 ):ELOH"81Y/NW. (F60L"71Y/NW., 92:12, 97:10, 101:1, 103:20, 104:1; m506-ps72 72:19). R-ZARKA-PSALM:
 * a ZARKA (02, tsinnor) takes no rest ('' = none; golden m506-book4 90:1 T.:PIL.FH02, 93:1 MFLFK:02, 99:4, 100:3 …, 14
 * verses). The rest are UNVERIFIED.
 */
export const REST_AFTER_TEHILLIM: Readonly<Record<string, string>> = { SILLUQ: 'h', DECHI: 's', REVIA_MUGRASH: 's', REVIA_KATON: 's', REVIA: 'e.', PAZER_START: 'e.', ZARKA: '' };
/** A paseq word (legarmeh, or any accent + 05) takes this rest. */
export const REST_PESIK = 'e'; // 326

/**
 * The rest after a word whose last unit is `u`, or null (conjunctives: no rest). A disjunctive missing from the
 * table gets `e` and a diagnostic (UNVERIFIED R-REST: GERSHAYIM, SHALSHELET … do not occur in the
 * golden range). A paseq word's rest wins over its accent's: SHALSHELET + paseq rests e (golden b24-2 Gen 39:8
 * WA/Y:MF)"65N05, mark 4183 `[JH<326,>-]`); every Torah shalshelet has a paseq, so a bare one's rest is unreached.
 * A conjunctive takes none: MERCHA_CHEFULAH (golden b24-3 Zech 3:2 ZE72H, mark 307, the next word straight on).
 */
export function restAfter(u: Pick<TropeUnit, 'name' | 'disjunctive' | 'beforePesik'>, diag?: string[],
  over?: { table: Readonly<Record<string, string>>; key?: string }): string | null {
  if (u.beforePesik) return REST_PESIK;
  if (isMelodyCode(u.name)) return melodyCodeRest(u.name);
  if (!u.disjunctive) return null;
  const base = u.name.replace(/_LEGARMEH$/, '');
  const r = over?.table[over.key ?? base] ?? over?.table[base] ?? REST_AFTER[base];
  if (r === '') return null;
  if (r) return r;
  diag?.push(`no rest length for ${u.name}: e used (R-REST)`);
  return 'e';
}

/**
 * "Shorten trope pause between words" (the What you hear panel; golden m428-shorten-on, B'reisheet Gen 1:1–6:8 +
 * maftir, 1,091 rests, every one accounted for): a rest's duration integer (q. 3, q 4, e. 6, e 8, s. 12, s 16, t 32)
 * is multiplied by 4 and capped at 32, i.e. a quarter of its length but never shorter than t:
 * q. 978 → s. 245 (150), q 652 → s 163 (150), e. 489 → t. 122 (214), e 326 → t 82 (334), s. 245 → t 82 (208),
 * s 163 → t 82 (35). A paseq's rest (REST_PESIK) is NOT shortened (13 × e 326, e.g. Gen 1:5 L/F/)OWR05; the caller
 * skips it). UNVERIFIED (R-SHORTEN-H): the Tehillim verse end h (1,304) → e by the same rule; t and shorter stay.
 */
const SHORT_REST: Readonly<Record<string, string>> = { h: 'e', 'q.': 's.', q: 's', 'e.': 't.', e: 't', 's.': 't', s: 't' };
export const shortRest = (letter: string): string => SHORT_REST[letter] ?? letter;
