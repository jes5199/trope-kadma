// Custom readings in localStorage, kept as the original's save file text (core/custom/custom.ts serializeCustomXml),
// so the stored value is the same XML the original writes (docs/CUSTOM-READINGS.md).
import { parseCustomXml, serializeCustomXml, type CustomReading } from '../../core/custom/custom';

export const CUSTOM_KEY = 'tt.customReadings';
/** Stored text that did not load whole (corrupt XML, or readings skipped) is copied here before anything is saved. */
export const CUSTOM_BACKUP_KEY = 'tt.customReadings.backup';

export type LoadedCustom = {
  list: CustomReading[];
  /** for the user: what did not load and where the text was kept */ problem: string | null;
  /** the stored text could not be backed up: saving would lose it, so it is refused */ readOnly: boolean;
};

/**
 * The stored custom readings. Text that does not parse, or parses with readings skipped, is copied to
 * CUSTOM_BACKUP_KEY (an older backup that differs is kept under a numbered key) before the next save can overwrite it;
 * if the copy fails, the store is read-only for this session.
 */
export function loadCustom(storage: Pick<Storage, 'getItem' | 'setItem'> | null = globalThis.localStorage ?? null): LoadedCustom {
  let xml: string | null = null;
  try { xml = storage?.getItem(CUSTOM_KEY) ?? null; } catch { return { list: [], problem: null, readOnly: true }; }
  if (!xml) return { list: [], problem: null, readOnly: false };
  let list: CustomReading[] = [], what: string;
  try {
    const r = parseCustomXml(xml);
    if (!r.skipped.length) return { list: r.list, problem: null, readOnly: false };
    list = r.list;
    what = `${r.skipped.length} saved custom reading${r.skipped.length > 1 ? 's' : ''} could not be read (${r.skipped.slice(0, 3).join(', ')})`;
  } catch {
    what = 'The saved custom readings could not be read';
  }
  const key = backup(storage!, xml);
  return key
    ? { list, problem: `${what}. The saved text was kept in this browser's storage under "${key}".`, readOnly: false }
    : { list, problem: `${what}, and could not be backed up: custom readings will not be saved in this session, so nothing is lost.`, readOnly: true };
}

/** Copies `text` to the backup key (or the first free numbered one); the key, or null if storage refused. */
function backup(storage: Pick<Storage, 'getItem' | 'setItem'>, text: string): string | null {
  try {
    for (let i = 0; i < 100; i++) {
      const key = i ? `${CUSTOM_BACKUP_KEY}.${i}` : CUSTOM_BACKUP_KEY;
      const old = storage.getItem(key);
      if (old === text) return key;
      if (old === null) { storage.setItem(key, text); return storage.getItem(key) === text ? key : null; }
    }
  } catch { /* full or blocked */ }
  return null;
}

/** Stores the list; false when storage is full or blocked (the caller says so). */
export function saveCustom(list: readonly CustomReading[], storage: Pick<Storage, 'setItem'> | null = globalThis.localStorage ?? null): boolean {
  try {
    if (!storage) return false;
    storage.setItem(CUSTOM_KEY, serializeCustomXml(list));
    return true;
  } catch {
    return false;
  }
}
