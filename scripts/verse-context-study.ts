// A study (owner request, branch verse-verify): does a verse's chunk of our speak string depend on the reading it is
// played in? For every (style, verse) captured mark for mark (scripts/validation-index.ts step 3), compare the captured
// chunk with the verse's chunk in every catalogue reading of that type that reads it, and in custom ranges (the verse
// alone, the verse with one neighbour each side, its whole chapter). Each comparison is classified by the verse's
// position in that call (interior, first/last/only of its part, call start/end, run-on into a part, a repeat part, end
// of chapter/book, a TYPEAUX haftarah, the Chatan Bereishit tab). Our engine only: what the original does in a
// context no capture covers is an assumption (that our context model is right), not a finding.
//   nice -n 19 npx tsx scripts/verse-context-study.ts /tmp/verse-study.tsv > /tmp/verse-study.summary
import fs from 'node:fs';
import { buildValidationIndex, type Occ } from './validation-index';
import { MT_VERSES } from '../src/core/versification';
import { melodyRowTypes } from '../src/core/melody/auxMelody';
import { CHATAN_BEREISHIT } from '../src/core/melody/passages';
import type { SedrotOption } from '../src/core/catalog/sedrot';
const chapterLength = (b: string, ch: number) => MT_VERSES[b]?.[ch - 1];
import { BOOK_CODES } from '../src/core/catalog/range';
import { openRef } from '../src/mobile/reading';
import type { ReadingRow } from '../src/core/readings';
import type { PlayPart as Part } from '../src/core/speak/sections';
import { styleType } from '../src/core/melody/styles';

const OUT = process.argv[2] ?? '/tmp/verse-study.tsv';
const r = await buildValidationIndex((s) => console.error(s));
const { ctx } = r;
const codeOf = Object.fromEntries(Object.entries(BOOK_CODES).map(([k, v]) => [v, k]));

function feat(o: Occ, rowsOf: ReadingRow[][], playing: Part[], option?: SedrotOption): string {
  const rows = rowsOf[o.part]; const row = rows[o.idx];
  const n = rows.length;
  const chLast = row.verse === chapterLength(row.book, row.chapter);
  const bookLast = chLast && row.chapter === MT_VERSES[row.book]?.length;
  const first = o.idx === 0, last = o.idx === n - 1;
  const t: string[] = [];
  if (first && last) t.push('only'); else if (first) t.push('first'); else if (last) t.push('last'); else t.push('interior');
  if (first) {
    if (o.part === 0) t.push('callstart');
    else {
      const p = rowsOf[o.part - 1]?.at(-1);
      const contig = p && p.book === row.book && ((p.chapter === row.chapter && p.verse === row.verse - 1) || (p.chapter === row.chapter - 1 && row.verse === 1));
      t.push(contig ? 'runon-in' : 'jump-in');
    }
  }
  if (last && o.part === rowsOf.length - 1) t.push('callend');
  if (playing[o.part]?.shownAs || /^R[2-9]/.test(playing[o.part]?.key ?? '')) t.push('repeatpart');
  if (bookLast) t.push('eob'); else if (chLast) t.push('eoc');
  if (playing[o.part]?.key === CHATAN_BEREISHIT) t.push('chatan');
  if (option && melodyRowTypes(option).aux) t.push('aux');
  return t.join('+');
}

type Row = { sk: string; verse: string; ctx: string; kind: string; capKinds: string; same: boolean; head: boolean; diff: string };
const out: Row[] = [];
const capOf = new Map<string, { content: string; kind: string; head: string }[]>();
for (const c of ctx.captured) {
  const k = `${c.sk}|${c.occ.id}`;
  const l = capOf.get(k) ?? [];
  if (!l.some((x) => x.content === c.content)) l.push({ content: c.content, kind: feat(c.occ, c.rowsOf, c.playing, ctx.opts.find((x) => x.id === c.reading)?.option) + ` @${c.reading}`, head: '' });
  capOf.set(k, l);
}
console.error(`captured (style, verse) records: ${capOf.size}`);

function diffWhere(a: string[], b: string[]): string {
  if (a.length !== b.length) return `len ${a.length}≠${b.length}`;
  const d = a.map((x, i) => (x === b[i] ? -1 : i)).filter((i) => i >= 0);
  if (!d.length) return 'none';
  const n = a.length;
  const pos = d.map((i) => (i < 3 ? `h${i}` : i >= n - 4 ? `t${n - 1 - i}` : `m${i}`));
  return `${d.length}/${n}: ${pos.join(',')}`;
}

const heads = new Map<string, Set<string>>();
function compare(sk: string, label: string, built: NonNullable<ReturnType<typeof ctx.build>>, only?: Set<string>, option?: SedrotOption) {
  const hs = heads.get(sk) ?? new Set<string>(); hs.add(built.call.head); heads.set(sk, hs);
  for (const o of built.occ) {
    const recs = capOf.get(`${sk}|${o.id}`);
    if (!recs || (only && !only.has(o.id))) continue;
    const content = o.marks.map((n) => built.call.seg.get(n)).join('\n');
    const same = recs.some((x) => x.content === content);
    const best = recs.find((x) => x.content.split('\n').length === o.marks.length) ?? recs[0];
    out.push({ sk, verse: o.id, ctx: label, kind: feat(o, built.rowsOf, built.playing, option), capKinds: recs.map((x) => x.kind).join(' | '), same,
      head: true, diff: same ? '' : diffWhere(content.split('\n'), best.content.split('\n')) });
  }
}

const bySk = new Map<string, Set<string>>();
for (const k of capOf.keys()) { const [t, s, v] = k.split('|'); const sk = `${t}|${s}`; bySk.set(sk, new Set([...(bySk.get(sk) ?? []), v])); }
for (const [sk, verses] of bySk) {
  const [type, name] = [sk.slice(0, sk.indexOf('|')), sk.slice(sk.indexOf('|') + 1)];
  const style = ctx.styleOf(type, name)!;
  for (const o of ctx.opts) {
    if (o.type !== type || ![...o.verses].some((v) => verses.has(v))) continue;
    const b = ctx.build(o, style);
    if (b) compare(sk, o.id, b, undefined, o.option);
  }
  // custom ranges
  const chapters = new Set<string>();
  for (const v of verses) {
    const m = /^(\S+) (\d+):(\d+)$/.exec(v)!; const [book, ch, vv] = [m[1], +m[2], +m[3]];
    const code = codeOf[book]; if (!code) continue;
    const len = chapterLength(book, ch) ?? vv;
    const tries: [string, { ch: number; v: number }, { ch: number; v: number }][] = [
      ['range:alone', { ch, v: vv }, { ch, v: vv }],
      ['range:±1', { ch, v: Math.max(1, vv - 1) }, { ch, v: Math.min(len, vv + 1) }],
    ];
    if (!chapters.has(`${book} ${ch}`)) { chapters.add(`${book} ${ch}`); tries.push(['range:chapter', { ch, v: 1 }, { ch, v: len }]); }
    for (const [label, from, to] of tries) {
      const op = openRef({ kind: 'range', code, from, to }, ctx.sedrot, ctx.db);
      if ('error' in op || styleType(op.option.type) !== type) continue;
      let b; try { b = ctx.build({ option: op.option }, style); } catch { continue; }
      if (!b) continue;
      compare(sk, `${label} ${code}${from.ch}:${from.v}-${to.ch}:${to.v}`, b, label === 'range:chapter' ? undefined : new Set([v]));
    }
  }
}
fs.writeFileSync(OUT, ['sk\tverse\tctx\tkind\tsame\tdiff\tcapKinds', ...out.map((x) => [x.sk, x.verse, x.ctx, x.kind, x.same ? 1 : 0, x.diff, x.capKinds].join('\t'))].join('\n') + '\n');
// summary
const sum = new Map<string, [number, number]>();
for (const x of out) {
  const type = x.sk.split('|')[0];
  const k = `${type}\t${x.ctx.startsWith('range') ? x.ctx.split(' ')[0] : 'catalogue'}\t${x.kind}`;
  const s = sum.get(k) ?? [0, 0]; s[x.same ? 0 : 1]++; sum.set(k, s);
}
for (const [k, [s, d]] of [...sum].sort()) console.log(`${k}\tsame ${s}\tdiff ${d}`);
console.log(`rows ${out.length}`);
for (const [sk, hs] of heads) if (hs.size > 1) console.log(`HEADERS differ in ${sk}: ${hs.size}`);
console.log(`styles with one header across every call: ${[...heads.values()].filter((h) => h.size === 1).length} of ${heads.size}`);
