// "Export readings" (M10, tt-v0n; reference msg 50706 item 3, shots/m704/m704-3a … -3g). Observed: "Prepare tracks" with
// Add current text, Delete selected reading and Clear track list; the status line ("No tracks added for export",
// "Exporting 150 tracks"); a tree table "Track name" / "Track #" (the reading, bold, with a book icon → its sections →
// one track per verse, "GEN1:1" numbered 1, 2 …; [+]/[−] boxes); the tabs "Export to iTunes" / "Burn CD"; "Export
// progress" with its bar; Help and Close.
// Ours (docs/OBSERVED.md, M10 Export; maintainer msg 50710): the same dialog and track list; the two tabs are replaced by
// one "Download audio" box: one WAV per track in a zip (default), or one WAV of everything; voice only; no Pro-edition
// note and no export limits. Rendering shows its progress on the bar and can be cancelled.
// UNVERIFIED: which nodes start expanded (here the readings, not their sections); what the original's selection of a
// section or verse row deletes (here: its reading).
import { useEffect, useRef, useState } from 'preact/hooks';
import { openHelp } from './help/bus';
import { HELP_TOPIC } from '../core/help/guide';
import type { ReadingsDb } from '../core/readings';
import { exportFileName, trackChant, trackList, tracksStatus, type ExportReading } from './exportTracks';
import { EXPORT_MODES, download, renderExport, wavPcm, workerPcmSource, type ExportMode } from './exportAudio';
import { fetchIntro } from './media';

type Props = {
  db: ReadingsDb;
  readings: ExportReading[];
  /** null: no reading is open (Add current text is off) */ onAdd: (() => string | null) | null;
  onDelete(i: number): void;
  onClear(): void;
  onClose(): void;
};

const FOCUSABLE = 'button, input, [tabindex="0"]';

export function ExportDialog({ db, readings, onAdd, onDelete, onClear, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState<ExportMode>('zip');
  // tt-4lj: the spoken introduction (Intro.mas) first; WavReadMe.txt says it is "needed for iTunes exports". Off by
  // default. UNVERIFIED: whether and where the original puts it (its export crashes under the reference).
  const [intro, setIntro] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const cancel = useRef<{ cancelled: boolean } | null>(null);
  const tracks = trackList(readings);
  const close = useRef(onClose);
  close.current = () => { if (cancel.current) cancel.current.cancelled = true; onClose(); };

  useEffect(() => {
    // Modal (the RecentDialog pattern): the rest of the app inert, Tab kept inside, Escape closes.
    const opener = document.activeElement as HTMLElement | null;
    const app = document.querySelector<HTMLElement>('.app');
    const outside = app ? Array.from(app.children).filter((c) => !c.contains(box.current)) as HTMLElement[] : [];
    for (const el of outside) el.inert = true;
    box.current?.querySelector<HTMLElement>('.ex-add')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close.current(); return; }
      if (e.key === 'Tab' && box.current) {
        const f = Array.from(box.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => !x.hasAttribute('disabled'));
        if (f.length) {
          const i = f.indexOf(document.activeElement as HTMLElement);
          const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
          e.preventDefault(); f[n].focus();
        }
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      for (const el of outside) el.inert = false;
      if (opener && document.contains(opener)) opener.focus?.();
    };
  }, []);

  const isOpen = (k: string, dflt: boolean) => open[k] ?? dflt;
  const flip = (k: string, dflt: boolean) => setOpen((o) => ({ ...o, [k]: !(o[k] ?? dflt) }));

  async function start() {
    if (!tracks.length || busy) return;
    setMsg(null);
    const tok = { cancelled: false };
    cancel.current = tok;
    setBusy({ done: 0, total: tracks.length });
    const src = workerPcmSource();
    try {
      const introPcm = intro ? wavPcm(await fetchIntro()) : null;
      const blob = await renderExport({
        tracks, mode, src, cancel: tok, intro: introPcm,
        text: (i) => { const t = tracks[i]; const c = trackChant(db, readings[t.reading], t); return 'error' in c ? c : c.text; },
        progress: (done, total) => { if (!tok.cancelled) setBusy({ done, total }); },
      });
      if (blob) download(blob, `${exportFileName(readings)}.${mode === 'zip' ? 'zip' : 'wav'}`);
      else setMsg('Export cancelled.');
    } catch (e) {
      setMsg(`Export failed: ${(e as Error).message}`);
    } finally {
      src.dispose?.();
      if (cancel.current === tok) cancel.current = null;
      setBusy(null);
    }
  }

  const rows: preact.JSX.Element[] = [];
  readings.forEach((r, ri) => {
    const rk = `r${ri}`, ro = isOpen(rk, true);
    const on = sel === ri ? ' on' : '';
    rows.push(
      <tr key={rk} class={`ex-reading${on}`} onClick={() => setSel(ri)}>
        <td><button type="button" class="ex-box" aria-expanded={ro} aria-label={ro ? 'Collapse' : 'Expand'}
          onClick={(e) => { e.stopPropagation(); flip(rk, true); }}>{ro ? '−' : '+'}</button>
          <span class="ex-ico ex-book" aria-hidden="true" />{r.label}</td><td />
      </tr>);
    if (!ro) return;
    for (const s of r.sections) {
      if (s.hidden) continue; // b8 2d: a section begun mid-way has no node (its tracks are counted: Levi starts at 31)
      const sk = `${rk}/${s.key}`, so = isOpen(sk, false);
      rows.push(
        <tr key={sk} class={`ex-section${on}`} onClick={() => setSel(ri)}>
          <td><span class="ex-ind1" /><button type="button" class="ex-box" aria-expanded={so} aria-label={so ? 'Collapse' : 'Expand'}
            onClick={(e) => { e.stopPropagation(); flip(sk, false); }}>{so ? '−' : '+'}</button>
            <span class="ex-ico ex-folder" aria-hidden="true" />{s.label}</td><td />
        </tr>);
      if (!so) continue;
      for (const t of tracks) if (t.reading === ri && t.section === s.key)
        rows.push(
          <tr key={`${sk}/${t.n}`} class={`ex-track${on}`} title={`${t.name}.wav`} data-name={t.name} onClick={() => setSel(ri)}>
            <td><span class="ex-ind2" /><span class="ex-ico ex-note" aria-hidden="true" />{t.label}</td><td class="ex-n">{t.n}</td>
          </tr>);
    }
  });

  const pct = busy && busy.total ? Math.round((busy.done / busy.total) * 100) : 0;
  return (
    <div class="scrim rc-scrim">
      <div class="rc ex" ref={box} role="dialog" aria-modal="true" aria-labelledby="ex-title">
        <div class="rc-title" id="ex-title">Export readings</div>
        <div class="rc-body">
          <div class="ex-cap">Prepare tracks</div>
          <div class="ex-prep">
            <button type="button" class="rc-btn ex-add" disabled={!onAdd || !!busy}
              onClick={() => { const e = onAdd?.(); setMsg(e ?? null); }}>Add current text</button>
            <div class="ex-prep2">
              <button type="button" class="rc-btn ex-del" disabled={sel === null || !!busy}
                onClick={() => { if (sel !== null) { onDelete(sel); setSel(null); setOpen({}); } }}>Delete selected reading</button>
              <button type="button" class="rc-btn ex-clear" disabled={!readings.length || !!busy}
                onClick={() => {
                  // b8 2c: the original asks first (Yes / No)
                  if (!window.confirm('Are you sure you want to delete all tracks?')) return;
                  onClear(); setSel(null); setOpen({});
                }}>Clear track list</button>
            </div>
          </div>
          <div class="ex-status" role="status">{tracksStatus(tracks.length)}</div>
          <div class="ex-table-wrap">
            <table class="ex-table">
              <thead><tr><th>Track name</th><th class="ex-n">Track #</th></tr></thead>
              <tbody>{rows}</tbody>
            </table>
          </div>
          <div class="ex-dl" role="group" aria-labelledby="ex-dl-cap">
            <div class="ex-dl-cap" id="ex-dl-cap">Download audio</div>
            {EXPORT_MODES.map((m) => (
              <label key={m.mode} class="ex-mode">
                <input type="radio" name="ex-mode" value={m.mode} checked={mode === m.mode} disabled={!!busy} onChange={() => setMode(m.mode)} />
                {m.label}
              </label>
            ))}
            {/* OURS (tt-4lj, b7 6-4lj-*: the original's export tree has no Intro track): a port-only extra */}
            <label class="ex-mode ex-intro ours" title="Not in the original, whose export has no Intro track: puts the spoken introduction (Intro.mas) first">
              <input type="checkbox" checked={intro} disabled={!!busy} onChange={() => setIntro(!intro)} />
              Add intro (port only)
            </label>
            <div class="ex-dl-note">WAV, 16-bit, 11,025 Hz mono; the voice only (no instrument).</div>
            <button type="button" class="rc-btn ex-go" disabled={!tracks.length || !!busy} onClick={start}>Download audio</button>
          </div>
          <div class="ex-prog-cap">Export progress</div>
          <div class="ex-prog-row">
            <progress class="ex-prog" max={100} value={pct} aria-label="Export progress" />
            {busy && <span class="ex-prog-n">{busy.done} / {busy.total}</span>}
            {busy && <button type="button" class="rc-btn ex-cancel" onClick={() => { if (cancel.current) cancel.current.cancelled = true; }}>Cancel</button>}
          </div>
          {msg && <div class="ex-msg" role="alert">{msg}</div>}
          <div class="rc-bottom ex-bottom">
            <button type="button" class="rc-btn" onClick={() => openHelp(HELP_TOPIC.export)}>Help</button>
            <button type="button" class="rc-btn ex-close" onClick={() => close.current()}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
