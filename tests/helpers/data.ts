import fs from 'node:fs'; import path from 'node:path';
export const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
export function readData(rel: string): string {
  const p = path.join(dataDir, rel);
  if (!fs.existsSync(p)) throw new Error(`corpus file missing (tests FAIL, not skip): ${p}`);
  return fs.readFileSync(p, 'utf8');
}

// Golden evidence (DECtalk speak strings). Default: byte-identical copies committed under
// tests/fixtures/golden/, so the oracle tests are hermetic. The originals exist only on the sibling's
// `feasibility` branch (docs/evidence/); the copies' git blob ids are pinned in tests/unit/speak.test.ts.
// Set TT_EVIDENCE_DIR (another copy) to read another copy in place.
export const evidenceDir = process.env.TT_EVIDENCE_DIR ?? path.resolve(__dirname, '../fixtures/golden');
export function readEvidence(rel: string): string {
  const p = path.join(evidenceDir, rel);
  if (!fs.existsSync(p)) throw new Error(`evidence file missing (tests FAIL, not skip): ${p}`);
  return fs.readFileSync(p, 'utf8');
}

// Tefillah Trainer 2.1's own prayer data (the 2009 TfTr.db, decoded like data/): 2.1's speak strings were made from it,
// so the tef21 gate reads its prayers. Fails, not skips, when missing.
export const data2009Dir = process.env.TT_DATA_2009_DIR ?? '$TT_DATA_2009_DIR';
export function readData2009(rel: string): string {
  const p = path.join(data2009Dir, rel);
  if (!fs.existsSync(p)) throw new Error(`2009 prayer data missing (tests FAIL, not skip): ${p}`);
  return fs.readFileSync(p, 'utf8');
}
