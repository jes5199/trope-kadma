// Shared WLC (OSHB morphhb) parsing and word alignment for the research/check scripts.
// Extracted from scripts/align-wlc.ts (Task 3) so scripts/check-attachment-wlc.ts (Task 4) can reuse it.
import fs from 'node:fs';
import path from 'node:path';

export const BOOKS: Record<string, string> = {
  gen: 'Gen', exo: 'Exod', lev: 'Lev', num: 'Num', deu: 'Deut', jos: 'Josh', jud: 'Judg', '1sa': '1Sam',
  '2sa': '2Sam', '1ki': '1Kgs', '2ki': '2Kgs', isa: 'Isa', jer: 'Jer', eze: 'Ezek', hos: 'Hos', joe: 'Joel',
  amo: 'Amos', oba: 'Obad', jon: 'Jonah', mic: 'Mic', hab: 'Hab', zec: 'Zech', mal: 'Mal', psa: 'Ps',
  sos: 'Song', rut: 'Ruth', lam: 'Lam', qoh: 'Eccl', est: 'Esth', neh: 'Neh',
};

// ---------- WLC side ----------
export type WLetter = { base: string; marks: string[]; large?: boolean; small?: boolean; susp?: boolean };
export type WWord = { text: string; letters: WLetter[]; notes: string[]; kind: 'word' | 'ketiv' | 'qere' | 'P' | 'S'; paseq: boolean; sofPasuq?: boolean };
const FINAL: Record<string, string> = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const isBase = (c: string) => c >= 'א' && c <= 'ת';

function wlcLetters(inner: string): WLetter[] {
  // inner may contain <seg type="x-large">..</seg>
  const out: WLetter[] = [];
  const re = /<seg type="x-(large|small|suspended)">(.*?)<\/seg>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(inner))) {
    const flag = m[1];
    const txt = (m[2] ?? m[3] ?? '').replace(/\//g, '');
    for (const c of txt) {
      if (isBase(c)) {
        const l: WLetter = { base: FINAL[c] ?? c, marks: [] };
        if (flag === 'large') l.large = true;
        if (flag === 'small') l.small = true;
        if (flag === 'suspended') l.susp = true;
        out.push(l);
      } else if (out.length) out[out.length - 1].marks.push(c);
    }
  }
  return out;
}

export function parseVerseBody(body: string, kindOverride?: 'qere'): WWord[] {
  const words: WWord[] = [];
  let joinNext = false;
  const re = /<w ([^>]*)>(.*?)<\/w>|<seg type="x-(maqqef|paseq|sof-pasuq|pe|samekh|reversednun)">[^<]*<\/seg>|<note n="([^"]*)">.*?<\/note>|<note type="variant">(.*?)<\/note>|<note[^>]*>.*?<\/note>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    if (m[1] !== undefined) {
      const kind = kindOverride ?? (/type="x-ketiv"/.test(m[1]) ? 'ketiv' : 'word');
      const letters = wlcLetters(m[2]);
      const text = m[2].replace(/<[^>]+>/g, '').replace(/\//g, '');
      if (joinNext && words.length) {
        const w = words[words.length - 1];
        w.letters.push(...letters);
        w.text += '־' + text;
      } else words.push({ text, letters, notes: [], kind, paseq: false });
      joinNext = false;
    } else if (m[3]) {
      if (m[3] === 'maqqef') joinNext = true;
      else if (m[3] === 'paseq' && words.length) words[words.length - 1].paseq = true;
      else if (m[3] === 'sof-pasuq' && words.length) words[words.length - 1].sofPasuq = true;
      else if (m[3] === 'pe') words.push({ text: 'פ', letters: [], notes: [], kind: 'P', paseq: false });
      else if (m[3] === 'samekh') words.push({ text: 'ס', letters: [], notes: [], kind: 'S', paseq: false });
      else if (m[3] === 'reversednun' && words.length) words[words.length - 1].notes.push('reversednun');
    } else if (m[4] !== undefined) {
      if (words.length) words[words.length - 1].notes.push(m[4]);
    } else if (m[5] !== undefined) {
      const rdg = /<rdg type="x-qere">(.*?)<\/rdg>/.exec(m[5]);
      if (rdg) words.push(...parseVerseBody(rdg[1], 'qere'));
    }
  }
  return words;
}

export function loadWlc(wlcDir: string): Map<string, WWord[]> {
  const wlc = new Map<string, WWord[]>(); // "gen|1|1"
  for (const [kb, ob] of Object.entries(BOOKS)) {
    const f = path.join(wlcDir, `${ob}.xml`);
    if (!fs.existsSync(f)) continue;
    const xml = fs.readFileSync(f, 'utf8').replace(/\n\s*/g, '');
    const re = /<verse osisID="[^.]+\.(\d+)\.(\d+)">(.*?)<\/verse>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(xml))) wlc.set(`${kb}|${m[1]}|${m[2]}`, parseVerseBody(m[3]));
  }
  return wlc;
}

export const wSkel = (w: WWord) => w.letters.map((l) => l.base).join('');

// ---------- alignment ----------
export function align<A, B>(a: A[], b: B[], eq: (x: A, y: B) => boolean): [number, number][] {
  const n = a.length, m = b.length;
  const S = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = 1; i <= n; i++) S[i][0] = -i;
  for (let j = 1; j <= m; j++) S[0][j] = -j;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      S[i][j] = Math.max(S[i - 1][j - 1] + (eq(a[i - 1], b[j - 1]) ? 3 : -1), S[i - 1][j] - 1, S[i][j - 1] - 1);
  const pairs: [number, number][] = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    if (S[i][j] === S[i - 1][j - 1] + (eq(a[i - 1], b[j - 1]) ? 3 : -1)) { pairs.push([i - 1, j - 1]); i--; j--; }
    else if (S[i][j] === S[i - 1][j] - 1) i--;
    else j--;
  }
  return pairs.reverse();
}
