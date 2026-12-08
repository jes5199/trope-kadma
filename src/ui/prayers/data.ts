// Prayers mode's content (tt-co6): services.json and the prayer files, fetched on first use (never at page load).
// File names are matched case-insensitively (core/prayers/catalog.ts fileKey): the client asks for the lower-case name,
// which the dev server folds (tools/content-plugin.ts caseFold) and the build copies lower-cased
// (tools/static-assets-plugin.ts).
import { fileKey, parseServices, type Service } from '../../core/prayers/catalog';
import { parsePrayer, type Prayer } from '../../core/prayers/parse';
import { edition2009Service, only2009, parseOnlyList } from '../../core/prayers/edition2009';
import { fetchText } from '../store';

/** The 2009-only prayer files (Tefillah Trainer 2.1's data, data-tftr2009), by fileKey: served from their own folder. */
const ONLY_2009 = new Set<string>();
export const prayerUrl = (file: string): string => {
  const k = fileKey(file);
  return ONLY_2009.has(k) ? `${EDITION_2009_ROOT}/prayers/${encodeURIComponent(k)}` : `/content/prayers/${encodeURIComponent(k)}`;
};
export const SERVICES_URL = '/content/services.json';
/** The 2009 data (tools/content-plugin.ts dev, tools/static-assets-plugin.ts build): its services.json, the list of
 *  its prayers not in the 2014 copy, and those prayer files (lower-cased). */
export const EDITION_2009_ROOT = '/content/tftr2009';

/** Marks the 2009-only files (prayerUrl serves them from the 2009 folder). */
export function register2009(only: readonly string[]) { for (const f of only) ONLY_2009.add(fileKey(f)); }

/** The 2009 edition's one service, or null when its data is not served (the 2014 services still load). */
async function load2009(services2014: readonly Service[]): Promise<Service | null> {
  try {
    const [svc, only] = await Promise.all([fetchText(`${EDITION_2009_ROOT}/services.json`), fetchText(`${EDITION_2009_ROOT}/only-in-2009.txt`)]);
    const files = only2009(parseOnlyList(only), services2014);
    register2009(files);
    return edition2009Service(parseServices(svc), files);
  } catch { return null; }
}

let services: Promise<Service[]> | null = null;
export function loadServices(): Promise<Service[]> {
  return (services ??= fetchText(SERVICES_URL).then(parseServices)
    .then(async (all) => { const e = await load2009(all); return e ? [...all, e] : all; })
    .catch((e: Error) => { services = null; throw e; }));
}

const prayers = new Map<string, Promise<Prayer>>();
export function loadPrayer(file: string): Promise<Prayer> {
  const k = fileKey(file);
  let p = prayers.get(k);
  if (!p) {
    p = fetchText(prayerUrl(file)).then(parsePrayer);
    p.catch(() => prayers.delete(k));
    prayers.set(k, p);
  }
  return p;
}
