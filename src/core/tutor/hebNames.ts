// The Hebrew spelling of each trope's name (tropenames3.xml HEB_VALUE, in Kinnor notation), for the tutorials'
// %HEB_VALUE_X% (exercise lines) and %HEB_CHARS_X% (lesson pages) placeholders. Pure.
//
// Lookup: the tradition's own CHR (first wins on duplicates, as names.ts), then the root TROPENAMES entry (AZLA),
// then the first tradition in file order that has the name (the Tehillim names OLEH, DECHI, TZINNORIT … exist in
// TAAMEI_EMET only). The tradition is the melody style's ENCODING (R-TUTOR-HEBNAME, observed, reference msg 50602): under
// Common Melody (ASHKENAZ-COMMON NAMES) 2B reads מֵרְכָא טִפְּחָא מֻנַּח אֶתְנַחְתָּא; under "Sephardic - Moroccan -
// (Idelsohn)" (SEPHARDIC) מַאֲרִיךְ טַרְחָא שׁוֹפָר־הוֹלֵךְ אַתְנָח, chanted "ma'arich tarcha shofar holeich atnach" (golden
// m591-torah-2B-idelsohn, gated in tests/corpus/speak-tutor.test.ts).
import { parseXml } from '../xml';

export type HebNames = {
  traditions: string[];
  /** HEB_VALUE for NAME (e.g. "ETNACHTA") in `tradition`, or null when no entry anywhere has it */
  hebValue(tradition: string, name: string): string | null;
};

export function loadHebNames(xml: string): HebNames {
  const doc = parseXml(xml);
  const root = doc.documentElement;
  const rootName = root.getAttribute('NAME');
  const rootHeb = root.getAttribute('HEB_VALUE');
  const by = new Map<string, Map<string, string>>();
  const traditions: string[] = [];
  const tels = doc.getElementsByTagName('TRADITION');
  for (let i = 0; i < tels.length; i++) {
    const tn = tels[i].getAttribute('NAME') ?? '';
    traditions.push(tn);
    const m = by.get(tn) ?? new Map<string, string>();
    const chrs = tels[i].getElementsByTagName('CHR');
    for (let j = 0; j < chrs.length; j++) {
      const n = chrs[j].getAttribute('NAME');
      const h = chrs[j].getAttribute('HEB_VALUE');
      if (n && h && !m.has(n)) m.set(n, h);
    }
    by.set(tn, m);
  }
  return {
    traditions,
    hebValue(tradition, name) {
      const own = by.get(tradition)?.get(name);
      if (own) return own;
      if (rootName === name && rootHeb) return rootHeb;
      for (const t of traditions) {
        const v = by.get(t)?.get(name);
        if (v) return v;
      }
      return null;
    },
  };
}
