// Divine-name coverage report (scripts/lib/divine-names.ts): the occurrences (task 1), the Layer 1 classes and their
// class × accent grid, the Layer 2 (type, trope) × melody totals; with --request PATH, the Layer 1 reference request.
//
// Usage: TT_DATA_DIR=… nice -n 19 npx tsx scripts/divine-names.ts [--tsv local/out/divine-names.tsv] [--request PATH]
import fs from 'node:fs';
import path from 'node:path';
import { DOMParser } from '@xmldom/xmldom';
import { setDomParser } from '../src/core/xml';
import { parseReadings } from '../src/core/readings';
import { parseTropedefs, type Style } from '../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../src/core/melody/styles';
import { parseSedrot, tabParts } from '../src/core/catalog/sedrot';
import { slugify } from '../src/mobile/profile';
import { openRef, rangeType } from '../src/mobile/reading';
import { readerChant } from '../src/ui/readerPlay';
import { DEFAULT_PREFS, tabRows } from '../src/ui/store';
import { playSpan, tabWords } from '../src/ui/readerPlay';
import { BOOK_CODES } from '../src/core/catalog/range';
import {
  ACCENTS, DATA, FORMS, TYPES, accentLabel, classKey, classLabel, l1Classes, l1Exactness, l2Grid, readRows, readValidation, scanNames,
  tropeSets, verseSet, type L1Cell, type Occurrence,
} from './lib/divine-names';

setDomParser(new DOMParser() as never);
const args = process.argv.slice(2);
const argOf = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const rd = (rel: string) => fs.readFileSync(path.join(DATA(), rel), 'utf8');
const styles: Style[] = TROPEDEF_FILES.flatMap((f) => parseTropedefs(rd(`encodings/${f}`), f));
const rows = readRows();
const db = parseReadings(rd('readings.jsonl'));
const t0 = Date.now();
const scan = scanNames(rows, tropeSets(styles));
const occ = scan.occurrences;
console.log(`scanned ${scan.verses} verse rows in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${occ.length} occurrences in ${verseSet(occ).size} verses`);
const yA = occ.filter((o) => o.l1?.reading === 'Adonai'), yE = occ.filter((o) => o.l1?.reading === 'Elohim');
console.log(`  YHWH read Adonai: ${yA.length} occurrences, ${verseSet(yA).size} verses`);
console.log(`  YHWH read Elohim: ${yE.length} occurrences, ${verseSet(yE).size} verses`);
for (const f of FORMS.slice(1)) { const os = occ.filter((o) => o.form === f); console.log(`  ${f}: ${os.length} occurrences, ${verseSet(os).size} verses`); }
console.log(`  YHWH skeletons not read as the name: ${scan.unread.length}${scan.unread.length ? ` (${scan.unread.slice(0, 8).map((u) => `${u.book} ${u.chapter}:${u.verse} ${u.raw}`).join('; ')})` : ''}`);
for (const T of TYPES) { const os = occ.filter((o) => o.type === T); console.log(`  type ${T}: ${os.length} occurrences, ${verseSet(os).size} verses`); }
const noTrope = occ.filter((o) => !o.tropes.length);
console.log(`  occurrences with no trope unit on the name: ${noTrope.length}${noTrope.length ? ` (e.g. ${noTrope.slice(0, 5).map((o) => `${o.book} ${o.chapter}:${o.verse} w${o.word} ${o.raw}`).join('; ')})` : ''}`);

const ref = (o: Occurrence) => `${o.book} ${o.chapter}:${o.verse} w${o.word} ${o.raw}`;
const classes = l1Classes(occ, db);
console.log(`\nLayer 1 classes: ${classes.length}`);
for (const c of classes) console.log(`  ${c.key}\t${c.n} occ / ${c.verses} verses\t${classLabel(c.cls)}\tshortest: ${ref(c.shortest)} (${db.verse(c.shortest.book, c.shortest.chapter, c.shortest.verse)!.text.length} chars)`);

const t1 = Date.now();
const grid = l1Exactness(occ, rows, styles);
const code = (c: L1Cell) => (c.exact ? 'EX' : c.diff ? 'KD' : 'NC');
console.log(`\nLayer 1 class × accent (${((Date.now() - t1) / 1000).toFixed(1)} s): EX ${grid.filter((c) => code(c) === 'EX').length}, KD ${grid.filter((c) => code(c) === 'KD').length}, NC ${grid.filter((c) => code(c) === 'NC').length}`);
console.log(`  ${'class'.padEnd(36)}${ACCENTS.map((a) => accentLabel(a).slice(0, 10).padEnd(11)).join('')}`);
for (const c of classes) console.log(`  ${c.key.padEnd(36)}${ACCENTS.map((a) => code(grid.find((g) => g.key === c.key && g.accent === a)!).padEnd(11)).join('')}`);
for (const g of grid.filter((c) => c.diff)) console.log(`    KD ${g.key} × ${accentLabel(g.accent)}: ${g.diff!.golden} at ${ref(g.diff!.o)}: ours ${g.diff!.ours}; golden ${g.diff!.theirs}`);
for (const g of grid.filter((c) => c.exact)) console.log(`    EX ${g.key} × ${accentLabel(g.accent)}: ${g.goldens.slice(0, 3).join(', ')}${g.goldens.length > 3 ? ` +${g.goldens.length - 3}` : ''} (e.g. ${ref(g.example!)})`);

const val = readValidation();
const l2 = l2Grid(occ, styles, val, slugify);
const cells = l2.reduce((a, r) => a + r.cells.length, 0), ex = l2.reduce((a, r) => a + r.cells.filter((c) => c.exact).length, 0);
console.log(`\nLayer 2: ${l2.length} (type, trope) combos, ${cells} cells, ${ex} exact`);
for (const T of TYPES) {
  const rs = l2.filter((r) => r.type === T);
  console.log(`  ${T}: ${rs.length} tropes × ${rs[0]?.cells.length ?? 0} melodies = ${rs.reduce((a, r) => a + r.cells.length, 0)} cells, ${rs.reduce((a, r) => a + r.cells.filter((c) => c.exact).length, 0)} exact`);
}

const tsv = argOf('--tsv');
if (tsv) {
  fs.mkdirSync(path.dirname(tsv), { recursive: true });
  fs.writeFileSync(tsv, ['book\tchapter\tverse\tword\tform\tl1\ttype\ttropes\traw',
    ...occ.map((o) => [o.book, o.chapter, o.verse, o.word, o.form, o.l1 ? classKey(o.l1) : '', o.type, o.tropes.join('+'), o.raw].join('\t'))].join('\n') + '\n');
  console.log(`wrote ${tsv}`);
}

// ───────────── the Layer 1 reference request
const reqPath = argOf('--request');
if (reqPath) {
  const sedrot = parseSedrot(rd('encodings/sedrot.xml'));
  const CM = 'Ashkenazic - Common Melody', SYR = 'Sephardic - Syrian';
  const nc = grid.filter((c) => !c.exact && !c.diff);
  // Per accent, its NC classes; verses picked greedily (most NC classes of the accent covered, then the shortest).
  // A Torah verse first: the Custom dialog takes a one-verse Torah range (reference b64); a Haftarah custom is whole chapters
  // only and there is no Psalms custom, so a class with no Torah occurrence is played as "Play to end of Verse" from the
  // verse's first word in its catalogue reading (b63's Psalms captures).
  type Pick = { accent: string; o: Occurrence; covers: string[]; text: string; first: number; last: number; how: string; melody: string; custom: boolean };
  const picks: Pick[] = [];
  const verseOcc = new Map<string, Occurrence[]>();
  for (const o of occ) if (o.l1) { const k = `${o.book} ${o.chapter}:${o.verse}`; verseOcc.set(k, [...(verseOcc.get(k) ?? []), o]); }
  const lenOf = (o: Occurrence) => db.verse(o.book, o.chapter, o.verse)!.text.length;
  const markNos = (text: string) => [...text.matchAll(/\[:index mark (\d+)\]/g)].map((m) => Number(m[1]));
  const torahCall = (o: Occurrence, accent: string) => {
    const code = Object.entries(BOOK_CODES).find(([, b]) => b === o.book)?.[0] ?? o.book.toUpperCase();
    if (rangeType(code) !== 'torah') return null;
    const op = openRef({ kind: 'range', code, from: { ch: o.chapter, v: o.verse }, to: { ch: o.chapter, v: o.verse } }, sedrot, db);
    if ('error' in op) return null;
    const st = chosenStyle(styles, op.styleType, CM)!;
    const rc = readerChant(db, op.option, op.tabs[0].key, {}, { start: null, end: null, repeat: false }, st, { ...DEFAULT_PREFS, accent });
    if ('error' in rc) return null;
    return { text: rc.chant.text, melody: CM, custom: true,
      how: `Custom reading, TYPE TORAH, Reading 1 exactly ${code}${o.chapter}:${o.verse}-${o.chapter}:${o.verse} (as b64), opened, toolbar Play from w1 to the end` };
  };
  const psalmCall = (o: Occurrence, accent: string) => {
    if (o.book !== 'psa') return null;
    const name = `Tehillim Chapter ${o.chapter}`;
    const opt = sedrot.flatMap((r) => r.options).find((x) => x.type === 'Tehillim' && x.name === name);
    if (!opt) return null;
    const t = tabParts(opt)[0];
    const l = tabRows(t, db);
    if ('error' in l) return null;
    const vi = l.rows.findIndex((r) => r.chapter === o.chapter && r.verse === o.verse);
    const w = tabWords(l.rows, l.nMain, t.range.book);
    const k = `${vi}.0`;
    const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: k, focus: k }, w.groups, l.nMain);
    const st = chosenStyle(styles, 'Tehillim', SYR)!;
    const rc = readerChant(db, opt, t.key, {}, sp, st, { ...DEFAULT_PREFS, accent });
    if ('error' in rc) return null;
    return { text: rc.chant.text, melody: SYR, custom: false,
      how: `Select reading: Tehillim, option "${name}" (as b63's Psalms items). Select the verse's first word (${o.chapter}:${o.verse} w1) and Play to end of Verse` };
  };
  for (const accent of ACCENTS) {
    let need = new Set(nc.filter((c) => c.accent === accent).map((c) => c.key));
    while (need.size) {
      let best: { o: Occurrence; covers: string[] } | null = null;
      for (const torahOnly of [true, false]) {
        for (const [, os] of verseOcc) {
          if (torahOnly && os[0].type !== 'Torah') continue;
          if (!torahOnly && os[0].book !== 'psa') continue;
          const covers = [...new Set(os.map((o) => classKey(o.l1!)).filter((k) => need.has(k)))];
          if (!covers.length) continue;
          if (!best || covers.length > best.covers.length || (covers.length === best.covers.length && lenOf(os[0]) < lenOf(best.o))) best = { o: os[0], covers };
        }
        if (best) break;
      }
      if (!best) throw new Error(`${accentLabel(accent)}: no Torah or Psalms verse holds ${[...need].join(', ')}`);
      const call = best.o.type === 'Torah' ? torahCall(best.o, accent) : psalmCall(best.o, accent);
      if (!call) throw new Error(`no call for ${ref(best.o)}`);
      const ns = markNos(call.text);
      picks.push({ accent, o: best.o, covers: best.covers, ...call, first: ns[0], last: ns[ns.length - 1] });
      need = new Set([...need].filter((k) => !best!.covers.includes(k)));
    }
  }
  const label = (k: string) => classLabel(classes.find((c) => c.key === k)!.cls);
  const nCap = picks.length, nEx = grid.filter((c) => c.exact).length, kd = grid.filter((c) => c.diff);
  const L: string[] = [];
  L.push(`# Divine names, Layer 1 (${new Date().toISOString().slice(0, 10)}): the pronunciation of YHWH in every Accent`);
  L.push('');
  L.push(`MEDIUM priority. Our engine has name-specific rules for YHWH: it is read as Adonai or Elohim; the yod gets the AL onset at the word start or after a vowel, and none after a vowelled prefix or a closed syllable; a prefix bet is sung plosive. scripts/lib/divine-names.ts finds ${classes.length} classes of these conditions in the readings. Of the ${grid.length} (class, Accent) pairs, ${nEx} are already sung in a capture exactly as we sing them${kd.length ? `, and ${kd.length} ${kd.length === 1 ? 'is a known difference' : 'are known differences'} (${kd.map((c) => `${label(c.key)}, ${accentLabel(c.accent)}, ${c.diff!.golden}`).join('; ')})` : ''}. These ${nCap} one-verse captures cover the other ${nc.length}. Each capture is ONE verse with ONE Accent. A difference is a finding (tell us the first differing mark). Door time ~${nCap * 5} min (our estimate: 5 min a capture).`);
  L.push('');
  L.push('Fresh launch per speech capture; full speak strings + .times + SHA256SUMS; a style shot per capture (the What you hear panel showing the melody AND the Accent, as set); Diaspora; defaults otherwise (speed, voice, nothing unticked). Torah items: a Custom reading as b64 (Custom reading dialog, TYPE TORAH, the one-verse range as Reading 1 and nothing else; say which fields you set), opened, toolbar Play from w1 to the end, melody "Ashkenazic - Common Melody". Psalms items: the Tehillim chapter from the picker, Play to end of Verse from the verse\'s first word, melody "Sephardic - Syrian". ACCENT: before the Play, set the "Accent:" dropdown in the What you hear panel (the way m428-accent-*, b23 and b23b were made) to the Accent named in the item; "blank" means the dropdown left blank, the default. The expected size is our call\'s: a custom reading\'s index marks run 0..N-1; a Play to end of Verse keeps the reading\'s numbers (first..last as given); and the length in characters (one byte each, Latin-1). A different count is worth a note, not a stop.');
  L.push('');
  L.push('Question (accent): we have assumed the Accent is set only from the What you hear panel\'s "Accent:" dropdown, as in b23/b23b. Does the choice survive a fresh launch? If it does, set it per item after the launch anyway (so the style shot shows it) and set it back to blank at the end of the batch; if it does not, set it after each launch, before opening the reading. If the Accent is set some other way in your build, please say how.');
  L.push('');
  picks.forEach((p, i) => {
    const n = p.last - p.first + 1;
    const known = kd.filter((c) => p.covers.includes(c.key)).map((c) => ` Known: in ${accentLabel(c.accent)} the original sings this name otherwise (${c.diff!.golden}: ours ${c.diff!.ours}, the capture ${c.diff!.theirs}), so the count may differ by a mark or two; that is the point of the item.`).join('');
    L.push(`${i + 1}. ${p.o.book.toUpperCase()} ${p.o.chapter}:${p.o.verse}, Accent ${p.accent ? `"${p.accent}"` : 'blank (the default)'}, melody "${p.melody}" (~5 min). ${p.how}; speak capture. Style shot. Expected: ${n} marks (${p.first}..${p.last}), ${p.text.length} characters. Covers: ${p.covers.map(label).join('; ')}.${known}`);
  });
  L.push('');
  L.push(`Names: dn1-N (speak/dn1-N.txt + .times, dn1-N-style.png), N the item number. Deliver to ~/tt-handoff/shots/dn1 with README and SHA256SUMS.`);
  fs.writeFileSync(reqPath, L.join('\n') + '\n');
  console.log(`\nwrote ${reqPath}: ${nCap} captures for ${nc.length} NC cells`);
  for (const p of picks) console.log(`  ${accentLabel(p.accent)}\t${ref(p.o)}\t${p.last - p.first + 1} marks (${p.first}..${p.last})\t${p.text.length} chars\t${p.covers.join(', ')}`);
}
