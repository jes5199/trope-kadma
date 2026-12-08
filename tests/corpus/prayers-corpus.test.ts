// Every prayer file parses, and every one goes through the chant path (M9 part 1). Files are read and dropped one
// at a time (1,940 files, ~120 MB of XML): nothing is kept but counts.
import fs from 'node:fs';
import path from 'node:path';
import { dataDir, readData } from '../helpers/data';
import { parsePrayer, syllableCount } from '../../src/core/prayers/parse';
import { prayerSpeech, normalizePitch } from '../../src/core/prayers/chant';
import { fileKey, parsePrayerFileName, parseServices, DENOMINATION, DAY, TIME } from '../../src/core/prayers/catalog';
import { dur2ms } from '../../src/core/melody/duration';

const dir = path.join(dataDir, 'prayers');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.xml')).sort() : [];

describe('prayer corpus', () => {
  it('holds the 1,940 files (positive control: the directory is the right one)', () => {
    expect(files.length).toBe(1940);
    expect(files).toContain('1.1.1.010.1.4a_Chol_Mincha_Orth_Ashrei_Study Minor.xml');
  });

  it('parses every file, and every Elem has a known shape', async () => {
    const t = { songs: 0, motifs: 0, verses: 0, elems: 0, notes: 0, rests: 0, unset: 0, placeholder: 0, sylMatch: 0, chanted: 0, withNotes: 0 };
    const badPitch = new Set<string>(), badDur = new Set<string>(), errors: string[] = [];
    let n = 0;
    for (const f of files) {
      // tt-kj1: yield every 100 files; the whole loop at once held the worker's event loop up to ~50 s on a loaded box,
      // near vitest's 60 s worker-RPC timeout.
      if (++n % 100 === 0) await new Promise<void>((r) => setTimeout(r, 0));
      let p;
      try { p = parsePrayer(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { errors.push(`${f}: ${(e as Error).message}`); continue; }
      t.songs++;
      if (p.justMelody) t.motifs++;
      t.verses += p.verses.length;
      for (const e of p.elems) {
        t.elems++;
        t[e.kind === 'note' ? 'notes' : e.kind === 'rest' ? 'rests' : e.kind]++;
        if (e.kind === 'note') {
          if (!normalizePitch(e.pitch)) badPitch.add(e.pitch);
          try { dur2ms(e.dur, 46); } catch { badDur.add(`note ${e.dur}`); }
        }
        if (e.kind === 'rest') try { dur2ms(e.dur, 46); } catch { badDur.add(`rest ${e.dur}`); }
      }
      if (p.justMelody) continue;
      if (p.elems.some((e) => e.kind === 'note' && e.lyr >= 0)) t.withNotes++;
      try {
        const s = prayerSpeech(p);
        if (s.events.length) t.chanted++;
        if (s.musicSyllables === s.textSyllables) t.sylMatch++;
        expect(syllableCount(p)).toBe(s.musicSyllables);
      } catch (e) { errors.push(`${f}: chant: ${(e as Error).message}`); }
    }
    expect(errors).toEqual([]);
    expect(t).toMatchObject({ songs: 1940, motifs: 18, verses: 17985, elems: 485317, notes: 367764, rests: 29455, unset: 88031, placeholder: 67 });
    expect([...badPitch]).toEqual([]);
    // the rest Dur '-' (7 elems) is not a D letter: prayerMelody skips those rests with a diag line
    expect([...badDur].sort()).toEqual(['rest -']);
    // Our syllabification gives the music's syllable count (max Lyr_Idx + 1) in 1,580 of 1,922 prayers (a ratchet:
    // raise it when the syllabifier improves; docs/PRAYERS.md §Syllables).
    expect(t.sylMatch).toBeGreaterThanOrEqual(1580);
    // 108 prayers hold text only (every syllable's Dur and Pitch empty: e.g. …_Kaddish Yatom_text.xml): no events
    expect(t.chanted).toBe(t.withNotes);
    expect(t.chanted).toBe(1814);
  }, 600_000);

  it('names every file by the coded prefix', () => {
    for (const f of files) {
      const n = parsePrayerFileName(f);
      if (n.motif) { expect(n.mode).toMatch(/^\d[a-z]$/); continue; }
      expect(DENOMINATION[n.denomination!], f).toBeDefined();
      expect(DAY[n.day!], f).toBeDefined();
      expect(TIME[n.time!], f).toBeDefined();
      expect(n.order, f).toMatch(/^\d{3}[a-z]?$/);
    }
    const n = parsePrayerFileName('1.1.1.010.1.4a_Chol_Mincha_Orth_Ashrei_Study Minor.xml');
    expect(n).toMatchObject({ denomination: '1', day: '1', time: '1', order: '010', variant: '1', mode: '4a',
      occasion: 'Chol', service: 'Mincha', nusach: 'Orth', prayer: 'Ashrei', label: 'Study Minor' });
  });

  it('services.json: 41 services, every selection names a file in prayers/ (case-insensitively)', () => {
    const svcs = parseServices(readData('services.json'));
    expect(svcs).toHaveLength(41);
    const have = new Set(files.map(fileKey)), exact = new Set(files), missing = new Set<string>(), caseOnly = new Set<string>();
    let items = 0;
    for (const s of svcs) for (const sec of s.sections) for (const it of sec.items) {
      items++;
      for (const ref of [it.prayer, it.motif]) {
        if (!ref) continue;
        if (!have.has(fileKey(ref))) missing.add(ref);
        else if (!exact.has(ref)) caseOnly.add(ref);
      }
    }
    expect(items).toBeGreaterThan(2000);
    expect([...missing]).toEqual([]);
    // positive control for the case rule: exactly these two references differ from their file only in case
    expect([...caseOnly].sort()).toEqual(['5.1.3.170.3.2b_Chol_Shach_Cons_Vayomer_Trope_Low AR.xml', 'm1c_HaShem Malach_ShabPrelim.xml']);
    const demo = svcs[1];
    expect(demo.file).toBe('00-1-TfTrDemo-Cons.svc');
    expect(demo.sections.slice(0, 2).map((x) => x.title)).toEqual(['Weekday', 'Shabbat']);
    expect(demo.sections[0].items[0]).toMatchObject({ display: "Avot [v'Imahot] Ancestors", prayer: '5.1.3.210.1.3a_Chol_Shach_Cons Eng_Avot_Pent Cons.xml', motif: 'm3a_Pentatonic_Amida Cons.xml' });
  });
});
