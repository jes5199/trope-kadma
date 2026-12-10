// The info page's "most recent fix" (src/mobile/generated/last-fix.json, written by hand) must not fall behind the
// engine. docs/OBSERVED.md names each engine rule as R-UPPER-CASE (R-QAMATS-SHEWA). src/mobile/generated/last-fix-rules.txt
// lists every rule name OBSERVED.md held when last-fix.json was last brought up to date. A rule name in OBSERVED.md that
// the list lacks is a fix the info page has not considered: red, until last-fix.json is updated (when the new rule is
// the newest user-audible fix) and the list re-acknowledged with --ack.
// No ordering by batch number or by section: batches land out of number order (b65b after b66), and later sections
// annotate earlier ones with newer rules, so "the newest batch" cannot be read from the file.
//   npx tsx scripts/lib/last-fix-gate.ts            # exit 1 (STALE) or 0
//   npx tsx scripts/lib/last-fix-gate.ts --ack      # rewrite last-fix-rules.txt from OBSERVED.md (after updating last-fix.json)
// tests/unit/last-fix.test.ts runs it on the real files and on planted fixtures.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const RULE = /\bR-[A-Z0-9]+(?:-[A-Z0-9]+)*\b/g;

/** Every rule name the markdown mentions, sorted. */
export function ruleNames(markdown: string): string[] {
  return [...new Set(markdown.match(RULE) ?? [])].sort();
}

/** The acknowledged list's names (one per line; blank lines and # comments ignored). */
export function parseAck(text: string): Set<string> {
  return new Set(text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')));
}

/** null when last-fix.json is current, else why not (the message says what to do). */
export function checkLastFix(markdown: string, lastFix: { at?: string; phrase?: string; rule?: string }, ack: Set<string>): string | null {
  const names = ruleNames(markdown);
  if (names.length < 50) return `docs/OBSERVED.md: only ${names.length} R- rule names (is this the right file?)`;
  if (!lastFix.at || !lastFix.phrase || !lastFix.rule) return 'last-fix.json: "at", "phrase" and "rule" are all required';
  if (!names.includes(lastFix.rule)) return `last-fix.json names ${lastFix.rule}, which docs/OBSERVED.md does not mention`;
  const fresh = names.filter((n) => !ack.has(n));
  if (fresh.length)
    return `docs/OBSERVED.md has rule(s) the info page's "The most recent" fix has not considered: ${fresh.join(', ')}. ` +
      'If one is a newer audible fix, update src/mobile/generated/last-fix.json (at, phrase, batch, rule); then run ' +
      'npx tsx scripts/lib/last-fix-gate.ts --ack.';
  return null;
}

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const OBSERVED_MD = path.join(ROOT, 'docs/OBSERVED.md');
export const LAST_FIX = path.join(ROOT, 'src/mobile/generated/last-fix.json');
export const LAST_FIX_RULES = path.join(ROOT, 'src/mobile/generated/last-fix-rules.txt');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const md = fs.readFileSync(OBSERVED_MD, 'utf8');
  if (process.argv.includes('--ack')) {
    const names = ruleNames(md);
    fs.writeFileSync(LAST_FIX_RULES, `# Rule names docs/OBSERVED.md held when last-fix.json was last brought up to date (scripts/lib/last-fix-gate.ts --ack)\n${names.join('\n')}\n`);
    console.log(`acknowledged ${names.length} rule names`);
    process.exit(0);
  }
  const ack = fs.existsSync(LAST_FIX_RULES) ? parseAck(fs.readFileSync(LAST_FIX_RULES, 'utf8')) : new Set<string>();
  const why = checkLastFix(md, JSON.parse(fs.readFileSync(LAST_FIX, 'utf8')), ack);
  console.log(why ? `STALE: ${why}` : `last-fix.json current (${ack.size} rule names acknowledged)`);
  process.exit(why ? 1 : 0);
}
