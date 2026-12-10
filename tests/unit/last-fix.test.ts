// The staleness gate of the info page's "most recent fix" (scripts/lib/last-fix-gate.ts): every rule name in
// docs/OBSERVED.md must be in src/mobile/generated/last-fix-rules.txt, the list acknowledged when last-fix.json was
// last brought up to date.
import fs from 'node:fs';
import { LAST_FIX, LAST_FIX_RULES, OBSERVED_MD, checkLastFix, parseAck, ruleNames } from '../../scripts/lib/last-fix-gate';

const MD = fs.readFileSync(OBSERVED_MD, 'utf8');
const FIX = JSON.parse(fs.readFileSync(LAST_FIX, 'utf8')) as { at: string; phrase: string; rule: string };
const ACK = parseAck(fs.readFileSync(LAST_FIX_RULES, 'utf8'));

describe('last-fix.json is not behind docs/OBSERVED.md', () => {
  it('the real files: current', () => {
    expect(ruleNames(MD).length).toBeGreaterThan(50); // the corpus is there (positive control)
    expect(ACK.has(FIX.rule)).toBe(true);
    expect(checkLastFix(MD, FIX, ACK)).toBeNull();
  });
  it('a new rule anywhere in the file, in any section, whatever its batch number: red until acknowledged', () => {
    const md = `${MD}\n## 2026-12-10 door batch 60c: planted\nByte for byte after **R-PLANTED-RULE**.\n`;
    expect(checkLastFix(md, FIX, ACK)).toMatch(/R-PLANTED-RULE\..*last-fix\.json.*--ack/);
    expect(checkLastFix(md, FIX, new Set([...ACK, 'R-PLANTED-RULE']))).toBeNull();
    // an older section annotated with a newer rule counts too (b65's section names b65b's R-LENT-UNIT)
    const early = MD.replace('## ', '## (planted R-EARLY-NOTE) ');
    expect(checkLastFix(early, FIX, ACK)).toMatch(/R-EARLY-NOTE/);
  });
  it('old rules only: green; malformed inputs: red', () => {
    expect(checkLastFix(`${MD}\nStill R-QAMATS-SHEWA; nothing new.\n`, FIX, ACK)).toBeNull();
    expect(checkLastFix('', FIX, ACK)).toMatch(/right file/);
    expect(checkLastFix(MD, { ...FIX, rule: 'R-NO-SUCH-RULE' }, ACK)).toMatch(/does not mention/);
    expect(checkLastFix(MD, { at: FIX.at, phrase: '', rule: FIX.rule }, ACK)).toMatch(/required/);
  });
});
