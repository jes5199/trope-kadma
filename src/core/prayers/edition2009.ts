// Tefillah Trainer 2.1's own prayer data (Jan 2009, data-tftr2009/README.txt): 47 prayer files that the 2014 copy
// (data/prayers, what prayers mode lists) does not have (only-in-2009.txt). They are made reachable as one extra
// "service", the "2009 edition" prayer book's only list. OURS and UNVERIFIED: 2.1 lists them in its own 28 services; we
// do not replace the 2014 services with 2009's (983 files differ between the two copies). Pure.
import { fileKey, parsePrayerFileName, type Service, type ServiceItem, type ServiceSection } from './catalog';

/** The prayer book (Prayer preferences) whose only list is the 2009-only prayers. */
export const EDITION_2009_BOOK = '2009 edition: prayers only in Tefillah Trainer 2.1 (UNVERIFIED)';
/** The synthetic service's Service_Day: no other prayer book lists it (options.ts listedFor), except "All". */
export const EDITION_2009_DAY = '2009 edition';

const isMotifFile = (f: string) => /^m\d+[a-z]_/i.test(f);

/** The only-in-2009 file names, one per line (blank lines and surrounding blanks ignored). */
export const parseOnlyList = (text: string): string[] => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** The list less any file the 2014 services name (case-insensitively, as on Windows: only-in-2009.txt compares names
 *  case-sensitively, and 5.1.1.215.3.3a_…_Gevurot_melody_Pent.xml is the 2014 copy's …_Melody_… file). Those resolve
 *  to the 2014 copy, as everything the 2014 services name does. */
export function only2009(only: readonly string[], services2014: readonly Service[]): string[] {
  const named = new Set<string>();
  for (const s of services2014) for (const sec of s.sections) for (const it of sec.items) { named.add(fileKey(it.prayer)); if (it.motif) named.add(fileKey(it.motif)); }
  return only.filter((f) => !named.has(fileKey(f)));
}

/**
 * One service listing the 2009-only prayers: a section per 2009 service that names any of them (its items as 2009
 * lists them: display name, melody file, description), in Service_Order; then "Not in a 2009 service" for the rest,
 * by file name, each shown by the prayer part of its name. Motif (melody-only) files are not listed as prayers.
 */
export function edition2009Service(services2009: readonly Service[], only: readonly string[]): Service {
  const keys = new Set(only.map(fileKey));
  const seen = new Set<string>();
  const sections: ServiceSection[] = [];
  let idx = 1;
  for (const s of [...services2009].sort((a, b) => a.order - b.order || a.idx - b.idx)) {
    const items: ServiceItem[] = [];
    for (const sec of s.sections) for (const it of sec.items) {
      const k = fileKey(it.prayer);
      if (!keys.has(k) || seen.has(k)) continue;
      seen.add(k);
      items.push({ ...it, idx: idx++ });
    }
    if (items.length) sections.push({ idx: idx++, title: (s.description.trim() || s.file.replace(/\.svc$/i, '')), items });
  }
  const rest = only.filter((f) => !seen.has(fileKey(f)) && !isMotifFile(f)).sort((a, b) => a.localeCompare(b));
  if (rest.length) {
    sections.push({ idx: idx++, title: 'Not in a 2009 service', items: rest.map((f) => {
      const n = parsePrayerFileName(f);
      const name = [n.prayer, n.label].filter(Boolean).join(' - ') || f.replace(/\.xml$/i, '');
      return { idx: idx++, display: name, prayer: f, motif: '', description: '', defaultSelection: '?' };
    }) });
  }
  return {
    idx: 9009, order: 9009, file: '2009-edition.svc', nusach: '', denomination: 'Tefillah Trainer 2.1 (2009)', siddur: '', shul: '',
    day: EDITION_2009_DAY, time: 'All', description: 'Tefillah Trainer 2.1 (2009): prayers not in the 2014 data (UNVERIFIED)',
    creatorId: 0, date: '2009', sections,
  };
}
