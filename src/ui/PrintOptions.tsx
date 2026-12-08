// The "Print" dialog (tt-10f), opened by the toolbar's Print button. Layout after the original's
// (shots/m704/m704-4-print-dialog.png): "Print options" with Print Hebrew (and translation), Print Music, Cancel and
// Help on the left; "Printer settings" (margins, page alignment, saturation, font size) and the copies / pages box on
// the right. A working copy: Print Hebrew / Print Music keep the settings (they persist with the prefs) and print;
// Cancel or Escape discards them. OUR CHOICE (not observed): whether the original keeps settings on Cancel.
import { useEffect, useRef, useState } from 'preact/hooks';
import { openHelp } from './help/bus';
import { HELP_TOPIC } from '../core/help/guide';
import { FONT_MAX, FONT_MIN, FONT_STEP, SAT_STEPS, browserHints, parseMargin, type PrintPrefs } from './print';

export type PrintKind = 'hebrew' | 'music';
type Props = { value: PrintPrefs; onPrint(kind: PrintKind, p: PrintPrefs): void; onCancel(): void };

const pageNum = (t: string): number | null => (/^\s*\d+\s*$/.test(t) && +t >= 1 ? +t : null);

export function PrintOptions({ value, onPrint, onCancel }: Props) {
  const [p, setP] = useState<PrintPrefs>(value);
  const [lr, setLr] = useState(String(value.lrMargin));
  const [tb, setTb] = useState(String(value.tbMargin));
  const set = (q: Partial<PrintPrefs>) => setP((o) => ({ ...o, ...q }));
  const first = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const cancel = useRef(onCancel);
  cancel.current = onCancel;

  useEffect(() => {
    // Modal as Manage sections: the rest of the app inert, Tab cycles inside, focus returns to the opener.
    const opener = document.activeElement as HTMLElement | null;
    const app = document.querySelector<HTMLElement>('.app');
    const outside = app ? Array.from(app.children).filter((c) => !c.contains(box.current)) as HTMLElement[] : [];
    for (const el of outside) el.inert = true;
    first.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel.current(); return; }
      if (e.key === 'Tab' && box.current) {
        const f = Array.from(box.current.querySelectorAll<HTMLElement>('button, input, select')).filter((x) => !x.hasAttribute('disabled'));
        if (f.length) {
          const i = f.indexOf(document.activeElement as HTMLElement);
          const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
          e.preventDefault(); f[n].focus();
        }
      }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); for (const el of outside) el.inert = false; opener?.focus?.(); };
  }, []);

  const hints = browserHints(p);
  return (
    <div class="scrim pr-scrim">
      <div class="pr" ref={box} role="dialog" aria-modal="true" aria-labelledby="pr-title">
        <div class="ms-title" id="pr-title">Print</div>
        <div class="pr-body">
          <div class="pr-left">
            <div class="pr-head">Print options</div>
            <button type="button" class="ms-btn pr-btn" ref={first} data-print="hebrew" onClick={() => onPrint('hebrew', p)}>
              Print <u>H</u>ebrew (and translation)</button>
            <button type="button" class="ms-btn pr-btn" data-print="music" onClick={() => onPrint('music', p)}>Print <u>M</u>usic</button>
            <button type="button" class="ms-btn pr-btn pr-gap" onClick={onCancel}><u>C</u>ancel</button>
            <button type="button" class="ms-btn pr-btn" onClick={() => openHelp(HELP_TOPIC.print)}>He<u>l</u>p</button>
            {hints && <p class="pr-hint" role="note">{hints}</p>}
          </div>
          <div class="pr-right">
            <fieldset class="pr-group">
              <legend>Printer settings</legend>
              <div class="pr-affects">(Affects Hebrew and translation printing only)</div>
              <label class="pr-margin"><span>Left and right margins:</span>
                <input type="text" name="lrMargin" value={lr} size={4}
                  onInput={(e) => { const t = e.currentTarget.value; setLr(t); const n = parseMargin(t); if (n !== null) set({ lrMargin: n }); }} />
                <span>inches</span></label>
              <label class="pr-margin"><span>Top and bottom margins:</span>
                <input type="text" name="tbMargin" value={tb} size={4}
                  onInput={(e) => { const t = e.currentTarget.value; setTb(t); const n = parseMargin(t); if (n !== null) set({ tbMargin: n }); }} />
                <span>inches</span></label>
              <div class="pr-align" role="radiogroup" aria-label="Page alignment">
                <span>Page alignment:</span>
                <span class="pr-radios">
                  <label><input type="radio" name="align" checked={!p.landscape} onChange={() => set({ landscape: false })} />Portrait
                    <span class="pr-page portrait" aria-hidden="true" /></label>
                  <label><input type="radio" name="align" checked={p.landscape} onChange={() => set({ landscape: true })} />Landscape
                    <span class="pr-page landscape" aria-hidden="true" /></label>
                </span>
              </div>
              <label class="pr-slider-label" for="pr-sat">Trope group background color saturation:</label>
              <div class="pr-slider">
                <span>Pale</span>
                <input id="pr-sat" type="range" name="saturation" min={0} max={SAT_STEPS} step={1} value={p.saturation}
                  onInput={(e) => set({ saturation: +e.currentTarget.value })} />
                <span>Dark</span>
              </div>
              <label class="pr-slider-label" for="pr-font">Print font size<br />(&gt;1x will override Torah text formatting):</label>
              <input id="pr-font" class="pr-font" type="range" name="fontScale" min={FONT_MIN} max={FONT_MAX} step={FONT_STEP} value={p.fontScale}
                onInput={(e) => set({ fontScale: Math.round(+e.currentTarget.value * 10) / 10 })} />
              <div class="pr-ticks" aria-hidden="true"><span>0.5x</span><span>1.0x</span><span>1.5x</span><span>2.0x</span></div>
              <output class="pr-font-val" for="pr-font">{p.fontScale.toFixed(1)}x</output>
            </fieldset>
            <fieldset class="pr-group pr-pages">
              <label class="pr-copies">Copies: <input type="number" name="copies" min={1} value={p.copies}
                onInput={(e) => { const n = pageNum(e.currentTarget.value); if (n) set({ copies: n }); }} /></label>
              <label><input type="radio" name="range" checked={p.allPages} onChange={() => set({ allPages: true })} />Print all</label>
              <div class="pr-range">
                <label><input type="radio" name="range" checked={!p.allPages} onChange={() => set({ allPages: false })} />Print</label>
                <label class={p.allPages ? 'off' : ''}>from: <input type="text" name="fromPage" size={3} disabled={p.allPages}
                  value={p.fromPage ?? ''} onInput={(e) => set({ fromPage: pageNum(e.currentTarget.value) })} /></label>
                <label class={p.allPages ? 'off' : ''}>through: <input type="text" name="throughPage" size={3} disabled={p.allPages}
                  value={p.throughPage ?? ''} onInput={(e) => set({ throughPage: pageNum(e.currentTarget.value) })} /></label>
              </div>
              {/* UNVERIFIED: the list's other entries were not observed; only its default is offered. */}
              <select name="which" aria-label="Pages to print"><option>All selected pages</option></select>
              <label class="pr-blank"><input type="checkbox" name="extraBlank" checked={p.extraBlank}
                onChange={(e) => set({ extraBlank: e.currentTarget.checked })} />
                Emit extra blank page (for multi-copy 2-sided printing of printouts with odd number of pages)</label>
            </fieldset>
          </div>
        </div>
      </div>
    </div>
  );
}
