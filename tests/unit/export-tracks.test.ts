// Export readings (M10, tt-v0n): the track list (reference msg 50706, shots/m704/m704-3d: B'reisheet / Shabbat →
// "Exporting 150 tracks", Kohen → GEN1:1 = track 1 …), the WAV header, the store-only zip (read back by our own
// parser AND by Python's zipfile, an independent reader), the single-file WAV, and Cancel.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { exportReading, trackList, tracksStatus, trackName, trackChant, type ExportReading } from '../../src/ui/exportTracks';
import { renderExport, type PcmSource } from '../../src/ui/exportAudio';
import { wavHeader, decodeWav } from '../../src/dectalk/wav';
import { crc32 } from '../../src/ui/zip';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const breisheet = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'reisheet")!;
const option = breisheet.options[0];
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const style = chosenStyle(styles, 'Torah', undefined)!;
const add = (ticked: Record<string, boolean> = {}) => exportReading(db, "B'reisheet: Shabbat", option, ticked, style, DEFAULT_PREFS) as ExportReading;

describe('the track list', () => {
  it("B'reisheet / Shabbat, every section ticked: 150 tracks, Kohen first, GEN1:1 = 1 … (m704-3d)", () => {
    const r = add();
    const t = trackList([r]);
    expect(t.length).toBe(150);
    expect(tracksStatus(t.length)).toBe('Exporting 150 tracks');
    expect(tracksStatus(0)).toBe('No tracks added for export');
    expect(r.sections[0].label).toBe('Kohen');
    expect(r.sections.at(-1)!.label).toBe('Maftir');
    expect(t.slice(0, 11).map((x) => `${x.n} ${x.label}`)).toEqual([...Array(11)].map((_, i) => `${i + 1} GEN1:${i + 1}`));
    expect(t[0].name).toBe("001 B'reisheet - Shabbat Kohen GEN1.1");
    expect(t[149].name).toBe("150 B'reisheet - Shabbat Maftir GEN6.8");
  });

  it('starts at the selected word (b8 2a-2d): fresh (first word) 150, Kohen GEN1:1 = 1; a Gen 1:5 word 146, no Kohen node, Levi GEN2:4 = 31', () => {
    const kohen = add().sections[0].key;
    const fresh = exportReading(db, "B'reisheet: Shabbat", option, {}, style, DEFAULT_PREFS, { part: kohen, verse: 0 }) as ExportReading;
    expect(trackList([fresh]).length).toBe(150);
    expect(fresh.sections[0].hidden).toBeFalsy();
    const r = exportReading(db, "B'reisheet: Shabbat", option, {}, style, DEFAULT_PREFS, { part: kohen, verse: 4 }) as ExportReading;
    const t = trackList([r]);
    expect(tracksStatus(t.length)).toBe('Exporting 146 tracks');
    expect(t[0]).toMatchObject({ n: 1, label: 'GEN1:5' });
    expect(r.sections[0].label).toBe('Kohen');
    expect(r.sections[0].hidden).toBe(true); // counted (1-30) but no node drawn
    const levi = r.sections[1];
    expect(levi.label).toBe('Levi');
    expect(levi.hidden).toBeFalsy();
    expect(t.find((x) => x.section === levi.key)!).toMatchObject({ n: 31, label: 'GEN2:4' });
    // a word of a later section: the sections before it dropped, its node drawn
    const s = exportReading(db, "B'reisheet: Shabbat", option, {}, style, DEFAULT_PREFS, { part: levi.key, verse: 0 }) as ExportReading;
    expect(s.sections[0].label).toBe('Levi');
    expect(s.sections[0].hidden).toBeFalsy();
    expect(trackList([s])[0]).toMatchObject({ n: 1, label: 'GEN2:4' });
  });

  it("b10 2a/2b (Levi's first word, Gen 2:4, selected): 116 tracks (150 - Gen 1:1-2:3), the tree starts with the Levi node, GEN2:4 = 1", () => {
    const levi = add().sections[1].key;
    const r = exportReading(db, "B'reisheet: Shabbat", option, {}, style, DEFAULT_PREFS, { part: levi, verse: 0 }) as ExportReading;
    const t = trackList([r]);
    expect(tracksStatus(t.length)).toBe('Exporting 116 tracks');
    expect(r.sections.map((s) => s.label)).toEqual(['Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(r.sections.some((s) => s.hidden)).toBe(false);
    expect(t.slice(0, 11).map((x) => `${x.n} ${x.label}`)).toEqual([...Array(11)].map((_, i) => `${i + 1} GEN2:${i + 4}`));
  });

  it('only the ticked sections (Manage sections): Maftir alone is 4 tracks', () => {
    const keys = Object.fromEntries(add().sections.map((s) => [s.key, false]));
    const maftir = add().sections.at(-1)!.key;
    const t = trackList([add({ ...keys, [maftir]: true })]);
    expect(t.map((x) => x.label)).toEqual(['GEN6:5', 'GEN6:6', 'GEN6:7', 'GEN6:8']);
    expect(t[0].name).toBe("01 B'reisheet - Shabbat Maftir GEN6.5");
    expect('error' in exportReading(db, 'x', option, keys, style, DEFAULT_PREFS)).toBe(true);
  });

  it('two readings number on across the list', () => {
    const t = trackList([add(), add()]);
    expect(t.length).toBe(300);
    expect(t[150].n).toBe(151);
    expect(t[150].label).toBe('GEN1:1');
    expect(trackName(7, 9, 'A: B', 'C', 'D1:2')).toBe('07 A - B C D1.2');
  });

  it("a track's chant is Play's to end of Verse from the verse's first word (GEN1:1: marks 0–23, m553-menu-verse)", () => {
    const c = trackChant(db, add(), trackList([add()])[0]);
    if ('error' in c) throw new Error(c.error);
    expect([c.first, c.last]).toEqual([0, 23]);
  });
});

describe('WAV', () => {
  it('the 44-byte header of 16-bit mono PCM at 11,025 Hz', () => {
    expect(Buffer.from(wavHeader(4, 11025)).toString('hex')).toBe(
      '52494646' + '28000000' + '57415645' + '666d7420' + '10000000' + '0100' + '0100' +
      '112b0000' + '22560000' + '0200' + '1000' + '64617461' + '04000000');
  });
});

/** A fake engine: track i's text is `t<i>`; it speaks i+1 chunks of 100 samples of value i*10 + chunk. */
function fakeSource(log: string[] = []): PcmSource {
  return {
    async speak(text, chunk) {
      log.push(text);
      const i = Number(text.slice(1));
      for (let c = 0; c <= i; c++) chunk(new Int16Array(100).fill(i * 10 + c));
    },
  };
}
const job = (n: number, mode: 'zip' | 'single', extra = {}) => ({
  tracks: [...Array(n)].map((_, i) => ({ name: `0${i + 1} Bʼreisheet GEN1.${i + 1}` })), mode, text: (i: number) => `t${i}`,
  src: fakeSource(), cancel: { cancelled: false }, ...extra,
});

/** Reads a zip back: the end record → the central directory → each local header and its data (stored). */
function unzip(b: Uint8Array): { name: string; data: Uint8Array }[] {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const end = b.length - 22;
  expect(v.getUint32(end, true)).toBe(0x06054b50);
  const n = v.getUint16(end + 10, true);
  let cd = v.getUint32(end + 16, true);
  const out = [];
  for (let i = 0; i < n; i++) {
    expect(v.getUint32(cd, true)).toBe(0x02014b50);
    const crc = v.getUint32(cd + 16, true), size = v.getUint32(cd + 24, true), nl = v.getUint16(cd + 28, true);
    const name = new TextDecoder().decode(b.subarray(cd + 46, cd + 46 + nl));
    const lo = v.getUint32(cd + 42, true);
    expect(v.getUint32(lo, true)).toBe(0x04034b50);
    expect(v.getUint16(lo + 8, true)).toBe(0); // stored
    // the local header agrees with the central directory (a streaming reader trusts the local one)
    expect([v.getUint32(lo + 14, true), v.getUint32(lo + 18, true), v.getUint32(lo + 22, true), v.getUint16(lo + 26, true)]).toEqual([crc, size, size, nl]);
    const data = b.subarray(lo + 30 + v.getUint16(lo + 26, true), lo + 30 + v.getUint16(lo + 26, true) + size);
    expect(crc32(data)).toBe(crc);
    out.push({ name, data });
    cd += 46 + nl + v.getUint16(cd + 30, true) + v.getUint16(cd + 32, true);
  }
  return out;
}

describe('the download', () => {
  it('CRC-32 check value', () => expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926));

  it('one file per track: a zip of WAVs, read back by our parser and by Python zipfile', async () => {
    const blob = (await renderExport(job(3, 'zip')))!;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const e = unzip(bytes);
    expect(e.map((x) => x.name)).toEqual(['01 Bʼreisheet GEN1.1.wav', '02 Bʼreisheet GEN1.2.wav', '03 Bʼreisheet GEN1.3.wav']);
    const w = decodeWav(e[2].data);
    expect(w.sampleRate).toBe(11025);
    expect(w.pcm.length).toBe(300);
    expect([w.pcm[0], w.pcm[100], w.pcm[299]]).toEqual([20, 21, 22]);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttzip-'));
    let py: string;
    try {
      const f = path.join(dir, 'x.zip');
      fs.writeFileSync(f, bytes);
      py = execFileSync('python3', ['-I', '-c',
        'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print("|".join(f"{i.filename}:{i.file_size}" for i in z.infolist()))', f], { encoding: 'utf8' });
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    expect(py.trim()).toBe('01 Bʼreisheet GEN1.1.wav:244|02 Bʼreisheet GEN1.2.wav:444|03 Bʼreisheet GEN1.3.wav:644');
  });

  it('one file for everything: one WAV of every track in order', async () => {
    const blob = (await renderExport(job(3, 'single')))!;
    const w = decodeWav(new Uint8Array(await blob.arrayBuffer()));
    expect(w.pcm.length).toBe(600);
    expect([w.pcm[0], w.pcm[100], w.pcm[300], w.pcm[599]]).toEqual([0, 10, 20, 22]);
    expect(new DataView(await blob.slice(40, 44).arrayBuffer()).getUint32(0, true)).toBe(1200);
  });

  it('Cancel: stops after the track in progress, nothing is downloaded', async () => {
    const log: string[] = [];
    const cancel = { cancelled: false };
    const done: number[] = [];
    const r = await renderExport(job(150, 'zip', { src: fakeSource(log), cancel, progress: (d: number) => { done.push(d); if (d === 2) cancel.cancelled = true; } }));
    expect(r).toBeNull();
    expect(log).toEqual(['t0', 't1']);
    expect(done).toEqual([1, 2]);
  });
});
