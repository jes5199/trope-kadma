// The prayer catalogue: services.json (the services' selection lists) and the prayer file names' coded prefixes. Pure.
// M9 part 1; docs/PRAYERS.md §Catalogue has the evidence for every code below (counts over the 1,940 files).

/**
 * A prayer file name, e.g. "1.1.1.010.1.4a_Chol_Mincha_Orth_Ashrei_Study Minor.xml":
 *   prefix  denomination . day . time . order . variant . mode       (6 fields; 247 files omit the mode: 5 fields)
 *   then    occasion _ service _ nusach _ prayer … _ label           (the prayer part may itself contain '_')
 * A motif file ("m4a_Study Mode Minor in Em.xml") has the mode code alone as its prefix.
 * The codes' meanings are inferred from the names that carry them (GUESSES where marked in PRAYERS.md).
 */
export type PrayerFileName = {
  file: string;
  /** a motif (melody-only) file, m<mode>_… */ motif: boolean;
  /** the dotted prefix's fields, verbatim (["1","1","1","010","1","4a"]); for a motif file [mode] */ codes: string[];
  denomination?: string; day?: string; time?: string; order?: string; variant?: string; mode?: string;
  /** the '_'-separated name after the prefix, verbatim */ parts: string[];
  occasion?: string; service?: string; nusach?: string; prayer?: string; label?: string;
};

/** First prefix field. Services 01xx/03xx/05xx/06xx carry the same digit (services.json Service_Name). */
export const DENOMINATION: Readonly<Record<string, string>> = { 1: 'Orthodox', 3: 'Chabad', 5: 'Conservative', 6: 'Reform' };
/** Second field: the occasion (the name's first part: Chol, Shab, Fest, RH, YK). */
export const DAY: Readonly<Record<string, string>> = { 1: 'Weekday', 2: 'Shabbat', 3: 'Festival', 4: 'Rosh Hashanah', 5: 'Yom Kippur' };
/** Third field: the time of day (Mincha 1, Arvit 2, morning = Shacharit/Musaf/Torah service 3, Neilah 7). */
export const TIME: Readonly<Record<string, string>> = { 1: 'Afternoon', 2: 'Evening', 3: 'Morning', 7: 'Neilah' };

export function parsePrayerFileName(file: string): PrayerFileName {
  const stem = file.replace(/\.xml$/i, '');
  const [prefix, ...parts] = stem.split('_');
  if (/^m\d+[a-z]$/.test(prefix)) return { file, motif: true, codes: [prefix.slice(1)], mode: prefix.slice(1), parts, prayer: parts.slice(0, -1).join('_') || parts[0], label: parts[parts.length - 1] };
  const codes = prefix.split('.');
  const out: PrayerFileName = { file, motif: false, codes, parts };
  [out.denomination, out.day, out.time, out.order, out.variant, out.mode] = codes;
  if (parts.length >= 4) {
    [out.occasion, out.service, out.nusach] = parts;
    out.prayer = parts.slice(3, -1).join('_') || parts[3];
    out.label = parts.length > 4 ? parts[parts.length - 1] : '';
  } else {
    out.prayer = parts.join('_');
  }
  return out;
}

// ---- services.json

export type ServiceItem = {
  idx: number;
  /** Service_Selection_Display_Name */ display: string;
  /** Prayer_Name: the prayer file. Match it to prayers/ CASE-INSENSITIVELY (fileKey): one reference spells
   *  5.1.3.170.3.2b_…_Vayomer_… for the file's VaYomer (the original ran on Windows) */ prayer: string;
  /** Motif_Name: the melody (mode) file the prayer is sung in, or ''; also case-insensitive (40 references to
   *  m1c_HaShem Malach_ShabPrelim.xml, on disk m1c_hashem malach_shabprelim.xml) */ motif: string;
  description: string;
  /** Default_Selection, verbatim ('?' throughout) */ defaultSelection: string;
};
/** A header row (Is_Header TRUE, e.g. "*Weekday ") opens a section; rows before any header go in a section titled ''. */
export type ServiceSection = { idx: number; title: string; items: ServiceItem[] };
export type Service = {
  idx: number; order: number;
  /** Service_Name, e.g. "0112_Weekday Morning_Orth Ashkenaz.svc" */ file: string;
  nusach: string; denomination: string; siddur: string; shul: string;
  /** Demo, Weekday, Shabbat, HighHolidays, BnaiMitzvah */ day: string;
  /** Morning, Afternoon, Evening, Neila, All */ time: string;
  description: string; creatorId: number; date: string;
  sections: ServiceSection[];
};

type RawSel = {
  Service_Selection_Idx: number; Service_Selection_Is_Header: string; Service_Selection_Display_Name: string | null;
  Prayer_Name: string | null; Motif_Name: string | null; Service_Selection_Prayer_Description: string | null; Default_Selection: string | null;
};
type RawService = {
  Service_Idx: number; Service_Order: number; Service_Name: string; Service_Nusach: string; Service_Denomination: string;
  Service_Siddur: string; Service_Shul: string; Service_Day: string; Service_Time: string; Service_Creator_ID: number;
  Service_Svc_Date: string; Service_Description: string; selections: RawSel[];
};

/** The key to match a services.json file reference against prayers/ file names (case-insensitive, as on Windows). */
export const fileKey = (name: string): string => name.toLowerCase();

/** A header's title: the display name without its leading '*' and trailing blanks. */
export const headerTitle = (s: string): string => s.replace(/^\*/, '').trim();

export function parseServices(json: string): Service[] {
  const raw = JSON.parse(json) as RawService[];
  if (!Array.isArray(raw)) throw new Error('services.json: not an array');
  return raw.map((s): Service => {
    const sections: ServiceSection[] = [];
    for (const x of s.selections) {
      if (x.Service_Selection_Is_Header === 'TRUE') {
        sections.push({ idx: x.Service_Selection_Idx, title: headerTitle(x.Service_Selection_Display_Name ?? ''), items: [] });
        continue;
      }
      if (!sections.length) sections.push({ idx: -1, title: '', items: [] });
      sections[sections.length - 1].items.push({
        idx: x.Service_Selection_Idx, display: x.Service_Selection_Display_Name ?? '', prayer: x.Prayer_Name ?? '',
        motif: x.Motif_Name ?? '', description: x.Service_Selection_Prayer_Description ?? '', defaultSelection: x.Default_Selection ?? '',
      });
    }
    return {
      idx: s.Service_Idx, order: s.Service_Order, file: s.Service_Name, nusach: s.Service_Nusach, denomination: s.Service_Denomination,
      siddur: s.Service_Siddur, shul: s.Service_Shul, day: s.Service_Day, time: s.Service_Time, description: s.Service_Description,
      creatorId: s.Service_Creator_ID, date: s.Service_Svc_Date, sections,
    };
  });
}
