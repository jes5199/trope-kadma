// The info page's verse (infoPlay.ts): Genesis 1:1 alone, chanted through the reader's own path. LOADED LAZILY, on the
// first tap (or a pointerdown on the verse): this module pulls in the speech engine's player and the text and melody
// data, which the info page otherwise never loads.
// The call is the mobile reader's at /read/genesis/1:1 (reading.ts openRef: a one-slot custom range GEN1:1-1:1, the
// range reference b64 captured: golden b64-1-gen1_1.txt), Play from the start with nothing selected (tap.ts tapSpan 'from'),
// the default profile (DEFAULT_PROFILE: default speed, voice and "What you hear"; not the reader's saved defaults) and
// the Torah type's default melody (Ashkenazic - Common Melody). tests/unit/mobile-info-play.test.ts gates it byte for byte.
import { parseReadings, type ReadingsDb } from '../core/readings';
import { parseTropedefs, type Style } from '../core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../core/melody/styles';
import { fetchText, tabRows } from '../ui/store';
import { readerChant, tabWords } from '../ui/readerPlay';
import type { Chant } from '../ui/chant';
import { openRef } from './reading';
import { tapSpan } from './tap';
import { profilePrefs } from './settings';
import { DEFAULT_PROFILE, type RangeRef } from './profile';
export { ChantPlayer } from '../ui/player';

/** Genesis 1:1 as a range, as the address /read/genesis/1:1 opens it (niceUrl.ts parseRoute). */
export const GEN_1_1: RangeRef = { kind: 'range', code: 'GEN', from: { ch: 1, v: 1 }, to: { ch: 1, v: 1 } };

/** The chant of Gen 1:1 and its words in reading order, keyed as the reader keys them (`${verse}.${word}`: a
 *  ChantWord's key). `styles`: the Torah melodies (tropedef.xml is enough: every Torah style is in it). */
export function gen11(db: ReadingsDb, styles: readonly Style[]): { chant: Chant; order: string[] } | { error: string } {
  const op = openRef(GEN_1_1, [], db);
  if ('error' in op) return op;
  const style = chosenStyle(styles, op.styleType, undefined);
  if (!style) return { error: `no ${op.styleType} melody` };
  const tab = op.tabs[0];
  const rc = readerChant(db, op.option, tab.key, {}, tapSpan('from', null), style, profilePrefs(DEFAULT_PROFILE));
  if ('error' in rc) return rc;
  const tr = tabRows(tab, db);
  if ('error' in tr) return tr;
  return { chant: rc.chant, order: tabWords(tr.rows, tr.nMain, tab.range.book).order };
}

let loaded: Promise<{ chant: Chant; order: string[] }> | null = null;
/** Fetch and parse the text and the Torah melodies once, and build the call (a failure is forgotten: the next tap
 *  tries again). */
export function loadGen11(): Promise<{ chant: Chant; order: string[] }> {
  loaded ??= Promise.all([fetchText('/content/readings.jsonl'), fetchText(`/content/encodings/${encodeURIComponent(TROPEDEF_FILES[0])}`)])
    .then(([jsonl, xml]) => {
      const r = gen11(parseReadings(jsonl), parseTropedefs(xml, TROPEDEF_FILES[0]));
      if ('error' in r) throw new Error(r.error);
      return r;
    });
  loaded.catch(() => { loaded = null; });
  return loaded;
}
