import { parseXml } from '../xml';

export type TropeNames = {
  /** Tradition NAMEs in file order. */
  traditions: string[];
  /** Display name for an internal trope name in a tradition. Falls back to the root TROPENAMES
   *  entry, then to the internal name itself. With `beforePesik` (the word carries a paseq) the
   *  ON_ONE_WORD_BEFORE_PESIK_VALUE variant is used, else a `<NAME>_LEGARMEH` entry of the
   *  tradition, else the plain name (R-LEGARMEH-NAMED-ONLY, b60). */
  displayName(tradition: string, name: string, opts?: { beforePesik?: boolean }): string;
  /** The tradition's context variant of `name` (the CHR's ON_ONE_WORD_BEFORE_X / ON_ONE_WORD_AFTER_X /
   *  ON_ONE_WORD_AFTER_AFTER_X / BEFORE_X / BEFORE_BEFORE_X / AFTER_X _VALUE attributes, the first that holds in
   *  document order; PESIK excluded: displayName's beforePesik), or null when none holds. '' = the accent is not named. */
  contextName(tradition: string, name: string, ctx: NameCtx): string | null;
};

/**
 * Where an accent stands, for the tradition's context names. Internal names (core/tropes/dispatch), the verse's
 * accent sequence: `before`/`after` on the same word (nearest first), `prev`/`next` the verse's neighbours (on this
 * word or another), two deep.
 */
export type NameCtx = { onWordBefore: readonly string[]; onWordAfter: readonly string[];
  prev?: string | null; prev2?: string | null; next?: string | null; next2?: string | null;
  /** the accent is its word's only one (R-NAME-BEFORE-BEFORE-ALONE) */ alone?: boolean };

type CtxAttr = { onOneWord: boolean; dir: string; target: string; value: string };
const CTX_ATTR = /^(ON_ONE_WORD_)?((?:BEFORE|AFTER)(?:_(?:BEFORE|AFTER))?)_(.+)_VALUE$/;
/** SILLUQ and SOF_PASUK name the same accent (the data writes BEFORE_SILLUQ; our internal name is SOF_PASUK) */
const same = (a: string | null | undefined, b: string) => !!a && (a === b || ((a === 'SOF_PASUK' || a === 'SILLUQ') && (b === 'SOF_PASUK' || b === 'SILLUQ')));
function holds(x: CtxAttr, c: NameCtx): boolean {
  if (x.onOneWord) {
    if (x.dir === 'BEFORE') return c.onWordAfter.some((n) => same(n, x.target));
    if (x.dir === 'AFTER') return same(c.onWordBefore[0], x.target);
    if (x.dir === 'AFTER_AFTER') return same(c.onWordBefore[1], x.target);
    return false; // UNVERIFIED: no ON_ONE_WORD_BEFORE_BEFORE in the data
  }
  switch (x.dir) {
    case 'BEFORE': return same(c.next, x.target);
    // R-NAME-BEFORE-BEFORE (reference b53 5d): a BEFORE_BEFORE_X variant does not hold. Ps 119:61 w4 11T.O71WRF]-T/:KF81,
    // a REVIA with MUNACH LO74) and then the SILLUQ after it, is "MUNACH with REVIA GADOL" (5d-ps119_61w4-sel-status.png),
    // not REVIA's BEFORE_BEFORE_SILLUQ_VALUE "REVIA". The data's only BEFORE_BEFORE variants are that REVIA's (SILLUQ,
    // OLEH); no capture had one hold (switching them off turned no status gate red). UNVERIFIED for BEFORE_BEFORE_OLEH.
    // R-NAME-BEFORE-BEFORE-ALONE (reference b60, superseding the above for a word with one accent): a REVIA alone on its word,
    // then a MUNACH, then the SILLUQ, is "REVIA" (BEFORE_BEFORE_SILLUQ_VALUE): Ps 44:4 w12 פָּנֶיךָ (tehillim/steps/
    // ps44-step32-status.png), Ps 90:1 w8 לָנוּ (ps90-step7-status.png); 119:61's revia shares its word with a munach.
    case 'BEFORE_BEFORE': return !!c.alone && same(c.next2, x.target);
    case 'AFTER': return same(c.prev, x.target);
    case 'AFTER_AFTER': return same(c.prev2, x.target);
    default: return false;
  }
}

export function loadTropeNames(xml: string): TropeNames {
  const doc = parseXml(xml);
  const root = doc.documentElement;
  const rootName = root.getAttribute('NAME');
  const rootValue = root.getAttribute('VALUE');
  const rootPesik = root.getAttribute('ON_ONE_WORD_BEFORE_PESIK_VALUE');
  const PESIK_ATTR = 'ON_ONE_WORD_BEFORE_PESIK_VALUE';
  const pesikByTradition = new Map<string, Map<string, string>>();
  const ctxByTradition = new Map<string, Map<string, CtxAttr[]>>();
  const byTradition = new Map<string, Map<string, string>>();
  const traditions: string[] = [];
  const tels = doc.getElementsByTagName('TRADITION');
  for (let i = 0; i < tels.length; i++) {
    const t = tels[i];
    const tn = t.getAttribute('NAME') ?? '';
    traditions.push(tn);
    const m = new Map<string, string>();
    const pm = new Map<string, string>();
    const cm = new Map<string, CtxAttr[]>();
    const chrs = t.getElementsByTagName('CHR');
    for (let j = 0; j < chrs.length; j++) {
      const n = chrs[j].getAttribute('NAME');
      if (n !== null && !cm.has(n)) {
        const xs: CtxAttr[] = [];
        for (const a of Array.from(chrs[j].attributes)) {
          const r = CTX_ATTR.exec(a.name);
          if (!r || /_(HEB|CHAR)$/.test(r[3]) || r[3] === 'PESIK') continue;
          xs.push({ onOneWord: !!r[1], dir: r[2], target: r[3], value: a.value });
        }
        if (xs.length) cm.set(n, xs);
      }
      const v = chrs[j].getAttribute('VALUE');
      // First entry wins on duplicates (ASHKENAZ-WEISBERG repeats ZAKEF).
      if (n !== null && v !== null && !m.has(n)) m.set(n, v);
      const pv = chrs[j].getAttribute(PESIK_ATTR);
      if (n !== null && pv && !pm.has(n)) pm.set(n, pv);
    }
    byTradition.set(tn, m);
    pesikByTradition.set(tn, pm);
    ctxByTradition.set(tn, cm);
  }
  const plain = (tradition: string, name: string): string => {
    const v = byTradition.get(tradition)?.get(name);
    if (v !== undefined) return v;
    if (rootName === name && rootValue) return rootValue;
    return name;
  };
  return {
    traditions,
    contextName(tradition, name, ctx) {
      const m = ctxByTradition.get(tradition);
      // The mugrash (11) is the geresh-shaped sign: with no MUGRASH entry it takes the tradition's GERESH variants
      // (TAAMEI_EMET GERESH ON_ONE_WORD_BEFORE_REVIA_VALUE="": the 11 of a revia mugrash is not named by itself).
      const xs = m?.get(name) ?? (name === 'MUGRASH' && !byTradition.get(tradition)?.has('MUGRASH') ? m?.get('GERESH') : undefined);
      // R-OLEH-YORED-NAME (reference b60): an OLEH whose yored (MERCHA) is the next accent, on its word or the next, takes the
      // ON_ONE_WORD_BEFORE_MERCHA variant (TAAMEI_EMET " ": not named; the MERCHA is "OLEH-VEYORED"), before any other:
      // Ps 44:4 w7 LO)-HOW$I93Y(F60H (galgal and oleh) before L./F71MOW is "GALGAL", not "GALGAL with OLEH"
      // (tehillim/steps/ps44-step27-status.png; step28 "OLEH-VEYORED"). As b9's Ps 22:26 on one word.
      if (name === 'OLEH' && (ctx.onWordAfter[0] ?? ctx.next) === 'MERCHA') {
        const y = xs?.find((x) => x.onOneWord && x.dir === 'BEFORE' && x.target === 'MERCHA');
        if (y) return y.value.trim();
      }
      const hit = xs?.find((x) => holds(x, ctx));
      return hit ? hit.value.trim() : null;
    },
    displayName(tradition, name, opts) {
      if (opts?.beforePesik) {
        const pv = pesikByTradition.get(tradition)?.get(name);
        if (pv) return pv;
        if (rootName === name && rootPesik) return rootPesik;
        if (name === 'KADMA') {
          // RULING (confirmation requested live from the original app): a kadma-shaped accent (63)
          // before a paseq is AZLA LEGARMEH. Evidence in data/encodings/tropenames3.xml: the root
          // NAME="AZLA" HEB_VALUE=")AZ:LF63)" ON_ONE_WORD_BEFORE_PESIK_VALUE="AZLA LEGARMEH"; an
          // AZLA_LEGARMEH CHR whose Hebrew ends ...63YH05; and TAAMEI_EMET maps KADMA before a pesik
          // to "AZLA LEGARMEH".
          const az = pesikByTradition.get(tradition)?.get('AZLA');
          if (az) return az;
          if (rootName === 'AZLA' && rootPesik) return rootPesik;
          const azLeg = byTradition.get(tradition)?.get('AZLA_LEGARMEH');
          if (azLeg) return azLeg;
        }
        const leg = byTradition.get(tradition)?.get(`${name}_LEGARMEH`);
        if (leg) return leg;
        // R-LEGARMEH-NAMED-ONLY (reference b60): with no variant in the data the accent keeps its plain name; a paseq makes no
        // legarmeh of it. Ps 44:1 w1 LA/M:]-NAC."64XA05 (an illuy before a paseq) is "ILLUY" (tehillim/steps/
        // ps44-step0-status.png), where until b60 the generic "ILLUY LEGARMEH" was shown (UNVERIFIED then).
        return plain(tradition, name);
      }
      const v = byTradition.get(tradition)?.get(name);
      if (v !== undefined) return v;
      if (rootName === name && rootValue) return rootValue;
      return name;
    },
  };
}

/** The original's default melody style, "Ashkenazic - Common Melody" (the first TROPEDEF), has
 *  ENCODING="ASHKENAZ-COMMON NAMES": the names when no melody style is known yet. */
export const DEFAULT_TRADITION = 'ASHKENAZ-COMMON NAMES';

/**
 * The tradition whose names the app shows (status bar, tutor): the TRADITION whose NAME is the melody style's
 * ENCODING (reference msg 50632, shots/m553t: Idelsohn → SEPHARDIC, Propis → ASHKENAZ-AVERY-BINDER, Common →
 * ASHKENAZ-COMMON NAMES). The original has no separate trope-name setting. With no style, or an ENCODING that is
 * not a tradition, the default style's.
 */
export function traditionOf(names: TropeNames, encoding?: string | null): string {
  if (encoding && names.traditions.includes(encoding)) return encoding;
  return names.traditions.includes(DEFAULT_TRADITION) ? DEFAULT_TRADITION : names.traditions[0] ?? '';
}
