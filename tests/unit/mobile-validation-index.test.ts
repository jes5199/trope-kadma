// The committed validation index (src/mobile/generated/validation.json) is what scripts/validation-index.ts makes from
// the repo now. Cheap (seconds): its first line hashes its inputs (the generator's source closure, the manifest's cited
// tests, the golden captures, the content data: inputFiles) and its own body; a changed input or a hand edit fails
// here until the JSON is regenerated (nice -n 19 npx tsx scripts/validation-index.ts, or scripts/test-matrix.ts
// --validation). TT_VALIDATION_FULL=1 also regenerates the whole index and compares (~4 min).
import fs from 'node:fs';
import { buildValidationIndex, checkIndex, inputFiles, INDEX_PATH, matchedVerseIds } from '../../scripts/validation-index';

it('STALE CHECK: the committed validation.json was made from the inputs as they are now, and is unedited', () => {
  expect(checkIndex()).toBeNull();
});

it('the input hash covers the engine, the manifest, the captures and the data (positive controls)', () => {
  const rel = inputFiles().map((f) => f.rel);
  for (const f of ['scripts/lib/test-matrix-manifest.ts', 'scripts/lib/test-matrix-model.ts', 'src/ui/chant.ts', 'src/ui/readerPlay.ts',
    'src/core/speak/parse.ts', 'src/mobile/validation.ts', 'tests/corpus/speak-b24.test.ts', 'tests/fixtures/golden/b24-3-bhaalotcha-haftarah.txt',
    'tests/fixtures/golden/m5-gates-known-diffs.json', 'data/readings.jsonl', 'data/encodings/sedrot.xml'])
    expect(rel).toContain(f);
  expect(rel.length).toBeGreaterThan(300);
});

it('the check goes red on a hand-edited index, and on one made from other inputs', () => {
  const text = fs.readFileSync(INDEX_PATH, 'utf8');
  const edited = text.replace('"ashkenazic-common-melody":146', '"ashkenazic-common-melody":145');
  expect(edited).not.toBe(text);
  expect(checkIndex(edited)).toMatch(/edited/);
  expect(checkIndex(text.replace(/"inputs":"[0-9a-f]{64}"/, `"inputs":"${'0'.repeat(64)}"`))).toMatch(/stale/);
});

it('matchedVerseIds (the front page {{V}}): a Psalms-only match moves the count; a verse counts once (tt-kjd9)', () => {
  const map = { 'Torah|s': { 'gen 1': 'f,,i' }, 'Torah|t': { 'gen 1': 'o' } };
  expect(matchedVerseIds(map, []).size).toBe(2);
  expect([...matchedVerseIds({}, ['psa 1:1'])]).toEqual(['psa 1:1']);
  expect(matchedVerseIds(map, ['psa 1:1', 'psa 1:1', 'gen 1:1']).size).toBe(3);
});

it.runIf(process.env.TT_VALIDATION_FULL === '1')('FULL: the committed validation.json equals a regeneration', async () => {
  const r = await buildValidationIndex();
  expect(fs.readFileSync(INDEX_PATH, 'utf8') === r.json).toBe(true);
}, 900_000);
