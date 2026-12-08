// Prayers mode scaffold (tt-co6): routing, the picker's data over services.json, and the chant → speak plumbing.
// NO GOLDEN CLAIMS: nothing here is compared with the original Tefillah Trainer (its capture is pending). The plumbing
// tests check that the UI path gives exactly what core/prayers/chant.ts gives (whose one pin is itself unverified), and
// that the reader's settings reach the string.
import { readData } from '../helpers/data';
import { fileKey, parseServices } from '../../src/core/prayers/catalog';
import { parsePrayer } from '../../src/core/prayers/parse';
import { prayerVerses } from '../../src/core/prayers/chant';
import { tefSpeech } from '../../src/core/prayers/tefSpeak';
import { seasonOn, specialDayOn } from '../../src/core/prayers/days';
import { gregorianToAbs } from '../../src/core/calendar/hebrew';
import { analyzeWord } from '../../src/core/syllables/syllabify';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { PRAYERS_HASH, isPrayersHash, readerHash } from '../../src/ui/prayers/route';
import { SELECT_PROMPT, listedServices, orderedServices, pickService, resolvePick, serviceItems, serviceLabel, stepItem } from '../../src/ui/prayers/picker';
import { prayerPlay, tefOpts } from '../../src/ui/prayers/play';
import { englishClauses, prayerRows, symbolFor, titleHebrew, wordPieces, type PrayerRow } from '../../src/ui/prayers/text';
import { prayerUrl } from '../../src/ui/prayers/data';
import { PRAYER_DECOR, motifStaff, prayerStaff, staffSymbol } from '../../src/ui/prayers/staff';
import { decodeSelection, encodeSelection, selectionFromHash, DEFAULT_SELECTION } from '../../src/ui/selection';
import { showRecentAtStartup } from '../../src/ui/recent';
import { DEFAULT_PREFS, loadPrefs, savePrefs, type Prefs } from '../../src/ui/store';
import fs from 'node:fs';
import path from 'node:path';
import { dataDir } from '../helpers/data';

const services = parseServices(readData('services.json'));
const prayer = (f: string) => parsePrayer(readData(`prayers/${f}`));
const VZOT = '1.1.3.342.1.4a_Chol_Shach_Orth_vZot HaTorah_Study Minor.xml';
const KADDISH_TEXT = '1.1.1.470.1_Chol_Mincha_Orth_Kaddish Yatom_text.xml';
const BREAKS = '1.1.1.234.1.3a_Chol_Mincha_Orth_Birkat Shanim_Pent Cons.xml';

describe('prayers mode: the address', () => {
  it('#~prayers (with or without #, a trailing /) is prayers mode; reader addresses are not', () => {
    for (const h of [PRAYERS_HASH, '~prayers', '#~prayers/']) expect(isPrayersHash(h), h).toBe(true);
    for (const h of ['', '#', '#prayers', '#~prayers/x', "#B'reisheet/0/KOHEN", encodeSelection({ reading: '~prayers', optionIdx: 0, partKey: 'K' })]) {
      expect(isPrayersHash(h), h).toBe(false);
    }
  });
  it('is never a reading address, and the reader behind it opens its default without a notice', () => {
    expect(decodeSelection(PRAYERS_HASH)).toBeNull();
    expect(selectionFromHash(readerHash(PRAYERS_HASH))).toEqual({ sel: DEFAULT_SELECTION });
    expect(readerHash("#B'reisheet/0/KOHEN")).toBe("#B'reisheet/0/KOHEN");
    // a page opened on prayers mode does not pop the Recent dialog
    expect(showRecentAtStartup(PRAYERS_HASH, '', false)).toBe(false);
  });
});

describe('prayers mode: the persisted choice', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
  it('defaults to none, and round-trips through the prefs like the other settings', () => {
    expect(DEFAULT_PREFS).toMatchObject({ prayerService: '', prayerItem: -1 });
    const s = mem();
    savePrefs({ ...DEFAULT_PREFS, prayerService: '0112_Weekday Morning_Orth Ashkenaz.svc', prayerItem: 7 }, s);
    expect(loadPrefs(s)).toMatchObject({ prayerService: '0112_Weekday Morning_Orth Ashkenaz.svc', prayerItem: 7 });
  });
  it('a mistyped stored value falls back to its default', () => {
    const s = mem();
    s.setItem('tt.prefs', JSON.stringify({ prayerService: 5, prayerItem: 'x' }));
    expect(loadPrefs(s)).toMatchObject({ prayerService: '', prayerItem: -1 });
  });
});

describe('prayers mode: the picker data (services.json)', () => {
  const list = orderedServices(services);
  it('lists the 41 services in Service_Order, each with items', () => {
    expect(list).toHaveLength(41);
    expect(list.map((s) => s.order)).toEqual([...list.map((s) => s.order)].sort((a, b) => a - b));
    expect(list.every((s) => serviceItems(s).length > 0)).toBe(true);
  });
  it('the drop-down lists a prayer book\'s services by their description (prayer-lists.png)', () => {
    const orth = listedServices(services, 'Traditional Nusach Ashkenaz (Orthodox)').map(serviceLabel);
    // the shot (2009 data, 28 services) lists six; the 2014 data adds 0111b and the Hallel service
    for (const l of ['Weekday Evening - Orthodox Nusach Ashkenaz (Preferred:E. European)', 'Weekday Morning - Orthodox Nusach Ashkenaz',
      'Weekday Afternoon - Orthodox - Nusach Ashkenaz', 'Shabbat Evening - Orthodox Nusach Ashkenaz', 'Shabbat Morning - Orthodox Nusach Ashkenaz',
      'Shabbat Afternoon - Orthodox Nusach Ashkenaz']) expect(orth).toContain(l);
    expect(orth).toHaveLength(8);
    expect(orth.some((l) => /Demo/.test(l))).toBe(false);
    expect(listedServices(services, 'All')).toHaveLength(41);
    expect(SELECT_PROMPT).toBe('<Select a prayer list>');
  });
  it('every item names a prayer file that exists (case-insensitively) and is fetched by its lower-case name', () => {
    const files = new Set(fs.readdirSync(path.join(dataDir, 'prayers')).map(fileKey));
    let n = 0;
    for (const s of list) for (const { item } of serviceItems(s)) {
      expect(files.has(fileKey(item.prayer)), `${s.file}: ${item.prayer}`).toBe(true);
      expect(prayerUrl(item.prayer)).toBe(`/content/prayers/${encodeURIComponent(item.prayer.toLowerCase())}`);
      n++;
    }
    expect(n).toBeGreaterThan(2000);
  });
  it('resolves a stored pick; no service is an empty Navigator (main-default.png)', () => {
    const svc = services.find((s) => s.file === '0112_Weekday Morning_Orth Ashkenaz.svc')!;
    const items = serviceItems(svc);
    const third = items[2].item;
    expect(resolvePick(services, { service: svc.file, item: third.idx })).toMatchObject({ service: svc, item: third });
    expect(resolvePick(services, { service: svc.file, item: -1 })).toMatchObject({ service: svc, item: null });
    expect(resolvePick(services, { service: '', item: -1 })).toBeNull();
    expect(resolvePick(services, { service: 'gone.svc', item: third.idx })).toBeNull();
    expect(pickService(svc)).toEqual({ service: svc.file, item: items[0].item.idx });
  });
  it('Prev / Next step through the service across its sections', () => {
    const svc = services.find((s) => s.file === '00-0-TfTrDemo-NusachAshk.svc')!;
    const idx = serviceItems(svc).map((x) => x.item.idx);
    expect(stepItem(svc, idx[1], 1)).toBe(idx[2]);
    expect(stepItem(svc, idx[2], -1)).toBe(idx[1]);
    expect(stepItem(svc, idx[idx.length - 1], 1)).toBeNull();
    expect(stepItem(svc, idx[0], -1)).toBeNull();
  });
  it('an item keeps its section (a header row opens one)', () => {
    const svc = services.find((s) => s.file === '0112_Weekday Morning_Orth Ashkenaz.svc')!;
    const titles = [...new Set(serviceItems(svc).map((x) => x.section.title))];
    expect(titles.length).toBeGreaterThan(1);
    expect(titles.every((t) => !t.startsWith('*'))).toBe(true);
  });
});

describe('prayers mode: the window\'s settings → Tefillah Trainer 2.1\'s string (core/prayers/tefSpeak.ts, gated in tests/corpus/prayers-speak.test.ts)', () => {
  it('with the default prefs, Play svc speaks exactly tefSpeech at its defaults (the captures\' default/)', () => {
    const p = prayer(VZOT);
    expect(tefOpts(DEFAULT_PREFS)).toMatchObject({ voice: 4, pitch: 0, speed: 4, att: 80, sing: true, accent: 'Sephardi', select: { part: 0, specialDay: 0 } });
    const r = prayerPlay(p, DEFAULT_PREFS);
    if ('error' in r) throw new Error(r.error);
    expect(r.chant.text).toBe(tefSpeech(p).text);
    expect(Math.min(...r.chant.marks.keys())).toBe(4096);
    expect(r.chant.notes[4096]).toMatchObject({ kind: 'note' });
  });
  it('tefOpts: each window setting maps to its exact value', () => {
    const tf = (o: Partial<Prefs['tefillah']>) => tefOpts({ ...DEFAULT_PREFS, tefillah: { ...DEFAULT_PREFS.tefillah, ...o } });
    expect(tf({ part: "Hear Reader's parts" }).select).toEqual({ part: 1, specialDay: 0 });
    expect(tf({ part: "Hear Congregant's parts" }).select).toEqual({ part: 2, specialDay: 0 });
    expect(tf({ specialDay: 'Rosh Chodesh' }).select).toEqual({ part: 0, specialDay: 1 });
    expect(tf({ specialDay: 'Btw Rosh Hashanah and Yom Kippur' }).select).toEqual({ part: 0, specialDay: 9 });
    expect(tf({ sing: false }).sing).toBe(false);
    const o = (x: Partial<Prefs>) => tefOpts({ ...DEFAULT_PREFS, ...x });
    expect(o({ pitch: '+2 tones' }).pitch).toBe(2);
    expect(o({ pitch: '-3 tones' }).pitch).toBe(-3);
    expect(o({ pitch: '' }).pitch).toBe(0);
    expect(o({ voiceType: 'Child' }).voice).toBe(0);
    expect(o({ voiceType: 'Bass' }).voice).toBe(5);
    expect(o({ voiceType: '' }).voice).toBe(4);
    for (const a of ['Ashkenazi Traditional', 'Ashkenazi Modern', 'Sephardi', 'U.S. Sephardi', 'Galician']) expect(o({ accent: a }).accent).toBe(a);
    expect(o({ accent: '' }).accent).toBe('Sephardi');
    expect(o({ speed: 5 }).speed).toBe(5);
  });
  it('Voice, Pitch, Speed, Sing, Pronunciation and the Prayer options reach the string', () => {
    const p = prayer(VZOT);
    const text = (o: Partial<Prefs>) => { const r = prayerPlay(p, { ...DEFAULT_PREFS, ...o }); if ('error' in r) throw new Error(r.error); return r.chant.text; };
    const tfx = (o: Partial<Prefs['tefillah']>) => text({ tefillah: { ...DEFAULT_PREFS.tefillah, ...o } });
    expect(text({ voiceType: 'Alto' })).toContain('[:name betty]');
    expect(text({ pitch: '+2 tones' })).not.toBe(text({}));
    expect(text({ speed: 5 })).toContain('[:rate 300]');
    expect(tfx({ sing: false })).toContain('[:rate 160][:mode reading on] [jh-]');
    expect(text({ accent: 'Galician' })).not.toBe(text({}));
    expect(text({ accent: 'Sephardi Traditional' })).toBe(text({})); // not one of 2.1's five: Sephardi
  });
  it("Play: only the selected word; Play svc from a later word leaves the earlier marks out, the rest keep their numbers", () => {
    const p = prayer(VZOT);
    const w = prayerPlay(p, DEFAULT_PREFS, { word: { verse: 0, word: 1 } });
    if ('error' in w) throw new Error(w.error);
    expect([...w.chant.marks.values()].every((x) => x.verse === 0 && x.word === 1)).toBe(true);
    expect(Math.min(...w.chant.marks.keys())).toBe(4096);
    const all = prayerPlay(p, DEFAULT_PREFS), from = prayerPlay(p, DEFAULT_PREFS, { from: { verse: 0, word: 2 } });
    if ('error' in all || 'error' in from) throw new Error('no chant');
    const fk = [...from.chant.marks.keys()];
    expect(fk.length).toBeLessThan(all.chant.marks.size);
    for (const k of fk) expect(all.chant.marks.get(k)).toEqual(from.chant.marks.get(k));
  });
  it('every sung mark names a displayed word, and every sung note a displayed syllable (the highlight keys)', () => {
    for (const f of [VZOT, BREAKS, '1.1.1.020.1.4a_Chol_Mincha_Orth_Half Kad_Study Minor.xml']) {
      const p = prayer(f);
      const r = prayerPlay(p, DEFAULT_PREFS);
      if ('error' in r) throw new Error(r.error);
      const words = prayerRows(p, prayerVerses(p)).flatMap((row) => row.words);
      const keys = new Set(words.map((w) => w.key));
      const syls = new Set(words.flatMap((w) => w.pieces.map((pc) => `${w.key}.${pc.syl}`)));
      for (const [m, w] of r.chant.marks) expect(keys.has(`${w.verse}.${w.word}`), `${f} mark ${m}`).toBe(true);
      expect(r.syl.size).toBeGreaterThan(0);
      for (const [m, s] of r.syl) expect(syls.has(s), `${f} mark ${m} syllable ${s}`).toBe(true);
    }
  });
  it('a text-only prayer is spoken; a motif file does not play (a message instead)', () => {
    const k = prayerPlay(prayer(KADDISH_TEXT), DEFAULT_PREFS);
    if ('error' in k) throw new Error(k.error);
    expect(k.chant.text).toContain('[, ][:rate 160][:mode reading on]');
    expect(prayerPlay(prayer('m4b_Study Minor_Torah Brachot.xml'), DEFAULT_PREFS)).toEqual({ error: expect.stringMatching(/melody/) });
  });
});

const AVOT = '1.1.3.210.1.3a_Chol_Shach_Orth Eng_Avot_Pent Cons.xml'; // demo-weekday-avot.png
const KADDISH = '1.2.3.480.1_Shab_Musaf_Orth_Kaddish Yatom_text.xml'; // demo-kaddish-yatom.png, dd-*.png
const ASHREI = '1.1.3.422.1.4a_Chol_Shach_Orth_Ashrei 2_Study Minor.xml'; // demo-ashrei.png
const rowsOf = (f: string) => { const p = prayer(f); return prayerRows(p, prayerVerses(p)); };
const nfc = (x: string) => x.normalize('NFC');
const heb = (r: PrayerRow) => nfc(r.words.map((w) => w.hebrew + w.punct).join(' '));
const eng = (r: PrayerRow) => r.eng.map((c) => c.text).join(' ');

describe('prayers mode: the text as the shots show it (docs/PRAYERS.md §6)', () => {
  it('Kaddish row 1: V1 and V2 in one row, the rubric above, "-Cong" before the congregation\'s Amen, a bar after each', () => {
    const [r] = rowsOf(KADDISH);
    expect(r.rubric).toEqual(['This Kaddish is typically recited by mourners and the rabbi.', "It is said standing with one's feet together."]);
    expect(heb(r)).toBe(nfc('יִתְגַּדַּל וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא. אָמֵן.'));
    expect(r.words.map((w) => w.cong)).toEqual([false, false, false, false, true]);
    expect(r.words.map((w) => w.barAfter)).toEqual([false, false, false, true, true]);
    expect(eng(r)).toBe('Exalted and sanctified be His great Name (Amen)');
  });
  it('Kaddish V3: the English rows follow the Hebrew rows clause by clause', () => {
    const rows = rowsOf(KADDISH);
    const i = rows.findIndex((r) => r.words[0].key === '2.0');
    expect(rows.slice(i, i + 3).map(eng)).toEqual(['in the world that He has created according to His will.',
      'And may His kingship have dominion, in your lifetime and in your days,', 'and in the lifetime of the entire House of Israel,']);
  });
  it('Avot: the rubric, no te\'amim, the nusach symbols on their syllables, a bar at each phrase end', () => {
    const rows = rowsOf(AVOT);
    expect(rows[0].rubric[0]).toMatch(/^Said standing: Before beginning Shmoneh Esrei/);
    expect(heb(rows[0])).toBe(nfc('אֲדֹנָי, שְׂפָתַי תִּפְתָּח, וּפִי יַגִּיד תְּהִלָּתֶךָ.'));
    expect(rows[0].words[0].tags).toEqual([{ syl: 0, tag: '>' }]); // hollow triangle on A-donai
    expect(rows[0].words[3].tags).toEqual([{ syl: 0, tag: 'N' }]); // hollow square on u-fi
    expect(rows[0].words.at(-1)!.barAfter).toBe(true);
    expect(symbolFor('>').name).toBe('Hollow Triangle');
    expect(rows[1].rubric[0]).toMatch(/^Bend the knees/);
    expect(eng(rows[2])).toBe('God of Avraham, God of Yitzchak and God of Yaakov');
    expect(rows[2].words.at(-1)!.barAfter).toBe(true); // the bar before "ha-eil"
  });
  it('Ashrei: no te\'amim and no sof pasuq drawn, though the file carries them', () => {
    const rows = rowsOf(ASHREI);
    expect(rows.map(heb).join(' ')).not.toMatch(/[֑-֯׃]/);
    expect(heb(rows[0])).toBe(nfc('אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ,'));
    expect(eng(rows[0])).toBe('Fortunate are the dwellers of Your House,');
  });
  it('the syllable pieces make up the word, in syllable order', () => {
    for (const r of rowsOf(AVOT)) for (const w of r.words) {
      expect(w.pieces.map((p) => p.text).join('')).toBe(w.hebrew);
      const s = w.pieces.map((p) => p.syl).filter((x) => x >= 0);
      expect(s).toEqual([...s].sort((a, b) => a - b));
    }
  });
  it('layout codes: ]: draws ":", ]^ nothing (a clause end); the title\'s ]_ a dash', () => {
    expect(wordPieces('W:)IM:RW.00]:', [])).toMatchObject({ punct: ':', clauseEnd: true });
    expect(wordPieces('M:BFRAK:]^?', [])).toMatchObject({ punct: '', clauseEnd: true, lineBreakAfter: true });
    expect(wordPieces('RAB.F)00].', [])).toMatchObject({ punct: '.', clauseEnd: true });
    expect(nfc(titleHebrew('$:MOWNEH (E&:R"H =]_ )FBOWT'))).toBe(nfc('שְׁמוֹנֶה עֶשְׂרֵה - אָבוֹת'));
    expect(englishClauses('Blessed are You~ LORD, our God^ and')).toEqual(['Blessed are You, LORD,', 'our God', 'and']);
  });
  it('the Kaddish V2 rubric "Congregation responds:" (Opt) is not shown', () => {
    expect(rowsOf(KADDISH).flatMap((r) => r.rubric).some((l) => /Congregation responds/.test(l))).toBe(false);
  });
});

describe('a date → the Prayer options (core/prayers/days.ts; OURS, the Calendar button)', () => {
  const on = (y: number, m: number, d: number) => { const a = gregorianToAbs({ y, m, d }); return [seasonOn(a), specialDayOn(a)]; };
  it('seasons and special days of 5787 (2026-27)', () => {
    expect(on(2026, 9, 13)).toEqual([2, 9]); // 2 Tishrei 5787 (Rosh Hashanah day 2)
    expect(on(2026, 9, 14)).toEqual([2, 8]); // Fast of Gedalia (Monday 3 Tishrei)
    expect(on(2027, 8, 12)).toEqual([2, 6]); // Tisha b'Av 5787 (Thursday)
    expect(on(2029, 7, 21)).toEqual([2, 0]); // 9 Av 5789 is Shabbat: not the fast…
    expect(on(2029, 7, 22)).toEqual([2, 6]); // …Sunday 10 Av is
    expect(on(2026, 9, 28)).toEqual([2, 5]); // Sukkot
    expect(on(2026, 10, 20)).toEqual([0, 0]); // after Sh'mini Atzeret
    expect(on(2026, 12, 6)).toEqual([1, 2]); // Chanukah, Late Winter (from Dec 4; 2027 is not a leap year)
    expect(on(2027, 3, 23)).toEqual([1, 3]); // Purim 5787 (14 Adar)
    expect(on(2027, 4, 22)).toEqual([2, 4]); // Pesach
    expect(on(2027, 5, 8)).toEqual([2, 1]); // Rosh Chodesh Iyar (1 Iyar)
  });
});

describe('syllabify: the hataf-patach Adonai is read so in prayer texts only (review item 6)', () => {
  const sounds = (prayer: boolean) => analyzeWord(tokenizeWord('Y:AHWFH'), { lastWordOfVerse: false, prayer }).chars.map((c) => c.sound).join('|');
  it('prayer: A1 O AH (Adonai); reader text: as written', () => {
    expect(sounds(true)).toBe('A1|O|AH|');
    expect(sounds(false)).not.toBe('A1|O|AH|');
  });
});

describe('prayers mode: the staves (browser E2E pass, scripts/prayers-e2e.ts)', () => {
  const lyrics = (st: ReturnType<typeof prayerStaff>) => {
    if ('error' in st) throw new Error(st.error);
    return st.items.flatMap((it) => (it.kind === 'note' && it.lyric ? [it.lyric.text] : []));
  };
  it('every motif file of the data draws a score (7 of 18 end on Dur "-", which once failed the whole Motifs tab)', () => {
    const motifs = fs.readdirSync(path.join(dataDir, 'prayers')).filter((f) => /^m\d+[a-z]_/.test(f));
    expect(motifs.length).toBe(18);
    for (const f of motifs) {
      const st = motifStaff(prayer(f));
      expect(st, f).not.toHaveProperty('error');
      expect(lyrics(st).length, f).toBeGreaterThan(0);
    }
  });
  it('the prayer staff puts a known nusach symbol before its syllable, as demo-shabbat-avot.png ("◁A-do-nai"), and no raw tag', () => {
    const l = lyrics(prayerStaff(prayer(AVOT)));
    expect(l[0]).toBe('◁A');
    expect(l.filter((x) => /^[◀◁■□●←‖∪]/.test(x)).length).toBeGreaterThan(5);
    // an unseen tag glued on would read "gMe-lech", "Vma-gein" (seen in the E2E printout)
    for (const t of ['g', 'V', '*', 'R', '\\', ']']) expect(staffSymbol(t), t).toBe('');
    expect([staffSymbol('>'), staffSymbol('P'), staffSymbol('O')]).toEqual(['◁', '◀', '●']);
  });
  it('the prayers staves draw no verse labels (PRAYER_DECOR)', () => {
    expect(PRAYER_DECOR.labels).toBe(false);
  });
});
