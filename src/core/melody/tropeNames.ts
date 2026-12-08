// Accent code (+ its place in the word and its neighbours) → the TROPE NAME used to look up a melody in
// tropedef*.xml. This is the melody naming layer only. M1's display names (src/core/tropes/, the status bar)
// are a separate concern and are not changed here. Evidence: the golden DECtalk string (docs/M2-RESEARCH.md
// R-NAME).

/** Codes that are one tropedef trope each, whatever the context. */
const BASE: Readonly<Record<string, string>> = {
  '92': 'ETNACHTA', '73': 'TIPCHA', '74': 'MUNACH', '71': 'MERCHA', '75': 'SILLUQ',
  '01': 'SEGOL', '65': 'SHALSHELET', '80': 'ZAKEF_KATON', '85': 'ZAKEF_GADOL', '81': 'REVIA', '91': 'TEVIR',
  '02': 'ZARKA', '03': 'PASHTA', '33': 'DOUBLE_PASHTA', '10': 'YETIV', '62': 'GERSHAYIM', '83': 'PAZER',
  '14': 'TELISHA_GEDOLA', '84': 'KARNEI_FARAH', '72': 'MERCHA_CHEFULAH', '70': 'MAPACH', '94': 'DARGA',
  '63': 'KADMA', '04': 'TELISHA_KETANA', '93': 'YERACH_BEN-YOMO',
  // UNVERIFIED (R-NAME): poetic-system accents; no TROPE of these names in the Torah styles.
  '60': 'OLEH', '64': 'ILLUY', '13': 'DECHI', '11': 'MUGRASH',
};

/**
 * A blessing's melody code (`V01`, `V:04`, `Vl15`: core/notation/tokenize.ts) is its own TROPE name in the blessing
 * styles. Golden m591-torah-blessing-before (T18A.TXT, "Ashkenazic - Binder" TorahBlessing): a `V:` code is followed by
 * a q. rest (978: HAM.:BORFK:V:04, WF(EDV:09, T.OWRFTOWV:24 mid-phrase, HAT.OWRFHV:29), a `Vl` code by an e rest (326:
 * HF(OWLFMVl15, HF(AM.IYMVl20, Y:HWFHVl27), a plain `V` code by none. UNVERIFIED (R-BLESS-REST): the other blessing
 * files are read by the same rule.
 */
export const isMelodyCode = (code: string) => code.startsWith('V');
/** The rest letter after a blessing melody code (null: none). */
export const melodyCodeRest = (code: string): string | null => (code.startsWith('V:') ? 'q.' : code.startsWith('Vl') ? 'e' : null);

/** Codes that are never a trope unit of their own: meteg/ga'ya, stress companions, puncta, sof pasuq, paseq. */
export const NOT_A_UNIT: ReadonlySet<string> = new Set(['35', '95', '24', '25', '31', '44', '52', '53', '00', '05']);

export type NameCtx = {
  /** The unit sits on the last syllable of its word (milra). */
  onLastSyllable: boolean;
  /** Tropes the style defines (for `_LEGARMEH` look-ups). */
  styleTropes: ReadonlySet<string>;
  /** The word carries a paseq (05) after this unit. */
  beforePesik: boolean;
  /** The governing disjunctive of the unit's group (computed before naming legarmeh). */
  groupHead: string;
  /** Psalms: 82 is TZINNORIT. */
  tehillim?: boolean;
};

/**
 * 61 (the geresh-shaped sign): on the word's LAST syllable it is AZLA, otherwise GERESH. The style's own
 * lesson note AZLA_AND_GERESH says exactly this ("AZLA always appears over the last syllable in a word, and
 * GERESH always appears over the next-to-last"). Golden, Gen 1:1–6:8, 23 cases: the 12 milra ones play AZLA
 * (a↑ D C: HA/Y.F61M 1:26, L/FHE61M 1:28, ):ELOHI61YM 2:7 …), all after a kadma; the 11 mileil ones play GERESH,
 * AFTER=KADMA (a↑ a D C: HA/M.A61YIM 1:9, 10 cases) or DEFAULT when no kadma precedes (a↑ C a D C:
 * W:/HFYI61YTIY 4:14, after an etnachta).
 * This replaces M1's "AZLA after KADMA" guess for melody purposes (Revision 1 asked for GERESH after KADMA, which
 * is right for the mileil words only).
 */
export function melodyBaseName(code: string, ctx: Pick<NameCtx, 'onLastSyllable' | 'tehillim'>): string | null {
  if (isMelodyCode(code)) return code;
  if (code === '61') return ctx.onLastSyllable ? 'AZLA' : 'GERESH';
  if (code === '82') return ctx.tehillim ? 'TZINNORIT' : 'ZARKA';
  return BASE[code] ?? null;
}

/**
 * Before a paseq the unit is `<NAME>_LEGARMEH` when the style defines that trope AND the unit is in a REVIA
 * group (the traditional munach legarmeh is a disjunctive of the revia phrase). Elsewhere a paseq word keeps its
 * base trope. Golden: 1:29 )ET-K.FL-("74&EB05 (REVIA group) plays MUNACH_LEGARMEH TROPE_GROUP=REVIA (g↑ f g a f g);
 * 1:21 HA95/XAY.F74H05 (PAZER group) plays MUNACH TROPE_GROUP=PAZER (g↑ a g); 70/94/71 + 05 play MAPACH/DARGA/
 * MERCHA (Common Melody has no *_LEGARMEH for them).
 * UNVERIFIED (R-NAME LEG): only MUNACH_LEGARMEH is exercised; the REVIA-group condition could equally be "fall back
 * to the base trope when only the legarmeh DEFAULT matches" — the golden does not separate the two.
 */
export function legarmehName(base: string, ctx: Pick<NameCtx, 'beforePesik' | 'groupHead' | 'styleTropes'>): string {
  if (!ctx.beforePesik) return base;
  const leg = `${base}_LEGARMEH`;
  return ctx.styleTropes.has(leg) && ctx.groupHead === 'REVIA' ? leg : base;
}
