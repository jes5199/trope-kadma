// The Recent list's rules (src/ui/recent.ts; tt-ymn, reference msg 50706): most recent first, 8 kept, re-opening moves to the
// top, delete, a stored round-trip, and when the dialog opens at startup.
import {
  EMPTY_RECENT, RECENT_CAP, addReading, addTutorial, deleteReading, deleteTutorial, loadRecent, recentReading, reopenSelection,
  saveRecent, showRecentAtStartup, type RecentLists,
} from '../../src/ui/recent';

const r = (name: string, optionIdx = 0) => recentReading({ reading: name, optionIdx, partKey: 'LEVI' }, `${name}: Shabbat`);
const labels = (l: RecentLists) => l.readings.map((x) => x.label);
function memStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m };
}

describe('the reading list', () => {
  it('puts the latest first', () => {
    const l = [r('Noach'), r('Lech Lecha'), r('Vayeira')].reduce(addReading, EMPTY_RECENT);
    expect(labels(l)).toEqual(['Vayeira: Shabbat', 'Lech Lecha: Shabbat', 'Noach: Shabbat']);
  });
  it('keeps 8: a 9th drops the oldest (observed, m704-1b)', () => {
    const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    const l = names.map((n) => r(n)).reduce(addReading, EMPTY_RECENT);
    expect(RECENT_CAP).toBe(8);
    expect(labels(l)).toEqual(['I', 'H', 'G', 'F', 'E', 'D', 'C', 'B'].map((n) => `${n}: Shabbat`));
  });
  it('moves a re-opened entry to the top without duplicating it (UNVERIFIED R-RECENT-MOVE)', () => {
    const l = [r('A'), r('B'), r('C'), r('A')].reduce(addReading, EMPTY_RECENT);
    expect(labels(l)).toEqual(['A: Shabbat', 'C: Shabbat', 'B: Shabbat']);
  });
  it('tells options, special Maftirs and the annual Maftir apart', () => {
    const plain = recentReading({ reading: 'Mishpatim', optionIdx: 0, partKey: 'KOHEN' }, 'Mishpatim: Shabbat');
    const shekalim = recentReading({ reading: 'Mishpatim', optionIdx: 0, partKey: 'MAFTIR', maftirIdx: 15 }, 'Mishpatim: Shabbat Shekalim');
    const annual = recentReading({ reading: 'Mishpatim', optionIdx: 1, partKey: 'KOHEN', annualMaftir: true }, 'Mishpatim: Triennial');
    const other = recentReading({ reading: 'Mishpatim', optionIdx: 1, partKey: 'KOHEN' }, 'Mishpatim: Triennial');
    const l = [plain, shekalim, annual, other, shekalim].reduce(addReading, EMPTY_RECENT);
    expect(l.readings).toEqual([shekalim, other, annual, plain]);
    expect(shekalim).toEqual({ label: 'Mishpatim: Shabbat Shekalim', reading: 'Mishpatim', optionIdx: 0, maftirIdx: 15 });
  });
  it('reopens on the first tab, never the one last viewed (m704-1e)', () => {
    expect(r('Vayeitzei')).not.toHaveProperty('partKey');
    expect(reopenSelection(r('Vayeitzei'), 'KOHEN')).toEqual({ reading: 'Vayeitzei', optionIdx: 0, partKey: 'KOHEN' });
    const m = recentReading({ reading: 'Mishpatim', optionIdx: 0, partKey: 'MAFTIR', maftirIdx: 15 }, 'x');
    expect(reopenSelection(m, 'KOHEN')).toEqual({ reading: 'Mishpatim', optionIdx: 0, partKey: 'KOHEN', maftirIdx: 15 });
  });
  it('deletes the chosen entry only', () => {
    const l = deleteReading([r('A'), r('B'), r('C')].reduce(addReading, EMPTY_RECENT), 1);
    expect(labels(l)).toEqual(['C: Shabbat', 'A: Shabbat']);
  });
});

describe('the tutorial list', () => {
  it('is kept apart from the readings, 8 deep (UNVERIFIED R-RECENT-TUT-CAP), latest first, no duplicates', () => {
    let l = addReading(EMPTY_RECENT, r('A'));
    for (let i = 0; i < 10; i++) l = addTutorial(l, { label: `Esther Tutorial: lesson ${i}`, set: 0, idx: i });
    l = addTutorial(l, { label: 'Esther Tutorial: lesson 5', set: 0, idx: 5 });
    expect(l.tutorials.map((t) => t.idx)).toEqual([5, 9, 8, 7, 6, 4, 3, 2]);
    expect(labels(l)).toEqual(['A: Shabbat']);
    expect(deleteTutorial(l, 0).tutorials.map((t) => t.idx)).toEqual([9, 8, 7, 6, 4, 3, 2]);
  });
});

describe('persistence', () => {
  it('round-trips through storage', () => {
    const s = memStore();
    const l = addTutorial([r('A'), recentReading({ reading: 'B', optionIdx: 2, partKey: 'K', annualMaftir: true }, 'B: x')].reduce(addReading, EMPTY_RECENT),
      { label: 'Esther Tutorial: The melody of Etnachta trope phrases', set: 3, idx: 4 });
    saveRecent(l, s);
    expect(loadRecent(s)).toEqual(l);
  });
  it('drops what it cannot read', () => {
    const s = memStore();
    expect(loadRecent(s)).toEqual(EMPTY_RECENT);
    s.setItem('tt.recent', '{not json');
    expect(loadRecent(s)).toEqual(EMPTY_RECENT);
    s.setItem('tt.recent', JSON.stringify({ readings: [{ label: 'ok', reading: 'A', optionIdx: 0 }, { label: 'bad', reading: 'B', optionIdx: -1 }, 7,
      { label: 'bad maftir', reading: 'C', optionIdx: 0, maftirIdx: 'x' }, { reading: 'D', optionIdx: 0 }],
      tutorials: [{ label: 't', set: 0 }] }));
    expect(loadRecent(s)).toEqual({ readings: [{ label: 'ok', reading: 'A', optionIdx: 0 }], tutorials: [] });
  });
});

describe('showRecentAtStartup', () => {
  it('opens when the address names no reading, in a browser a person drives', () => {
    expect(showRecentAtStartup('', '', false)).toBe(true);
    expect(showRecentAtStartup('#', '?today=2026-12-04', false)).toBe(true);
  });
  it('stays shut for a reading address, ?norecent, or an automated browser unless ?recent', () => {
    expect(showRecentAtStartup("#B'reisheet/0/KOHEN", '', false)).toBe(false);
    expect(showRecentAtStartup('', '?norecent', false)).toBe(false);
    expect(showRecentAtStartup('', '', true)).toBe(false);
    expect(showRecentAtStartup('', '?recent', true)).toBe(true);
  });
});
