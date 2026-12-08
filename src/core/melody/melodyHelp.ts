// "Melody Help ▾" (the What you hear panel) → the "Melody descriptions" window. Pure.
// Observed (shots/melodyhelp/torah-p01..p11, haftarah-p01): one entry per melody of the CURRENT reading type, in
// tropedef file order, written "NAME UPPERCASED: description" with the TROPEDEF's DESCRIPTION; an empty description
// shows as "NAME:" (SEPHARDIC - YERUSHALMI). 32 entries for Torah.
// R-MELHELP-SPACE (observed, reference msg 50602, esther-melodyhelp.png): a NAME with a trailing space (Esther's
// "Ashkenazic - Binder: No detours ") keeps it: "ASHKENAZIC - BINDER: NO DETOURS : Version of…", a visible space before
// the colon; the next entry, "ASHKENAZIC - JACOBSON:", has none. The Melody field shows the name trimmed (ui/hear.ts).
import type { Style } from './tropedef';
import { stylesOfType } from './styles';

export type MelodyHelpEntry = { name: string; description: string; text: string };

export function melodyHelpEntries(all: readonly Style[], type: string): MelodyHelpEntry[] {
  return stylesOfType(all, type).map((s) => {
    const description = s.attrs.DESCRIPTION ?? '';
    const name = s.name.toUpperCase();
    return { name, description, text: description ? `${name}: ${description}` : `${name}:` };
  });
}
