// Reference b55/b56: after a tab click (the Maftir tab: b55 staff-end/e55-*-staff0.png; b56 staff-end/e56-*-staff.png, 16 of
// them; b56 7-exo40-maftir-trope-colours-full.png) the staff pane shows the system holding the tab's first word as its
// TOP row (only the lyric bottoms of the row above it peek in at y ≈ 0–8). Ours scrolled the least that shows it, which
// puts a system below the view at the pane's BOTTOM (4 rows of earlier music above the Maftir's). R-STAFF-TAB-TOP:
// a tab click (App's jump counter → Staff `jumpN`) brings that system to the top; playback and clicks keep the least
// scroll (the original's there: UNVERIFIED). The DOM path (Staff's effect, App's prop) needs a browser: UNVERIFIED here.
import fs from 'node:fs';
import path from 'node:path';
import { staffScroll } from '../../src/ui/Staff';

// the reference's staff pane: ~440 px of systems (b56 staff shots are 470 px with the status bar), a system ~96 px
const pane = { top: 700, bottom: 1140 };
const below = { top: 700 + 2000, bottom: 700 + 2096 }; // the Maftir's system, far down the whole reading's staff

describe('R-STAFF-TAB-TOP (staffScroll)', () => {
  it('a tab click: the system ends at the pane\'s top (4 px down), as the shots', () => {
    const dy = staffScroll(pane, below, true);
    expect(below.top - dy - pane.top).toBe(4);
  });
  it('red: the least-scroll rule (ours before b56) leaves it at the pane\'s bottom, three rows of earlier music above it', () => {
    const dy = staffScroll(pane, below, false);
    expect(pane.bottom - (below.bottom - dy)).toBe(4);
    expect(below.top - dy - pane.top).toBeGreaterThan(300);
  });
  it('unchanged otherwise: in view → no scroll; above the view → to the top', () => {
    expect(staffScroll(pane, { top: 800, bottom: 896 }, false)).toBe(0);
    expect(staffScroll(pane, { top: 500, bottom: 596 }, false)).toBe(-204);
    // a tab click on a system already in view still puts it at the top
    expect(staffScroll(pane, { top: 800, bottom: 896 }, true)).toBe(96);
  });
  it('wired: App passes the jump counter of a selecting jump (a tab click) and nothing else', () => {
    const app = fs.readFileSync(path.resolve(__dirname, '../../src/ui/App.tsx'), 'utf8');
    expect(app).toContain('jumpN={jump.select ? jump.n : undefined}');
    // positive control: the tab bar's click is the selecting jump
    expect(app).toMatch(/onPick=\{\(k\) => choose\(\{[^}]*partKey: k \}, true\)\}/);
  });
});
