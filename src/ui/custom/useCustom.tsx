// App glue for custom readings (M11): the saved list (localStorage, customStore.ts), the catalogue entries the reader
// resolves (`#custom%3A<name>/0/<slot>`), the form, and a .ttreading file dropped anywhere on the window (OURS).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { CUSTOM_PREFIX, customCatalog, openedName, readChapters, upsert, type CustomReading } from '../../core/custom/custom';
import { EXTENSION } from '../../core/custom/exchange';
import { tabParts, type SedrotReading } from '../../core/catalog/sedrot';
import type { Style } from '../../core/melody/tropedef';
import type { Loaded, Prefs } from '../store';
import type { Selection } from '../selection';
import { loadCustom, saveCustom } from './customStore';
import { CustomReadings } from './CustomReadings';
import { importReading, readImportFile } from './importFile';

type Args = {
  data: Loaded | null; prefs: Prefs; setPrefs(p: Prefs): void; styles: Style[] | null;
  choose(s: Selection): void; notify(text: string): void;
};

export function useCustom({ data, prefs, setPrefs, styles, choose, notify }: Args): {
  catalog: SedrotReading[] | null; open(): void; dialog: JSX.Element | null;
} {
  const [loaded] = useState(() => loadCustom());
  const [list, setList] = useState<CustomReading[]>(loaded.list);
  // the stored text did not load whole: it was backed up (or saving is off); say so once
  useEffect(() => { if (loaded.problem) notify(loaded.problem); }, []);
  /** the reading last opened from the form, saved or not (an unsaved one lasts until the page reloads) */
  const [draft, setDraft] = useState<CustomReading | null>(null);
  const [showing, setShowing] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const catalog = useMemo(() => (data ? [...data.catalog, ...customCatalog(draft ? upsert(list, draft) : list, data.db)] : null), [data, list, draft]);
  /** sedrot.xml's own readings only (R-CUSTOM-READ-CHAPTER): a custom reading never widens the lists */
  const read = useMemo(() => (data ? readChapters(data.catalog) : undefined), [data]);

  const store = (l: CustomReading[], p?: Prefs) => {
    if (loaded.readOnly || !saveCustom(l)) return false;
    setList(l);
    if (p) setPrefs(p);
    return true;
  };
  const openReading = (r: CustomReading) => {
    const named = openedName(r);
    const [entry] = data ? customCatalog([named], data.db) : [];
    const first = entry ? tabParts(entry.options[0])[0] : undefined;
    if (!first) { notify(`Custom reading ${named.name} has no verses to open.`); return; }
    setDraft(named);
    setLast(named.name);
    setShowing(false);
    choose({ reading: CUSTOM_PREFIX + named.name, optionIdx: 0, partKey: first.key });
  };

  // A .ttreading file dropped on the window imports it and opens it (OURS). Other drops are left alone.
  const ctx = useRef({ data, list, prefs, styles });
  ctx.current = { data, list, prefs, styles };
  const openRef = useRef(openReading);
  openRef.current = openReading;
  const storeRef = useRef(store);
  storeRef.current = store;
  useEffect(() => {
    const isFile = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files');
    const over = (e: DragEvent) => { if (isFile(e)) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; } };
    const drop = (e: DragEvent) => {
      if (!isFile(e)) return;
      e.preventDefault();
      const f = e.dataTransfer!.files[0];
      if (!f || !ctx.current.data) return;
      if (!f.name.toLowerCase().endsWith(EXTENSION) && !f.name.toLowerCase().endsWith('.json')) {
        notify(`Only ${EXTENSION} custom reading files can be dropped here.`);
        return;
      }
      void readImportFile(f).then((text) => {
        if (typeof text !== 'string') { notify(text.error); return; }
        const c = ctx.current; // after the await: the list and prefs as they are now
        if (!c.data) return;
        const r = importReading(text, { db: c.data.db, list: c.list, prefs: c.prefs, styles: c.styles });
        if (!r.ok) { notify(r.message); return; }
        // over a saved name: ask first, as Save over a saved name would in the form
        if (r.replaces && !window.confirm(`A custom reading named ${r.reading.name} is already saved. Do you want to replace it?`)) return;
        if (!storeRef.current(r.list, r.prefs)) { notify(`Custom reading ${r.reading.name} could not be saved: the browser refused to store it.`); return; }
        openRef.current(r.reading);
        notify(r.message);
      });
    };
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    return () => { window.removeEventListener('dragover', over); window.removeEventListener('drop', drop); };
  }, []);

  const dialog = showing && data
    ? <CustomReadings db={data.db} list={list} prefs={prefs} styles={styles} read={read} initial={last}
      onStore={(l, p) => {
        const ok = store(l, p);
        // a saved or deleted name: the stored reading (or none) replaces the one last opened under that name
        if (ok && draft && (l.some((x) => x.name === draft.name) || list.some((x) => x.name === draft.name))) setDraft(null);
        return ok;
      }}
      onOpen={openReading} onClose={() => setShowing(false)} />
    : null;
  return { catalog, open: () => setShowing(true), dialog };
}
