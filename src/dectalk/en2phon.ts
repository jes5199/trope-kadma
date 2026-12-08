// English text → DECtalk US-ARPABET string for the original dtUS.dll (Hebrew build).
// That build has no English text front end, so words must be phonemes. Punctuation written OUTSIDE
// the phoneme brackets is still spoken aloud by the engine ("spoken punctuation" mode), which is how
// the first English Genesis render sounded; `spokenPunctuation: false` drops it instead.
//
// Pronunciations come from the CMU Pronouncing Dictionary (cmudict.dict format: "word PH1 PH2 ...").

export type Dict = Map<string, string[]>;

export function parseCmudict(text: string): Dict {
  const d: Dict = new Map();
  for (const line of text.split('\n')) {
    const m = /^(\S+?)(?:\(\d+\))?\s+([A-Z0-9 ]+?)(?:\s+#.*)?$/.exec(line.trim());
    if (!m) continue;
    if (!d.has(m[1])) d.set(m[1], m[2].split(' ')); // keep the first (primary) pronunciation
  }
  return d;
}

/** CMU phone (with stress digit) → DECtalk US phoneme, stress mark before stressed vowels. */
export function cmuToDectalk(phones: string[]): string {
  const out: string[] = [];
  for (const p of phones) {
    const m = /^([A-Z]+)([012])?$/.exec(p);
    if (!m) throw new Error(`bad CMU phone ${p}`);
    const [, base, stress] = m;
    let ph = base.toLowerCase();
    if (base === 'HH') ph = 'hx';
    // This dtUS.dll build drops the rest of a clause at plain US 'l'/'y' before a vowel (seen on
    // both the Unicorn spike and the TS emulator), so use DECtalk's 'lx'/'yx' variants, which speak.
    if (base === 'L') ph = 'lx';
    if (base === 'Y') ph = 'yx';
    if (base === 'AH' && stress === '0') ph = 'ax';
    out.push(stress === '1' ? `'${ph}` : ph);
  }
  return out.join(' ');
}

const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

function wordPhones(word: string, dict: Dict, unknown: Set<string>): string[] {
  const w = word.toLowerCase();
  const hit = dict.get(w);
  if (hit) return [cmuToDectalk(hit)];
  if (/^\d+$/.test(w)) return [...w].flatMap((c) => wordPhones(NUM_WORDS[+c], dict, unknown));
  const parts = w.split(/[-–—]/).filter(Boolean);
  if (parts.length > 1) return parts.flatMap((p) => wordPhones(p, dict, unknown));
  unknown.add(word);
  // Spell it out letter by letter.
  return [...w].filter((c) => /[a-z]/.test(c)).map((c) => cmuToDectalk(dict.get(c) ?? ['AH0']));
}

export interface En2PhonOptions { spokenPunctuation?: boolean }

export function englishToDectalk(text: string, dict: Dict, opts: En2PhonOptions = {}): { text: string; unknown: string[] } {
  const spoken = opts.spokenPunctuation ?? true;
  const unknown = new Set<string>();
  const parts: string[] = [];
  // Words (letters, digits, inner apostrophes) or single punctuation characters. Hyphens are
  // punctuation too, so in spoken mode "Syn-ack" says the hyphen. The engine takes 8-bit text,
  // so em/en dashes become '-' (which it speaks).
  for (const m of text.replace(/[—–]/g, '-').matchAll(/[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)*|[^\sA-Za-z0-9]/g)) {
    const tok = m[0].replace(/’/g, "'");
    if (/^[A-Za-z0-9]/.test(tok)) {
      for (const ph of wordPhones(tok, dict, unknown)) parts.push(`[${ph}]`);
    } else if (spoken) {
      parts.push(tok);
    }
  }
  return { text: '[:phon arpa on] [:lang us] ' + parts.join(' '), unknown: [...unknown] };
}
