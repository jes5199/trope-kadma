// Prayers mode's address (tt-co6). Pure. The reader's addresses are `#<reading>/<option>/<tab>[/<maftir>]` (selection.ts):
// three or four components. Prayers mode is the one-component `#~prayers`, which decodeSelection never reads as a
// reading and which encodeSelection never writes (it always writes at least three components).
// The chosen service and prayer are not in the address: they persist in the prefs (store.ts prayerService/prayerItem).
// OURS, not the original's: the original Tefillah Trainer is a separate program (UNVERIFIED how, or whether, a combined
// app is entered).
export const PRAYERS_HASH = '#~prayers';

/** The address is prayers mode (with or without the leading `#`; a trailing `/` tolerated). */
export function isPrayersHash(hash: string): boolean {
  const h = hash.startsWith('#') ? hash.slice(1) : hash;
  return h === '~prayers' || h === '~prayers/';
}

/** The hash the reader's parser should see: none in prayers mode (it shows its default reading behind, without the
 *  "unreadable address" notice), else the hash as it is. */
export const readerHash = (hash: string): string => (isPrayersHash(hash) ? '' : hash);
