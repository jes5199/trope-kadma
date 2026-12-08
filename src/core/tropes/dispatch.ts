import type { NameCtx } from './names';
/**
 * Accent code(s) -> internal trope name. Table copied from
 * ~/tropetrainer-revival/docs/TROPE-TO-VOICE.md §2 ("The executable explicitly dispatches ..."),
 * which cites the executable's comparison/assignment addresses per row. Addresses (comparison):
 *   00 02265305 · 92 022653cc · 73 02265a7a · 74 02266905 · 71 02266a94 · 75 02267456 ·
 *   35/95 02267520/02267555 · 01/31 02265496/022654cb · 60 022655c3 · 64 0226568d · 65 02265752 ·
 *   80 0226581c · 85 022658e6 · 13 022659b0 · 81 02265b92 · 91 02265c5c · 02/82 02265d26/02265d5b ·
 *   03 02266065 · 33 0226612f · 10 022661f9 · 11 022662c3 · 61 02266388 · 62 022664b0 ·
 *   83 0226657a · 14/44 02266644/02266679 · 1462 02266771 · 84 0226683b · 72 02266b59 ·
 *   70 02266c1e · 94 02266f4b · 63 02267010 · 04/24 0226719f/022671d4 · 93 022672c7 · 05 0226738c
 */
const TABLE: Readonly<Record<string, string>> = {
  '00': 'SOF_PASUK', '92': 'ETNACHTA', '73': 'TIPCHA', '74': 'MUNACH', '71': 'MERCHA', '75': 'SILLUQ',
  '35': 'METEG', '95': 'METEG',
  '01': 'SEGOL', '31': 'SEGOL', '60': 'OLEH', '64': 'ILLUY', '65': 'SHALSHELET',
  '80': 'ZAKEF_KATON', '85': 'ZAKEF_GADOL', '13': 'DECHI', '81': 'REVIA', '91': 'TEVIR',
  '02': 'ZARKA', '03': 'PASHTA', '33': 'DOUBLE_PASHTA', '10': 'YETIV', '11': 'MUGRASH',
  '62': 'GERSHAYIM', '83': 'PAZER', '14': 'TELISHA_GEDOLA', '44': 'TELISHA_GEDOLA',
  '1462': 'TELISHA_GEDOLA_AND_GERSHAYIM', '84': 'KARNEI_FARAH', '72': 'MERCHA_CHEFULAH',
  '70': 'MAPACH', '94': 'DARGA', '63': 'KADMA', '04': 'TELISHA_KETANA', '24': 'TELISHA_KETANA',
  '93': 'YERACH_BEN-YOMO', '05': 'PESIK',
};

/** Codes `wordTrope` never lets decide a word: meteg, invisible stress companions, puncta
 *  (see data-rulings/notation-rulings.json). */
export const NON_TROPE_CODES: ReadonlySet<string> = new Set(['35', '95', '24', '25', '31', '44', '52', '53']);

export type TropeCtx = {
  /** The reading is Tehillim (Psalms): 82 is TZINNORIT. */
  tehillim?: boolean;
  /** Internal name of the previous word's trope, or null/undefined at the start. */
  prevTrope?: string | null;
  /** The word's 61 stands on its last syllable (milra): false = mileil. Undefined: not worked out (R-STATUS-AZLA-MILRA). */
  milra61?: boolean;
};

/** Internal trope name for one code (or the literal compound `1462`), or null if the code is not a trope. */
export function tropeFor(code: string, ctx: TropeCtx = {}): string | null {
  if (code === '82') return ctx.tehillim ? 'TZINNORIT' : 'ZARKA';
  // R-STATUS-AZLA-MILRA (reference b54b): a 61 after KADMA is AZLA only on its word's last syllable; a mileil 61 after KADMA
  // is GERESH, as the melody names it (core/melody/tropeNames.ts melodyBaseName, the style's AZLA_AND_GERESH note).
  // Status bar: 1Sa 20:21 w9 LA/N.A61(AR (la-NA-ar) after KADMA )OMA63R is "GERESH" (b54b steps/s36-status.png);
  // milra after KADMA stays AZLA: Est 8:11 w12 (b12), Gen 43:23 ):ELO63H"Y/KE61M "KADMA with AZLA" (b18 1e).
  // UNVERIFIED: a milra 61 with no KADMA before it (kept GERESH; bead tt-g24p).
  if (code === '61') return ctx.prevTrope === 'KADMA' && ctx.milra61 !== false ? 'AZLA' : 'GERESH';
  return TABLE[code] ?? null;
}

export type WordTrope = {
  /** Internal trope name of the word's real accent (PESIK only if 05 is its sole accent). */
  name: string;
  /** The word also carries a paseq (05), so it is "<X> LEGARMEH" in traditions that name it. */
  beforePesik: boolean;
  /** R-LEGARMEH-REVIA (ui/layout verseTropes, prose): a MUNACH with a paseq whose next disjunctive is not REVIA; its
   *  pausal colours are a conjunctive's (green munach, black paseq) */
  paseqOnly?: true;
  /** Every accent of the word in order (the last is `name`), with where it stands: the status bar's names
   *  (ui/layout verseTropes, ui/StatusBar statusTrope). Absent where not worked out. */
  parts?: { name: string; ctx: NameCtx }[];
};

/**
 * Primary trope of a word from `RenderedWord.accents` (source order). Ignores meteg, the invisible
 * stress companions (24 25 31 44) and puncta (52 53). A paseq (05) is a separator, not the word's
 * accent: it is dropped when another accent is present and reported as `beforePesik` instead
 * (a word whose only accent is 05 is PESIK). Of the rest the last accent wins; an adjacent 14,62
 * is the single compound 1462. 75 followed by 00 is SOF_PASUK. Null if nothing is left.
 */
export function wordTrope(accents: readonly string[], ctx: TropeCtx = {}): WordTrope | null {
  const kept = accents.filter((c) => !NON_TROPE_CODES.has(c));
  const beforePesik = kept.includes('05');
  const a = kept.filter((c) => c !== '05');
  if (a.length === 0) return beforePesik ? { name: 'PESIK', beforePesik: false } : null;
  const last = a[a.length - 1];
  const name = last === '00' ? 'SOF_PASUK'
    : last === '62' && a[a.length - 2] === '14' ? tropeFor('1462', ctx)
    // the accent before it on the same word is its predecessor: Gen 43:23 ):ELO63H"Y/KE61M is "KADMA with AZLA" (reference
    // b18 1e), its 61 the azla of the kadma on the same word, whatever the word before carries
    : tropeFor(last, a.length > 1 ? { ...ctx, prevTrope: tropeFor(a[a.length - 2], ctx) } : ctx);
  return name === null ? null : { name, beforePesik };
}
