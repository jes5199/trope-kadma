// A tiny subscribable value for the index mark being sung. The player updates it on every note (several times a
// second); only the staff subscribes, so a note change re-renders the staff and the one or two systems it touches,
// never App or the reading pane (they re-render when the sung WORD changes).
import { useEffect, useState } from 'preact/hooks';

export type MarkStore = { get(): number | null; set(v: number | null): void; subscribe(fn: () => void): () => void };

export function createMarkStore(): MarkStore {
  let v: number | null = null;
  const subs = new Set<() => void>();
  return {
    get: () => v,
    set(n) { if (n === v) return; v = n; for (const f of [...subs]) f(); },
    subscribe(fn) { subs.add(fn); return () => { subs.delete(fn); }; },
  };
}

/** The store's value, re-rendering the caller when it changes. */
export function useMark(store: MarkStore): number | null {
  const [v, setV] = useState(store.get());
  useEffect(() => { setV(store.get()); return store.subscribe(() => setV(store.get())); }, [store]);
  return v;
}
