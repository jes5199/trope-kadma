// The STaM text of the "What you see" panel (Hebrew font "STaM:Left<|>Tropes:Right" and "Torah (STaM -- no vowels)").
// Pure. The STaM text is the same Unicode with the points and accents stripped, so it stays real, selectable text
// (docs/UNICODE-DISPLAY.md, STaM). Evidence: shots/m6/m6-gen-d1-*, d2-*, d3-* (docs/OBSERVED.md, M6 part 2).
// What the original shows in its STaM text (Gen 1:1–1:9, read at zoom):
// - the consonants only: no vowels, no te'amim, no meteg;
// - no maqaf: על־פני is drawn על פני, כי־טוב כי טוב (a space where the maqaf was);
// - no sof pasuq and no paseq (Gen 1:5 אלהים ׀ לאור has no bar), and no verse numbers;
// - the enlarged ב of Gen 1:1 stays enlarged.
// Reference shots shots/6nr (bead tt-6nr, docs/OBSERVED.md M6 part 2): the ketiv as one word (Deut 33:2 אשדת, 1b, 1c); the
// inverted nun drawn (Num 10:35, 2b); the small he of Gen 2:4 drawn small and raised (3-zoom-bhibaram; the raise is CSS).
import type { Segment } from '../core/notation/render';

/** The face of the STaM text: Stam Ashkenaz CLM (Culmus, GPL 2 + font exception; public/fonts/). */
export const STAM_FONT = 'Stam Ashkenaz CLM';

const LETTER = /[א-ת]/;
/** A Hebrew string → its STaM form: the letters (U+05D0–05EA) only, each maqaf or other white space (a line break of a copied text) a space, everything else dropped. */
export function stamString(s: string): string {
  let out = '';
  for (const ch of s) {
    if (LETTER.test(ch)) out += ch;
    else if (ch === '־' || /\s/.test(ch)) out += ' ';
  }
  return out.replace(/ +/g, ' ').trim();
}

/** True when every codepoint of `s` is a Hebrew letter, a maqaf, a sof pasuq, an inverted nun or a space (the STaM alphabet). */
export const isStamText = (s: string): boolean => /^[א-ת־׃׆ ]*$/.test(s);

/**
 * A word's segments → its STaM segments: each letter cluster as its bare letter (size and suspension kept), a maqaf as
 * a space, the inverted nun kept (6nr 2b); sof pasuq, paseq, gap, break and unknown segments dropped. A scroll has the written form
 * (ketiv), not the read one (qere): the qere segments are dropped, and `ketiv` (the written form that rides on a qere
 * piece, ui/layout.ts) stands in their place. So Deut 33:2 אש דת (qere, two words) is the one STaM word אשדת.
 */
export function stamSegments(segs: readonly Segment[], ketiv?: readonly Segment[]): Segment[] {
  const strip = (list: readonly Segment[]): Segment[] => {
    const out: Segment[] = [];
    for (const s of list) {
      if (s.t === 'letter') {
        const text = stamString(s.text);
        if (!text) continue;
        const { runs: _runs, kq: _kq, ...rest } = s;
        out.push({ ...rest, text });
      } else if (s.t === 'maqaf' && out.length) out.push({ t: 'maqaf', text: ' ' });
      else if (s.t === 'invertedNun') out.push({ t: 'invertedNun', text: s.text });
    }
    while (out.length && out[out.length - 1].t === 'maqaf') out.pop();
    return out;
  };
  return [...strip(ketiv ?? []), ...strip(segs.filter((s) => s.kq !== 'qere'))];
}

/** The copy text of a STaM line: its words' STaM text, the empty ones left out, one space between words. */
export const stamLineText = (line: readonly { segments: readonly Segment[]; ketiv?: readonly Segment[] }[]): string =>
  line.map((p) => stamWordText(p.segments, p.ketiv)).filter(Boolean).join(' ');

/** The STaM text of a word's segments (what a copy of the STaM word gives). */
export const stamWordText = (segs: readonly Segment[], ketiv?: readonly Segment[]): string =>
  stamSegments(segs, ketiv).map((s) => s.text).join('');
