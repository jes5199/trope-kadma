import { parseTropedefs } from '../../src/core/melody/tropedef';

const FIX = `<?xml version="1.0"?>
<TROPEDEFS>
  <COMMENT>x</COMMENT>
  <TROPEDEF NAME="S1" TYPE="Torah" ENCODING="E" PITCHBEND="+4" AUDIOPITCHBEND="1" KEY="F MAJOR" ASSIMILATE_RHYTHM="False">
    <LESSON_NOTES><NOTE NAME="N1">prose %MUNACH%</NOTE></LESSON_NOTES>
    <TROPE NAME="MUNACH" DISP="Munach">
      <CONTEXT TROPE_GROUP="ZAKEF_KATON" BEFORE="MUNACH">
        <NOTES><NOTE PITCH="g" DURATION="6" UPBEAT="TRUE"/><NOTE PITCH="b-" DURATION="8"/></NOTES>
      </CONTEXT>
      <COMMENT>between</COMMENT>
      <CONTEXT DEFAULT="TRUE">
        <NOTES><NOTE PITCH="" DURATION="4" CONTINUE="False"/><NOTE PITCH="e/" DURATION="8" EXTRA="1"/></NOTES>
        <CONTEXT BEFORE="ZARKA"><NOTES><NOTE PITCH="D" DURATION="8"/></NOTES></CONTEXT>
      </CONTEXT>
    </TROPE>
  </TROPEDEF>
</TROPEDEFS>`;

it('parses contexts verbatim in document order', () => {
  const [s] = parseTropedefs(FIX, 'fix.xml');
  expect(s.name).toBe('S1');
  expect(s.pitchbend).toBe(4);
  expect(s.audiopitchbend).toBe(1);
  expect(s.flags).toEqual({ ASSIMILATE_RHYTHM: 'False' });
  expect(s.lessonNotes).toEqual({ N1: 'prose %MUNACH%' });
  const m = s.tropes.get('MUNACH')!;
  expect(m.disp).toBe('Munach');
  expect(m.contexts.map((c) => c.attrs)).toEqual([{ TROPE_GROUP: 'ZAKEF_KATON', BEFORE: 'MUNACH' }, { DEFAULT: 'TRUE' }]);
  expect(m.contexts.map((c) => c.order)).toEqual([0, 1]);
  expect(m.contexts[1].subcontexts[0].order).toBe(2);
  expect(m.contexts[1].subcontexts[0].attrs).toEqual({ BEFORE: 'ZARKA' });
});

it('notes: UPBEAT -> boolean, strings verbatim, empty PITCH preserved', () => {
  const [s] = parseTropedefs(FIX, 'fix.xml');
  const [a, b] = s.tropes.get('MUNACH')!.contexts;
  expect(a.notes.map((n) => [n.pitch, n.duration, n.upbeat])).toEqual([['g', '6', true], ['b-', '8', false]]);
  expect(b.notes[0]).toMatchObject({ pitch: '', duration: '4', upbeat: false, cont: 'False', extra: null });
  expect(b.notes[1]).toMatchObject({ pitch: 'e/', extra: '1' });
});

it('fragment files without a root are wrapped in memory', () => {
  const frag = FIX.replace('<TROPEDEFS>', '').replace('</TROPEDEFS>', '');
  expect(parseTropedefs(frag, 'f.xml')).toHaveLength(1);
});
