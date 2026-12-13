// The "Custom readings" form (M11), laid out after the original's (shots/m553c/c01, c03-*, c04, c09, c34): the name
// combo with Save and Delete; the type radios with "Export custom reading..." under them; the slots, each a read-only
// box with Edit and Clear; Open, Cancel, Help. Edit opens the "Edit <slot> reading" panel on the right (book, starting
// and ending chapter and verse, zero-padded; Set, Cancel) and greys the rest of the form; so does the export panel.
//
// Deliberate differences (docs/OBSERVED.md batch M11):
//   - Edit reloads the slot's range (the original's panel keeps whatever it last showed: J3, an artefact);
//   - Save and Delete are disabled while the name is empty (the original saves and deletes the placeholder text);
//   - the export panel has Download in place of the original's From/To e-mail fields and Export (its vendor server is
//     gone), and the form has "Import custom reading..." (OURS); the note under Export is our wording.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  CUSTOM_TYPES, MAX_READINGS, totalProblem, chapterList, customType, nameProblem, optionType, pad2, rangeProblem, removeNamed, slotText,
  sortedNames, toChapterList, toVerseList, upsert, verseList, chapterLimit, type ChapterLimit, type CustomReading, type CustomTypeId,
} from '../../core/custom/custom';
import { buildExchange, exchangeFileName, EXTENSION, type ExportOptions, NO_OPTIONS } from '../../core/custom/exchange';
import { parseRange, BOOK_CODES } from '../../core/catalog/range';
import { styleType } from '../../core/melody/styles';
import type { Style } from '../../core/melody/tropedef';
import type { ReadingsDb } from '../../core/readings';
import { openHelp } from '../help/bus';
import { HELP_TOPIC } from '../../core/help/guide';
import type { Prefs } from '../store';
import { importReading, readImportFile } from './importFile';

const PLACEHOLDER = '- Select reading or enter new name -';

type Props = {
  db: ReadingsDb; list: readonly CustomReading[]; prefs: Prefs; styles: readonly Style[] | null;
  /** the chapters some sedrot.xml reading reads (readChapters; R-CUSTOM-READ-CHAPTER) */ read?: ChapterLimit;
  /** store the list (and, after an import, the prefs); false when storage refused it */
  onStore(list: CustomReading[], prefs?: Prefs): boolean;
  onOpen(r: CustomReading): void; onClose(): void;
  /** the reading to show first (the last one opened or saved) */ initial?: string | null;
};
type Edit = { key: string; book: string; fc: number | null; fv: number | null; tc: number | null; tv: number | null };
type Msg = { text: string; yes?: () => void };

const CODE_OF: Record<string, string> = Object.fromEntries(Object.entries(BOOK_CODES).map(([c, id]) => [id, c]));

export function CustomReadings({ db, list, prefs, styles, read, onStore, onOpen, onClose, initial }: Props) {
  const start = list.find((r) => r.name === initial) ?? null;
  const [name, setName] = useState(start?.name ?? '');
  const [type, setType] = useState<CustomTypeId>(start?.type ?? 'torah');
  const [slots, setSlots] = useState<Record<string, string>>(start?.slots ?? {});
  const [edit, setEdit] = useState<Edit | null>(null);
  const [exporting, setExporting] = useState<ExportOptions | null>(null);
  const [msg, setMsg] = useState<Msg | null>(null);
  const t = customType(type);
  const limit = chapterLimit(type, read);
  const names = useMemo(() => sortedNames(list), [list]);
  const saved = list.some((r) => r.name === name);
  const anySlot = t.slots.some((s) => slots[s.key]);
  const current = (): CustomReading => ({ name, type, slots: Object.fromEntries(t.slots.filter((s) => slots[s.key]).map((s) => [s.key, slots[s.key]])) });

  // Modal, as the other dialogs: the app behind is inert, Escape closes the innermost panel, focus returns to the opener.
  const box = useRef<HTMLDivElement>(null);
  const esc = useRef(() => {});
  esc.current = () => { if (msg) setMsg(null); else if (edit) setEdit(null); else if (exporting) setExporting(null); else onClose(); };
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const app = document.querySelector<HTMLElement>('.app');
    const outside = app ? Array.from(app.children).filter((c) => !c.contains(box.current)) as HTMLElement[] : [];
    for (const el of outside) el.inert = true;
    box.current?.querySelector<HTMLElement>('input')?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); esc.current(); } };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); for (const el of outside) el.inert = false; opener?.focus?.(); };
  }, []);

  const load = (n: string) => {
    const r = list.find((x) => x.name === n);
    setName(n);
    if (r) { setType(r.type); setSlots({ ...r.slots }); }
  };
  const pickType = (id: CustomTypeId) => {
    // a slot the new type can hold (Torah ↔ High Holidays Torah, a book both list) is kept; the others are cleared
    setSlots((s) => Object.fromEntries(Object.entries(s).filter(([k, v]) => customType(id).slots.some((x) => x.key === k) && !rangeProblem(db, id, v))));
    setType(id);
  };
  const save = () => {
    const np = nameProblem(name);
    if (np) { setMsg({ text: np }); return; }
    const tp = totalProblem(db, current().slots);
    if (tp) { setMsg({ text: tp }); return; }
    if (!saved && list.length >= MAX_READINGS) { setMsg({ text: `There are already ${MAX_READINGS} custom readings. Delete one first.` }); return; }
    const ok = onStore(upsert(list, current()));
    setMsg({ text: ok ? `Custom reading ${name} was saved.` : `Custom reading ${name} could not be saved: the browser refused to store it.` });
  };
  const del = () => setMsg({
    text: `Do you want to delete the custom reading ${name}?`,
    yes: () => {
      const ok = onStore(removeNamed(list, name));
      setMsg({ text: ok ? `Custom reading ${name} was deleted.` : `Custom reading ${name} could not be deleted: the browser refused to store it.` });
      if (ok) { setName(''); setSlots({}); }
    },
  });

  // ---- the Edit panel
  const openEdit = (key: string) => {
    const raw = slots[key];
    if (raw) {
      const r = parseRange(raw);
      setEdit({ key, book: CODE_OF[r.book] ?? '', fc: r.from.ch, fv: r.from.v, tc: r.to.ch, tv: r.to.v });
    } else setEdit({ key, book: '', fc: null, fv: null, tc: null, tv: null });
  };
  /** After a change, every later field is the first value its list allows, unless the old value is still in it. */
  const settle = (e: Edit): Edit => {
    if (!e.book) return { ...e, fc: null, fv: null, tc: null, tv: null };
    const chs = chapterList(db, e.book, limit);
    const fc = e.fc !== null && chs.includes(e.fc) ? e.fc : chs[0] ?? null;
    if (fc === null) return { ...e, fc, fv: null, tc: null, tv: null };
    const vs = verseList(db, e.book, fc);
    const fv = e.fv !== null && vs.includes(e.fv) ? e.fv : vs[0] ?? null;
    const tcs = toChapterList(db, e.book, fc, limit);
    const tc = e.tc !== null && tcs.includes(e.tc) ? e.tc : fc;
    const tvs = fv === null ? [] : toVerseList(db, e.book, fc, fv, tc);
    const tv = e.tv !== null && tvs.includes(e.tv) ? e.tv : tvs[0] ?? null;
    return { ...e, fc, fv, tc, tv };
  };
  const change = (patch: Partial<Edit>) => setEdit((e) => (e ? settle({ ...e, ...patch }) : e));
  const canSet = !!edit && !!edit.book && edit.fc !== null && edit.fv !== null && edit.tc !== null && edit.tv !== null;
  const set = () => {
    if (!edit || !canSet) return;
    const raw = slotText(edit.book, edit.fc!, edit.fv!, edit.tc!, edit.tv!);
    const p = rangeProblem(db, type, raw);
    if (p) { setMsg({ text: p }); return; }
    const tp = totalProblem(db, { ...current().slots, [edit.key]: raw });
    if (tp) { setMsg({ text: tp }); return; }
    setSlots((s) => ({ ...s, [edit.key]: raw }));
    setEdit(null);
  };

  // ---- export / import (OURS)
  const download = () => {
    if (!exporting) return;
    const r = current();
    const td = styleType(optionType(r));
    const mine = prefs.styles[td];
    const text = buildExchange({ reading: r, options: exporting, melodies: mine ? { [td]: mine } : {} });
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = exchangeFileName(r.name);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExporting(null);
    setMsg({ text: `Custom reading ${r.name} was exported to ${a.download}.` });
  };
  const fileInput = useRef<HTMLInputElement>(null);
  const importFile = async (f: File | undefined) => {
    if (!f) return;
    const text = await readImportFile(f);
    if (typeof text !== 'string') { setMsg({ text: text.error }); return; }
    const r = importReading(text, { db, list, prefs, styles });
    if (!r.ok) { setMsg({ text: r.message }); return; }
    const apply = () => {
      const ok = onStore(r.list, r.prefs);
      if (!ok) { setMsg({ text: `Custom reading ${r.reading.name} could not be saved: the browser refused to store it.` }); return; }
      setName(r.reading.name); setType(r.reading.type); setSlots({ ...r.reading.slots });
      setMsg({ text: r.message });
    };
    // over a saved name: ask first, as Delete does
    if (r.replaces) setMsg({ text: `A custom reading named ${r.reading.name} is already saved. Do you want to replace it?`, yes: apply });
    else apply();
  };

  const busy = !!edit || !!exporting || !!msg;
  const opts = (xs: number[]) => xs.map((x) => <option key={x} value={x}>{pad2(x)}</option>);
  const editLabel = edit ? t.slots.find((s) => s.key === edit.key)?.label ?? edit.key : '';

  return (
    <div class="scrim cr-scrim">
      <div class="cr" ref={box} role="dialog" aria-modal="true" aria-label="Custom readings">
        <fieldset class="cr-top" disabled={busy}>
          <label class="cr-name-label" for="cr-name">Custom reading name:</label>
          <span class="cr-combo">
            <input id="cr-name" class="cr-name" value={name} placeholder={PLACEHOLDER} maxLength={64}
              onInput={(e) => setName((e.target as HTMLInputElement).value)} />
            <select class="cr-names" aria-label="Saved custom readings" value=""
              onChange={(e) => { const v = (e.target as HTMLSelectElement).value; if (v) load(v); }}>
              <option value="">{PLACEHOLDER}</option>
              {names.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </span>
          <button type="button" class="cr-btn" disabled={!name.trim()} onClick={save}>Save</button>
          <button type="button" class="cr-btn" disabled={!name.trim() || !saved} onClick={del}>Delete</button>
        </fieldset>
        <div class="cr-body">
          <fieldset class="cr-left" disabled={busy}>
            <div class="cr-types" role="radiogroup" aria-labelledby="cr-type-cap">
              <div class="cr-cap" id="cr-type-cap">Custom reading type</div>
              {CUSTOM_TYPES.map((x) => (
                <label key={x.id}><input type="radio" name="cr-type" checked={type === x.id} onChange={() => pickType(x.id)} />{x.label}</label>
              ))}
            </div>
            <button type="button" class="cr-btn cr-wide" disabled={!anySlot} onClick={() => setExporting({ ...NO_OPTIONS })}>Export custom reading...</button>
            <button type="button" class="cr-btn cr-wide" onClick={() => fileInput.current?.click()}>Import custom reading...</button>
            <input ref={fileInput} type="file" accept={`${EXTENSION},application/json`} hidden aria-label="Custom reading file"
              onChange={(e) => { const el = e.target as HTMLInputElement; void importFile(el.files?.[0]); el.value = ''; }} />
            <p class="cr-note">Export saves this reading as a {EXTENSION} file for a student. The student opens it with
              Import, or drops it on the window.</p>
          </fieldset>
          <fieldset class="cr-slots" disabled={busy}>
            {t.slots.map((s) => (
              <div key={s.key} class={`cr-slot${s.key === 'MAFTIR' ? ' cr-gap' : ''}${edit?.key === s.key ? ' on' : ''}`}>
                <span class="cr-slot-label" id={`cr-${s.key}`}>{s.label}</span>
                <input readOnly class="cr-range" aria-labelledby={`cr-${s.key}`} value={slots[s.key] ?? ''} />
                <button type="button" class="cr-btn cr-small" aria-label={`Edit ${s.label}`} onClick={() => openEdit(s.key)}>Edit</button>
                <button type="button" class="cr-btn cr-small" aria-label={`Clear ${s.label}`} onClick={() => setSlots((x) => { const { [s.key]: _, ...rest } = x; return rest; })}>Clear</button>
              </div>
            ))}
          </fieldset>
          <div class="cr-right">
            {edit && (
              <div class="cr-panel" role="group" aria-label={`Edit ${editLabel} reading`}>
                <div class="cr-panel-title">Edit {editLabel} reading</div>
                <label class="cr-row">Select book:
                  <select aria-label="Select book" value={edit.book} onChange={(e) => change({ book: (e.target as HTMLSelectElement).value, fc: null, fv: null, tc: null, tv: null })}>
                    <option value="">-Select a book-</option>
                    {t.books.map((x) => <option key={x.code} value={x.code}>{x.label}</option>)}
                  </select>
                </label>
                <div class="cr-row">
                  <label>Starting chapter:
                    <select aria-label="Starting chapter" value={edit.fc ?? ''} onChange={(e) => change({ fc: Number((e.target as HTMLSelectElement).value) })}>
                      {edit.book && opts(chapterList(db, edit.book, limit))}
                    </select></label>
                  <label>:verse
                    <select aria-label="Starting verse" value={edit.fv ?? ''} onChange={(e) => change({ fv: Number((e.target as HTMLSelectElement).value) })}>
                      {edit.book && edit.fc !== null && opts(verseList(db, edit.book, edit.fc))}
                    </select></label>
                </div>
                <div class="cr-row">
                  <label>To chapter:
                    <select aria-label="To chapter" value={edit.tc ?? ''} onChange={(e) => change({ tc: Number((e.target as HTMLSelectElement).value) })}>
                      {edit.book && edit.fc !== null && opts(toChapterList(db, edit.book, edit.fc, limit))}
                    </select></label>
                  <label>:verse
                    <select aria-label="To verse" value={edit.tv ?? ''} onChange={(e) => change({ tv: Number((e.target as HTMLSelectElement).value) })}>
                      {edit.book && edit.fc !== null && edit.fv !== null && edit.tc !== null && opts(toVerseList(db, edit.book, edit.fc, edit.fv, edit.tc))}
                    </select></label>
                </div>
                <div class="cr-row cr-panel-btns">
                  <button type="button" class="cr-btn" disabled={!canSet} onClick={set}>Set</button>
                  <button type="button" class="cr-btn" onClick={() => setEdit(null)}>Cancel</button>
                </div>
              </div>
            )}
            {exporting && (
              <div class="cr-panel" role="group" aria-label="Export custom reading info">
                <div class="cr-panel-title">Export custom reading info</div>
                <div class="cr-cap">On recipient's computer:</div>
                {([['useMyMelody', 'Use my melody setting'], ['hideMusic', 'Hide music'], ['hebrewInMusic', 'Use Hebrew text in music']] as const).map(([k, label]) => (
                  <label key={k} class="cr-check"><input type="checkbox" checked={exporting[k]}
                    onChange={(e) => setExporting({ ...exporting, [k]: (e.target as HTMLInputElement).checked })} />{label}</label>
                ))}
                <p class="cr-note">{name.trim() ? <>Saves <code>{exchangeFileName(name)}</code> for the student to import.</> : 'Enter a custom reading name first.'}</p>
                <div class="cr-row cr-panel-btns">
                  <button type="button" class="cr-btn" onClick={() => setExporting(null)}>Cancel</button>
                  <button type="button" class="cr-btn" disabled={!!nameProblem(name)} onClick={download}>Download</button>
                </div>
              </div>
            )}
            <fieldset class="cr-actions" disabled={busy}>
              <button type="button" class="cr-btn" disabled={!anySlot} onClick={() => { const tp = totalProblem(db, current().slots); if (tp) setMsg({ text: tp }); else onOpen(current()); }}>Open</button>
              <button type="button" class="cr-btn" onClick={onClose}>Cancel</button>
              <button type="button" class="cr-btn" onClick={() => openHelp(HELP_TOPIC.custom)}>Help</button>
            </fieldset>
          </div>
        </div>
        {msg && (
          <div class="cr-msg" role="alertdialog" aria-label="Custom readings" aria-describedby="cr-msg-text">
            <p id="cr-msg-text">{msg.text}</p>
            {msg.yes
              ? <div class="cr-row cr-panel-btns"><button type="button" class="cr-btn" ref={(b) => b?.focus()} onClick={msg.yes}>Yes</button><button type="button" class="cr-btn" onClick={() => setMsg(null)}>No</button></div>
              : <div class="cr-row cr-panel-btns"><button type="button" class="cr-btn" ref={(b) => b?.focus()} onClick={() => setMsg(null)}>OK</button></div>}
          </div>
        )}
      </div>
    </div>
  );
}
