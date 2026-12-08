// Every Maftir tab of sedrot.xml chants and gets a staff like any Torah part: melodyFor (CHANT_OPTS) → staffItems
// with the stand-in lyrics, on each distinct Maftir range. None may throw.
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { parseReadings } from '../../src/core/readings';
import { melodyFor } from '../../src/core/melody/events';
import { staffItems } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { CHANT_OPTS } from '../../src/ui/chant';
import { commonMelody } from '../helpers/melody';
import { readData } from '../helpers/data';

it('every Maftir tab builds a staff (distinct ranges, non-zero, no throws)', () => {
  const db = parseReadings(readData('readings.jsonl'));
  const ranges = new Map<string, ReturnType<typeof parseSedrot>[number]['options'][number]['parts'][number]>();
  for (const r of parseSedrot(readData('encodings/sedrot.xml'))) for (const o of r.options) if (o.maftir) ranges.set(o.maftir.part.raw, o.maftir.part);
  expect(ranges.size).toBeGreaterThan(100);
  const failed: string[] = [];
  let notes = 0;
  for (const [raw, p] of ranges) {
    try {
      const rows = expandRange(p.range, db);
      const items = staffItems(melodyFor(rows, commonMelody(), CHANT_OPTS), rows, translitLyrics(rows));
      notes += items.filter((i) => i.kind === 'note').length;
    } catch (e) { failed.push(`${raw}: ${(e as Error).message}`); }
  }
  expect(failed).toEqual([]);
  expect(notes).toBeGreaterThan(10000);
}, 300_000);
