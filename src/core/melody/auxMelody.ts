// A haftarah sung partly in a second melody: sedrot.xml TYPEAUX (DATA-COVERAGE #4). Pure.
//
// The data: two readings carry the same haftarah twice, as two options (reference b25 3, 3a-picker-dvarim.png and
// 3c-picker-tishabav.png show both lines):
//   D'varim     <HAFTARAH TYPE="Haftarah" TYPEAUX="Eichah" NAME="Haftarah - Eichah Melody" R1NOTE="Sing first & last
//               verses using standard Haftarah melody, rest of verses using Eichah melody." R1="ISA1:1-1:27"/>
//               <HAFTARAH TYPE="Haftarah" NAME="Haftarah - Standard melody" R1="ISA1:1-1:27"/>
//   Tisha B'Av  <OPTION TYPE="Haftarah" NAME="Haftarat Tisha B'Av-Shacharit-Standard Melody" R1="JER8:13-9:23"/>
//               <OPTION TYPE="Haftarah" TYPEAUX="Eichah" NAME="Haftarat Tisha B'Av-Shacharit-Eichah Melody" R1="JER8:13-9:23"/>
// TYPEAUX names the tropedef TYPE of the second melody. With it, What you hear has a second row, "Eichah Melody:", the
// TYPE's chosen style (default "Ashkenazic - Spiro", b17), under "Melody:" (3a/3c-hearpanel.png; the Standard options
// show only "Melody", 3b/3d). The R1NOTE shows above the section in parentheses like every <key>NOTE (3a-banner.png);
// the Tisha B'Av option has none and shows none.
//
// WHICH VERSES: no attribute says it. The original's own tutorial page H19 ("Haftarot with Eichah melody",
// tutorials/H19.htm, training.xml) says it in prose: D'varim "all but the first and last verses of this Haftarah. (The
// first and last verses are chanted using the standard Haftarah melody.)"; Tisha B'Av "all but the last two verses of
// the Haftarah for the morning service". The four captures (b25 3a–3d) sing exactly that: 3a Isa 1:1 is 3b's Isa 1:1 byte
// for byte, Isa 1:27 is the standard melody; 3c sings Jer 8:13–9:21 in Spiro's melody and 9:22–23 in the standard one.
// So the verses sung in the standard melody are counted from the ends of the option's range, per haftarah, as H19 says.
import type { SedrotOption } from '../catalog/sedrot';
import type { Style } from './tropedef';
import type { AuxMelody } from './events';
import type { VerseRef } from './units';
import { expandRange } from '../catalog/range';
import type { ReadingsDb } from '../readings';
import { styleType } from './styles';

/** The option's second melody TYPE (TYPEAUX, verbatim), or null. */
export const auxType = (o: Pick<SedrotOption, 'attr'>): string | null => o.attr('TYPEAUX')?.trim() || null;

/**
 * The prefs.styles keys (tropedef TYPEs) of What you hear's rows for an option: "Melody:" and, with TYPEAUX, the second
 * row. Both are plain TYPE keys, so the "Eichah Melody:" row of an Eichah-melody haftarah IS Megillat Eichah's "Melody:"
 * (reference b32 3: Rosen/JTS set in the D'varim haftarah showed in Megillat Eichah, and Spiro:No detours set in Megillat
 * Eichah showed in the haftarah's row). One setting, both directions.
 */
export const melodyRowTypes = (o: Pick<SedrotOption, 'attr' | 'type'>): { melody: string; aux: string | null } =>
  ({ melody: styleType(o.type), aux: auxType(o) });

/** The "What you hear" row label for a TYPEAUX: "Eichah Melody:" (3a-hearpanel.png). */
export const auxLabel = (type: string) => `${type} Melody:`;

/**
 * H19: how many verses at each end of the haftarah keep the standard melody, by the option's R1 range. A TYPEAUX option
 * not listed here (none in the data) sings every verse in the second melody (UNVERIFIED).
 */
export const STANDARD_ENDS: Readonly<Record<string, { first: number; last: number }>> = {
  'ISA1:1-1:27': { first: 1, last: 1 }, // D'varim (Shabbat Chazon): "all but the first and last verses"
  'JER8:13-9:23': { first: 0, last: 2 }, // Tisha B'Av Shacharit: "all but the last two verses"
};

const key = (r: Pick<VerseRef, 'book' | 'chapter' | 'verse'>) => `${r.book} ${r.chapter}:${r.verse}`;

/** The verses of the option's sections that keep the standard melody (H19), as "book ch:v" keys. */
export function standardVerses(o: SedrotOption, db: ReadingsDb): Set<string> {
  const out = new Set<string>();
  for (const p of o.parts) {
    const ends = STANDARD_ENDS[p.raw.toUpperCase()];
    if (!ends) continue;
    const rows = expandRange(p.range, db);
    rows.slice(0, ends.first).forEach((r) => out.add(key(r)));
    rows.slice(rows.length - ends.last).forEach((r) => out.add(key(r)));
  }
  return out;
}

/** The melody options' `aux` for the option, sung in `style` (the TYPEAUX TYPE's chosen style); null without TYPEAUX. */
export function auxMelody(o: SedrotOption, db: ReadingsDb, style: Style | null): AuxMelody | null {
  if (!auxType(o) || !style) return null;
  const std = standardVerses(o, db);
  return { style, sings: (r) => !std.has(key(r)) };
}
